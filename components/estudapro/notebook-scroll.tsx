import {useEffect,useRef,useState} from 'react';
import type {Highlight} from '@/lib/editorial';

type Page={rows:Highlight[];more:boolean};
type Tail={base:Highlight[];items:Highlight[];next:number;more:boolean};

export function useNotebookScroll(enabled:boolean,base:Highlight[]|null,more:boolean,query:string,offset:number,paused:boolean){
 const [tail,setTail]=useState<Tail|null>(null);
 const [phase,setPhase]=useState<'idle'|'fetch'|'error'>('idle');
 const origin=useRef({base,query,offset});
 const seen=useRef(new Set<string>());
 const edge=useRef<HTMLDivElement>(null);
 const current=enabled&&tail?.base===base?tail:null;
 const next=current?.next??offset+30;
 const available=current?.more??more;
 const ready=enabled&&!paused&&!!base&&available;
 const sameBase=origin.current.base===base&&origin.current.query===query&&origin.current.offset===offset;
 useEffect(()=>{
  origin.current={base,query,offset};
  seen.current=new Set(enabled?base?.map(row=>row.id):[]);
  setTail(null);setPhase('idle');
 },[base,query,offset,enabled]);
 useEffect(()=>{
  if(!ready||phase!=='idle'||!edge.current||typeof IntersectionObserver==='undefined')return;
  let live=true;
  const observer=new IntersectionObserver(entries=>{
   if(live&&entries.some(entry=>entry.isIntersecting))setPhase('fetch');
  },{rootMargin:'0px 0px 600px 0px'});
  observer.observe(edge.current);
  return ()=>{live=false;observer.disconnect()};
 },[ready,phase,next,base]);
 useEffect(()=>{
  if(!sameBase||!ready||!base||phase!=='fetch')return;
  const controller=new AbortController();
  const {signal}=controller;
  async function append(first:Highlight[]){
   try{
    const response=await fetch('/api/notebooks?'+query+'&offset='+next,{cache:'no-store',signal});
    if(!response.ok)throw Error();
    const data=await response.json() as Page;
    if(signal.aborted)return;
    const items=current?.items??first;
    const additions=data.rows.filter(row=>{
     if(seen.current.has(row.id))return false;
     seen.current.add(row.id);return true;
    });
    setTail({base:first,items:items.concat(additions),next:next+data.rows.length,more:data.more&&data.rows.length>0});
    setPhase('idle');
   }catch{if(!signal.aborted)setPhase('error')}
  }
  void append(base);
  return ()=>controller.abort();
 },[base,ready,phase,next,query,current,sameBase]);
 return {items:current?.items??base,footer:enabled&&base?.length?
  <div ref={edge} className="ed-edge" role="status" aria-busy={phase==='fetch'}>
   {!available?'Fim dos grifos':phase==='fetch'?'Carregando mais grifos…':<button className="paper-toggle" onClick={()=>setPhase('fetch')}>{phase==='error'?'Falha ao carregar. Tentar novamente':'Carregar mais grifos'}</button>}
  </div>:null};
}
