export interface AgentSettings {
  version:1;
  mainModel:string;
  mainEffort:string;
  enabled:boolean;
  workerModel:string;
  workerEffort:string;
  maxWorkers:number;
  maxDepth:number;
}
export const defaultAgentSettings=():AgentSettings=>({version:1,mainModel:'',mainEffort:'',enabled:true,workerModel:'',workerEffort:'',maxWorkers:1,maxDepth:1});
