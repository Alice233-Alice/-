import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {Json,ModelView} from './types.ts';
import {defaultAgentSettings,type AgentSettings} from './agent-preferences.ts';
export {defaultAgentSettings,type AgentSettings} from './agent-preferences.ts';
export interface AgentSettingsView {saved:boolean;value:AgentSettings;warning?:string;}
const efforts=['none','minimal','low','medium','high','xhigh','max','ultra'];

export function validateAgentSettings(value:unknown):AgentSettings {
  const item=value as AgentSettings;
  if(!item||item.version!==1||typeof item.enabled!=='boolean')throw Error('模型与子代理设置格式无效。');
  for(const key of ['mainModel','workerModel'] as const)if(typeof item[key]!=='string'||item[key].length>400||item[key]&&!/^thirdparty\/[^\r\n\0]+\/.+/.test(item[key]))throw Error('请选择此扩展中配置的模型。');
  for(const key of ['mainEffort','workerEffort'] as const)if(typeof item[key]!=='string'||item[key]&&!efforts.includes(item[key]))throw Error('思考等级无效。');
  if(!Number.isInteger(item.maxWorkers)||item.maxWorkers<1||item.maxWorkers>8)throw Error('同时运行的工作代理数量应在 1 至 8 之间。');
  if(!Number.isInteger(item.maxDepth)||item.maxDepth<1||item.maxDepth>3)throw Error('子代理层数应在 1 至 3 之间。');
  return {version:1,mainModel:item.mainModel,mainEffort:item.mainEffort,enabled:item.enabled,workerModel:item.workerModel,workerEffort:item.workerEffort,maxWorkers:item.maxWorkers,maxDepth:item.maxDepth};
}

/** Preferences belong only to this extension; native TOML, MCP and permissions are preserved. */
export class AgentSettingsStore {
  readonly file:string;
  constructor(root:string){this.file=path.join(root,'agent-settings.json');}
  read():AgentSettings|undefined {
    if(!fs.existsSync(this.file))return;
    try{return validateAgentSettings(JSON.parse(fs.readFileSync(this.file,'utf8').replace(/^\uFEFF/,'')));}
    catch{throw Error('独立的 agent-settings.json 无法读取，请打开高级配置修复后再保存。');}
  }
  view(models:ModelView[]):AgentSettingsView {
    try{
      const saved=this.read(),value=saved||defaultAgentSettings();
      const unavailable=[value.mainModel,value.enabled?value.workerModel:''].filter(id=>id&&!models.some(model=>model.id===id));
      return {saved:!!saved,value,...(unavailable.length?{warning:'已保存的模型渠道已停用或移除。请重新选择；工作代理的无效配置会明确报错。'}:{})};
    }catch(error){return {saved:false,value:defaultAgentSettings(),warning:(error as Error).message};}
  }
  save(draft:unknown,models:ModelView[]):AgentSettings {
    const value=validateAgentSettings(draft);
    for(const [id,effort]of [[value.mainModel,value.mainEffort],[value.workerModel,value.workerEffort]]){
      const model=id?models.find(model=>model.id===id):undefined;
      if(id&&!model)throw Error('所选模型已停用或移除，请重新选择。');
      if(effort&&model&&!model.efforts.includes(effort))throw Error(`${model.label} 不支持 ${effort} 思考等级。`);
      if(!id&&effort)throw Error('请先选择模型，再指定思考等级；自动继承时请使用默认等级。');
    }
    const previous=this.read(),temporary=this.file+'.'+crypto.randomUUID()+'.tmp';
    fs.mkdirSync(path.dirname(this.file),{recursive:true});
    try{
      if(previous)fs.copyFileSync(this.file,this.file+'.bak');
      fs.writeFileSync(temporary,JSON.stringify(value,null,2)+'\n',{mode:0o600});fs.renameSync(temporary,this.file);
    }finally{try{fs.unlinkSync(temporary);}catch{}}
    return value;
  }
}

/** Make the preferred new-chat model visible to both the core and native model picker. */
export function applyAgentModelDefaults(catalog:Json,settings?:AgentSettings):Json {
  if(!settings?.mainModel)return catalog;
  const index=catalog.models.findIndex((model:Json)=>model.slug===settings.mainModel);
  if(index<0)return catalog;
  const models=[...catalog.models],model={...models.splice(index,1)[0]};
  if(settings.mainEffort&&(model.supported_reasoning_levels||[]).some((level:Json)=>level.effort===settings.mainEffort))model.default_reasoning_level=settings.mainEffort;
  return {...catalog,models:[model,...models]};
}

export function agentConfigOverrides(settings?:AgentSettings):Json {
  if(!settings)return {};
  validateAgentSettings(settings);
  return {'agents.enabled':settings.enabled,'agents.max_concurrent_threads_per_session':settings.maxWorkers,'agents.max_depth':settings.maxDepth,
    ...(settings.workerModel?{'agents.default_subagent_model':settings.workerModel}:{}),
    ...(settings.workerEffort?{'agents.default_subagent_reasoning_effort':settings.workerEffort}:{}),
    ...(settings.mainModel&&settings.mainEffort?{model_reasoning_effort:settings.mainEffort}:{}),
  };
}
