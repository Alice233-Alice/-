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
  for(const record of records){total.requests++;if(record.cost===null)total.unknown++;else {total.cost+=record.cost;total.listCost+=record.listCost||0;total.credit+=record.credit||0;}
    if(record.coverage==='partial')total.partial++;if(record.status==='running')total.running++;
    if(record.tokens){total.input+=record.tokens.input;total.output+=record.tokens.output;total.cached+=record.tokens.cached;total.reasoning+=record.tokens.reasoning;}
  }
  return total;
}

/** Separate per-process journals aggregate across windows; only token counters and local session IDs are recorded. */
export class VertexBilling {
  private records=new Map<string,VertexBill>();
  private files=new Map<string,string>();
  private watcher?:fs.FSWatcher;
  private timer?:ReturnType<typeof setTimeout>;
  private latestId?:string;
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
  reload(){
    try{for(const file of fs.readdirSync(this.directory).filter(name=>/^[a-f0-9-]+\.jsonl$/.test(name))){
      const target=path.join(this.directory,file),stat=fs.statSync(target),stamp=`${stat.size}/${stat.mtimeMs}`;if(this.files.get(file)===stamp)continue;
      const contents=fs.readFileSync(target,'utf8');this.files.set(file,stamp);
      const lines=contents.split('\n');if(!contents.endsWith('\n'))lines.pop();
      for(const line of lines){if(!line.trim())continue;try{const record:VertexBill=JSON.parse(line);if(!validRecord(record))throw Error('Invalid billing record');this.records.set(record.id,record);}catch{this.warning='部分历史费用记录无法读取，合计可能不完整。';}}
    }}catch{this.warning='费用记录无法读取，合计可能不完整。';}
    this.emit();
  }
  begin(context:VertexBillingContext):VertexMeter {
    const at=this.now(),record:VertexBill={...context,id:crypto.randomUUID(),at:at.toISOString(),status:'running',tokens:null,rate:vertexRate(context.modelId,context.location,at),cost:null,listCost:null,credit:null,coverage:'waiting'};
    this.records.set(record.id,record);this.latestId=record.id;this.emit();let done=false;const counters:Json={};
    return {
      observe:usage=>{if(done)return;for(const key of ['promptTokenCount','cachedContentTokenCount','candidatesTokenCount','thoughtsTokenCount','toolUsePromptTokenCount','totalTokenCount'])if(typeof usage?.[key]==='number'&&Number.isSafeInteger(usage[key])&&usage[key]>=0)counters[key]=usage[key];const tokens=vertexTokens(counters);if(tokens){record.tokens=tokens;updateCost(record);this.emit();}},
      response:status=>{if(done)return;record.httpStatus=status;updateCost(record);this.emit();},
      finish:status=>{if(done)return;done=true;record.status=status;updateCost(record);
        try{fs.appendFileSync(path.join(this.directory,this.filename),JSON.stringify(record)+'\n',{mode:0o600});}catch{this.warning='费用记录保存失败，重启后可能缺失；当前窗口仍保留。';}
        this.emit();
      },
    };
  }
  snapshot():VertexBillingSnapshot {
    const records=[...this.records.values()].sort((a,b)=>b.at.localeCompare(a.at)),at=this.now(),day=dateIn(at,'Asia/Shanghai'),month=day.slice(0,7);
    const latest=this.records.get(this.latestId||'')||records[0]||null;
    const models=new Map<string,VertexBill[]>();for(const record of records){const key=record.model+'\0'+record.location;let group=models.get(key);if(!group){group=[];models.set(key,group);}group.push(record);}
    return structuredClone({currency:'USD',source:vertexPricingSource,verifiedAt:vertexPricingVerifiedAt,since:records.at(-1)?.at||null,latest,active:records.filter(record=>record.status==='running'),recent:records.filter(record=>record.status!=='running').slice(0,30),
      session:latest?.sessionId?{id:latest.sessionId,totals:vertexTotals(records.filter(record=>record.sessionId===latest.sessionId))}:null,
      today:vertexTotals(records.filter(record=>dateIn(new Date(record.at),'Asia/Shanghai')===day)),month:vertexTotals(records.filter(record=>dateIn(new Date(record.at),'Asia/Shanghai').startsWith(month))),all:vertexTotals(records),
      prices:['gemini-4-argon','gemini-4-carbon','gemini-4-hydrogen'].flatMap(model=>['global','non-global'].map(location=>({model,location,rate:vertexRate(model,location,at)!}))),
      models:[...models.values()].map(group=>({model:group[0].modelId,providerLabel:group[0].providerLabel,location:group[0].location,rate:vertexRate(group[0].modelId,group[0].location,at),totals:vertexTotals(group)})),storageWarning:this.warning});
  }
  dispose(){clearTimeout(this.timer);this.watcher?.close();}
}
