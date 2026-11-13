import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {Engine} from '../src/engine.ts';
import {ProviderStore} from '../src/providers.ts';
import {createBridge} from '../src/bridge.ts';
import {applyNativeModelBaseline} from '../src/native-models.ts';
import type {Json} from '../src/types.ts';

const cli=path.resolve('engine/windows-x86_64/codex.exe');
test('real core SSE idle clock stays alive during silent Vertex thinking',{skip:process.platform!=='win32'||!fs.existsSync(cli),timeout:30000},async t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-stream-idle-')),home=path.join(root,'home'),workspace=path.join(root,'workspace'),data=path.join(root,'data');fs.mkdirSync(home);fs.mkdirSync(workspace);
  const store=new ProviderStore(data,{get:async()=>undefined,store:async()=>{},delete:async()=>{}}),settings={version:1,providers:[{id:'vertex',label:'Vertex fixture',type:'vertex',project:'fixture-project',models:['gemini-4-argon']}]};fs.mkdirSync(data);fs.writeFileSync(path.join(data,'providers.json'),JSON.stringify(settings));
  let heartbeatMs=5000,calls=0;const timings:Json[]=[],events:Json[]=[];
  const bridge=await createBridge({root:data,store,get heartbeatMs(){return heartbeatMs;},onTiming:timing=>timings.push(timing),vertexAuth:{getToken:async()=> 'local-token',invalidate(){}}as any,fetcher:async(_url:any,options:any)=>{
    calls++;assert.equal(JSON.parse(options.body).generationConfig.thinkingConfig.thinkingLevel,'HIGH');return new Response(new ReadableStream({start(controller){const timer=setTimeout(()=>{controller.enqueue(Buffer.from('data: '+JSON.stringify({candidates:[{content:{parts:[{text:'Thinking finished.'}]},finishReason:'STOP'}]})+'\n\n'));controller.close();},900);options.signal.addEventListener('abort',()=>{clearTimeout(timer);try{controller.error(options.signal.reason);}catch{}},{once:true});}}),{headers:{'content-type':'text/event-stream'}});
  }});
  const baseline=JSON.parse(fs.readFileSync('engine/native-model-baseline.json','utf8')),catalog=applyNativeModelBaseline(store.catalog(),baseline);
  const engine=new Engine({cliPath:cli,manifestPath:path.resolve('engine/manifest.json'),home,workspace,bridgeUrl:bridge.url,backendUrl:bridge.backendUrl,token:bridge.token,catalog,onEvent(method,params){events.push({method,params});},onRequest(id){engine.respond(id,{decision:'decline'});}});
  t.after(async()=>{await engine.dispose();await bridge.close();assert.equal(path.dirname(root),path.resolve(os.tmpdir()));fs.rmSync(root,{recursive:true,force:true});});
  await engine.start();
  const run=async()=>{
    const count=events.filter(event=>event.method==='turn/completed').length;
    const thread=await engine.rpc('thread/start',{model:catalog.models[0].slug,modelProvider:'apeiria',cwd:workspace,historyMode:'paginated',approvalPolicy:'never',sandbox:'read-only',config:{'model_providers.apeiria.stream_idle_timeout_ms':250}});
    await engine.rpc('turn/start',{threadId:thread.thread.id,effort:'high',input:[{type:'text',text:'A delayed local fixture reply.'}]});
    const deadline=Date.now()+10000;while(events.filter(event=>event.method==='turn/completed').length===count&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,20));
    const result=events.filter(event=>event.method==='turn/completed').at(-1);assert(result);return result.params.turn;
  };
  const control=await run();assert.equal(control.status,'failed','negative control must reproduce idle timeout with heartbeats disabled');assert.match(JSON.stringify(control),/idle timeout/i);
  heartbeatMs=50;const success=await run();assert.equal(success.status,'completed',JSON.stringify(success));assert.equal(calls,2,'no model generation may be replayed');assert(timings.some(timing=>timing.phase==='upstream-start'));assert(timings.some(timing=>timing.phase==='first-output'));
});
