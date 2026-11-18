import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {Json} from './config.ts';

export const vertexPricingSource='https://cloud.google.com/model-garden/pricing';
export const vertexPricingVerifiedAt='2026-11-14';
export interface VertexRate {input:number;output:number;cached:number;listInput:number;listOutput:number;listCached:number;promotion:boolean;source:string;verifiedAt:string;}
export interface VertexTokens {input:number;cached:number;output:number;reasoning:number;toolInput:number;}
export interface VertexBillingContext {model:string;modelId:string;providerLabel:string;location:string;sessionId?:string;}
export interface VertexBill extends VertexBillingContext {
  id:string;at:string;status:'running'|'completed'|'failed'|'interrupted';httpStatus?:number;
  tokens:VertexTokens|null;rate:VertexRate|null;cost:number|null;listCost:number|null;credit:number|null;
  coverage:'waiting'|'reported'|'partial'|'unknown'|'not-billed';
}
export interface VertexTotals {requests:number;cost:number;listCost:number;credit:number;input:number;output:number;cached:number;reasoning:number;unknown:number;partial:number;running:number;}
export interface VertexBillingSnapshot {
  currency:'USD';source:string;verifiedAt:string;since:string|null;latest:VertexBill|null;active:VertexBill[];recent:VertexBill[];
  session:{id:string;totals:VertexTotals}|null;today:VertexTotals;month:VertexTotals;all:VertexTotals;
  prices:{model:string;location:string;rate:VertexRate}[];
  models:{model:string;providerLabel:string;location:string;rate:VertexRate|null;totals:VertexTotals}[];storageWarning:string|null;
}
export interface VertexMeter {observe(usage:Json):void;response(status:number):void;finish(status:'completed'|'failed'|'interrupted'):void;}
const count=(value:unknown)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0?value:0;
const dateFormats=new Map<string,Intl.DateTimeFormat>();
const dateIn=(at:Date,timeZone:string)=>{let format=dateFormats.get(timeZone);if(!format){format=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'});dateFormats.set(timeZone,format);}return format.format(at);};

/** Standard on-demand Vertex prices, USD per million tokens. No Batch/Priority or account credits assumed. */
export function vertexRate(model:string,location='global',at=new Date()):VertexRate|null {
  const match=/^gemini-4-(argon|carbon|hydrogen)(-cyber-permissive)?$/.exec(model);
  if(!match||match[1]==='hydrogen'&&match[2])return null;
  const hydrogen=match[1]==='hydrogen',promotion=!hydrogen&&!match[2]&&dateIn(at,'America/Los_Angeles')<'2026-12-01';
  const region=location==='global'?1:1.1,listInput=(hydrogen?1.5:4)*region,listOutput=(hydrogen?7.5:20)*region,listCached=(hydrogen?.075:.2)*region,discount=promotion?.5:1;
  return {input:listInput*discount,output:listOutput*discount,cached:listCached*discount,listInput,listOutput,listCached,promotion,source:vertexPricingSource,verifiedAt:vertexPricingVerifiedAt};
}
export function vertexTokens(usage:Json):VertexTokens|null {
  if(!usage||!['promptTokenCount','totalTokenCount','candidatesTokenCount','thoughtsTokenCount'].some(key=>typeof usage[key]==='number'&&Number.isSafeInteger(usage[key])&&usage[key]>=0))return null;
  const prompt=count(usage.promptTokenCount),toolInput=count(usage.toolUsePromptTokenCount);
  return {input:prompt+toolInput,cached:Math.min(prompt,count(usage.cachedContentTokenCount)),output:count(usage.candidatesTokenCount)+count(usage.thoughtsTokenCount),reasoning:count(usage.thoughtsTokenCount),toolInput};
}
function updateCost(record:VertexBill){
  if(record.httpStatus!==undefined&&record.httpStatus!==200){record.cost=record.listCost=record.credit=0;record.coverage='not-billed';return;}
  if(!record.tokens||!record.rate){record.cost=record.listCost=record.credit=null;record.coverage=record.status==='running'?'waiting':'unknown';return;}
  const tokens=record.tokens,rate=record.rate,uncached=tokens.input-tokens.cached;
  record.cost=(uncached*rate.input+tokens.cached*rate.cached+tokens.output*rate.output)/1e6;
  record.listCost=(uncached*rate.listInput+tokens.cached*rate.listCached+tokens.output*rate.listOutput)/1e6;
  record.credit=record.listCost-record.cost;
  record.coverage=record.status==='completed'?'reported':'partial';
}
function validRecord(record:VertexBill){
  const amount=(value:unknown)=>value===null||typeof value==='number'&&Number.isFinite(value)&&value>=0;
  return record&&typeof record.id==='string'&&typeof record.model==='string'&&typeof record.modelId==='string'&&typeof record.providerLabel==='string'&&typeof record.location==='string'&&typeof record.at==='string'&&Number.isFinite(Date.parse(record.at))&&['completed','failed','interrupted'].includes(record.status)&&[record.cost,record.listCost,record.credit].every(amount)&&
    (record.tokens===null||record.tokens&&['input','cached','output','reasoning','toolInput'].every(key=>typeof (record.tokens as any)[key]==='number'&&Number.isSafeInteger((record.tokens as any)[key])&&(record.tokens as any)[key]>=0));
}
export function vertexTotals(records:VertexBill[]):VertexTotals {
  const total:VertexTotals={requests:0,cost:0,listCost:0,credit:0,input:0,output:0,cached:0,reasoning:0,unknown:0,partial:0,running:0};
  for(const record of records)addRecord(total,record);
  return total;
}
function addRecord(total:VertexTotals,record:VertexBill){
  total.requests++;if(record.cost===null)total.unknown++;else {total.cost+=record.cost;total.listCost+=record.listCost||0;total.credit+=record.credit||0;}
  if(record.coverage==='partial')total.partial++;if(record.status==='running')total.running++;
  if(record.tokens){total.input+=record.tokens.input;total.output+=record.tokens.output;total.cached+=record.tokens.cached;total.reasoning+=record.tokens.reasoning;}
}
function bucket(map:Map<string,VertexTotals>,key:string):VertexTotals {let total=map.get(key);if(!total){total=vertexTotals([]);map.set(key,total);}return total;}

/** Journals keep every bill on disk. RAM keeps aggregates, IDs, 30 details and live requests. */
export class VertexBilling {
  private active=new Map<string,VertexBill>();
  private completedIds=new Set<string>();
  private recent:VertexBill[]=[];
  private all=vertexTotals([]);
  private days=new Map<string,VertexTotals>();
  private months=new Map<string,VertexTotals>();
  private sessions=new Map<string,VertexTotals>();
  private models=new Map<string,{latest:VertexBill;totals:VertexTotals}>();
  private files=new Map<string,{size:number;mtime:number;offset:number}>();
  private watcher?:fs.FSWatcher;
  private timer?:ReturnType<typeof setTimeout>;
  private latestLocal?:VertexBill;
  private latestHistory?:VertexBill;
  private since:string|null=null;
  private warning:string|null=null;
  private directory:string;
  private filename=crypto.randomUUID()+'.jsonl';
  constructor(root:string,private onChange:()=>void=()=>{},private now:()=>Date=()=>new Date()){
    this.directory=path.join(root,'vertex-billing');
    try{
      fs.mkdirSync(this.directory,{recursive:true});this.reload();
      this.watcher=fs.watch(this.directory,{persistent:false},(_event,file)=>{if(String(file)===this.filename)return;clearTimeout(this.timer);this.timer=setTimeout(()=>this.reload(),150);this.timer.unref();});
      this.watcher.on('error',()=>{this.warning='其他窗口的费用记录同步暂时不可用。';this.emit();});
    }catch{this.warning='费用记录无法读取或保存，当前窗口仍可查看实时用量。';}
  }
  private emit(){try{this.onChange();}catch{}}
  private remember(record:VertexBill){
    if(this.completedIds.has(record.id))return;this.completedIds.add(record.id);
    if(!this.since||record.at<this.since)this.since=record.at;
    if(!this.latestHistory||record.at>this.latestHistory.at)this.latestHistory=record;
    addRecord(this.all,record);const day=dateIn(new Date(record.at),'Asia/Shanghai');
    addRecord(bucket(this.days,day),record);addRecord(bucket(this.months,day.slice(0,7)),record);
    if(record.sessionId)addRecord(bucket(this.sessions,record.sessionId),record);
    const key=record.model+'\0'+record.location;let model=this.models.get(key);
    if(!model){model={latest:record,totals:vertexTotals([])};this.models.set(key,model);}addRecord(model.totals,record);
    if(record.at>model.latest.at)model.latest=record;
    this.recent.push(record);this.recent.sort((a,b)=>b.at.localeCompare(a.at));if(this.recent.length>30)this.recent.length=30;
  }
  private clearHistory(){
    this.completedIds.clear();this.recent=[];this.all=vertexTotals([]);this.days.clear();this.months.clear();this.sessions.clear();this.models.clear();this.files.clear();this.latestHistory=undefined;this.since=null;
  }
  private readJournal(target:string,from:number,size:number):number {
    const file=fs.openSync(target,'r'),buffer=Buffer.allocUnsafe(64*1024);let position=from,offset=from,pending=Buffer.alloc(0);
    try{
      while(position<size){
        const length=fs.readSync(file,buffer,0,Math.min(buffer.length,size-position),position);if(!length)break;position+=length;
        const block=pending.length?Buffer.concat([pending,buffer.subarray(0,length)]):buffer.subarray(0,length),newline=block.lastIndexOf(10);
        if(newline<0){pending=Buffer.from(block);continue;}
        for(const line of block.subarray(0,newline).toString('utf8').split('\n')){
          if(!line.trim())continue;try{const record:VertexBill=JSON.parse(line);if(!validRecord(record))throw Error('Invalid billing record');this.remember(record);}catch{this.warning='部分历史费用记录无法读取，合计可能不完整。';}
        }
        pending=Buffer.from(block.subarray(newline+1));offset=position-pending.length;
      }
    }finally{fs.closeSync(file);}return offset;
  }
  reload(){
    try{
      const files=fs.readdirSync(this.directory).filter(name=>/^[a-f0-9-]+\.jsonl$/.test(name)).map(file=>({file,target:path.join(this.directory,file),stat:fs.statSync(path.join(this.directory,file))}));
      if(files.some(({file,stat})=>{const previous=this.files.get(file);return previous&&(stat.size<previous.size||stat.size===previous.size&&stat.mtimeMs!==previous.mtime);}))this.clearHistory();
      for(const {file,target,stat}of files){
        const previous=this.files.get(file);if(previous?.size===stat.size&&previous.mtime===stat.mtimeMs)continue;
        const offset=this.readJournal(target,previous?.offset||0,stat.size);this.files.set(file,{size:stat.size,mtime:stat.mtimeMs,offset});
      }
    }catch{this.warning='费用记录无法读取，合计可能不完整。';}
    this.emit();
  }
  begin(context:VertexBillingContext):VertexMeter {
    const at=this.now(),record:VertexBill={...context,id:crypto.randomUUID(),at:at.toISOString(),status:'running',tokens:null,rate:vertexRate(context.modelId,context.location,at),cost:null,listCost:null,credit:null,coverage:'waiting'};
    this.active.set(record.id,record);this.latestLocal=record;this.emit();let done=false;const counters:Json={};
    return {
      observe:usage=>{if(done)return;for(const key of ['promptTokenCount','cachedContentTokenCount','candidatesTokenCount','thoughtsTokenCount','toolUsePromptTokenCount','totalTokenCount'])if(typeof usage?.[key]==='number'&&Number.isSafeInteger(usage[key])&&usage[key]>=0)counters[key]=usage[key];const tokens=vertexTokens(counters);if(tokens){record.tokens=tokens;updateCost(record);this.emit();}},
      response:status=>{if(done)return;record.httpStatus=status;updateCost(record);this.emit();},
      finish:status=>{if(done)return;done=true;record.status=status;updateCost(record);
        this.active.delete(record.id);this.remember(record);
        try{fs.appendFileSync(path.join(this.directory,this.filename),JSON.stringify(record)+'\n',{mode:0o600});}catch{this.warning='费用记录保存失败，重启后可能缺失；当前窗口仍保留。';}
        this.emit();
      },
    };
  }
  summary():{month:VertexTotals;latest:VertexBill|null;running:number}{
    const month=dateIn(this.now(),'Asia/Shanghai').slice(0,7),total={...(this.months.get(month)||vertexTotals([]))};
    for(const record of this.active.values())if(dateIn(new Date(record.at),'Asia/Shanghai').startsWith(month))addRecord(total,record);
    return {month:total,latest:structuredClone(this.latestLocal||this.latestHistory||null),running:this.active.size};
  }
  snapshot():VertexBillingSnapshot {
    const at=this.now(),day=dateIn(at,'Asia/Shanghai'),month=day.slice(0,7),active=[...this.active.values()].sort((a,b)=>b.at.localeCompare(a.at)),latest=this.latestLocal||this.latestHistory||null;
    const all={...this.all},today={...(this.days.get(day)||vertexTotals([]))},monthly={...(this.months.get(month)||vertexTotals([]))},session={...(this.sessions.get(latest?.sessionId||'')||vertexTotals([]))};
    const models=new Map([...this.models].map(([key,group])=>[key,{latest:group.latest,totals:{...group.totals}}]));let since=this.since;
    for(const record of active){
      addRecord(all,record);const date=dateIn(new Date(record.at),'Asia/Shanghai');if(date===day)addRecord(today,record);if(date.startsWith(month))addRecord(monthly,record);if(record.sessionId===latest?.sessionId)addRecord(session,record);
      if(!since||record.at<since)since=record.at;const key=record.model+'\0'+record.location;let group=models.get(key);if(!group){group={latest:record,totals:vertexTotals([])};models.set(key,group);}if(record.at>group.latest.at)group.latest=record;addRecord(group.totals,record);
    }
    return structuredClone({currency:'USD',source:vertexPricingSource,verifiedAt:vertexPricingVerifiedAt,since,latest,active,recent:this.recent,
      session:latest?.sessionId?{id:latest.sessionId,totals:session}:null,
      today,month:monthly,all,
      prices:['gemini-4-argon','gemini-4-carbon','gemini-4-hydrogen'].flatMap(model=>['global','non-global'].map(location=>({model,location,rate:vertexRate(model,location,at)!}))),
      models:[...models.values()].sort((a,b)=>b.latest.at.localeCompare(a.latest.at)).map(group=>({model:group.latest.modelId,providerLabel:group.latest.providerLabel,location:group.latest.location,rate:vertexRate(group.latest.modelId,group.latest.location,at),totals:group.totals})),storageWarning:this.warning});
  }
  dispose(){clearTimeout(this.timer);this.watcher?.close();}
}
