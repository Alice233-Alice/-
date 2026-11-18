import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import readline from 'node:readline';
import {AgentSettingsStore,defaultAgentSettings,applyAgentModelDefaults,agentConfigOverrides} from '../src/agent-settings.ts';
import {buildNativeInvocation,modelListResult} from '../src/native-runtime.ts';
import {modelInfos} from '../src/config.ts';
import type {ModelView} from '../src/types.ts';

const models:ModelView[]=[{id:'thirdparty/main/smart',label:'Main',providerId:'main',efforts:['medium','high'],imageInput:true},{id:'thirdparty/work/fast',label:'Worker',providerId:'work',efforts:['low','high'],imageInput:true}];
function fixture(t:any,autoCleanup=true){const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-agent-settings-'));const cleanup=()=>{assert.equal(path.dirname(root),path.resolve(os.tmpdir()));assert(path.basename(root).startsWith('apeiria-agent-settings-'));fs.rmSync(root,{recursive:true,force:true,maxRetries:5,retryDelay:100});};if(autoCleanup)t.after(cleanup);return {root,store:new AgentSettingsStore(root),cleanup};}

test('agent settings persist only in independent storage and never rewrite native TOML or credentials',t=>{
  const {root,store}=fixture(t),config=path.join(root,'engine-home','config.toml');fs.mkdirSync(path.dirname(config));const original='# preserve MCP, permissions and comments\n[mcp_servers.fixture]\ncommand = "node"\n';fs.writeFileSync(config,original);
  assert.equal(store.read(),undefined);assert.equal(store.view(models).saved,false);assert.deepEqual(agentConfigOverrides(),{});
  const value={...defaultAgentSettings(),mainModel:models[0].id,mainEffort:'high',workerModel:models[1].id,workerEffort:'low'};
  assert.deepEqual(store.save(value,models),value);assert.deepEqual(new AgentSettingsStore(root).read(),value);assert.equal(fs.readFileSync(config,'utf8'),original);assert(!fs.existsSync(path.join(root,'auth.json')));
  store.save({...value,maxWorkers:2},models);assert.deepEqual(JSON.parse(fs.readFileSync(store.file+'.bak','utf8')),value);assert.equal(store.view(models).value.maxWorkers,2);
});

test('invalid, disabled or unsupported model preferences fail before changing the saved configuration',t=>{
  const {store}=fixture(t),value={...defaultAgentSettings(),mainModel:models[0].id,workerModel:models[1].id};store.save(value,models);const original=fs.readFileSync(store.file,'utf8');
  for(const patch of [{maxWorkers:0},{maxWorkers:9},{maxDepth:4},{mainEffort:'ultra'},{workerModel:'thirdparty/missing/model'},{workerEffort:'medium'},{mainModel:'official-model'},{mainModel:'',mainEffort:'high'}]){assert.throws(()=>store.save({...value,...patch},models));assert.equal(fs.readFileSync(store.file,'utf8'),original);}
  assert(store.view(models.slice(0,1)).warning);fs.writeFileSync(store.file,'{broken');assert(store.view(models).warning);assert.throws(()=>store.save(value,models));assert.equal(fs.readFileSync(store.file,'utf8'),'{broken');
});

test('saved main model and effort become native defaults while worker settings use native agents keys',async t=>{
  const {root}=fixture(t),settings={...defaultAgentSettings(),mainModel:models[1].id,mainEffort:'high',workerModel:models[0].id,workerEffort:'medium'};
  const original={models:models.map(model=>({slug:model.id,default_reasoning_level:'low',supported_reasoning_levels:model.efforts.map(effort=>({effort}))}))};
  const catalog=applyAgentModelDefaults(original,settings);assert.equal(original.models[0].slug,models[0].id);assert.equal(original.models[1].default_reasoning_level,'low');assert.equal(catalog.models[0].slug,settings.mainModel);
  const list=modelListResult({data:[]},{},catalog);assert.equal(list.data[0].isDefault,true);assert.equal(list.data[0].defaultReasoningEffort,'high');assert.equal(list.data[1].isDefault,false);
  const home=path.join(root,'engine-home'),catalogPath=path.join(home,'models.json');fs.mkdirSync(home);fs.writeFileSync(catalogPath,JSON.stringify(catalog));
  const invocation=await buildNativeInvocation({version:1,root,home,cliPath:path.join(root,'codex.exe'),manifestPath:path.join(root,'manifest.json'),catalogPath,defaultModel:catalog.models[0].slug,agentSettings:settings,bridgeUrl:'http://127.0.0.1:1',backendUrl:'http://127.0.0.1:1',token:'local-only',nativeVersion:'26.1021.22027'},['app-server']);
  for(const value of ['agents.enabled=true','agents.max_concurrent_threads_per_session=1','agents.max_depth=1',`agents.default_subagent_model="${settings.workerModel}"`,'agents.default_subagent_reasoning_effort="medium"',`model="${settings.mainModel}"`,'model_reasoning_effort="high"'])assert(invocation.args.includes(value),value);
  assert.equal(agentConfigOverrides({...defaultAgentSettings(),enabled:false})['agents.enabled'],false);assert(!JSON.stringify(agentConfigOverrides(defaultAgentSettings())).includes('default_subagent_model'));
});

test('the bundled native core reads saved UI choices as real model and agents configuration without generating',{
  skip:process.platform!=='win32'||!fs.existsSync('engine/windows-x86_64/codex.exe'),timeout:20000,
},async t=>{
  const {root,cleanup}=fixture(t,false),home=path.join(root,'engine-home');fs.mkdirSync(home);const catalogPath=path.join(home,'models.json');
  const settings={...defaultAgentSettings(),mainModel:models[0].id,mainEffort:'high',workerModel:models[1].id,workerEffort:'low'};
  fs.writeFileSync(catalogPath,JSON.stringify({models:modelInfos({version:1,providers:[{id:'main',label:'Main',type:'responses',baseUrl:'http://127.0.0.1:1',models:['smart'],reasoning:{smart:'low-medium-high'}},{id:'work',label:'Worker',type:'responses',baseUrl:'http://127.0.0.1:1',models:['fast'],reasoning:{fast:'low-medium-high'}}]})}));
  const cli=path.resolve('engine/windows-x86_64/codex.exe'),invocation=await buildNativeInvocation({version:1,root,home,cliPath:cli,manifestPath:path.resolve('engine/manifest.json'),catalogPath,defaultModel:settings.mainModel,agentSettings:settings,bridgeUrl:'http://127.0.0.1:1',backendUrl:'http://127.0.0.1:1',token:'local-fixture-token',nativeVersion:'26.1021.22027'},['app-server']);
  const child=spawn(cli,invocation.args,{env:invocation.env,windowsHide:true,stdio:['pipe','pipe','pipe']}),lines=readline.createInterface({input:child.stdout});let id=0,stderr='';const pending=new Map<number,{resolve:(value:any)=>void;reject:(error:Error)=>void;timer:NodeJS.Timeout}>();
  child.stderr.on('data',data=>{stderr=(stderr+String(data)).slice(-3000);});child.stdin.on('error',()=>{});
  lines.on('line',line=>{const value=JSON.parse(line),request=pending.get(value.id);if(request){pending.delete(value.id);clearTimeout(request.timer);value.error?request.reject(Error(value.error.message)):request.resolve(value.result);}});
  const rpc=(method:string,params:any={})=>new Promise<any>((resolve,reject)=>{const next=++id,timer=setTimeout(()=>{pending.delete(next);reject(Error(method+' timed out: '+stderr));},10000);pending.set(next,{resolve,reject,timer});child.stdin.write(JSON.stringify({id:next,method,params})+'\n');});
  t.after(async()=>{for(const item of pending.values())clearTimeout(item.timer);if(child.exitCode===null){const closed=new Promise(resolve=>child.once('close',resolve));child.stdin.end();await Promise.race([closed,new Promise(resolve=>setTimeout(resolve,1000))]);if(child.exitCode===null){child.kill();await closed;}}lines.close();cleanup();});
  await rpc('initialize',{clientInfo:{name:'apeiria_agent_settings_fixture',version:'0.3.5'},capabilities:{experimentalApi:true}});child.stdin.write('{"method":"initialized"}\n');
  const {config}=await rpc('config/read',{includeLayers:false});assert.equal(config.model,settings.mainModel);assert.equal(config.model_reasoning_effort,'high');assert.equal(config.agents.enabled,true);assert.equal(config.agents.default_subagent_model,settings.workerModel);assert.equal(config.agents.default_subagent_reasoning_effort,'low');assert.equal(config.agents.max_concurrent_threads_per_session,1);assert.equal(config.agents.max_depth,1);
  assert(!fs.existsSync(path.join(home,'auth.json')));t.diagnostic('Native config/read confirms all settings; model generation requests: 0.');
});
