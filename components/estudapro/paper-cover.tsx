import {useEffect,useRef,useState} from 'react';
import type {PdfDocument} from '@/lib/pdf-types';
import {folderTone} from '@/lib/library-colors';

// Decode at most one first page at a time. Do not persist private pages on disk.
let queue=Promise.resolve();
const cache=new Map<string,string>();
export function PaperCover({pdf,user}:{pdf:PdfDocument;user:string}){
 const ref=useRef<HTMLSpanElement>(null),[image,setImage]=useState('');
 useEffect(()=>{
  const node=ref.current;if(!node)return;
  const key=user+':'+pdf.id+':'+pdf.created_at;
  let canvas:HTMLCanvasElement|undefined;
  let live=true,task:import('pdfjs-dist').PDFDocumentLoadingTask|undefined;
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(e=>e.isIntersecting))return;
   observer.disconnect();
   queue=queue.then(async()=>{
    if(!live)return;
    const hit=cache.get(key);if(hit){setImage(hit);return}
    try{
     const lib=await import('pdfjs-dist/legacy/build/pdf.mjs');if(!live)return;
     lib.GlobalWorkerOptions.workerSrc='/pdfjs/pdf.worker.min.mjs?compat=1&v='+lib.version;
     task=lib.getDocument({url:'/api/pdfs/'+pdf.id+'/content',withCredentials:true,disableAutoFetch:true,disableStream:true,enableXfa:false,cMapUrl:'/pdfjs/cmaps/',cMapPacked:true,standardFontDataUrl:'/pdfjs/standard_fonts/',canvasMaxAreaInBytes:4194304});
     const doc=await task.promise,page=await doc.getPage(1);
     if(!live)return;
     const size=page.getViewport({scale:1}),viewport=page.getViewport({scale:Math.min(360/size.width,520/size.height)});
     canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;
     await page.render({canvas,viewport}).promise;
     if(!live)return;
     const url=canvas.toDataURL('image/webp',.84);
     if(cache.size>=32)cache.delete(cache.keys().next().value!);
     cache.set(key,url);setImage(url);
    }catch{/* Password protected or unavailable: keep the title cover. */}
    finally{if(canvas){canvas.width=canvas.height=0;canvas=undefined}await task?.destroy().catch(()=>{});task=undefined}
   });
  },{rootMargin:'80px'});
  observer.observe(node);
  return()=>{live=false;observer.disconnect();void task?.destroy().catch(()=>{});task=undefined};
 },[pdf.id,pdf.created_at,user]);
 return <span className="paper-cover" aria-hidden="true" data-folder-tone={folderTone(pdf.id)} ref={ref}>{image?<img alt="" loading="lazy" decoding="async" src={image}/>:<strong>{pdf.title}</strong>}</span>
}
export function ReadingProgress({pdf}:{pdf:PdfDocument}){
 const value=pdf.total_pages?Math.min(100,Math.round(100*pdf.current_page/pdf.total_pages)):0;
 return <span className="paper-progress"><progress aria-label="Progresso de leitura" value={value} max={100}/>{value}%</span>
}
