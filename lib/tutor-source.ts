import {z} from 'zod';

export function passages(text:string){
 const parts:string[]=[];
 for(const sentence of text.replace(/\s+/g,' ').trim().split(/(?<=[.!?;]) /)){
  const last=parts.length-1;
  if(last>=0&&parts[last].length+sentence.length<410)parts[last]+=' '+sentence;
  else parts.push(sentence);
 }
 return parts;
}
const option=z.string().trim().min(1).max(240);
const id=z.union([z.number().int(),z.string().regex(/^\d+$/).transform(Number)]);
const schema=z.object({
 question:z.string().trim().min(12).max(500),options:z.tuple([option,option]),
 index:id.refine(n=>n===0||n===1),hint:option,why:z.string().trim().min(5).max(600),source:id
});
export function parseQuick(raw:string,parts:string[],previous=''){
 const q=schema.parse(JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1)));
 const quote=parts[q.source-1];
 if(!quote||quote.length<12)throw Error('source');
 const clean=(v:string)=>v.normalize('NFC').replace(/\s+/g,' ').toLowerCase().trim();
 if(clean(q.options[0])===clean(q.options[1])||clean(q.question)===clean(previous))throw Error('question');
 return {...q,quote,correct:q.options[q.index]};
}
