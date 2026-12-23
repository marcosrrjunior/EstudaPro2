import type {PdfDocument} from './pdf-types';

export type Position={page:number;total:number};
type Draft=Position&{revision:number};
const prefix=(owner:string)=>'ep:position:'+encodeURIComponent(owner)+':';
const key=(owner:string,id:string)=>prefix(owner)+id;
const active=new Set<string>();
const sending=new Map<string,Promise<PdfDocument>>();
export function pendingPosition(owner:string,id:string):Draft|null{
 try{
  const d=JSON.parse(localStorage.getItem(key(owner,id))||'null');
  if(d&&[d.page,d.total,d.revision].every(Number.isSafeInteger)&&d.page>=1&&d.page<=d.total&&d.total<=100000&&d.revision>=0)return d;
 }catch{}
 return null;
}
export function stagePosition(owner:string,id:string,draft:Draft){
 try{localStorage.setItem(key(owner,id),JSON.stringify(draft));return true}catch{return false}
}
export function discardPosition(owner:string,id:string,draft:Draft){
 const current=pendingPosition(owner,id);
 if(current&&current.revision===draft.revision&&current.page===draft.page&&current.total===draft.total){
  try{localStorage.removeItem(key(owner,id))}catch{}
 }
}
export function trackPosition(owner:string,id:string){
 const k=key(owner,id);active.add(k);
 return ()=>{active.delete(k)};
}
export class PositionConflict extends Error{
 constructor(public latest?:PdfDocument){super('A posição mudou em outro dispositivo.')}
}
export async function sendPosition(owner:string,id:string,draft:Draft):Promise<PdfDocument>{
 const k=key(owner,id);
 const inFlight=sending.get(k);
 if(inFlight){
  const doc=await inFlight;
  if(doc.current_page===draft.page&&doc.total_pages===draft.total)return doc;
  throw new PositionConflict(doc);
 }
 const job=(async()=>{
  const response=await fetch('/api/pdfs/'+id,{method:'PATCH',keepalive:true,signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/json'},body:JSON.stringify({current_page:draft.page,total_pages:draft.total,revision:draft.revision})});
  const data=await response.json() as {document?:PdfDocument};
  const doc=data.document;
  if(response.status===409&&(!doc||doc.current_page!==draft.page||doc.total_pages!==draft.total))throw new PositionConflict(doc);
  if(!doc||doc.id!==id||(!response.ok&&response.status!==409))throw Error();
  if(doc.current_page!==draft.page||doc.total_pages!==draft.total)throw new PositionConflict(doc);
  discardPosition(owner,id,draft);
  return doc;
 })();
 sending.set(k,job);
 try{return await job}finally{sending.delete(k)}
}
export async function retryPositions(owner:string,updated:(doc:PdfDocument)=>void){
 const ids:string[]=[];
 try{
  const start=prefix(owner);
  for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i);
   if(k?.startsWith(start))ids.push(k.slice(start.length));
  }
 }catch{return}
 for(const id of ids){
  if(!/^[a-f0-9-]{36}$/i.test(id)||active.has(key(owner,id))||sending.has(key(owner,id)))continue;
  const draft=pendingPosition(owner,id);
  if(!draft)continue;
  try{updated(await sendPosition(owner,id,draft))}catch{/* Retry after reconnect; never force a newer revision. */}
 }
}
