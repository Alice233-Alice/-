import type {Json,Provider} from './config.ts';

import {request} from './network.ts';
import {sseEvents} from './sse.ts';
import {ResponseEmitter,toChat,normalizeAgentMessage} from './conversion.ts';
import {runVertex} from './vertex.ts';
import type {VertexDependencies} from './vertex.ts';
export {vertexUrl} from './vertex.ts';
import {applyReasoning} from './reasoning.ts';
import {UpstreamFailure,readUpstreamFailure,upstreamFailure,withUpstreamRetries} from './upstream-retry.ts';
import type {RetryOptions} from './upstream-retry.ts';

export interface AdapterDependencies extends VertexDependencies,RetryOptions {getKey?:(p:Provider)=>string|Promise<string>;getHeaders?:(p:Provider)=>Record<string,string>|Promise<Record<string,string>>;safeError?:(error:unknown)=>string;}
export async function runAdapter(provider:Provider,model:string,body:Json,send:(event:Json)=>void,signal:AbortSignal,deps:AdapterDependencies):Promise<void> {
  const emitter=new ResponseEmitter(body.model,send);
  const fetcher=deps.fetcher || request;
  if(provider.type!=='responses')emitter.start();
  try {
    if(provider.type==='vertex'){
      await runVertex(provider,model,body,emitter,signal,deps);
    } else {
      const key=await deps.getKey?.(provider) || '';
      const headers:Record<string,string>={'content-type':'application/json'};
      if(key)headers.authorization=`Bearer ${key}`;
      Object.assign(headers,await deps.getHeaders?.(provider));
      const url=provider.baseUrl!.replace(/\/$/,'')+(provider.type==='responses'?'/responses':'/chat/completions');
      const converted=provider.type==='chat-completions'?toChat({...body,model}):null;
      const upstream=converted?.request || {...body,model,stream:true,store:false};
      if(provider.type==='responses'&&Array.isArray(upstream.input))upstream.input=upstream.input.map(normalizeAgentMessage);
      const limit=provider.modelMetadata?.[model]?.maxOutputTokens;
      if(limit)upstream[provider.type==='responses'?'max_output_tokens':'max_tokens']=Math.min(body.max_output_tokens||limit,limit);
      applyReasoning(provider,model,body,upstream);
      delete upstream.previous_response_id;delete upstream.type;delete upstream.generate;
      const payload=JSON.stringify(upstream);
      await withUpstreamRetries(async markPartial=>{
      const response=await fetcher(url,{method:'POST',headers,body:payload,signal});
      if(!response.ok)throw await readUpstreamFailure(response);
      if(provider.type==='responses'){
        // This endpoint uses the native Responses wire format. Forward all item/tool events.
        let terminal=false;const prelude:Json[]=[];
        const flush=()=>{for(const event of prelude)send(event);prelude.length=0;};
        for await(const event of sseEvents(response.body)){
          if(event.type==='error' || event.type==='response.failed'){
            throw upstreamFailure(event,undefined,response.headers);
          }
          if(event.response?.model)event.response.model=body.model;
          if(['response.created','response.in_progress','response.queued'].includes(event.type)){prelude.push(event);if(prelude.length>64)prelude.shift();continue;}
          markPartial();flush();send(event);
          if(['response.completed','response.incomplete'].includes(event.type)){terminal=true;break;}
        }
        if(!terminal)throw new UpstreamFailure(503,'stream_incomplete','第三方 Responses 流未正常结束。');
      }else{
        const calls=new Map<number,Json>();let usage:Json|undefined;let finished=false;
        for await(const event of sseEvents(response.body)){
          if(event.error)throw upstreamFailure(event,undefined,response.headers);
          const choice=event.choices?.[0];
          if(choice?.delta?.content||choice?.delta?.reasoning_content||choice?.delta?.reasoning||choice?.delta?.tool_calls?.length)markPartial();
          if(choice?.delta?.content)emitter.text(choice.delta.content);
          if(choice?.delta?.reasoning_content||choice?.delta?.reasoning)emitter.reasoning(choice.delta.reasoning_content||choice.delta.reasoning);
          for(const call of choice?.delta?.tool_calls || []){
            const existing=calls.get(call.index)||{name:'',arguments:''};
            if(call.function?.name)existing.name+=call.function.name;
            if(call.function?.arguments)existing.arguments+=call.function.arguments;
            calls.set(call.index,existing);
          }
          if(choice?.finish_reason){if(deps.requireComplete&&choice.finish_reason!=='stop')throw Error('摘要未完整生成，原会话保留。');finished=true;}
          if(event.usage)usage={input_tokens:event.usage.prompt_tokens||0,output_tokens:event.usage.completion_tokens||0,total_tokens:event.usage.total_tokens||0,input_tokens_details:{cached_tokens:event.usage.prompt_tokens_details?.cached_tokens||0},output_tokens_details:{reasoning_tokens:event.usage.completion_tokens_details?.reasoning_tokens||0}};
        }
        for(const call of calls.values()){
          const binding=converted!.tools.find(t=>t.wireName===call.name);
          if(!binding)throw new Error('第三方模型返回了未声明的工具名称。');
          emitter.tool(binding,JSON.parse(call.arguments || '{}'));
        }
        if(!finished)throw new UpstreamFailure(503,'stream_incomplete','第三方聊天流未正常结束。');
        emitter.finish(usage);
      }
      },signal,deps);
    }
  }catch(error){
    if(signal.aborted)return;
    // Third-party failures are response failures, never OpenAI HTTP 401 or account RPCs.
    const failure=error instanceof UpstreamFailure?Error(error.display()):error;
    emitter.fail(deps.safeError?.(failure)||(failure instanceof Error ? failure.message : '第三方渠道请求失败。'),error instanceof UpstreamFailure?error.code:undefined);
  }
}

