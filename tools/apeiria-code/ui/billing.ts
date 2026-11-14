import {h,type VNodeChild,type VNode} from 'vue';
import type {VertexBill,VertexBillingSnapshot,VertexTotals} from '../src/vertex-billing.ts';

const currencyFormat=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:4,maximumFractionDigits:6}),tokenFormat=new Intl.NumberFormat('zh-CN');
export const billingMoney=(value:number|null)=>value===null?'待确认':currencyFormat.format(value);
const tokens=(value:number)=>tokenFormat.format(value);
const status=(bill:VertexBill)=>({running:'进行中',completed:'已完成',failed:'失败',interrupted:'已停止'})[bill.status];
function totalCard(label:string,total:VertexTotals|null){return h('article',{class:'billing-total'},[
  h('span',{class:'muted'},label),h('strong',total?billingMoney(total.cost):'待识别'),
  h('small',{class:'muted'},total?`${total.requests} 次请求${total.unknown?` · ${total.unknown} 次费用待确认`:''}${total.running?` · ${total.running} 次进行中`:''}`:'发送后按会话自动归集'),
]);}
function tokenLine(bill:VertexBill):VNodeChild {
  if(!bill.tokens)return h('p',{class:'muted'},bill.status==='running'?'等待 Google 返回用量，收到后自动更新。':'Google 未返回用量，费用待确认。');
  const value=bill.tokens;
  return h('dl',{class:'billing-tokens'},[['输入',value.input],['缓存命中',value.cached],['输出',value.output],['其中思考',value.reasoning]].map(([label,count])=>h('div',[h('dt',label),h('dd',tokens(count as number))])));
}
export function renderVertexBilling(snapshot:VertexBillingSnapshot|undefined,send:(action:string)=>void):VNode {
  if(!snapshot)return h('section',{class:'billing-page'},[h('h2','Vertex 实时费用'),h('p',{class:'muted'},'正在读取本机用量…')]);
  const latest=snapshot.latest;
  return h('section',{class:'billing-page','aria-label':'Vertex 实时费用'},[
    h('div',{class:'billing-heading'},[h('div',[h('h2','Vertex 实时费用'),h('p',{class:'muted'},'USD · 按 Google 返回的 tokens 自动更新')]),h('span',{class:'billing-badge'},snapshot.active.length?'正在计量':'实时估算')]),
    h('div',{class:'billing-totals'},[totalCard('最近会话',snapshot.session?.totals||null),totalCard('今日估算',snapshot.today),totalCard('本月估算',snapshot.month),totalCard('累计估算',snapshot.all)]),
    snapshot.storageWarning?h('p',{class:'billing-warning',role:'status'},snapshot.storageWarning):null,
    h('article',{class:'billing-detail'},[
      h('div',{class:'billing-row'},[h('h3',latest?.status==='running'?'本次请求':'最近一次请求'),latest?h('span',{class:'billing-badge'},status(latest)):null]),
      latest?[
        h('p',{class:'billing-model'},`${latest.providerLabel} · ${latest.modelId} · ${latest.location}`),
        h('div',{class:'billing-amount'},[h('strong',billingMoney(latest.cost)),h('span',{class:'muted'},'优惠后估算')]),
        latest.listCost!==null?h('p',{class:'muted'},`原价 ${billingMoney(latest.listCost)} · 活动抵扣估算 ${billingMoney(latest.credit)}`):null,
        tokenLine(latest),
        latest.coverage==='not-billed'?h('p',{class:'muted'},`HTTP ${latest.httpStatus} 请求失败，按官方规则不计输入与输出费。`):null,
        latest.coverage==='partial'?h('p',{class:'muted'},'当前金额按已返回用量估算；停止或断流后，最终计费用量可能继续变化。'):null,
        !latest.rate?h('p',{class:'billing-warning'},'该模型尚未收录官方单价，保留 tokens，不猜测费用。'):null,
        snapshot.active.length>1?h('p',{class:'muted'},`另有 ${snapshot.active.length-1} 个请求进行中，合计已一并计算。`):null,
      ]:h('p',{class:'muted'},'下一次 Vertex 模型请求开始后自动统计。历史聊天内容不会被重新发送。'),
    ]),
    h('article',{class:'billing-detail'},[
      h('div',{class:'billing-row'},[h('h3','累计构成'),h('span',{class:'muted'},'从启用本功能开始')]),
      h('dl',{class:'billing-breakdown'},[['原价估算',billingMoney(snapshot.all.listCost)],['活动抵扣估算',billingMoney(snapshot.all.credit)],['优惠后估算',billingMoney(snapshot.all.cost)],['输入 / 缓存',`${tokens(snapshot.all.input)} / ${tokens(snapshot.all.cached)}`],['输出 / 其中思考',`${tokens(snapshot.all.output)} / ${tokens(snapshot.all.reasoning)}`]].map(([label,value])=>h('div',[h('dt',label),h('dd',value)]))),
      snapshot.all.unknown?h('p',{class:'billing-warning'},`有 ${snapshot.all.unknown} 次请求缺少用量或单价，上述金额仅包含已知部分。`):null,
    ]),
    h('article',{class:'billing-detail'},[
      h('div',{class:'billing-row'},[h('h3','最近请求'),h('span',{class:'muted'},'最多显示 30 条')]),
      snapshot.recent.length?h('div',{class:'billing-recent'},snapshot.recent.map(bill=>h('div',{class:'billing-request',key:bill.id},[
        h('div',[h('span',{class:'billing-model'},bill.modelId),h('small',{class:'muted'},`${new Date(bill.at).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})} · ${bill.location} · ${status(bill)}`)]),
        h('strong',billingMoney(bill.cost)),
      ]))):h('p',{class:'muted'},'暂无已结束请求。'),
    ]),
    h('article',{class:'billing-detail'},[
      h('div',{class:'billing-row'},[h('h3','当前标准单价'),h('button',{class:'secondary small',onClick:()=>send('openVertexPricing')},'官方价格')]),
      h('p',{class:'muted'},`每百万 tokens / USD · 核对日期 ${snapshot.verifiedAt}`),
      h('div',{class:'billing-table-wrap'},[h('table',{class:'billing-prices'},[
        h('thead',[h('tr',['模型 / 区域','输入','输出含思考','缓存读取'].map(value=>h('th',value)))]),
        h('tbody',snapshot.prices.map(item=>h('tr',[h('td',[item.model,h('small',{class:'muted'},item.location==='global'?'Global':'非 Global')]),h('td',billingMoney(item.rate.input)),h('td',billingMoney(item.rate.output)),h('td',billingMoney(item.rate.cached))]))),
      ])]),
      h('p',{class:'billing-footnote'},'Argon、Carbon 普通版当前优惠通过返还抵扣金提供，11 月 30 日结束。12 月 1 日起按已公布原价计算（美国太平洋时间）；Cyber Permissive 版本按原价计算。历史请求保留当时单价。'),
    ]),
    h('p',{class:'billing-footnote'},'费用按实际返回的用量计量，包含缓存、思考及工具循环中的模型调用。未返回的用量保留为待确认。未抵账户赠金、专属折扣和税费，实付以 Cloud Billing 为准。今日与本月按北京时间统计。'),
    h('div',{class:'button-row'},[h('button',{class:'secondary',onClick:()=>send('refreshUsage')},'刷新记录')]),
  ]);
}
