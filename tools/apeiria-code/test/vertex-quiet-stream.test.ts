import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {setImmediate as tick} from 'node:timers/promises';
import {runAdapter} from '../src/adapters.ts';
import {SignatureStore} from '../src/conversion.ts';
import {VertexTimeout,networkFailure} from '../src/vertex-errors.ts';
import type {Json} from '../src/config.ts';

test('Kilo-style Vertex stream survives seven silent minutes after thinking; explicit old 120s limit reproduces the failure',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-vertex-quiet-'));t.after(()=>{assert(path.resolve(root).startsWith(path.join(path.resolve(os.tmpdir()),'apeiria-vertex-quiet-')));fs.rmSync(root,{recursive:true,force:true});});
 for(const idleTimeoutMs of [120000,undefined]){
  const events:Json[]=[],diagnostics:Json[]=[];let count=0,upstream:AbortSignal|undefined,stream:ReadableStreamDefaultController<Uint8Array>|undefined;
  const task=runAdapter({id:'quiet',label:'Local fixture',type:'vertex',project:'fixture-project',models:['gemini-4-carbon']},'gemini-4-carbon',{model:'thirdparty/quiet/gemini-4-carbon',input:'Local quiet-thinking fixture.',reasoning:{effort:'high'}},event=>events.push(event),new AbortController().signal,{
   signatures:new SignatureStore(path.join(root,String(idleTimeoutMs))),vertexAuth:{getToken:async()=> 'local-token'}as any,idleTimeoutMs,onDiagnostic:value=>diagnostics.push(value),fetcher:async(_url:any,options:any)=>{
    count++;upstream=options.signal;const thinking=JSON.parse(options.body).generationConfig.thinkingConfig;assert.equal(thinking.thinkingLevel,'HIGH');assert.equal(thinking.includeThoughts,true);
    return new Response(new ReadableStream<Uint8Array>({start(controller){stream=controller;controller.enqueue(Buffer.from('data: '+JSON.stringify({candidates:[{content:{parts:[{thought:true,text:'Thinking locally.'}]}}]})+'\n\n'));options.signal.addEventListener('abort',()=>{try{controller.error(options.signal.reason);}catch{}},{once:true});}}),{headers:{'content-type':'text/event-stream'}});
   },
  });
  for(let i=0;i<20&&!events.some(event=>event.type==='response.reasoning_summary_text.delta');i++)await tick();
  assert(events.some(event=>event.type==='response.reasoning_summary_text.delta'));t.mock.timers.tick(7*60000);await tick();
  if(idleTimeoutMs){await task;assert.equal(events.at(-1)!.type,'response.failed');assert.match(events.at(-1)!.response.error.message,/LOCAL_TIMEOUT/);assert.equal(diagnostics[0].accepted,true);assert.equal(diagnostics[0].retryInMs,null);}
  else {assert.equal(upstream!.aborted,false);assert(!events.some(event=>event.type==='response.failed'));stream!.enqueue(Buffer.from('data: '+JSON.stringify({candidates:[{content:{parts:[{text:'Completed after silent thinking.'}]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:50,candidatesTokenCount:5,thoughtsTokenCount:10,totalTokenCount:65}})+'\n\n'));stream!.close();await task;assert.equal(events.at(-1)!.type,'response.completed');}
  assert.equal(count,1,'An accepted generation must never be silently replayed.');
 }
});

test('connection diagnostics identify local deadlines and transport closures without exposing request contents',()=>{
 const local=networkFailure(new VertexTimeout('stream-idle',120000))!;assert.equal(local.googleStatus,'LOCAL_TIMEOUT');assert.match(local.detail,/120/);assert(!local.display(1).includes('HTTP 503'));
 const remote=networkFailure(new TypeError('fetch failed',{cause:{code:'UND_ERR_SOCKET',token:'secret-not-for-errors'}}))!;assert.equal(remote.googleStatus,'NETWORK_ERROR');assert.match(remote.detail,/UND_ERR_SOCKET/);assert(!remote.display(1).includes('secret-not-for-errors'));
});
