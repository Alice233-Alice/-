import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import vm from 'node:vm';
import ts from 'typescript';
import {canResumeProviderErrorMessage} from '../src/native-resume-policy.ts';
const prepareUtility='../scripts/prepare-native.mjs';
const {patchNativeComposerContinuation,nativeComposerContent}=await import(prepareUtility);

test('transient provider failures support explicit continuation while permanent failures stay distinct',()=>{
 for(const message of [
  'stream disconnected before completion: Vertex 请求失败（HTTP 503 / NETWORK_ERROR，已尝试 1 次）。Vertex 服务或网络暂时异常。Google：Google 连接超时或中断。',
  'Vertex 请求失败（HTTP 429 / RESOURCE_EXHAUSTED，已尝试 3 次）。Google：Rate limit reached. Try again later.',
  '第三方渠道请求失败（HTTP 502，已尝试 6 次）。渠道连接超时或中断。',
  'stream disconnected before completion: idle timeout waiting for SSE',
  'Vertex 请求失败（连接错误 / NETWORK_ERROR，已尝试 1 次）。连接诊断：上游关闭连接（UND_ERR_SOCKET）。',
  'Vertex 请求失败（本机超时 / LOCAL_TIMEOUT，已尝试 1 次）。连接诊断：等待流数据超过 120 秒。',
 ])assert(canResumeProviderErrorMessage(message),message);
 for(const message of [undefined,'',
  'Vertex 请求失败（HTTP 400 / INVALID_ARGUMENT，已尝试 1 次）。',
  'Vertex 请求失败（HTTP 403 / PERMISSION_DENIED，已尝试 1 次）。',
  '第三方渠道请求失败（HTTP 401，已尝试 1 次）。invalid_api_key',
  'Vertex 请求失败（HTTP 429 / RESOURCE_EXHAUSTED，已尝试 1 次）。Quota exceeded for daily quota.',
  '第三方渠道请求失败（HTTP 429，已尝试 1 次）。insufficient_quota. Check billing and credits.',
 ])assert(!canResumeProviderErrorMessage(message),String(message));
});

test('the shipped native composer exposes Resume for manual stops and third-party disconnects only',()=>{
 const source=fs.readFileSync('native/'+nativeComposerContent,'utf8'),sf=ts.createSourceFile(nativeComposerContent,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS),parts:string[]=[];
 for(const stmt of sf.statements){if(ts.isFunctionDeclaration(stmt)&&['LP','canResumeProviderErrorMessage'].includes(stmt.name?.text||''))parts.push(stmt.getText(sf));}
 const visit=(node:ts.Node)=>{if(ts.isBinaryExpression(node)&&['RP','zP'].includes(node.left.getText(sf)))parts.push('var '+node.getText(sf)+';');ts.forEachChild(node,visit);};visit(sf);
 const classify=vm.runInNewContext(parts.join('\n')+';LP');
 assert.equal(classify('interrupted',null,false),true);
 assert.equal(classify('failed',{codexErrorInfo:'other',message:'stream disconnected before completion: Vertex 请求失败（HTTP 503 / NETWORK_ERROR，已尝试 2 次）。'},false),true);
 assert.equal(classify('failed',{codexErrorInfo:'other',message:'Vertex 请求失败（HTTP 429 / RESOURCE_EXHAUSTED）。Try again later.'},false),true);
 for(const status of ['completed','inProgress'])assert.equal(classify(status,null,false),false);
 assert.equal(classify('failed',{codexErrorInfo:'other',message:'Vertex 请求失败（HTTP 400 / UNKNOWN_TOOL）。'},false),false);
 assert.equal(classify('interrupted',null,true),false,'Goal-owned runs retain their native continuation controls.');
 const manifest=JSON.parse(fs.readFileSync('native/provenance.json','utf8')),entry=manifest.files.find((item:any)=>item.path===nativeComposerContent);assert(entry.modified);assert.equal(entry.sha256,crypto.createHash('sha256').update(source).digest('hex'));
});

test('continuation patch is version checked and keeps the original native resume operation',()=>{
 assert.throws(()=>patchNativeComposerContinuation('unrecognized native client'),/validated version/);
 const source=fs.readFileSync('native/'+nativeComposerContent,'utf8');assert(source.includes('turnTrigger:`resume_interrupted_task`'));assert(source.includes('Co(e)'));assert(source.includes('L===`empty-message`'));
});
