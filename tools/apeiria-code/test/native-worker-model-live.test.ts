import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {Engine} from '../src/engine.ts';
import {ProviderStore} from '../src/providers.ts';
import {createBridge} from '../src/bridge.ts';
import {applyNativeModelBaseline} from '../src/native-models.ts';
import {ResponseEmitter} from '../src/conversion.ts';
import type {Json} from '../src/types.ts';

const packageRoot=fileURLToPath(new URL('..',import.meta.url));
const cli=path.join(packageRoot,'engine/windows-x86_64/codex.exe');
const baselinePath=path.join(packageRoot,'engine/native-model-baseline.json');

for(const forkTurns of ['none','all'] as const)test(`native agents defaults route one worker to its own Vertex model and return its tool result (${forkTurns} history)`,{
  skip:process.platform!=='win32'||!fs.existsSync(cli)||!fs.existsSync(baselinePath),timeout:90000,
},async t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-worker-model-'));
  const workspace=path.join(root,'workspace'),home=path.join(root,'engine-home'),data=path.join(root,'data');
  for(const directory of [workspace,home,data])fs.mkdirSync(directory);
  const events:Json[]=[],errors:string[]=[],secrets=new Map<string,string>();
  const parentModel='thirdparty/mentor/smart-fixture',workerModel='thirdparty/worker/gemini-4-hydrogen';
  const evidence='LOCAL_WORKER_COMPLETED_81b7';
  let engine!:Engine,bridge!:Awaited<ReturnType<typeof createBridge>>,parentRound=0,workerRequests=0,approvals=0;
  const server=http.createServer(async(request,response)=>{
    try{
      let raw='';for await(const chunk of request)raw+=chunk;
      const body=JSON.parse(raw||'{}');
      if(request.url==='/vertex'){
        workerRequests++;
        assert.equal(request.headers.authorization,'Bearer worker-local-token');
        assert.equal(body.generationConfig.thinkingConfig.thinkingLevel,'HIGH');
        assert(body.contents.some((item:Json)=>JSON.stringify(item).includes('LOCAL_WORKER_TASK')));
        response.writeHead(200,{'content-type':'text/event-stream'});
        const exec=body.tools[0].functionDeclarations.find((tool:Json)=>tool.description?.startsWith('exec\nRun JavaScript code to orchestrate/compose tool calls'));
        assert(exec,'The worker must retain native code tools.');
        if(workerRequests>1)assert(JSON.stringify(body.contents).includes('LOCAL_WORKER_TOOL_OK'),'The work model must receive the actual tool result.');
        const part=workerRequests===1?{functionCall:{name:exec.name,args:{input:`const result=await tools.exec_command(${JSON.stringify({cmd:'Write-Output LOCAL_WORKER_TOOL_OK',workdir:workspace,sandbox_permissions:'require_escalated',justification:'Local worker tool verification.',max_output_tokens:500})});text(result.output);`}},thoughtSignature:'worker-tool-signature'}:{text:evidence};
        response.end('data: '+JSON.stringify({candidates:[{content:{parts:[part]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:10,candidatesTokenCount:5,totalTokenCount:15}})+'\n\n');return;
      }
      assert.equal(request.url,'/v1/responses');assert.equal(body.model,'smart-fixture');
      assert.equal(request.headers.authorization,'Bearer mentor-local-token');
      const collaboration=body.tools.find((tool:Json)=>tool.type==='namespace'&&tool.name==='collaboration')?.tools||[];
      const tool=(name:string,args:Json)=>emitter.tool({name,namespace:'collaboration',wireName:name,custom:false,parameters:collaboration.find((entry:Json)=>entry.name===name)!.parameters},args);
      response.writeHead(200,{'content-type':'text/event-stream'});
      const emitter=new ResponseEmitter(body.model,event=>response.write('data: '+JSON.stringify(event)+'\n\n'));emitter.start();
      if(parentRound++===0){
        // No model or effort override: the private config must supply both.
        tool('spawn_agent',{task_name:'worker',message:'LOCAL_WORKER_TASK: Return the fixture evidence.',fork_turns:forkTurns});
      }else if(JSON.stringify(body.input).includes(evidence))emitter.text('Main model verified '+evidence);
      else tool('wait_agent',{timeout_ms:10000});
      assert(parentRound<=5,'The main model must receive the worker answer.');
      emitter.finish({input_tokens:10,output_tokens:5,total_tokens:15});response.end();
    }catch(error){errors.push(String(error));if(!response.headersSent)response.writeHead(500);response.end('{}');}
  });
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin=`http://127.0.0.1:${(server.address()as{port:number}).port}`;
  const store=new ProviderStore(data,{get:async key=>secrets.get(key),store:async(key,value)=>{secrets.set(key,value);},delete:async key=>{secrets.delete(key);}});
  await store.save({id:'mentor',label:'Local main',type:'responses',models:['smart-fixture'],baseUrl:origin+'/v1',apiKey:'mentor-local-token'});
  const settings=store.read();settings.providers.push({id:'worker',label:'Local worker',type:'vertex',models:['gemini-4-hydrogen'],project:'fixture-project',location:'global'});
  fs.writeFileSync(path.join(data,'providers.json'),JSON.stringify(settings));
  fs.writeFileSync(path.join(home,'config.toml'),`[agents]\nenabled = true\nmax_concurrent_threads_per_session = 1\nmax_depth = 1\ndefault_subagent_model = "${workerModel}"\ndefault_subagent_reasoning_effort = "high"\n`);
  const catalog=applyNativeModelBaseline(store.catalog(),JSON.parse(fs.readFileSync(baselinePath,'utf8')));
  bridge=await createBridge({root:data,store,vertexAuth:{getToken:async()=> 'worker-local-token',invalidate(){}}as any,fetcher:async(url:any,options:any)=>{
    const target=String(url);
    if(target.startsWith(origin+'/'))return fetch(target,options);
    if(/^https:\/\/(?:[a-z0-9-]+-)?aiplatform\.googleapis\.com\//.test(target)){
      assert(target.includes('/models/gemini-4-hydrogen:'));return fetch(origin+'/vertex',options);
    }
    throw Error('External requests are forbidden in this fixture.');
  }});
  engine=new Engine({cliPath:cli,manifestPath:path.join(packageRoot,'engine/manifest.json'),home,workspace,bridgeUrl:bridge.url,backendUrl:bridge.backendUrl,token:bridge.token,catalog,onEvent(method,params){events.push({method,params});},onRequest(id,method){assert.equal(method,'item/commandExecution/requestApproval');approvals++;engine.respond(id,{decision:'accept'});}});
  t.after(async()=>{await engine?.dispose();await bridge?.close();server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()));assert(path.dirname(root)===os.tmpdir()&&path.basename(root).startsWith('apeiria-worker-model-'));fs.rmSync(root,{recursive:true,force:true});});
  const parent=await engine.rpc('thread/start',{model:parentModel,modelProvider:'apeiria',cwd:workspace,historyMode:'paginated',config:{model_catalog_json:engine.catalogPath}});
  await engine.rpc('turn/start',{threadId:parent.thread.id,model:parentModel,effort:'medium',input:[{type:'text',text:'Delegate this local fixture to one worker, wait for it, then verify its answer.'}]});
  for(let count=0;count<2500&&!events.some(event=>event.method==='turn/completed'&&event.params.threadId===parent.thread.id);count++)await new Promise(resolve=>setTimeout(resolve,10));
  assert.deepEqual(errors,[]);
  const complete=events.find(event=>event.method==='turn/completed'&&event.params.threadId===parent.thread.id);
  assert.equal(complete?.params.turn.status,'completed',JSON.stringify(events.slice(-4)));
  assert.equal(workerRequests,2);assert.equal(approvals,1);assert(parentRound>=2&&parentRound<=5);
  assert(events.some(event=>event.method==='item/agentMessage/delta'&&event.params.delta?.includes('Main model verified')));
  t.diagnostic(JSON.stringify({parentModel,workerModel,workerRequests,defaultEffort:'high',forkTurns,separateProtocols:true,workerToolExecuted:true,approvals,paidRequests:0}));
});
