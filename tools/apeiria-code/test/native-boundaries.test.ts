import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createNativeFacade,loadNativeBundle} from '../src/native-loader.ts';
const utility='../scripts/prepare-native.mjs';
const {patchNativeRpc}=await import(utility);

class Uri {
  constructor(readonly scheme:string,readonly path:string,readonly authority=''){}
  get fsPath(){return this.path;}
  static file(value:string){return new Uri('file',value);}
  with(next:any){return new Uri(next.scheme??this.scheme,next.path??this.path,next.authority??this.authority);}
}
function fixture(source:string,window:any={}){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-native-boundary-'));fs.mkdirSync(path.join(root,'out'));fs.writeFileSync(path.join(root,'package.json'),'{}');fs.writeFileSync(path.join(root,'out','extension.js'),source);
  const api={Uri,commands:{},workspace:{getConfiguration:()=>({})},window};
  const scoped=createNativeFacade(api,{globalStorageUri:Uri.file(path.join(root,'data')),extension:{}},{nativeRoot:root,launcherPath:path.join(root,'launcher.exe'),descriptorPath:path.join(root,'descriptor.json')});
  const loaded=loadNativeBundle({nativeRoot:root,launcherPath:path.join(root,'launcher.exe'),descriptorPath:path.join(root,'descriptor.json')},scoped);
  return {scoped,loaded,close(){loaded.clear();fs.rmSync(root,{recursive:true,force:true});}};
}

test('actual native RPC classifies platform JSON, errors and binary values while preserving target classes',()=>{
  const source=fs.readFileSync('native/out/extension.js','utf8');const start=source.indexOf('function HS('),end=source.indexOf('function oye(',start);
  let classifier=source.slice(start,end);
  if(!classifier.includes('__apeiriaHostValueKind'))classifier=patchNativeRpc(classifier);
  const f=fixture('const Pht=async function(){},Iht=Buffer.prototype,Up=null;class $u{}class nn{}class lI{}'+classifier+'module.exports={classify:HS,local:()=>HS({ok:true}),target:()=>HS(new lI)};');
  try{
    const classify=f.loaded.exports.classify;
    for(const value of [{items:[{id:'queued'}]},Object.create(null)])assert.equal(classify(value),'object');
    assert.equal(classify([Uri.file('attachment.txt')]),'array');assert.equal(classify(new TypeError('platform failure')),'error');assert.equal(classify(new Date()),'date');assert.equal(classify(Buffer.from('image')),'bytes');assert.equal(classify(new Uint8Array([1,2])),'bytes');assert.equal(classify(new ArrayBuffer(2)),'bytes');
    assert.equal(classify(()=>{}),'function');assert.equal(f.loaded.exports.local(),'object');assert.equal(f.loaded.exports.target(),'rpc-target');assert.equal(classify(new (class PrivateState{secret=42;})()),'unsupported');
  }finally{f.close();}
});

test('native file, image and directory pickers cross both realms, including cancellation',async()=>{
  const picked=[Uri.file('C:/workspace/picture.png'),Uri.file('C:/workspace/file.yaml')];let canceled=false;const options:any[]=[];
  const f=fixture(`module.exports={async choose(kind){const vscode=require('vscode');const files=await vscode.window.showOpenDialog({canSelectMany:true,canSelectFiles:kind!=='directory',canSelectFolders:kind==='directory',filters:{Files:['png','yaml']}});return {valid:files===undefined||files instanceof Array,paths:files?.map(file=>file.fsPath)};}};`,{async showOpenDialog(value:any){assert.equal(Object.getPrototypeOf(value),Object.prototype);assert(value.filters.Files instanceof Array);options.push(value);return canceled?undefined:picked;}});
  try{for(const kind of ['files','directory']){const result=await f.loaded.exports.choose(kind);assert.equal(result.valid,true);assert.equal(JSON.stringify(result.paths),JSON.stringify(picked.map(uri=>uri.fsPath)));}assert.equal(options[1].canSelectFolders,true);canceled=true;const result=await f.loaded.exports.choose('files');assert.equal(result.valid,true);assert.equal(result.paths,undefined);}
  finally{f.close();}
});

test('IPC identity is stable per independent data directory and separate across profiles',()=>{
  const first=fixture('module.exports={pipe:globalThis.__apeiriaIpcNamespace};'),second=fixture('module.exports={pipe:globalThis.__apeiriaIpcNamespace};');
  try{assert.match(first.loaded.exports.pipe,/^apeiria-code-ipc-[a-f0-9]{20}$/);assert.notEqual(first.loaded.exports.pipe,second.loaded.exports.pipe);}
  finally{first.close();second.close();}
});

test('tab enumeration, change events and close operations preserve private session ownership',()=>{
  let tabsChanged:Function=()=>{},groupsChanged:Function=()=>{};const closed:any[]=[];
  const official={input:{uri:new Uri('openai-codex','/local/official')}},own={input:{uri:new Uri('apeiria-code-native','/local/private')}};
  const group={tabs:[official,own],activeTab:own};let mapped:any;
  const f=fixture(`module.exports={listen(){require('vscode').window.tabGroups.onDidChangeTabs(event=>{module.exports.event=event;module.exports.realm=event.opened instanceof Array;});}};`,{tabGroups:{all:[group],activeTabGroup:group,onDidChangeTabs(fn:Function){tabsChanged=fn;return {dispose(){}};},onDidChangeTabGroups(fn:Function){groupsChanged=fn;return {dispose(){}};},close(value:any){closed.push(value);return true;}}});
  try{
    f.loaded.exports.listen();tabsChanged({opened:[official],closed:[],changed:[]});assert.equal(f.loaded.exports.event,undefined);
    tabsChanged({opened:[official,own],closed:[],changed:[]});assert.equal(f.loaded.exports.realm,true);assert.equal(f.loaded.exports.event.opened.length,1);assert.equal(f.loaded.exports.event.opened[0].input.uri.path,'/local/private');
    const api=f.scoped.api.window.tabGroups;assert.equal(api.all[0].tabs.length,1);assert.equal(api.all[0].tabs[0],api.all[0].activeTab);api.close(api.all[0].activeTab);assert.equal(closed[0],own);api.close(api.all[0]);assert.equal(closed[1],group);
    api.onDidChangeTabGroups((event:any)=>{mapped=event;});groupsChanged({opened:[group],closed:[],changed:[]});assert.equal(mapped.opened[0].tabs.length,1);
  }finally{f.close();}
});
