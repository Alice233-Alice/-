import {fetch as undiciFetch, EnvHttpProxyAgent} from 'undici';

let proxyAgent: EnvHttpProxyAgent | undefined;
let streamingProxyAgent: EnvHttpProxyAgent | undefined;
export async function request(url: string | URL, options: any = {}): Promise<any> {
  proxyAgent ||= new EnvHttpProxyAgent();
  return undiciFetch(url, {...options, dispatcher:proxyAgent, redirect:'error'});
}

/** Like Kilo's provider fetch wrapper, let user cancellation own long model streams. */
export async function requestStreaming(url:string|URL,options:any={}):Promise<any>{
  streamingProxyAgent ||= new EnvHttpProxyAgent({headersTimeout:0,bodyTimeout:0});
  return undiciFetch(url,{...options,dispatcher:streamingProxyAgent,redirect:'error'});
}

