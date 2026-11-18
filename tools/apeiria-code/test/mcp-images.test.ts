import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeMcpImages} from '../src/mcp-images.ts';
import {toolOutputParts} from '../src/conversion.ts';

const image={type:'image',mimeType:'image/png',data:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aUZkAAAAASUVORK5CYII='};
const wrap=(value:any)=>({content:[{type:'text',text:JSON.stringify(value)}]});

test('nested MCP bridge wrappers preserve screenshot bytes, text and metadata without mutation',()=>{
  const original={content:[{type:'text',text:'Took a screenshot of the current page.'},image],structuredContent:{pageId:1},_meta:{original:true},isError:true};
  const wrapped={...wrap(wrap(original)),_meta:{wrapper:true},structuredContent:{outer:true}};
  const before=JSON.stringify(wrapped),normalized=normalizeMcpImages(wrapped);
  assert.deepEqual(normalized.content,original.content);assert.deepEqual(normalized._meta,{original:true,wrapper:true});assert.equal(normalized.isError,true);assert.deepEqual(normalized.structuredContent,{outer:true});assert.equal(JSON.stringify(wrapped),before);
  const parts=toolOutputParts(JSON.stringify(wrapped));assert.equal(parts[1].image_url,'data:image/png;base64,'+image.data);assert(!parts[0].text.includes(image.data));assert(parts[0].text.includes('Took a screenshot'));assert(parts[0].text.includes('outer'));
});

test('mixed tool content extracts multiple nested screenshots and retains surrounding text and metadata',()=>{
  const result={content:[{type:'text',text:'before'},{type:'text',text:JSON.stringify(wrap({content:[image,image],structuredContent:{size:2}}))},{type:'text',text:'after'}]};
  const value=normalizeMcpImages(result);assert.equal(value.content.filter((p:any)=>p.type==='image').length,2);assert(value.content.some((p:any)=>p.text==='before'));assert(value.content.some((p:any)=>p.text==='after'));assert(value.content.some((p:any)=>p.text?.includes('"size":2')));
});

test('ordinary, malformed and annotated tool content retains its original representation',()=>{
  for(const result of [{content:[{type:'text',text:'plain'}]},wrap({content:[{type:'text',text:'plain'}]}),wrap({content:[{...image,data:'bad%data'}]}),{content:[{type:'text',text:'{invalid'}]},{content:[{type:'text',text:JSON.stringify({content:[image]}),annotations:{audience:['assistant']}}]}])assert.equal(normalizeMcpImages(result),result);
});

test('deep wrappers are bounded without discarding the original payload',()=>{
  let result:any={content:[image]};for(let i=0;i<9;i++)result=wrap(result);assert.equal(normalizeMcpImages(result),result);
  let supported:any={content:[image]};for(let i=0;i<8;i++)supported=wrap(supported);assert.deepEqual(normalizeMcpImages(supported).content,[image]);
});
