import {z} from 'zod';
export const styles={
 direct:'Pergunta direta',gap:'Lacuna',judge:'Certo ou errado',case:'Caso concreto',
 compare:'Comparação',exception:'Exceção',deadline:'Prazo',reverse:'Inversão'
};
export type Style=keyof typeof styles;
export type Draft={front:string;back:string};
export type Idea=Draft&{evidence:string;warnings:string[]};
const clean=(s:string)=>s.trim().replace(/\s+/g,' ');
const norm=(s:string)=>clean(s).toLocaleLowerCase('pt-BR').normalize('NFC');
const vector=(s:string)=>new Set(norm(s).match(/[\p{L}\d]+/gu)?.filter(t=>t.length>2||/\d/.test(t)));
export function identical(cards:readonly (Draft&{id:string})[],q:Draft,skip?:string){
 const front=norm(q.front),back=norm(q.back);
 return cards.some(c=>c.id!==skip&&norm(c.front)===front&&norm(c.back)===back);
}
export function similar(cards:readonly (Draft&{id:string})[],q:Draft,skip?:string){
 const words=vector(q.front+' '+q.back),front=norm(q.front),back=norm(q.back);
 const best:{card:Draft;score:number}[]=[];
 for(const card of cards){
  if(card.id===skip)continue;
  const same=norm(card.front)===front;
  const tokens=vector(card.front+' '+card.back);
  let common=0;
  for(const w of tokens)if(words.has(w))common++;
  const score=same?(norm(card.back)===back?2:1.1):common/Math.sqrt(words.size*tokens.size||1);
  if(score<.32||(!same&&common<2))continue;
  best.push({card,score});best.sort((a,b)=>b.score-a.score);best.length=Math.min(3,best.length);
 }
 return best;
}
export function quality({front,back}:Draft,source:string){
 const f=norm(front),b=norm(back).replace(/[.!]$/,'');
 const notes:string[]=[];
 if(!f||!b)return notes;
 if(f===norm(back)||b.length>=4&&(' '+f.replace(/[?.!]/g,' ')+' ').includes(' '+b+' '))notes.push('A pergunta pode revelar a resposta.');
 if((f.match(/\?/g)||[]).length>1||b.split(' ').length>65||f.length>320)notes.push('Há muita informação. Tente separar uma ideia por cartão.');
 if(/^(o que (é )?isso|explique|comente|discorra|qual é o trecho|o que diz o texto)\b/.test(f))notes.push('Nomeie o assunto e peça uma resposta específica.');
 if(source){
  const text=norm(source),numbers=new Set(text.match(/\d+(?:[.,]\d+)?/g));
  if((b.match(/\d+(?:[.,]\d+)?/g)||[]).some(n=>!numbers.has(n)))notes.push('Confira os números: há valores ausentes no trecho.');
  const exception=/\b(salvo|exceto|ressalva\w*|a menos que)\b/;
  if(exception.test(text)&&!exception.test(f+' '+b))notes.push('Confira se a ressalva do trecho se aplica à resposta.');
 }
 return notes;
}
const generated=z.object({front:z.string().trim().min(1).max(1000),back:z.string().trim().min(1).max(6000),evidence:z.string().trim().min(5).max(2500)});
export function grounded(raw:unknown,excerpt:string,style:Style){
 const seen=new Set<string>();
 return z.array(z.unknown()).max(2).parse(raw).flatMap(value=>{
  const r=generated.safeParse(value);
  if(!r.success)return [];
  const c=r.data,key=norm(c.front);
  if(!clean(excerpt).includes(clean(c.evidence))||seen.has(key)||key===norm(c.back))return [];
  if(style==='gap'&&!c.front.includes('[…]'))return [];
  if(style==='judge'&&!/^(certo|errado)\b/i.test(c.back))return [];
  seen.add(key);return [c];
 });
}
export const verdict=z.object({index:z.number().int().min(0).max(1),supported:z.boolean(),warnings:z.array(z.string().trim().min(1).max(250)).max(6)});
export function reviewed(rows:ReturnType<typeof grounded>,raw:unknown):Idea[]{
 const checks=z.array(verdict).max(2).parse(raw);
 return rows.flatMap((row,i)=>{
  const match=checks.filter(c=>c.index===i);
  return match.length===1&&match[0].supported?[{...row,warnings:match[0].warnings}]:[];
 });
}

// Yield between batches so editing and pen input can interrupt a large scan.
export async function nearest(cards:readonly (Draft&{id:string})[],draft:Draft,skip?:string,signal?:AbortSignal){
 const best:ReturnType<typeof similar>=[];
 for(let i=0;i<cards.length;i+=200){
  if(signal?.aborted)return [];
  best.push(...similar(cards.slice(i,i+200),draft,skip));
  best.sort((a,b)=>b.score-a.score);
  best.splice(3);
  if(i+200<cards.length)await new Promise(resolve=>setTimeout(resolve,0));
 }
 return best;
}
