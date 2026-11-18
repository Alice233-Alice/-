/** Synthetic local journals only. Run after saving a baseline source in test-output. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {transform} from 'esbuild';

if(process.argv[2]==='--child'){
  const {VertexBilling}=await import(pathToFileURL(process.argv[4]).href);global.gc();const before=process.memoryUsage().heapUsed,start=performance.now();
  const billing=new VertexBilling(process.argv[3],()=>{},()=>new Date('2026-11-17T03:00:00Z'));const loadMs=performance.now()-start;global.gc();const heapBytes=process.memoryUsage().heapUsed-before;
  const meter=billing.begin({model:'thirdparty/local/gemini-4-carbon',modelId:'gemini-4-carbon',providerLabel:'Local',location:'global',sessionId:'live-fixture'});meter.response(200);
  const times=[];let snapshot;
  for(let index=0;index<30;index++){meter.observe({promptTokenCount:1000,candidatesTokenCount:index+1});const start=performance.now();snapshot=billing.snapshot();times.push(performance.now()-start);}
  const result={loadMs,retainedHeapBytes:heapBytes,medianSnapshotMs:times.sort((a,b)=>a-b)[15],maxSnapshotMs:Math.max(...times),requests:snapshot.all.requests,recent:snapshot.recent.length,cost:snapshot.all.cost};billing.dispose();console.log(JSON.stringify(result));
}else{
  const output=path.resolve('test-output/performance-0.3.5');fs.mkdirSync(output,{recursive:true});const root=fs.mkdtempSync(path.join(os.tmpdir(),'apeiria-perf-'));
  try{
    const journal=path.join(root,'vertex-billing');fs.mkdirSync(journal);const records=20000;
    const lines=Array.from({length:records},(_,index)=>JSON.stringify({id:'bill-'+String(index).padStart(8,'0'),at:new Date(Date.UTC(2026,10,1)+index*1000).toISOString(),model:'thirdparty/local/gemini-4-carbon',modelId:'gemini-4-carbon',providerLabel:'Local',location:'global',sessionId:'thread-'+index%100,status:'completed',httpStatus:200,tokens:{input:1000,output:100,cached:50,reasoning:50,toolInput:0},rate:{input:2,output:10,cached:.1,listInput:4,listOutput:20,listCached:.2,promotion:true,source:'local-fixture',verifiedAt:'2026-11-14'},cost:.002905,listCost:.00581,credit:.002905,coverage:'reported'}));
    fs.writeFileSync(path.join(journal,'deadbeef.jsonl'),lines.join('\n')+'\n');lines.length=0;
    const result={records,updates:30,paidRequests:0};
    for(const [name,source]of [['before','test-output/billing-before-0.3.5.ts'],['after','src/vertex-billing.ts']]){
      const modulePath=path.join(output,`${name}.mjs`);fs.writeFileSync(modulePath,(await transform(fs.readFileSync(source,'utf8'),{loader:'ts',format:'esm',target:'node22'})).code);
      const run=spawnSync(process.execPath,['--expose-gc',fileURLToPath(import.meta.url),'--child',root,modulePath],{encoding:'utf8',windowsHide:true,timeout:60000});assert.equal(run.status,0,run.stderr);result[name]=JSON.parse(run.stdout.trim());
    }
    assert.equal(result.before.requests,result.after.requests);assert.equal(result.after.recent,30);assert(Math.abs(result.before.cost-result.after.cost)<1e-7);
    result.heapReductionPercent=(1-result.after.retainedHeapBytes/result.before.retainedHeapBytes)*100;result.snapshotSpeedup=result.before.medianSnapshotMs/result.after.medianSnapshotMs;
    assert(result.heapReductionPercent>30,'History details must use substantially less RAM.');assert(result.snapshotSpeedup>5,'Stream updates must stop rescanning history.');
    fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
  }finally{assert.equal(path.dirname(root),path.resolve(os.tmpdir()));assert(path.basename(root).startsWith('apeiria-perf-'));fs.rmSync(root,{recursive:true,force:true});}
}
