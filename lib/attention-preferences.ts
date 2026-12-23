export interface AttentionPreferences {textSize:'standard'|'large'|'largest';font:'readable'|'system';reduceMotion:boolean}
export const defaultAttention:AttentionPreferences={textSize:'standard',font:'readable',reduceMotion:false};
export function parseAttention(value:unknown):AttentionPreferences{
 const v=value&&typeof value==='object'?value as Record<string,unknown>:{};
 return {textSize:v.textSize==='large'||v.textSize==='largest'?v.textSize:'standard',font:v.font==='system'?'system':'readable',reduceMotion:v.reduceMotion===true};
}
export function attentionKey(userId:string){return 'estudapro:attention:'+encodeURIComponent(userId)}
