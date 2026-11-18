import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {VertexBilling,vertexRate,vertexTokens} from '../src/vertex-billing.ts';
import {ProviderStore} from '../src/providers.ts';
import {createBridge} from '../src/bridge.ts';
import {runAdapter} from '../src/adapters.ts';
import {SignatureStore} from '../src/conversion.ts';
import type {VertexBillingContext} from '../src/vertex-billing.ts';
import type {Json} from '../src/config.ts';

const now=new Date('2026-11-14T03:00:00Z'),context:VertexBillingContext={model:'thirdparty/vertex/gemini-4-carbon',modelId:'gemini-4-carbon',providerLabel:'Vertex',location:'global',sessionId:'thread-one'};
const closeTo=(actual:number|null,expected:number)=>assert(actual!==null&&Math.abs(actual-expected)<1e-10,`${actual} differs from ${expected}`);
function fixture(t:any,clock=()=>now){const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-vertex-billing-'));let updates=0;const billing=new VertexBilling(root,()=>updates++,clock);t.after(()=>{billing.dispose();assert(path.resolve(root).startsWith(path.join(path.resolve(os.tmpdir()),'apeiria-vertex-billing-')));fs.rmSync(root,{recursive:true,force:true});});return {root,billing,updates:()=>updates};}
const until=async(predicate:()=>boolean)=>{const limit=Date.now()+6000;while(!predicate()&&Date.now()<limit)await new Promise(resolve=>setTimeout(resolve,10));assert(predicate(),'Expected billing update did not arrive.');};

test('official standard Vertex prices distinguish promotions, regional premiums and Cyber variants',()=>{
 for(const model of ['gemini-4-argon','gemini-4-carbon']){
  const rate=vertexRate(model,'global',now)!;assert.equal(rate.input,2);assert.equal(rate.output,10);assert.equal(rate.cached,.1);assert.equal(rate.listInput,4);assert.equal(rate.listOutput,20);assert.equal(rate.promotion,true);
  const regional=vertexRate(model,'us-central1',now)!;closeTo(regional.input,2.2);closeTo(regional.output,11);closeTo(regional.cached,.11);
  const cyber=vertexRate(model+'-cyber-permissive','global',now)!;assert.equal(cyber.input,4);assert.equal(cyber.output,20);assert.equal(cyber.cached,.2);assert.equal(cyber.promotion,false);
 }
 const hydrogen=vertexRate('gemini-4-hydrogen','global',now)!;assert.equal(hydrogen.input,1.5);assert.equal(hydrogen.output,7.5);assert.equal(hydrogen.cached,.075);assert.equal(hydrogen.promotion,false);
 assert.equal(vertexRate('gemini-unverified-model','global',now),null);assert.equal(vertexRate('gemini-4-hydrogen-cyber-permissive','global',now),null);
});

test('promotion ends at Pacific midnight and historical requests retain their original rates',t=>{
 let clock=new Date('2026-12-01T07:59:59Z');const {billing}=fixture(t,()=>clock),first=billing.begin(context);first.response(200);first.observe({promptTokenCount:1e6});
 clock=new Date('2026-12-01T08:00:00Z');first.finish('completed');const second=billing.begin(context);second.response(200);second.observe({promptTokenCount:1e6});second.finish('completed');
 const snapshot=billing.snapshot();closeTo(snapshot.all.cost,6);closeTo(snapshot.all.listCost,8);closeTo(snapshot.all.credit,2);assert.equal(snapshot.latest!.rate!.promotion,false);assert.equal(snapshot.recent[1].rate!.promotion,true);
});

test('cache, thinking and tool prompt tokens are counted once; stream snapshots replace rather than accumulate',t=>{
 const {billing,root,updates}=fixture(t),request=billing.begin(context);request.response(200);
 request.observe({promptTokenCount:100000,cachedContentTokenCount:20000,candidatesTokenCount:1000,thoughtsTokenCount:2000,toolUsePromptTokenCount:300});
 const before=billing.snapshot();assert.equal(before.active.length,1);closeTo(before.latest!.cost,.1926);closeTo(before.latest!.listCost,.3852);assert.deepEqual(before.latest!.tokens,{input:100300,cached:20000,output:3000,reasoning:2000,toolInput:300});
 request.observe({promptTokenCount:100000,cachedContentTokenCount:20000,candidatesTokenCount:1000,thoughtsTokenCount:2000,toolUsePromptTokenCount:300});request.finish('completed');request.finish('failed');
 const after=billing.snapshot();assert.equal(after.all.requests,1);assert.equal(after.all.output,3000);closeTo(after.all.cost,.1926);assert.equal(after.latest!.coverage,'reported');assert(updates()>=4);
 const restarted=new VertexBilling(root,()=>{},()=>now);t.after(()=>restarted.dispose());closeTo(restarted.snapshot().all.cost,.1926);assert.equal(restarted.snapshot().all.requests,1);
 const logs=fs.readdirSync(path.join(root,'vertex-billing')).map(file=>fs.readFileSync(path.join(root,'vertex-billing',file),'utf8')).join('');assert(!logs.includes('authorization'));assert(!logs.includes('prompt text'));assert(!logs.includes('private_key'));
});

test('HTTP errors are unbilled while missing metadata, unknown models and partial usage remain explicit',t=>{
 const {billing}=fixture(t);
 const rejected=billing.begin(context);rejected.response(429);rejected.finish('failed');assert.equal(billing.snapshot().latest!.cost,0);assert.equal(billing.snapshot().latest!.coverage,'not-billed');
 const missing=billing.begin(context);missing.response(200);missing.finish('completed');assert.equal(billing.snapshot().latest!.cost,null);
 const network=billing.begin(context);network.finish('failed');assert.equal(billing.snapshot().latest!.cost,null);
 const partial=billing.begin(context);partial.response(200);partial.observe({promptTokenCount:500,thoughtsTokenCount:40000});partial.finish('interrupted');closeTo(billing.snapshot().latest!.cost,.401);assert.equal(billing.snapshot().latest!.coverage,'partial');
 const unknown=billing.begin({...context,modelId:'custom-unknown'});unknown.response(200);unknown.observe({promptTokenCount:100});unknown.finish('completed');assert.equal(billing.snapshot().latest!.cost,null);
 assert.equal(billing.snapshot().all.unknown,3);assert.equal(billing.snapshot().all.partial,1);assert.equal(vertexTokens({}),null);assert.deepEqual(vertexTokens({promptTokenCount:10,cachedContentTokenCount:999,thoughtsTokenCount:-8}),{input:10,cached:10,output:0,reasoning:0,toolInput:0});
});

test('stream metadata can omit unchanged counters without discarding earlier input and cache usage',t=>{
 const {billing}=fixture(t),request=billing.begin(context);request.response(200);request.observe({promptTokenCount:100000,cachedContentTokenCount:20000});request.observe({candidatesTokenCount:1000,thoughtsTokenCount:2000});request.observe({candidatesTokenCount:1200});request.finish('completed');
 const latest=billing.snapshot().latest!;assert.equal(latest.tokens!.input,100000);assert.equal(latest.tokens!.cached,20000);assert.equal(latest.tokens!.output,3200);closeTo(latest.cost,.194);
});

test('large journals retain 30 details while totals and append-only synchronization remain accurate',t=>{
 const {billing,root}=fixture(t),seed=billing.begin(context);seed.response(200);seed.observe({promptTokenCount:1000,candidatesTokenCount:100});seed.finish('completed');
 const sample=billing.snapshot().latest!,file=path.join(root,'vertex-billing','deadbeef.jsonl'),records=Array.from({length:3000},(_,index)=>({...sample,id:'bulk-'+index,at:new Date(now.getTime()-index*1000).toISOString(),sessionId:'bulk-session-'+index%3}));
 fs.writeFileSync(file,records.map(record=>JSON.stringify(record)).join('\n')+'\n');billing.reload();let snapshot=billing.snapshot();assert.equal(snapshot.all.requests,3001);assert.equal(snapshot.recent.length,30);assert.equal((billing as any).recent.length,30);assert.equal((billing as any).active.size,0);assert.equal((billing as any).records,undefined);
 const partial=JSON.stringify({...sample,id:'appended',sessionId:'thread-one'});fs.appendFileSync(file,partial.slice(0,100));billing.reload();assert.equal(billing.snapshot().all.requests,3001);fs.appendFileSync(file,partial.slice(100)+'\n');billing.reload();billing.reload();snapshot=billing.snapshot();assert.equal(snapshot.all.requests,3002);assert.equal(snapshot.session!.totals.requests,2);closeTo(billing.summary().month.cost,snapshot.month.cost);assert.equal(snapshot.recent.length,30);
 fs.writeFileSync(file,JSON.stringify({...sample,id:'replacement'})+'\n');billing.reload();snapshot=billing.snapshot();assert.equal(snapshot.all.requests,2,'A truncated journal must rebuild aggregates without double counting.');closeTo(snapshot.all.cost,sample.cost!*2);
});

test('a partially appended journal waits for its final newline and invalid records cannot poison totals',t=>{
 const {billing,root}=fixture(t),request=billing.begin(context);request.response(200);request.observe({promptTokenCount:1000});request.finish('completed');
 const valid=billing.snapshot().latest!,file=path.join(root,'vertex-billing','deadbeef.jsonl');fs.writeFileSync(file,JSON.stringify({...valid,id:'incomplete'}));billing.reload();assert.equal(billing.snapshot().all.requests,1);
 fs.appendFileSync(file,'\n');billing.reload();assert.equal(billing.snapshot().all.requests,2);
 fs.appendFileSync(file,JSON.stringify({id:'bad',modelId:'gemini-4-carbon',at:now.toISOString(),status:'completed'})+'\n');billing.reload();assert.equal(billing.snapshot().all.requests,2);assert(billing.snapshot().storageWarning);closeTo(billing.snapshot().all.cost,.004);
});

test('session and window totals separate interleaved conversations and merge journals without duplicates',t=>{
 const {billing,root}=fixture(t),other=new VertexBilling(root,()=>{},()=>now);t.after(()=>other.dispose());
 const one=billing.begin(context),two=billing.begin({...context,sessionId:'thread-two'});one.response(200);two.response(200);one.observe({promptTokenCount:1000});two.observe({promptTokenCount:2000});one.finish('completed');two.finish('completed');
 const three=other.begin({...context,model:'thirdparty/other/gemini-4-carbon'});three.response(200);three.observe({promptTokenCount:3000});three.finish('completed');billing.reload();billing.reload();
 let snapshot=billing.snapshot();assert.equal(snapshot.all.requests,3);closeTo(snapshot.all.cost,.012);assert.equal(snapshot.session!.id,'thread-two');closeTo(snapshot.session!.totals.cost,.004);
 const four=billing.begin(context);four.response(200);four.observe({promptTokenCount:1000});four.finish('completed');snapshot=billing.snapshot();assert.equal(snapshot.session!.id,'thread-one');closeTo(snapshot.session!.totals.cost,.01);
 other.reload();assert.equal(other.snapshot().all.requests,4);closeTo(other.snapshot().all.cost,.014);
});

test('bridge streams real Vertex usage updates before completion and counts capacity retries as separate attempts',{timeout:15000},async t=>{
 const {billing,root}=fixture(t),store=new ProviderStore(root,{get:async()=>undefined,store:async()=>{},delete:async()=>{}});
 fs.writeFileSync(path.join(root,'providers.json'),JSON.stringify({version:1,providers:[{id:'vertex',label:'Vertex',type:'vertex',project:'fixture-project',models:['gemini-4-carbon']}]}));
 let calls=0,stream:ReadableStreamDefaultController<Uint8Array>|undefined;
 const bridge=await createBridge({root,store,billing,vertexAuth:{getToken:async()=> 'local-fixture-token',invalidate(){}}as any,fetcher:async()=>{
  if(++calls===1)return new Response('{"error":{"code":429,"status":"RESOURCE_EXHAUSTED"}}',{status:429,headers:{'retry-after':'0'}});
  return new Response(new ReadableStream<Uint8Array>({start(controller){stream=controller;}}),{headers:{'content-type':'text/event-stream'}});
 }});t.after(()=>bridge.close());
 const response=await fetch(bridge.url+'/responses',{method:'POST',headers:{authorization:'Bearer '+bridge.token,'content-type':'application/json','thread-id':'bridge-session','session-id':'transport-session'},body:JSON.stringify({model:context.model,input:'Local billing fixture only.'})});const body=response.text();
 await until(()=>!!stream);const send=(value:Json)=>stream!.enqueue(Buffer.from('data: '+JSON.stringify(value)+'\n\n'));
 const usage={promptTokenCount:100000,cachedContentTokenCount:25000,candidatesTokenCount:200,thoughtsTokenCount:300};send({usageMetadata:usage});send({usageMetadata:usage});
 await until(()=>billing.snapshot().active[0]?.tokens?.input===100000);closeTo(billing.snapshot().all.cost,.1575);assert.equal(billing.snapshot().all.requests,2);assert.equal(billing.snapshot().session!.id,'bridge-session');
 send({candidates:[{content:{parts:[{text:'Billing fixture complete.'}]},finishReason:'STOP'}],usageMetadata:usage});stream!.close();assert((await body).includes('response.completed'));
 await until(()=>billing.snapshot().active.length===0);closeTo(billing.snapshot().all.cost,.1575);assert.equal(billing.snapshot().recent.filter(record=>record.coverage==='not-billed').length,1);assert.equal(calls,2);
});

test('cancelling a Vertex stream preserves the reported partial cost without replay',{timeout:10000},async t=>{
 const {billing,root}=fixture(t),controller=new AbortController();let calls=0;
 const task=runAdapter({id:'vertex',label:'Vertex',type:'vertex',project:'fixture-project',models:['gemini-4-carbon']},'gemini-4-carbon',{model:context.model,input:'Local cancellation fixture.'},()=>{},controller.signal,{signatures:new SignatureStore(path.join(root,'signatures')),vertexAuth:{getToken:async()=> 'token'}as any,onVertexAttempt:()=>billing.begin(context),fetcher:async(_url:any,options:any)=>{
  calls++;return new Response(new ReadableStream({start(stream){stream.enqueue(Buffer.from('data: '+JSON.stringify({usageMetadata:{promptTokenCount:200,thoughtsTokenCount:40000}})+'\n\n'));options.signal.addEventListener('abort',()=>stream.error(options.signal.reason),{once:true});}}),{headers:{'content-type':'text/event-stream'}});
 }});
 await until(()=>billing.snapshot().latest?.tokens?.output===40000);controller.abort();await task;const snapshot=billing.snapshot();assert.equal(snapshot.latest!.status,'interrupted');assert.equal(snapshot.latest!.coverage,'partial');closeTo(snapshot.latest!.cost,.4004);assert.equal(calls,1);assert.equal(snapshot.active.length,0);
});
