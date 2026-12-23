export const defaultModel='nvidia/nemotron-3-nano-omni-30b-a3b-reasoning';
export function nvidiaBody(model:string|undefined,system:string,content:string,mode:string){
 const max_tokens=mode==='quick'?750:mode==='probe'?32:mode==='question'||mode==='hint'?384:mode==='feedback'?900:2048;
 return {model:model?.trim()||defaultModel,messages:[{role:'system',content:system},{role:'user',content}],
  max_tokens,stream:false,temperature:0.25,chat_template_kwargs:{enable_thinking:false}};
}
export function nvidiaResult(data:{choices?:Array<{finish_reason?:string;message?:{content?:unknown}}> }){
 const choice=data.choices?.[0];
 if(choice?.finish_reason==='length')return {error:'A NVIDIA interrompeu a resposta. Selecione um trecho menor e tente novamente.'};
 const raw=choice?.message?.content;
 const text=typeof raw==='string'?raw.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi,'').trim():'';
 if(!text||/<\/?think>/i.test(text))return {error:'A NVIDIA não retornou uma resposta completa. Tente novamente ou use o modo Guiado.'};
 return {text};
}
export function retryDelay(value:string|null,now=Date.now()){
 if(!value)return 0;
 const seconds=/^\d+$/.test(value)?Number(value):Math.ceil((Date.parse(value)-now)/1000);
 return Number.isFinite(seconds)&&seconds>0?Math.min(seconds,86400):0;
}
