import {z} from 'zod';
import {assessment} from './socratic';
const turn=z.object({
 question:z.string(),answer:z.string(),hints:z.array(z.string()),feedback:assessment.optional(),
 shown:z.boolean(),step:z.number().int().min(0).max(2),extra:z.boolean()
});
export type Turn=z.infer<typeof turn>;
export function blank(question:string,step=0,extra=false):Turn{
 return {question,answer:'',hints:[],shown:false,step,extra};
}
const warmup=z.object({question:z.string(),options:z.array(z.string()),correct:z.string(),answer:z.string(),hint:z.string(),hinted:z.boolean()});
const session=z.object({warmup:warmup.optional(),source:z.string(),provider:z.enum(['Guiado','NVIDIA','OpenAI']),turns:z.array(turn).min(1).max(12),pending:z.array(z.number()),finished:z.boolean()});
export type Session=z.infer<typeof session>;
export function restoreChat(raw:string|null,text:string){
 if(!raw)return;
 try{
  const s=session.parse(JSON.parse(raw));
  if(s.source.trim()&&text.includes(s.source))return s;
 }catch{}
}
export function chatKey(user:string,pdf:string,page:number,scope:string){
 return 'ep-chat:'+JSON.stringify([user,pdf,page,scope]);
}
export function appendTurn(session:Session,next:Turn):Session{
 return {...session,turns:[...session.turns.slice(-11),next]};
}
