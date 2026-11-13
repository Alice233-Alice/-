import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {parse} from 'jsonc-parser';
import {spawnSync} from 'node:child_process';
import {enableNativeApis,configureNativeApis,independentExtensionId} from '../src/install-config.ts';

const builtHelper=path.resolve('dist/configure-native-apis.cjs');
test('packaged native API helper runs outside node_modules without missing UMD dependencies',{skip:!fs.existsSync(builtHelper)},()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-install-artifact-')),helper=path.join(root,'configure-native-apis.cjs'),argv=path.join(root,'argv.json');
  try{fs.copyFileSync(builtHelper,helper);fs.writeFileSync(argv,'// retained\n{"enable-proposed-api":["openai.chatgpt"],"locale":"zh-cn"}\n');const result=spawnSync(process.execPath,[helper,argv],{cwd:root,encoding:'utf8'});assert.equal(result.status,0,result.stderr);assert.deepEqual(parse(fs.readFileSync(argv,'utf8'))['enable-proposed-api'],['openai.chatgpt',independentExtensionId]);assert(fs.readFileSync(argv,'utf8').startsWith('// retained'));assert(fs.readdirSync(root).some(name=>name.startsWith('argv.json.apeiria-backup-')));}
  finally{assert.equal(path.dirname(root),path.resolve(os.tmpdir()));fs.rmSync(root,{recursive:true,force:true});}
});

const codeExecutable=process.env.APEIRIA_SMOKE_CODE||'D:/Microsoft VS Code/Code.exe';
test('Windows installer waits for the GUI Node runtime and verifies setup failure',{skip:process.platform!=='win32'||!fs.existsSync(codeExecutable)||!fs.existsSync(builtHelper),timeout:30000},()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-installer-script-')),installed=path.join(root,'extension'),dist=path.join(installed,'dist'),argv=path.join(root,'argv.json');fs.mkdirSync(dist,{recursive:true});
  const script=path.join(root,'install-apeiria.ps1'),cli=path.join(root,'fake-code.ps1');
  try{
    const version=JSON.parse(fs.readFileSync('package.json','utf8')).version;
    fs.copyFileSync('install-apeiria.ps1',script);fs.copyFileSync(builtHelper,path.join(dist,'configure-native-apis.cjs'));fs.writeFileSync(path.join(root,'apeiria-code-'+version+'-win32-x64.vsix'),'fixture');
    fs.writeFileSync(cli,`$global:LASTEXITCODE = 0\nif ($args[0] -eq '--locate-extension') { Write-Output (Join-Path $PSScriptRoot 'extension') }\n`);
    const args=['-NoProfile','-ExecutionPolicy','Bypass','-File',script,'-CodeCommand',cli,'-CodeExecutable',codeExecutable,'-ArgvPath',argv];
    const result=spawnSync('powershell.exe',args,{encoding:'utf8',timeout:15000,windowsHide:true});assert.equal(result.status,0,result.stderr);assert(parse(fs.readFileSync(argv,'utf8'))['enable-proposed-api'].includes(independentExtensionId));
    fs.writeFileSync(path.join(dist,'configure-native-apis.cjs'),'throw Error("fixture helper failed");');const failed=spawnSync('powershell.exe',args,{encoding:'utf8',timeout:15000,windowsHide:true});assert.notEqual(failed.status,0);assert(!failed.stdout.includes('Apeiria Code is installed.'));
  }finally{assert.equal(path.dirname(root),path.resolve(os.tmpdir()));fs.rmSync(root,{recursive:true,force:true});}
});

test('native API configuration retains comments, original options and other extension grants',()=>{
  const before='// startup settings\r\n{\r\n\t"locale": "zh-cn",\r\n\t// retain the existing grant\r\n\t"enable-proposed-api": ["another.extension",],\r\n\t"enable-crash-reporter": false,\r\n}\r\n';
  const after=enableNativeApis(before),value=parse(after);
  assert.deepEqual(value,{'locale':'zh-cn','enable-proposed-api':['another.extension',independentExtensionId],'enable-crash-reporter':false});
  assert(after.includes('// startup settings\r\n'));assert(after.includes('// retain the existing grant'));assert.equal(enableNativeApis(after),after);
  assert.deepEqual(parse(enableNativeApis('{"locale":"zh-cn"}')),{'locale':'zh-cn','enable-proposed-api':[independentExtensionId]});
  for(const invalid of ['{broken','[]','{"enable-proposed-api":false}','{"enable-proposed-api":[4]}','{"enable-proposed-api":[],"enable-proposed-api":[]}'])assert.throws(()=>enableNativeApis(invalid),/原文件未修改/);
});

test('startup configuration has a byte-for-byte backup and invalid existing data is never overwritten',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-install-config-')),file=path.join(root,'argv.json');
  try{
    const before='// user comment\n{"locale":"zh-cn"}\n';fs.writeFileSync(file,before);
    const result=configureNativeApis(file);assert(result.changed&&result.backup);assert.equal(fs.readFileSync(result.backup,'utf8'),before);
    assert.equal(configureNativeApis(file).changed,false);assert.equal(fs.readdirSync(root).length,2);
    fs.writeFileSync(file,'\uFEFF'+fs.readFileSync(file,'utf8'));assert.equal(configureNativeApis(file).changed,false);assert.equal(fs.readFileSync(file,'utf8').charCodeAt(0),0xFEFF);
    fs.writeFileSync(file,'{broken');assert.throws(()=>configureNativeApis(file));assert.equal(fs.readFileSync(file,'utf8'),'{broken');
  }finally{fs.rmSync(root,{recursive:true,force:true});}
});
