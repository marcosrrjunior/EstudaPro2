import {useEffect,useRef,useState} from 'react';
import type {RenderTask,PDFPageProxy} from 'pdfjs-dist';
import type {PdfDocument} from '@/lib/pdf-types';
import {canvasRatio} from '@/lib/pdf-resources';
import {usePdfDocument} from './use-pdf-document';

export function PdfConsult({file,replace,back}:{file:PdfDocument;replace:()=>void;back:()=>void}){
 const [page,go]=useState(file.current_page||1);
 const [failure,fail]=useState(false),[loading,wait]=useState(true);
 const {pdf,error,progress,passwordPrompt,submitPassword}=usePdfDocument(file.id,file.current_page||1,go);
 const out=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!pdf||!out.current)return;
  const node=out.current;
  let live=true,task:RenderTask|undefined,source:PDFPageProxy|undefined;
  const canvas=document.createElement('canvas');
  wait(true);fail(false);
  async function paint(){
   try{
    const item=await pdf!.getPage(page);source=item;
    if(!live){item.cleanup();return}
    const base=item.getViewport({scale:1});
    const view=item.getViewport({scale:canvasRatio(base.width,base.height,2,1450000)});
    canvas.width=Math.max(1,Math.ceil(view.width));canvas.height=Math.max(1,Math.ceil(view.height));
    canvas.setAttribute('aria-label','Página '+page+' de '+file.title);
    task=item.render({canvas,canvasContext:canvas.getContext('2d')!,viewport:view});
    await task.promise;
    if(live){node.replaceChildren(canvas);node.scrollTop=0;wait(false)}
   }catch{if(live){fail(true);wait(false)}}
   finally{source?.cleanup()}
  }
  void paint();
  return ()=>{live=false;task?.cancel();canvas.remove();canvas.width=canvas.height=0;source?.cleanup()};
 },[pdf,page,file.title]);
 return <div className="sb-consult">
 <div><button onClick={back}>‹ Biblioteca</button><button onClick={replace}>Abrir no leitor</button></div>
 {error?<p role="alert">{error}</p>:passwordPrompt?<form onSubmit={e=>{e.preventDefault();submitPassword(String(new FormData(e.currentTarget).get('password')))}}><label>{passwordPrompt.incorrect?'Senha incorreta':'Senha do PDF'}<input required name="password" type="password"/></label><button>Continuar</button></form>:
 !pdf?<p role="status">Abrindo… {progress}%</p>:<>
 <form key={page} onSubmit={e=>{e.preventDefault();const n=Number(new FormData(e.currentTarget).get('page'));if(Number.isInteger(n)&&n>=1&&n<=pdf.numPages)go(n)}}>
 <button type="button" aria-label="Página anterior" disabled={page<=1} onClick={()=>go(page-1)}>‹</button>
 <input aria-label="Número da página" name="page" type="number" required min={1} max={pdf.numPages} defaultValue={page}/> / {pdf.numPages}
 <button>Ir</button><button type="button" aria-label="Próxima página" disabled={page>=pdf.numPages} onClick={()=>go(page+1)}>›</button>
 </form>
 {failure?<p role="alert">Não foi possível renderizar esta página.</p>:loading&&<small role="status">Preparando página…</small>}
 <div className="sb-preview" ref={out}/>
 </>}
 </div>
}
