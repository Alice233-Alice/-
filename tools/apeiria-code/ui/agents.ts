import {h,type VNode} from 'vue';
import type {AgentSettings,AgentSettingsView} from '../src/agent-settings.ts';
import type {ModelView} from '../src/types.ts';

const effortNames:Record<string,string>={none:'关闭',minimal:'极低',low:'低',medium:'中',high:'高',xhigh:'很高',max:'最高',ultra:'极高'};
export function renderAgentSettings(view:AgentSettingsView|undefined,draft:AgentSettings,models:ModelView[],dirty:boolean,busy:boolean,change:(patch:Partial<AgentSettings>)=>void,save:()=>void,revert:()=>void,openFile:()=>void):VNode {
  const select=(id:string,label:string,value:string,options:{value:string;label:string;disabled?:boolean}[],update:(value:string)=>void,disabled=false)=>h('label',{class:'field',for:id},[
    h('span',{class:'field-label'},label),h('select',{id,value,disabled:busy||disabled,onChange:(event:Event)=>update((event.target as HTMLSelectElement).value)},options.map(option=>h('option',{key:option.value,value:option.value,disabled:option.disabled},option.label))),
  ]);
  const modelOptions=(value:string,first:string)=>[{value:'',label:first},...models.map(model=>({value:model.id,label:model.label})),...(value&&!models.some(model=>model.id===value)?[{value,label:'已停用或移除的模型，请重新选择',disabled:true}]:[])];
  const modelEfforts=(id:string)=>[{value:'',label:'模型默认 / 继承配置'},...(models.find(model=>model.id===id)?.efforts||[]).map(value=>({value,label:`${value}${effortNames[value]?` · ${effortNames[value]}`:''}`}))];
  const main=models.find(model=>model.id===draft.mainModel),worker=models.find(model=>model.id===draft.workerModel);
  return h('section',{class:'agent-settings','aria-label':'模型与子代理'},[
    h('div',{class:'section-heading'},[h('div',[h('h2','模型与子代理'),h('p',{class:'section-hint'},'主模型负责规划与检查，工作模型处理分派的任务。可分别选择渠道、模型和思考等级。')])]),
    view?.warning?h('p',{class:'agent-warning',role:'alert'},view.warning):null,
    h('article',{class:'agent-card'},[
      h('h3','主模型'),h('p',{class:'section-hint'},'设为新聊天的默认选择。聊天输入框仍可单独切换模型。'),
      select('agent-main-model','默认主模型',draft.mainModel,modelOptions(draft.mainModel,'沿用聊天的默认选择'),value=>change({mainModel:value,mainEffort:''})),
      select('agent-main-effort','主模型思考等级',draft.mainEffort,modelEfforts(draft.mainModel),value=>change({mainEffort:value}),!main),
    ]),
    h('article',{class:'agent-card'},[
      h('div',{class:'agent-toggle'},[h('div',[h('h3','工作代理'),h('p',{class:'section-hint'},'启用后由主模型按任务需要分派，也可以在聊天中明确要求分工。')]),h('label',{class:'checkbox'},[h('input',{id:'agent-enabled',type:'checkbox',checked:draft.enabled,disabled:busy,onChange:(event:Event)=>change({enabled:(event.target as HTMLInputElement).checked})}),h('span','启用子代理')])]),
      select('agent-worker-model','工作模型',draft.workerModel,modelOptions(draft.workerModel,'随主模型 / 原生高级配置'),value=>change({workerModel:value,workerEffort:''}),!draft.enabled),
      select('agent-worker-effort','工作模型思考等级',draft.workerEffort,modelEfforts(draft.workerModel),value=>change({workerEffort:value}),!draft.enabled||!worker),
      h('div',{class:'agent-limits'},[
        select('agent-max-workers','同时运行的工作代理',String(draft.maxWorkers),Array.from({length:8},(_,index)=>({value:String(index+1),label:`${index+1} 个${index===0?' · 推荐':''}`})),value=>change({maxWorkers:Number(value)}),!draft.enabled),
        select('agent-max-depth','子代理层数',String(draft.maxDepth),[1,2,3].map(value=>({value:String(value),label:value===1?'1 层 · 仅主模型分派':`${value} 层 · 允许继续分派`})),value=>change({maxDepth:Number(value)}),!draft.enabled),
      ]),
      h('p',{class:'section-hint'},'想使用一个主模型加一个工作模型，选择 1 个工作代理、1 层。每个模型按各自渠道计费。'),
    ]),
    h('div',{class:'info-card agent-tip'},[h('p','可在聊天中说：“请把实现任务交给工作代理，你负责规划、审查和验收。”模型明确指定其他模型或思考等级时，该次分派会使用指定值。')]),
    !models.length?h('p',{class:'agent-warning'},'请先在“模型渠道”中添加并启用模型。'):null,
    h('div',{class:'agent-save'},[
      h('button',{class:'primary',disabled:busy||!dirty,onClick:save},busy?'正在保存…':'保存设置'),
      h('button',{class:'secondary',disabled:busy||!dirty,onClick:revert},'撤销修改'),
      view?.saved||view?.warning?h('button',{class:'secondary',disabled:busy,onClick:openFile},'高级配置文件'):null,
      h('span',{class:'muted',role:'status'},dirty?'有未保存的修改':view?.saved?'已保存':'尚未保存，沿用原生配置'),
    ]),
    h('p',{class:'section-hint'},'保存后在当前任务完成时应用，不会发起模型请求。已有聊天保留当前模型选择；新聊天使用上方默认值。'),
  ]);
}
