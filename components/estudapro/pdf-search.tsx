'use client';
import {escapeRef} from './interaction';
import {useEffect,useRef,useState} from 'react';
import type {PDFDocumentProxy} from 'pdfjs-dist';
import {ArrowLeft,ArrowRight,Search,X} from './study-icons';
import {searchPdf,type PdfSearchHit} from '@/lib/pdf-search';
import './pdf-search.css';
import type {PdfSearchFocus} from './pdf-search-highlights';
export function PdfSearch({pdf,onGo,onClose,onFocus}:{onFocus:(focus:PdfSearchFocus|null)=>void;pdf:PDFDocumentProxy;onGo:(page:number)=>void;onClose:()=>void}){
 const [query,setQuery]=useState(''),[hits,setHits]=useState<PdfSearchHit[]>([]),[index,setIndex]=useState(0),[busy,setBusy]=useState(false),[progress,setProgress]=useState(0),[message,setMessage]=useState('Digite um termo para pesquisar no texto do PDF.');
 const controller=useRef<AbortController|null>(null),input=useRef<HTMLInputElement>(null);
 useEffect(()=>{input.current?.focus();return()=>controller.current?.abort();},[]);
 function reset(){onFocus(null);controller.current?.abort();setBusy(false);setHits([]);setIndex(0);setMessage('Digite um termo para pesquisar no texto do PDF.');}
 async function search(){
   controller.current?.abort();const run=new AbortController();controller.current=run;
   onFocus(null);setHits([]);setIndex(0);setBusy(true);setProgress(0);setMessage('');
   try{
     const result=await searchPdf(pdf,query,run.signal,n=>{if(!run.signal.aborted)setProgress(n);});
     if(run.signal.aborted)return;
     setHits(result.hits);
     setMessage((result.limited?'Limite de 1.000 resultados atingido. Refine o termo. ':result.hits.length?'':'Nenhum resultado encontrado. ')+(result.failed?`${result.failed} página(s) não puderam ser pesquisadas. `:'')+'Páginas em imagem sem texto exigem OCR.');
     if(result.hits.length){onFocus({query,page:result.hits[0].page,occurrence:0});onGo(result.hits[0].page);}
   }catch{if(!run.signal.aborted)setMessage('Não foi possível concluir a busca. Tente novamente.');}
   finally{if(!run.signal.aborted)setBusy(false);}
 }
 function move(delta:number){const next=(index+delta+hits.length)%hits.length;setIndex(next);onFocus({query,page:hits[next].page,occurrence:hits.slice(0,next).filter(hit=>hit.page===hits[next].page).length});onGo(hits[next].page);}
 const hit=hits[index];
 return <section className="pdf-search-panel" id="pdf-search-panel" aria-label="Busca no documento" ref={escapeRef(()=>onClose())}>
  <form onSubmit={event=>{event.preventDefault();if(query.trim())void search();}}>
   <input ref={input} type="search" aria-label="Texto para buscar no PDF" placeholder="Buscar neste PDF…" maxLength={200} value={query} onChange={event=>{reset();setQuery(event.target.value);}}/>
   {hit&&<span className="pdf-search-count" aria-label={`${index+1} de ${hits.length} resultados`}>{index+1} / {hits.length}</span>}
   <button className="icon-button" type="submit" disabled={!query.trim()||busy} aria-label="Buscar no documento"><Search size={20}/></button>
   <button className="icon-button" type="button" disabled={!hits.length} onClick={()=>move(-1)} aria-label="Resultado anterior"><ArrowLeft size={20}/></button>
   <button className="icon-button" type="button" disabled={!hits.length} onClick={()=>move(1)} aria-label="Próximo resultado"><ArrowRight size={20}/></button>
   <button className="icon-button" type="button" onClick={onClose} aria-label="Fechar busca"><X size={20}/></button>
  </form>
  <div className={hit||message==='Digite um termo para pesquisar no texto do PDF.'?'pdf-search-instruction':undefined} aria-live="polite" role="status">{busy?`Pesquisando página ${progress} de ${pdf.numPages}…`:hit?`${index+1} de ${hits.length} resultados · página ${hit.page}`:message}</div>
  {busy&&<button type="button" className="text-action" onClick={()=>{controller.current?.abort();setBusy(false);setMessage('Busca cancelada.');}}>Cancelar busca</button>}
  {hit&&<details className="pdf-search-details"><summary>Trecho · página {hit.page}</summary><p className="pdf-search-excerpt">{hit.before}<mark>{hit.match}</mark>{hit.after}</p><small>{message}</small></details>}
 </section>;
}
