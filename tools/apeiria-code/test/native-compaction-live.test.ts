import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Engine} from '../src/engine.ts';
import {ProviderStore} from '../src/providers.ts';
import {createBridge} from '../src/bridge.ts';
import {applyNativeModelBaseline} from '../src/native-models.ts';
import {VertexBilling} from '../src/vertex-billing.ts';
import type {Json} from '../src/config.ts';

const packageRoot=fileURLToPath(new URL('..',import.meta.url)),cli=path.join(packageRoot,'engine','windows-x86_64','codex.exe');
const sse=(value:Json)=>new Response('data: '+JSON.stringify(value)+'\n\n',{headers:{'content-type':'text/event-stream'}});

test('native Carbon upgrades an existing 128K thread, retains 150K context and recovers compaction across restart',{skip:process.platform!=='win32'||!fs.existsSync(cli),timeout:60000},async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-carbon-context-')),workspace=path.join(root,'workspace'),home=path.join(root,'home'),data=path.join(root,'data');fs.mkdirSync(workspace);fs.mkdirSync(home);fs.mkdirSync(data);
 fs.writeFileSync(path.join(data,'providers.json'),JSON.stringify({version:1,providers:[{id:'vertex',label:'Vertex fixture',type:'vertex',project:'fixture-project',models:['gemini-4-carbon']}]}));
 const billing=new VertexBilling(data),store=new ProviderStore(data,{get:async()=>undefined,store:async()=>{},delete:async()=>{}}),baseline=JSON.parse(fs.readFileSync(path.join(packageRoot,'engine','native-model-baseline.json'),'utf8')),catalog=applyNativeModelBaseline(store.catalog(),baseline),events:Json[]=[],requests:Json[]=[],fixtureErrors:string[]=[];
 assert.equal(catalog.models[0].context_window,1048576);assert.equal(catalog.models[0].auto_compact_token_limit,891289);
 let bridge!:Awaited<ReturnType<typeof createBridge>>,engine!:Engine,compacting=false,rejectSummary=false,toolSent=false,promptTokens=20000;
 const connect=async(currentCatalog=catalog)=>{
  bridge=await createBridge({root:data,store,billing,vertexAuth:{getToken:async()=> 'local-token',invalidate(){}}as any,fetcher:async(_url:any,options:any)=>{
   const request=JSON.parse(options.body);requests.push(request);
   try{
    if(compacting){
     assert.equal(request.tools,undefined);assert.equal(request.toolConfig.functionCallingConfig.mode,'NONE');
     assert(!request.contents.some((content:Json)=>content.parts.some((part:Json)=>part.functionCall||part.functionResponse)));
     assert(JSON.stringify(request.contents).includes('carbon-evidence-9a63'));
     if(rejectSummary)return sse({candidates:[{content:{parts:[{functionCall:{name:'undeclared_compaction_tool',args:{}}}]},finishReason:'STOP'}]});
     return sse({candidates:[{content:{parts:[{text:'Task: preserve carbon-evidence-9a63 and continue the existing work.'}]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:150000,candidatesTokenCount:20,totalTokenCount:150020}});
    }
    assert.equal(request.generationConfig.thinkingConfig.thinkingLevel,'HIGH');
    if(!toolSent){
     const exec=request.tools?.[0]?.functionDeclarations.find((tool:Json)=>tool.description?.startsWith('exec\nRun JavaScript code to orchestrate/compose tool calls'));assert(exec);toolSent=true;
     return sse({candidates:[{content:{parts:[{functionCall:{name:exec.name,args:{input:'text("carbon-evidence-9a63")'}},thoughtSignature:'carbon-fixture-signed-tool'}]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:promptTokens,candidatesTokenCount:10,totalTokenCount:promptTokens+10}});
    }
    return sse({candidates:[{content:{parts:[{text:'Carbon retains the task and evidence.'}]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:promptTokens,candidatesTokenCount:10,totalTokenCount:promptTokens+10}});
   }catch(error){fixtureErrors.push(String(error));return new Response('{"error":{"code":400,"status":"INVALID_ARGUMENT","message":"Local fixture assertion failed"}}',{status:400});}
  }});
  engine=new Engine({cliPath:cli,manifestPath:path.join(packageRoot,'engine','manifest.json'),home,workspace,bridgeUrl:bridge.url,backendUrl:bridge.backendUrl,token:bridge.token,catalog:currentCatalog,onEvent(method,params){events.push({method,params});},onRequest(id){engine.respond(id,{decision:'decline'});}});await engine.start();
 };
 const waitForTurns=async(count:number,status='completed')=>{const limit=Date.now()+15000;while(events.filter(event=>event.method==='turn/completed').length<count&&Date.now()<limit)await new Promise(resolve=>setTimeout(resolve,20));assert.deepEqual(fixtureErrors,[]);assert.equal(events.filter(event=>event.method==='turn/completed').length,count,JSON.stringify(events.slice(-5)));assert.equal(events.filter(event=>event.method==='turn/completed').at(-1)!.params.turn.status,status,JSON.stringify(events.slice(-5)));};
 t.after(async()=>{await engine?.dispose();await bridge?.close();billing.dispose();assert(path.resolve(root).startsWith(path.join(path.resolve(os.tmpdir()),'apeiria-carbon-context-')));fs.rmSync(root,{recursive:true,force:true});});
 const legacy=structuredClone(catalog);Object.assign(legacy.models[0],{context_window:128000,max_context_window:128000,auto_compact_token_limit:108800});
 await connect(legacy);const started=await engine.rpc('thread/start',{model:catalog.models[0].slug,modelProvider:'apeiria',cwd:workspace,historyMode:'paginated',approvalPolicy:'never',sandbox:'read-only',config:{model_catalog_json:engine.catalogPath}}),threadId=started.thread.id;
 await engine.rpc('turn/start',{threadId,effort:'high',input:[{type:'text',text:'Start the carbon-evidence-9a63 task under the old catalog.'}]});await waitForTurns(1);
 assert(events.some(event=>event.method==='thread/tokenUsage/updated'&&event.params.tokenUsage?.modelContextWindow===121600));
 await engine.dispose();await bridge.close();await connect();promptTokens=150000;await engine.rpc('thread/resume',{threadId,model:catalog.models[0].slug,modelProvider:'apeiria',cwd:workspace,excludeTurns:true});
 for(let index=2;index<=3;index++){await engine.rpc('turn/start',{threadId,effort:'high',input:[{type:'text',text:'Keep the carbon-evidence-9a63 task.'}]});await waitForTurns(index);}
 assert.equal(requests.length,4,'150K inputs must not trigger premature automatic compaction.');
 assert(!events.some(event=>event.params.item?.type==='contextCompaction'));
 assert(events.some(event=>event.method==='thread/tokenUsage/updated'&&event.params.tokenUsage?.modelContextWindow===996147),'Native context must reflect the effective 1M window.');
 const original=await engine.rpc('thread/turns/list',{threadId,sortDirection:'asc',itemsView:'full'});
 compacting=true;rejectSummary=true;await engine.rpc('thread/compact/start',{threadId});await waitForTurns(4,'failed');compacting=false;rejectSummary=false;
 const afterFailure=await engine.rpc('thread/turns/list',{threadId,sortDirection:'asc',itemsView:'full'});for(const turn of original.data)assert(afterFailure.data.some((restored:Json)=>restored.id===turn.id));
 await engine.rpc('turn/start',{threadId,effort:'high',input:[{type:'text',text:'Continue the preserved task after the failed summary.'}]});await waitForTurns(5);
 assert(requests.at(-1)!.contents.some((content:Json)=>content.parts.some((part:Json)=>part.functionResponse)),'A failed summary must leave the original tool exchange available.');
 compacting=true;await engine.rpc('thread/compact/start',{threadId});await waitForTurns(6);compacting=false;
 assert(events.some(event=>event.method==='item/completed'&&event.params.item?.type==='contextCompaction'));assert.equal(requests.length,7);
 const before=await engine.rpc('thread/turns/list',{threadId,sortDirection:'asc',itemsView:'full'});await engine.dispose();await bridge.close();await connect();await engine.rpc('thread/resume',{threadId,model:catalog.models[0].slug,modelProvider:'apeiria',cwd:workspace,excludeTurns:true});
 const restored=await engine.rpc('thread/turns/list',{threadId,sortDirection:'asc',itemsView:'full'});assert.equal(restored.data.length,before.data.length);
 await engine.rpc('turn/start',{threadId,effort:'high',input:[{type:'text',text:'Continue after compaction and restart.'}]});await waitForTurns(7);assert.equal(requests.length,8);assert(JSON.stringify(requests.at(-1)!.contents).includes('carbon-evidence-9a63'));
 assert.equal(billing.snapshot().all.requests,8);assert.equal(billing.snapshot().session?.id,threadId,'The real app-server must identify the billing conversation.');assert.equal(billing.snapshot().session!.totals.requests,8);
 t.diagnostic(JSON.stringify({contextWindow:catalog.models[0].context_window,compactThreshold:catalog.models[0].auto_compact_token_limit,effectiveContextWindow:996147,upstreamRequests:requests.length,restoredTurns:restored.data.length}));
});
