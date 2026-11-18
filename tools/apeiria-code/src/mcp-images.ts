/** Unwrap JSON-printed MCP images without changing ordinary JSON tool results. */
export function normalizeMcpImages(result:any):any {
  const image=(part:any)=>part?.type==='image'&&typeof part.mimeType==='string'&&/^image\/[\w.+-]+$/.test(part.mimeType)&&typeof part.data==='string'&&part.data.length>0&&/^[A-Za-z0-9+/]+={0,2}$/.test(part.data);
  const visit=(value:any,depth:number):{value:any;images:boolean}=>{
    if(!value||typeof value!=='object'||Array.isArray(value)||!Array.isArray(value.content))return {value,images:false};
    let images=false,changed=false,failed=value.isError===true;
    const content:any[]=[];
    for(const part of value.content){
      if(image(part))images=true;
      // Annotated wrappers keep their original audience and presentation rules.
      if(depth<8&&part?.type==='text'&&part.annotations==null&&typeof part.text==='string'&&part.text.trimStart().startsWith('{')){
        let parsed:any;try{parsed=JSON.parse(part.text);}catch{}
        const nested=visit(parsed,depth+1);
        if(nested.images){
          if(value.content.length===1){
            const merged={...nested.value,...value,content:nested.value.content};
            if(value.isError===true||nested.value.isError===true)merged.isError=true;
            if(nested.value._meta&&value._meta)merged._meta={...nested.value._meta,...value._meta};
            return {value:merged,images:true};
          }
          content.push(...nested.value.content);
          const {content:omitted,...metadata}=nested.value;
          if(Object.keys(metadata).length)content.push({type:'text',text:JSON.stringify(metadata)});
          failed||=nested.value.isError===true;images=true;changed=true;continue;
        }
      }
      content.push(part);
    }
    return {value:changed?{...value,content,...(failed?{isError:true}:{})}:value,images};
  };
  return visit(result,0).value;
}
