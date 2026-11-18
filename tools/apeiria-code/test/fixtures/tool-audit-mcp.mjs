/** A private protocol fixture, with no browser or network access. */
import readline from 'node:readline';
const send=message=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...message})+'\n');
const screenshot=()=>{let value={content:[{type:'text',text:'LOCAL_MCP_SCREENSHOT_OK'},{type:'image',mimeType:'image/png',data:process.env.APEIRIA_AUDIT_IMAGE}]};for(let i=0;i<Math.min(8,Number(process.env.APEIRIA_AUDIT_WRAPPERS)||0);i++)value={content:[{type:'text',text:JSON.stringify(value)}]};return value;};
readline.createInterface({input:process.stdin}).on('line',line=>{
  let message;try{message=JSON.parse(line);}catch{return;}if(message.id==null)return;
  const result=value=>send({id:message.id,result:value});
  if(message.method==='initialize')return result({protocolVersion:message.params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'apeiria-tool-audit',version:'1.0.0'}});
  if(message.method==='tools/list')return result({tools:['inspect_image','fail_script'].map(name=>({name,title:name==='inspect_image'?'Take screenshot':'Fail script',description:'Local tool audit '+name,inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}}))});
  if(message.method==='tools/call')return result(message.params.name==='inspect_image'?screenshot():{isError:true,content:[{type:'text',text:'LOCAL_EXPECTED_SCRIPT_ERROR: pid is not defined'}]});
  if(message.method==='resources/list')return result({resources:[]});if(message.method==='prompts/list')return result({prompts:[]});if(message.method==='ping')return result({});
  send({id:message.id,error:{code:-32601,message:'Unsupported local audit method'}});
});
