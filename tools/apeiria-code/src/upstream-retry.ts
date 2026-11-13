import type {Json} from './config.ts';
import {abortableDelay} from './vertex-errors.ts';

export interface RetryNotice {attempt:number;maxAttempts:number;status:number;code:string;delayMs:number;}
export interface RetryOptions {
  sleep?:(ms:number,signal:AbortSignal)=>Promise<void>;
  random?:()=>number;
  maxRetries?:number;
  onRetry?:(notice:RetryNotice)=>void;
}
export class UpstreamFailure extends Error {
  attempts=1;
  constructor(readonly status:number,readonly code:string,message:string,readonly retryAfterMs=0){super(message);this.name='UpstreamFailure';}
  get retryable(){return !/insufficient_quota|billing|quota_exceeded|invalid_api_key|authentication/i.test(this.code)&&[408,429,500,502,503,504].includes(this.status);}
  display(){return `第三方渠道请求失败（HTTP ${this.status}，已尝试 ${this.attempts} 次）。${this.message}${this.retryAfterMs?` 建议等待至少 ${Math.ceil(this.retryAfterMs/1000)} 秒。`:''}`;}
}
export function retryAfter(headers:any):number {
  const ms=Number(headers?.get?.('retry-after-ms')),value=headers?.get?.('retry-after');
  let delay=Number.isFinite(ms)&&ms>0?ms:0;
  if(value){const seconds=Number(value),date=Date.parse(value);delay=Math.max(delay,Number.isFinite(seconds)?seconds*1000:Number.isFinite(date)?date-Date.now():0);}
  return Math.max(0,Math.ceil(delay));
}
export function upstreamFailure(raw:Json,status?:number,headers?:any):UpstreamFailure {
  const error=raw?.response?.error||raw?.error||raw||{};
  const code=String(error.code||error.type||'upstream_error').slice(0,100);
  const numeric=Number(status??error.status_code??error.status??error.code);
  const inferred=/rate_limit|too_many_requests|capacity|overload|resource_exhausted/i.test(code)?429:/server_error|internal_error|unavailable|stream_incomplete/i.test(code)?503:/timeout/i.test(code)?408:400;
  return new UpstreamFailure(numeric>=100&&numeric<=599?numeric:inferred,code,typeof error.message==='string'?error.message:'渠道暂时无法完成请求。',retryAfter(headers));
}
export async function readUpstreamFailure(response:any):Promise<UpstreamFailure> {
  let raw:Json={};
  try{
    if(response.body?.getReader){
      const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
      try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>65536)break;chunks.push(value);}if(size<=65536)raw=JSON.parse(Buffer.concat(chunks).toString('utf8'));}
      finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
    }else if(response.json)raw=await response.json();
  }catch{}finally{try{await response.body?.cancel?.();}catch{}}
  return upstreamFailure(raw,Number(response.status)||500,response.headers);
}
export function transientFailure(error:unknown):UpstreamFailure|undefined {
  if(error instanceof UpstreamFailure)return error;
  const e=error as any,code=e?.cause?.code||e?.code;
  if(['ECONNRESET','ECONNREFUSED','ETIMEDOUT','EAI_AGAIN','UND_ERR_CONNECT_TIMEOUT','UND_ERR_HEADERS_TIMEOUT','UND_ERR_BODY_TIMEOUT','UND_ERR_SOCKET'].includes(code)||e?.name==='TimeoutError'||e instanceof TypeError&&/fetch failed|terminated/i.test(e.message))return new UpstreamFailure(503,'network_error','渠道连接超时或中断。');
}

/** One retry owner, and no replay after any model text, reasoning or tool content. */
export async function withUpstreamRetries(operation:(markPartial:()=>void)=>Promise<void>,signal:AbortSignal,options:RetryOptions={}):Promise<void> {
  const maxRetries=options.maxRetries??6;
  for(let retry=0;;retry++){
    signal.throwIfAborted();let partial=false;
    try{await operation(()=>{partial=true;});return;}
    catch(error){
      if(signal.aborted)throw signal.reason;
      const failure=transientFailure(error);if(!failure)throw error;
      failure.attempts=retry+1;
      const delay=Math.max(failure.retryAfterMs,Math.ceil(Math.min(30000,1000*2**retry)*(1+.25*Math.max(0,Math.min(1,options.random?.()??Math.random())))));
      if(partial||!failure.retryable||retry>=maxRetries||delay>120000)throw failure;
      try{options.onRetry?.({attempt:retry+2,maxAttempts:maxRetries+1,status:failure.status,code:failure.code,delayMs:delay});}catch{}
      await (options.sleep||abortableDelay)(delay,signal);
    }
  }
}
