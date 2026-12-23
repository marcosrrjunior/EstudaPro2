import {unzipSync} from 'fflate';
import {Decompress} from 'fzstd';
import {decodeHTML} from 'entities';
import {FLASHCARD_FILE_LIMIT} from './flashcard-import-limits';
// @ts-expect-error The inline distribution uses the same API and embeds the SQLite binary.
import inlineSql from 'sql.js/dist/sql-wasm-inline.js';
const initSql:typeof import('sql.js')=inlineSql;
const maxDB=48*1024*1024;
const formats=['collection.anki21b','collection.anki21','collection.anki2'];
export type AnkiResult={cards:{front:string;back:string}[]; skipped:number};
class ImportError extends Error {}
function unpack(bytes:Uint8Array){
 const sizes=new Map<string,number>();
 const files=unzipSync(bytes,{filter:entry=>{
  if(!formats.includes(entry.name))return false;
  if(sizes.has(entry.name)||entry.originalSize>maxDB)throw new ImportError('Coleção muito grande ou inválida. Exporte um baralho menor.');
  sizes.set(entry.name,entry.originalSize);
  return true;
 }});
 // Modern packages include a compatibility notice in a legacy database.
 const name=formats.find(key=>files[key]);
 if(!name)throw new ImportError('Nenhuma coleção Anki encontrada. Exporte um baralho como .apkg.');
 const file=files[name];
 if(name!==formats[0])return file;
 const chunks:Uint8Array[]=[];
 let size=0;
 const stream=new Decompress(chunk=>{
  size+=chunk.length;
  if(size>maxDB)throw new ImportError('Coleção acima de 48 MB descompactada. Exporte um baralho menor.');
  chunks.push(chunk.slice());
 });
 stream.push(file,true);
 const data=new Uint8Array(size);
 let offset=0;
 for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.length;}
 return data;
}
function plain(value:string){
 return decodeHTML(value.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'')
  .replace(/<br\s*\/?>|<\/(?:p|div|li|tr)>/gi,'\n')
  .replace(/<\/?[a-z][^>]*>/gi,'').replace(/\[sound:[^\]]*\]/gi,''))
  .replace(/\u00a0/g,' ').replace(/\n{3,}/g,'\n\n').trim();
}
function convert(fields:string,ord:number){
 const [first,second='']=fields.split('\x1f',2);
 const front=plain(first),back=plain(second);
 if(!/\{\{c\d+::/i.test(front)){
  if(ord>1)return null;
  return ord===1?{front:back,back:front}:{front,back};
 }
 const answers:string[]=[];
 const question=front.replace(/\{\{c(\d+)::([^{}]*?)\}\}/gi,(_,num,body:string)=>{
  const [answer,hint]=body.split('::');
  if(Number(num)!==ord+1)return answer;
  answers.push(answer);
  return '['+(hint||'…')+']';
 });
 if(!answers.length||/\{\{c\d+::/i.test(question))return null;
 return {front:question,back:[answers.join(' · '),back].filter(Boolean).join('\n')};
}
export async function readAnki(bytes:Uint8Array):Promise<AnkiResult>{
 try{
  const data=unpack(bytes);
  if(new TextDecoder().decode(data.subarray(0,16))!=='SQLite format 3\0')throw new Error();
  const SQL=await initSql();
  const db=new SQL.Database(data);
  try{
   db.run('PRAGMA trusted_schema=OFF; PRAGMA query_only=ON;');
   const tables=db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('notes','cards') AND upper(sql) LIKE 'CREATE TABLE%'");
   if(tables[0]?.values.length!==2)throw new Error();
   const rows=db.prepare('SELECT n.flds,c.ord FROM cards c JOIN notes n ON n.id=c.nid ORDER BY c.id');
   const cards:AnkiResult['cards']=[];
   let skipped=0,total=0;
   try{
    while(rows.step()){
     if(cards.length+skipped>=FLASHCARD_FILE_LIMIT)throw new ImportError('O pacote excede 10.000 cartões. Exporte baralhos menores.');
     const [fields,ord]=rows.get();
     if(typeof fields!=='string'||typeof ord!=='number'||fields.length>100000){skipped++;continue;}
     total+=fields.length;
     if(total>maxDB)throw new ImportError('Muito texto no pacote. Exporte um baralho menor.');
     const card=convert(fields,ord);
     if(!card?.front||!card.back||card.front.length>1000||card.back.length>6000){skipped++;continue;}
     cards.push(card);
    }
   }finally{rows.free();}
   if(!cards.length)throw new ImportError('Nenhum cartão de texto compatível. Confira se há perguntas e respostas em texto ou lacunas simples.');
   return {cards,skipped};
  }finally{db.close();}
 }catch(error){
  if(error instanceof ImportError)throw error;
  throw new Error('Não foi possível ler o pacote Anki. Exporte novamente como .apkg, sem mídia ou com compatibilidade com versões anteriores.');
 }
}
