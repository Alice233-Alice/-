import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {bindings,SignatureStore,toGemini,toolOutputParts} from '../src/conversion.ts';
import {runCompaction,CompactionCodec} from '../src/compaction.ts';
import type {Json} from '../src/config.ts';
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aUZkAAAAASUVORK5CYII=';
const output=[{type:'input_text',text:'Browser screenshot result.'},{type:'input_image',image_url:'data:image/png;base64,'+png}];
function fixture(t:any){const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-tool-image-'));t.after(()=>{assert(path.resolve(root).startsWith(path.join(path.resolve(os.tmpdir()),'apeiria-tool-image-')));fs.rmSync(root,{recursive:true,force:true});});return root;}

test('JSON-printed MCP image responses become images without billing their base64 as text',()=>{
 const original=JSON.stringify({content:[{type:'text',text:'The current page.'},{type:'image',data:png,mimeType:'image/png'}],structuredContent:{pageId:1}}),content=toolOutputParts(original);
 assert.equal(content.length,2);assert.equal(content[1].image_url,'data:image/png;base64,'+png);assert(!content[0].text.includes(png));assert(content[0].text.includes('The current page.'));assert(content[0].text.includes('pageId'));
 assert.equal(toolOutputParts('ordinary JSON: '+original)[0].text,'ordinary JSON: '+original);
});

test('signed parallel tool image results remain nested in their own Gemini function responses',t=>{
 const root=fixture(t),store=new SignatureStore(root),tool={type:'custom',name:'exec',description:'Local screenshot fixture'},wire=bindings([tool])[0].wireName,scope='image-fixture';
 const calls=[{type:'custom_tool_call',id:'item-image',call_id:'image-call',name:'exec',input:'image(localResult)'},{type:'custom_tool_call',id:'item-text',call_id:'text-call',name:'exec',input:'text(localResult)'}];
 const signed=[{functionCall:{name:wire,args:{input:calls[0].input}},thoughtSignature:'signed-image-turn'},{functionCall:{name:wire,args:{input:calls[1].input}}}];store.setTurn('image-turn',scope,signed,calls);
 const input=[{role:'user',content:'Inspect the screenshot.'},...calls,{type:'custom_tool_call_output',call_id:'text-call',output:'Other tool text.'},{type:'custom_tool_call_output',call_id:'image-call',output}];
 const request=toGemini({input,tools:[tool]},new SignatureStore(root),scope).request;
 assert.deepEqual(request.contents[1].parts,signed);const responses=request.contents[2].parts;assert.equal(responses.length,2);assert.equal(responses[0].functionResponse.response.output,'Browser screenshot result.');assert.deepEqual(responses[0].functionResponse.parts,[{inlineData:{mimeType:'image/png',data:png}}]);assert.equal(responses[1].functionResponse.response.output,'Other tool text.');
 assert(!JSON.stringify(responses.map((part:Json)=>part.functionResponse.response)).includes(png));assert(!responses.some((part:Json)=>part.inlineData));
 const historical=toGemini({input,tools:[]},new SignatureStore(root),scope).request;assert(historical.contents.some((content:Json)=>content.parts.some((part:Json)=>part.inlineData?.data===png)));assert(!historical.contents.some((content:Json)=>content.parts.some((part:Json)=>part.functionCall||part.functionResponse)));
 const later=toGemini({input:[...input,{role:'user',content:'Continue reviewing this page.'}],tools:[tool]},new SignatureStore(root),scope).request;
 assert(later.contents.some((content:Json)=>content.parts.some((part:Json)=>part.inlineData?.data===png)),'Later user messages must retain screenshots when the mixed turn is preserved as history.');
});

test('legacy signed tool images use the same multimodal response path',t=>{
 const root=fixture(t),store=new SignatureStore(root),tool={type:'function',name:'screenshot',parameters:{type:'object',properties:{}}},wire=bindings([tool])[0].wireName;store.set('old-image',{functionCall:{name:wire,args:{}},thoughtSignature:'old-image-signature'});
 const request=toGemini({tools:[tool],input:[{type:'function_call',name:'screenshot',call_id:'old-image',arguments:'{}'},{type:'function_call_output',call_id:'old-image',output}]},store).request;
 assert.equal(request.contents[1].parts[0].functionResponse.parts[0].inlineData.data,png);assert.equal(request.contents[0].parts[0].thoughtSignature,'old-image-signature');
});

test('parallel signed history reads each large turn once per conversion and releases its request cache',t=>{
 const root=fixture(t),store=new SignatureStore(root),tool={type:'function',name:'inspect',parameters:{type:'object',properties:{}}},wire=bindings([tool])[0].wireName,scope='cache-fixture';
 const calls=Array.from({length:12},(_,index)=>({type:'function_call',id:'item-'+index,call_id:'call-'+index,name:'inspect',arguments:'{}'}));
 const parts=calls.map((_,index)=>({functionCall:{name:wire,args:{}},...(index===0?{thoughtSignature:'signature-'+'x'.repeat(128*1024)}:{})}));store.setTurn('large-turn',scope,parts,calls);
 let turnReads=0;const get=store.get.bind(store);store.get=(key,scope)=>{if(key.startsWith('turn:'))turnReads++;return get(key,scope);};
 const body={tools:[tool],input:[...calls,...calls.map(call=>({type:'function_call_output',call_id:call.call_id,output:'local fixture'}))]};
 const first=toGemini(body,store,scope).request;assert.equal(turnReads,1);assert.equal(first.contents[0].parts.length,12);assert.equal(first.contents[1].parts.length,12);
 const second=toGemini(body,store,scope).request;assert.equal(turnReads,2,'No global cache may retain histories across requests.');assert.deepEqual(second,first);
});

test('tool screenshots reach compaction as images without serializing base64 into the summary text',async t=>{
 const root=fixture(t),events:Json[]=[];let captured:Json|undefined;
 await runCompaction({id:'vertex',label:'Vertex fixture',type:'vertex',project:'fixture-project',models:['gemini-4-carbon']},'gemini-4-carbon',{model:'thirdparty/vertex/gemini-4-carbon',input:[{type:'custom_tool_call_output',call_id:'image-call',output},{type:'compaction_trigger'}]},event=>events.push(event),new AbortController().signal,{signatures:new SignatureStore(path.join(root,'signatures')),vertexAuth:{getToken:async()=> 'local-token'}as any,fetcher:async(_url:any,options:any)=>{captured=JSON.parse(options.body);return new Response('data: '+JSON.stringify({candidates:[{content:{parts:[{text:'Screenshot and task retained.'}]},finishReason:'STOP'}]})+'\n\n',{headers:{'content-type':'text/event-stream'}});}},new CompactionCodec(root));
 assert.equal(events.at(-1)!.type,'response.completed');const parts=captured!.contents.flatMap((content:Json)=>content.parts);assert(parts.some((part:Json)=>part.inlineData?.data===png));assert(!parts.some((part:Json)=>typeof part.text==='string'&&part.text.includes(png)));assert.equal(captured!.toolConfig.functionCallingConfig.mode,'NONE');
});
