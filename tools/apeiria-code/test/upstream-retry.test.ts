import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {runAdapter} from '../src/adapters.ts';
import {SignatureStore} from '../src/conversion.ts';
import {readUpstreamFailure,withUpstreamRetries,UpstreamFailure} from '../src/upstream-retry.ts';
import type {RetryNotice} from '../src/upstream-retry.ts';
import type {Json,Provider} from '../src/config.ts';

const stream=(events:Json[])=>new Response(events.map(event=>'data: '+JSON.stringify(event)+'\n\n').join(''),{headers:{'content-type':'text/event-stream'}});
const success=(type:string)=>type==='responses'?stream([{type:'response.created',response:{id:'successful',model:'upstream',output:[]}},{type:'response.output_text.delta',delta:'OK'},{type:'response.completed',response:{id:'successful',status:'completed',output:[]}}]):stream([{choices:[{delta:{content:'OK'},finish_reason:'stop'}]}]);
async function fixture(type:'responses'|'chat-completions',fetcher:any,options:any={}){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-upstream-retry-')),events:Json[]=[],delays:number[]=[],notices:RetryNotice[]=[],bodies:string[]=[];
  const provider:Provider={id:'fixture',label:'Fixture',type,models:['upstream'],baseUrl:'https://fixture.invalid/v1'};
  try{await runAdapter(provider,'upstream',{model:'thirdparty/fixture/upstream',input:'hello'},event=>events.push(event),options.signal||new AbortController().signal,{signatures:new SignatureStore(root),random:()=>0,sleep:async(ms:number,signal:AbortSignal)=>{signal.throwIfAborted();delays.push(ms);},onRetry:notice=>notices.push(notice),...options,fetcher:async(url:any,opts:any)=>{bodies.push(opts.body);return fetcher(url,opts);}});return {events,delays,notices,bodies};}
  finally{fs.rmSync(root,{recursive:true,force:true});}
}

for(const type of ['responses','chat-completions'] as const){
  test(type+' retries HTTP capacity failures and honors server cooldown with one response',async()=>{
    let calls=0;
    const result=await fixture(type,async()=>++calls===1?new Response('{"error":{"code":"rate_limit_exceeded"}}',{status:429,headers:{'retry-after':'3'}}):calls===2?new Response('{}',{status:503}):success(type));
    assert.equal(calls,3);assert.deepEqual(result.delays,[3000,2000]);assert.equal(new Set(result.bodies).size,1);assert.equal(result.events.at(-1)!.type,'response.completed');assert.equal(result.events.filter(event=>event.type==='response.created').length,1);assert.equal(result.notices.length,2);
  });
  test(type+' retries pre-content SSE overload errors without leaking abandoned response IDs',async()=>{
    let calls=0;const failure={error:{code:'overloaded_error',message:'busy'}};
    const result=await fixture(type,async()=>++calls===1?stream(type==='responses'?[{type:'response.created',response:{id:'abandoned',output:[]}},{type:'response.failed',response:failure}]:[failure]):success(type));
    assert.equal(calls,2);assert.equal(result.events.at(-1)!.type,'response.completed');assert(!JSON.stringify(result.events).includes('abandoned'));
  });
  test(type+' preserves partial text, reasoning and tools without automatic replay',async()=>{
    for(const kind of ['text','reasoning','tool']){
      let calls=0;
      const content=type==='responses'?kind==='tool'?{type:'response.output_item.added',item:{type:'function_call',name:'read'}}:{type:kind==='text'?'response.output_text.delta':'response.reasoning_summary_text.delta',delta:'partial'}:{choices:[{delta:kind==='text'?{content:'partial'}:kind==='reasoning'?{reasoning_content:'partial'}:{tool_calls:[{index:0,function:{name:'read',arguments:'{}'}}]}}]};
      const result=await fixture(type,async()=>{calls++;return stream([content,type==='responses'?{type:'response.failed',response:{error:{code:'rate_limit_exceeded'}}}:{error:{code:'rate_limit_exceeded'}}]);});
      assert.equal(calls,1,kind);assert.equal(result.events.at(-1)!.type,'response.failed');assert.equal(result.delays.length,0);
    }
  });
  test(type+' never retries authentication, invalid input or exhausted paid quota',async()=>{
    for(const [status,code] of [[400,'invalid_request_error'],[401,'invalid_api_key'],[403,'permission_denied'],[429,'insufficient_quota']] as const){
      let calls=0;const result=await fixture(type,async()=>{calls++;return new Response(JSON.stringify({error:{code,message:'fixture rejection'}}),{status});});
      assert.equal(calls,1);assert.equal(result.events.at(-1)!.response.error.code,code);assert.equal(result.delays.length,0);
    }
  });
  test(type+' persistent 429 is bounded and stopping during cooldown prevents another request',async()=>{
    let calls=0;const fail=async()=>{calls++;return new Response('{}',{status:429});};
    const exhausted=await fixture(type,fail,{maxRetries:2});assert.equal(calls,3);assert.match(exhausted.events.at(-1)!.response.error.message,/3/);
    calls=0;const controller=new AbortController();const canceled=await fixture(type,fail,{signal:controller.signal,sleep:async()=>{controller.abort();}});
    assert.equal(calls,1);assert(!canceled.events.some(event=>['response.failed','response.completed'].includes(event.type)));
  });
}
test('HTTP date cooldowns, bounded error bodies and transient transport failures',async()=>{
  const failure=await readUpstreamFailure(new Response('{}',{status:429,headers:{'retry-after':new Date(Date.now()+10000).toUTCString()}}));assert(failure.retryAfterMs>=8000&&failure.retryAfterMs<=10000);
  const big=await readUpstreamFailure(new Response('x'.repeat(70000),{status:503}));assert.equal(big.status,503);assert(big.message.length<1000);
  let calls=0;await withUpstreamRetries(async()=>{if(++calls===1)throw Object.assign(Error('connection reset'),{code:'ECONNRESET'});},new AbortController().signal,{sleep:async()=>{}});assert.equal(calls,2);
  const controller=new AbortController();const pending=withUpstreamRetries(async()=>{throw new UpstreamFailure(429,'overloaded','busy');},controller.signal);controller.abort(Error('stopped'));await assert.rejects(pending,/stopped/);
});
