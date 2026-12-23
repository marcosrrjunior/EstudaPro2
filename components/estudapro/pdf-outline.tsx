'use client';
import {Loading} from './primitives';
import {useEffect,useState} from 'react';
import type {PDFDocumentProxy} from 'pdfjs-dist';
type Outline=Awaited<ReturnType<PDFDocumentProxy['getOutline']>>;
type Entry=NonNullable<Outline>[number];
export function PdfOutline({pdf,onGo}:{pdf:PDFDocumentProxy;onGo:(page:number)=>void}){
 const [items,S]=useState<Outline>([]),[loading,L]=useState(true),[error,E]=useState(''),[retry,R]=useState(0);
 useEffect(()=>{let live=true;L(true);E('');pdf.getOutline().then(items=>{if(live)S(items)}).catch(()=>{if(live)E('Não foi possível carregar o sumário.')}).finally(()=>{if(live)L(false)});return()=>{live=false}},[pdf,retry]);
 async function go(item:Entry){try{E('');const dest=typeof item.dest==='string'?await pdf.getDestination(item.dest):item.dest;if(!dest){E('Este tópico não aponta para uma página interna.');return}const ref=dest[0];const index=typeof ref==='number'?ref:await pdf.getPageIndex(ref);if(index<0||index>=pdf.numPages)throw Error();onGo(index+1)}catch{E('Não foi possível localizar a página deste tópico.')}}
 function tree(nodes:NonNullable<Outline>){return <ul>{nodes.map((item,i)=><li key={i}>{item.items?.length?<details><summary>{item.title}</summary>{item.dest&&<button className="text-action" onClick={()=>void go(item)}>Abrir início de {item.title}</button>}{tree(item.items)}</details>:<button className="text-action" onClick={()=>void go(item)}>{item.title||'Sem título'}</button>}</li>)}</ul>}
 return <div className="pdf-outline">{loading?<Loading label="Carregando sumário"/>:items?.length?tree(items):<p>Este PDF não possui sumário interno. Use a busca ou o número da página para navegar.</p>}{error&&<p role="alert">{error} <button onClick={()=>R(n=>n+1)}>Tentar novamente</button></p>}</div>
}
