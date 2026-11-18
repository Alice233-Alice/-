import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {crc32,deflateSync} from 'node:zlib';
import {Engine} from '../src/engine.ts';
import {ProviderStore} from '../src/providers.ts';
import {createBridge} from '../src/bridge.ts';
import {applyNativeModelBaseline} from '../src/native-models.ts';
import type {Json} from '../src/types.ts';

const cli=path.resolve('engine/windows-x86_64/codex.exe'),baselinePath=path.resolve('engine/native-model-baseline.json');
test('Vertex native code tools execute shell, apply_patch and MCP, return image data and recover from a tool error',{
  skip:process.platform!=='win32'||!fs.existsSync(cli)||!fs.existsSync(baselinePath),timeout:60000,
},async t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-vertex-tool-audit-')),home=path.join(root,'engine-home'),workspace=path.join(root,'workspace'),data=path.join(root,'data');for(const directory of [home,workspace,data])fs.mkdirSync(directory);
  const chunk=(type:string,data:Buffer)=>{const size=Buffer.alloc(4),crc=Buffer.alloc(4),payload=Buffer.concat([Buffer.from(type),data]);size.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(payload));return Buffer.concat([size,payload,crc]);};
  const dimensions=Buffer.alloc(13);dimensions.writeUInt32BE(16);dimensions.writeUInt32BE(16,4);dimensions[8]=8;dimensions[9]=6;const row=Buffer.from([0,...Array.from({length:16},()=>[20,100,180,255]).flat()]);
  const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',dimensions),chunk('IDAT',deflateSync(Buffer.concat(Array.from({length:16},()=>row)))),chunk('IEND',Buffer.alloc(0))]).toString('base64');
  fs.writeFileSync(path.join(workspace,'input.txt'),'LOCAL_READ_OK\n');
  fs.writeFileSync(path.join(home,'config.toml'),`[mcp_servers.audit]\ncommand=${JSON.stringify(process.execPath)}\nargs=[${JSON.stringify(path.resolve('test/fixtures/tool-audit-mcp.mjs'))}]\nstartup_timeout_sec=10\ntool_timeout_sec=10\nenv={APEIRIA_AUDIT_IMAGE=${JSON.stringify(png)}}\n`);
  fs.writeFileSync(path.join(data,'providers.json'),JSON.stringify({version:1,providers:[{id:'vertex',label:'Local Vertex',type:'vertex',project:'fixture-project',location:'global',models:['gemini-4-carbon'],modelMetadata:{'gemini-4-carbon':{imageInput:true}}}]}));
  const store=new ProviderStore(data,{get:async()=>undefined,store:async()=>{},delete:async()=>{}}),catalog=applyNativeModelBaseline(store.catalog(),JSON.parse(fs.readFileSync(baselinePath,'utf8')));
  const events:Json[]=[],errors:string[]=[],approvals:string[]=[];let rounds=0;
  const patch='*** Begin Patch\n*** Add File: '+path.join(workspace,'verified.txt').replaceAll('\\','/')+'\n+LOCAL_PATCH_OK\n*** End Patch';
  const code=`const command=await tools.exec_command(${JSON.stringify({cmd:'Get-Content -LiteralPath input.txt',workdir:workspace,sandbox_permissions:'require_escalated',justification:'Local tool audit command.',max_output_tokens:500})});text(command.output);
text(await tools.apply_patch(${JSON.stringify(patch)}));text('LOCAL_PATCH_COMPLETED');
const screenshotTool=ALL_TOOLS.find(tool=>/audit.*inspect_image/i.test(tool.name));if(!screenshotTool)throw Error('Local MCP image tool missing');
const screenshot=await tools[screenshotTool.name]({});for(const part of screenshot.content||[])if(part.type==='image')image(part);else if(part.type==='text')text(part.text);
const failureTool=ALL_TOOLS.find(tool=>/audit.*fail_script/i.test(tool.name));if(!failureTool)throw Error('Local MCP failure tool missing');try{text(await tools[failureTool.name]({}));}catch(error){text(String(error));}`;
  const bridge=await createBridge({root:data,store,vertexAuth:{getToken:async()=> 'local-fixture-token',invalidate(){}}as any,fetcher:async(url:any,options:any)=>{
    try{
      assert(String(url).startsWith('https://aiplatform.googleapis.com/'),'Only the mocked Vertex endpoint is allowed.');const body=JSON.parse(options.body),exec=body.tools[0].functionDeclarations.find((tool:Json)=>tool.description?.startsWith('exec\nRun JavaScript code to orchestrate/compose tool calls'));assert(exec);rounds++;assert(rounds<=2);
      if(rounds===2){
        const parts=body.contents.flatMap((content:Json)=>content.parts),results=parts.filter((part:Json)=>part.functionResponse),text=JSON.stringify(results.map((part:Json)=>part.functionResponse.response));
        for(const expected of ['LOCAL_READ_OK','LOCAL_PATCH_COMPLETED','LOCAL_MCP_SCREENSHOT_OK','LOCAL_EXPECTED_SCRIPT_ERROR'])assert(text.includes(expected),`Missing real tool result: ${expected}; ${text.slice(0,1800)}`);
        assert(results.some((part:Json)=>part.functionResponse.parts?.some((image:Json)=>image.inlineData?.data===png)),'MCP screenshot must reach Google as image bytes.');assert(!text.includes(png),'Base64 must never be billed as plain tool text.');assert.equal(fs.readFileSync(path.join(workspace,'verified.txt'),'utf8').trim(),'LOCAL_PATCH_OK');
      }
      const part=rounds===1?{functionCall:{name:exec.name,args:{input:code}},thoughtSignature:'local-tool-audit-signature'}:{text:'LOCAL_TOOL_AUDIT_COMPLETE'};
      return new Response('data: '+JSON.stringify({candidates:[{content:{parts:[part]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:20,candidatesTokenCount:10,totalTokenCount:30}})+'\n\n',{headers:{'content-type':'text/event-stream'}});
    }catch(error){errors.push(String(error));return Response.json({error:{code:400,status:'INVALID_ARGUMENT',message:'Local fixture assertion failed'}},{status:400});}
  }});
  const engine=new Engine({cliPath:cli,manifestPath:path.resolve('engine/manifest.json'),home,workspace,bridgeUrl:bridge.url,backendUrl:bridge.backendUrl,token:bridge.token,catalog,onEvent(method,params){events.push({method,params});},onRequest(id,method){assert(['item/commandExecution/requestApproval','item/fileChange/requestApproval'].includes(method),method);approvals.push(method);engine.respond(id,{decision:'accept'});}});
  t.after(async()=>{await engine.dispose();await bridge.close();assert.equal(path.dirname(root),path.resolve(os.tmpdir()));assert(path.basename(root).startsWith('apeiria-vertex-tool-audit-'));fs.rmSync(root,{recursive:true,force:true});});
  const until=async(predicate:()=>boolean)=>{for(let index=0;index<2500;index++){if(predicate())return;await new Promise(resolve=>setTimeout(resolve,10));}throw Error('Missing tool audit event: '+JSON.stringify(events.slice(-4)));};
  const thread=await engine.rpc('thread/start',{model:catalog.models[0].slug,modelProvider:'apeiria',cwd:workspace,historyMode:'paginated',approvalPolicy:'on-request',sandbox:'workspace-write'});
  await until(()=>events.some(event=>event.method==='mcpServer/startupStatus/updated'&&event.params.name==='audit'&&event.params.status==='ready'));
  await engine.rpc('turn/start',{threadId:thread.thread.id,effort:'high',input:[{type:'text',text:'Perform the private local tool audit.'}]});await until(()=>events.some(event=>event.method==='turn/completed'));
  assert.deepEqual(errors,[]);assert.equal(events.find(event=>event.method==='turn/completed')!.params.turn.status,'completed');assert.equal(rounds,2);assert(approvals.includes('item/commandExecution/requestApproval'));
  t.diagnostic(JSON.stringify({shell:true,applyPatch:true,mcp:true,images:true,toolErrorRecovered:true,approvals,paidRequests:0}));
});
