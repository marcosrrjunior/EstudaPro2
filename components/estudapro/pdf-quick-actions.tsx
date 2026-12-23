import {useSelectionMenu} from './use-selection-menu';
import {useEffect,useState} from 'react';
import type {AnnotationInput} from '@/lib/pdf-annotations';
export type Highlight=Extract<AnnotationInput,{kind:'highlight'}>;
import {useTutorProfile} from './tutor-profile';
export function QuickActions({subject,read,act}:{subject:string|null;read:()=>Highlight[];act:(items:Highlight[],action:string,book?:string)=>void}){
 const {enabled:tutorEnabled}=useTutorProfile('',0);

 const [more,expand]=useState(false);
 const [books,setBooks]=useState<{id:string;name:string}[]>();
 const [error,fail]=useState(false);
 useEffect(()=>{
  if(!more)return;
  const controller=new AbortController();
  fetch('/api/notebooks',{signal:controller.signal}).then(async r=>{
   if(!r.ok)throw Error();
   const data=await r.json() as {books:{id:string;name:string;subject_id:string|null}[]};
   setBooks(data.books.filter(b=>b.subject_id===subject));
  }).catch(()=>{if(!controller.signal.aborted)fail(true)});
  return()=>controller.abort();
 },[more,subject]);

 const items=read();
 const menu=useSelectionMenu(items.length>0);
 if(!items.length)return null;
 return <div className="pdf-quick" role="group" aria-label="Ações da seleção" ref={menu}>
  <button onMouseDown={e=>e.preventDefault()} onClick={()=>act(read(),'mark')}>Grifar</button>
  <button onMouseDown={e=>e.preventDefault()} onClick={()=>act(read(),'line')}>Sublinhar</button>
  <button onMouseDown={e=>e.preventDefault()} onClick={()=>act(read(),'card')}>Flashcard</button>
  {tutorEnabled&&<button onMouseDown={e=>e.preventDefault()} onClick={()=>act(read(),'tutor')}>Tutor</button>}
  <button onMouseDown={e=>e.preventDefault()} aria-label="Mais ações" aria-expanded={more} onClick={()=>expand(!more)}>•••</button>
  {more&&<div>
   <button onMouseDown={e=>e.preventDefault()} onClick={()=>act(read(),'copy')}>Copiar</button>
   <button onMouseDown={e=>e.preventDefault()} onClick={()=>act(read(),'note')}>Nota</button>
   <strong>Enviar ao caderno</strong>
   {books?.map(b=><button onMouseDown={e=>e.preventDefault()} key={b.id} onClick={()=>act(read(),'book',b.id)}>{b.name}</button>)}
   <small>{error?'Falha ao consultar cadernos.':!books?'Buscando…':!books.length?'Crie um caderno desta disciplina em Cadernos.':''}</small>
  </div>}
 </div>
}
