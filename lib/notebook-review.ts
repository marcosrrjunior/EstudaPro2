import type {Flashcard} from './types';
export type Item={source:string;card?:string;key:string};
export function reviewQueue(ids:string[],cards:Flashcard[],hard:boolean){
 const grouped=new Map<string,Flashcard[]>();
 for(const c of cards){
  if(!c.origin_annotation_id||c.source_kind==='import')continue;
  const list=grouped.get(c.origin_annotation_id)??[];
  list.push(c);grouped.set(c.origin_annotation_id,list);
 }
 const queue:Item[]=[];
 for(const source of new Set(ids)){
  const list=grouped.get(source);
  if(!list){queue.push({key:'h:'+source,source});continue}
  for(const card of list.sort((a,b)=>a.id.localeCompare(b.id))){
   if(!hard||card.last_result==='forgot'||card.grade==='hard')queue.push({source,card:card.id,key:'c:'+card.id});
  }
 }
 return queue;
}
export function resumeIndex(queue:Item[],key:string|null){
 return Math.max(0,queue.findIndex(i=>i.key===key));
}
const word='(?:zero|um|uma|dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa|cem|cento|duzent[oa]s|trezent[oa]s|quatrocent[oa]s|quinhent[oa]s|seiscent[oa]s|setecent[oa]s|oitocent[oa]s|novecent[oa]s|mil)';
const words=word+'(?: (?:e )?'+word+'){0,10}';
const measure=new RegExp('\\b(?:\\d+(?:[.,]\\d+)*(?: \\('+words+'\\))?|'+words+')(?: ?%| (?:por cento|dias?(?: úteis| corridos| útil| corrido)?|mês|meses|anos?|horas?|minutos?|semanas?)\\b)','iu');

export function makeQuestion(value:string){
 const text=value.trim().replace(/\s+/g,' ');
 const gap=(i:number,answer:string)=>({front:text.slice(0,i)+'[…]'+text.slice(i+answer.length),back:answer,kind:'Lacuna'});
 const amount=measure.exec(text);
 if(amount&&text.length>amount[0].length+6)return gap(amount.index,amount[0]);
 const exception=/\b(?:salvo|exceto|ressalvad[oa]s?|a menos que)\s+([^,;.!?]+)/iu.exec(text);
 if(exception&&exception[1].length>4&&text.length-exception[0].length>10)return gap(exception.index+exception[0].length-exception[1].length,exception[1]);
 const definition=/^(.{4,110}?)\s+(?:é|são|significa|consiste em|corresponde a|considera-se)\s+(.{5,})$/iu.exec(text);
 if(definition)return gap(text.length-definition[2].length,definition[2]);
 const terms=Array.from(text.matchAll(/[\p{L}\p{N}]+/gu));
 if(terms.length>=5){
  const term=terms.slice(1,-1).filter(m=>m[0].length>=4&&!/^(salvo|exceto|quando|nunca|sempre|apenas|somente|deve|pode|para|como|pela|pelos|entre)$/i.test(m[0])).sort((a,b)=>b[0].length-a[0].length)[0];
  if(term)return gap(term.index!,term[0]);
 }
 const lead=terms.slice(0,Math.max(1,Math.floor(terms.length/2))).map(m=>m[0]).join(' ');
 return {front:terms.length>1?'Complete o trecho que começa com “'+lead+'…”':'O que este termo significa no contexto do PDF: “'+text+'”?',back:text,kind:'Evocação'};
}
