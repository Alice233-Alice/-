import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import {spawn} from 'node:child_process';
import {nativeProcess} from '../src/native-loader.ts';
import {buildNativeInvocation} from '../src/native-runtime.ts';
import {ProviderStore} from '../src/providers.ts';
import {createBridge} from '../src/bridge.ts';
import {applyNativeModelBaseline} from '../src/native-models.ts';
import {ResponseEmitter} from '../src/conversion.ts';
import type {NativeDescriptor} from '../src/native-runtime.ts';
import type {Json} from '../src/types.ts';

function installedChromeMcp():string|undefined {
  const cache=path.join(os.homedir(),'AppData/Local/npm-cache/_npx');
  if(!fs.existsSync(cache))return;
  for(const directory of fs.readdirSync(cache)){
    const root=path.join(cache,directory,'node_modules/chrome-devtools-mcp'),file=path.join(root,'package.json');
    try{const pkg=JSON.parse(fs.readFileSync(file,'utf8')),entry=path.resolve(root,pkg.bin?.['chrome-devtools-mcp']);if(fs.existsSync(entry))return entry;}catch{}
  }
}
const chromeMcp=installedChromeMcp(),cli=path.resolve('engine/windows-x86_64/codex.exe');
test('native Windows PATH reaches Chrome DevTools and a real readonly browser tool',{skip:process.env.APEIRIA_CHROME_SMOKE!=='1'||process.platform!=='win32'||!chromeMcp||!fs.existsSync(cli),timeout:45000},async t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-native-mcp-')),home=path.join(root,'home'),workspace=path.join(root,'workspace'),data=path.join(root,'data');fs.mkdirSync(home);fs.mkdirSync(workspace);
  fs.writeFileSync(path.join(home,'config.toml'),'[mcp_servers.chrome-devtools]\ncommand="node"\nargs='+JSON.stringify([chromeMcp,'--autoConnect','--no-usage-statistics','--no-performance-crux'])+'\nstartup_timeout_sec=15\n');
  const secrets=new Map<string,string>(),store=new ProviderStore(data,{get:async k=>secrets.get(k),store:async(k,v)=>{secrets.set(k,v);},delete:async k=>{secrets.delete(k);}});await store.save({id:'fixture',label:'Fixture',type:'responses',models:['fixture'],baseUrl:'https://fixture.invalid/v1'});
  let rounds=0,browserListed=false;const code='const tool = ALL_TOOLS.find(t => /chrome.*list_pages/i.test(t.name)); if (!tool) throw Error("Chrome DevTools tool is unavailable"); const result = await tools[tool.name]({}); text(result);';
  const bridge=await createBridge({root:data,store,fetcher:async(_url:any,options:any)=>{
    rounds++;const body=JSON.parse(options.body),events:Json[]=[],emitter=new ResponseEmitter(body.model,event=>events.push(event));emitter.start();
    if(rounds===1)emitter.tool({name:'exec',wireName:'exec',custom:true,parameters:{}},{input:code});
    else {const results=body.input.filter((item:Json)=>item.type==='custom_tool_call_output');browserListed=JSON.stringify(results).includes('SillyTavern');assert(browserListed,'The tool must list the existing browser tabs.');emitter.text('Readonly browser connection verified.');}
    emitter.finish();return new Response(events.map(event=>'data: '+JSON.stringify(event)+'\n\n').join(''),{headers:{'content-type':'text/event-stream'}});
  }});
  const catalog=applyNativeModelBaseline(store.catalog(),JSON.parse(fs.readFileSync('engine/native-model-baseline.json','utf8'))),catalogPath=path.join(home,'models.json');fs.writeFileSync(catalogPath,JSON.stringify(catalog));
  const source={...process.env},actualPath=source.PATH||source.Path;for(const key of Object.keys(source))if(key.toLowerCase()==='path')delete source[key];source.Path=actualPath;
  const scoped=nativeProcess({globalStorageUri:{fsPath:root}},source);scoped.env.PATH=scoped.env.PATH+';'+path.dirname(cli);
  const descriptor:NativeDescriptor={version:1,root,home,cliPath:cli,manifestPath:path.resolve('engine/manifest.json'),bridgeUrl:bridge.url,backendUrl:bridge.backendUrl,token:bridge.token,catalogPath,defaultModel:catalog.models[0].slug,nativeVersion:'26.1021.22027'};
  const invocation=await buildNativeInvocation(descriptor,['-c','features.code_mode_host=true','app-server'],scoped.env);
  const child=spawn(cli,invocation.args,{cwd:workspace,env:invocation.env,windowsHide:true,stdio:['pipe','pipe','pipe']}),lines=readline.createInterface({input:child.stdout}),pending=new Map<number,{resolve:(v:Json)=>void;reject:(e:Error)=>void;timer:NodeJS.Timeout}>(),events:Json[]=[];let id=0,stderr='';
  child.stderr.on('data',chunk=>{stderr=(stderr+String(chunk)).slice(-4000);});child.stdin.on('error',()=>{});
  lines.on('line',line=>{const message=JSON.parse(line);if(message.id!=null&&!message.method){const request=pending.get(message.id);if(request){pending.delete(message.id);clearTimeout(request.timer);message.error?request.reject(Error(message.error.message)):request.resolve(message.result);}}else if(message.method&&message.id==null)events.push(message);else if(message.id!=null)child.stdin.write(JSON.stringify({id:message.id,result:{decision:'decline'}})+'\n');});
  const rpc=(method:string,params:Json={})=>new Promise<Json>((resolve,reject)=>{const next=++id,timer=setTimeout(()=>{pending.delete(next);reject(Error(method+' timed out'));},15000);pending.set(next,{resolve,reject,timer});child.stdin.write(JSON.stringify({id:next,method,params})+'\n');});
  t.after(async()=>{for(const request of pending.values())clearTimeout(request.timer);child.stdin.end();await Promise.race([new Promise(resolve=>child.once('close',resolve)),new Promise(resolve=>setTimeout(resolve,2000))]);if(child.exitCode===null)child.kill();lines.close();await bridge.close();assert.equal(path.dirname(root),path.resolve(os.tmpdir()));fs.rmSync(root,{recursive:true,force:true});});
  await rpc('initialize',{clientInfo:{name:'apeiria_mcp_test',version:'0.3.1'},capabilities:{experimentalApi:true}});child.stdin.write('{"method":"initialized"}\n');
  const thread=await rpc('thread/start',{model:catalog.models[0].slug,modelProvider:'apeiria',cwd:workspace,historyMode:'paginated',approvalPolicy:'never',sandbox:'read-only'});
  const wait=async(predicate:()=>boolean)=>{const limit=Date.now()+18000;while(!predicate()&&Date.now()<limit)await new Promise(resolve=>setTimeout(resolve,20));assert(predicate(),stderr);};
  await wait(()=>events.some(event=>event.method==='mcpServer/startupStatus/updated'&&event.params.name==='chrome-devtools'&&event.params.status==='ready'));
  await rpc('turn/start',{threadId:thread.thread.id,input:[{type:'text',text:'Use Chrome DevTools to list existing tabs without navigating.'}]});
  await wait(()=>events.some(event=>event.method==='turn/completed'));const completed=events.find(event=>event.method==='turn/completed');assert.equal(completed!.params.turn.status,'completed',JSON.stringify(completed));assert(browserListed);assert.equal(rounds,2);assert(!stderr.includes('program not found'));t.diagnostic('Chrome DevTools initialized through the private native runtime and listed the existing SillyTavern tab.');
});
