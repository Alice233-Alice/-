/** Recognize our provider failures without treating credentials, invalid prompts or exhausted credit as transient. */
export function canResumeProviderErrorMessage(message:unknown):boolean {
  if(typeof message!=='string')return false;
  if(/\b(?:billing|credits?|insufficient[\s_-]+quota|quota[\s_-]+exceeded|(?:daily|monthly)[\s_-]+(?:quota|limit)|invalid[\s_-]+api[\s_-]+key|unauthenticated|permission[\s_-]+denied|invalid_argument|context_length_exceeded)\b/i.test(message))return false;
  return /(?:Vertex\s+请求失败|第三方渠道请求失败)[（(]HTTP\s+(?:408|429|500|502|503|504)\b|Vertex\s+请求失败[（(](?:本机超时|连接错误)\s*\/\s*(?:LOCAL_TIMEOUT|NETWORK_ERROR)\b|^stream\s+disconnected\s+before\s+completion:\s*idle\s+timeout\s+waiting\s+for\s+SSE\b/i.test(message);
}
