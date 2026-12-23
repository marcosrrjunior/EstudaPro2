import {useEffect,useState} from 'react';
import type {PDFDocumentProxy,PDFDocumentLoadingTask} from 'pdfjs-dist';
type PdfEngine=typeof import('pdfjs-dist');

export function usePdfDocument(documentId:string,openingPage:number,onReady:(page:number)=>void,native?:string[]){
 const [engine,setEngine]=useState<PdfEngine|null>(null),[pdf,setPdf]=useState<PDFDocumentProxy|null>(null);
 const [error,setError]=useState(''),[progress,setProgress]=useState(0);
 const [passwordPrompt,setPasswordPrompt]=useState<{update:(value:string)=>void;incorrect:boolean}|null>(null);
  useEffect(()=>{
    let alive=true,task:PDFDocumentLoadingTask|undefined;
    void(async()=>{
      try{
        const library=await import('pdfjs-dist/legacy/build/pdf.mjs');if(!alive)return;
        library.GlobalWorkerOptions.workerSrc='/pdfjs/pdf.worker.min.mjs?compat=1&v='+library.version;
        task=library.getDocument({url:`/api/pdfs/${documentId}/content`,withCredentials:true,enableXfa:false,cMapUrl:'/pdfjs/cmaps/',cMapPacked:true,standardFontDataUrl:'/pdfjs/standard_fonts/',wasmUrl:'/pdfjs/wasm/',iccUrl:'/pdfjs/iccs/',canvasMaxAreaInBytes:16*1024*1024,disableAutoFetch:true,disableStream:true});
        task.onProgress=({loaded,total}:{loaded:number;total:number})=>{if(alive)setProgress(total?Math.min(100,Math.round(loaded/total*100)):0);};
        task.onPassword=(update:(value:string)=>void,reason:number)=>{if(alive)setPasswordPrompt({update,incorrect:reason===2});};
        const loaded=await task.promise;if(!alive)return;
        const start=Math.max(1,Math.min(openingPage,loaded.numPages));
        for(const ref of native??[])loaded.annotationStorage.setValue(ref,{noView:true});
        setEngine(library);setPdf(loaded);onReady(start);setPasswordPrompt(null);setProgress(100);
      }catch(error){if(alive){setError(error instanceof Error&&error.name==='InvalidPDFException'?'Não foi possível interpretar este PDF. O arquivo pode estar incompleto ou corrompido.':'Não foi possível abrir o PDF. Volte à lista e tente novamente.');}}
    })();
    return()=>{alive=false;void task?.destroy().catch(()=>{});};
  },[documentId,openingPage,onReady,native]);

 return {engine,pdf,error,progress,passwordPrompt,submitPassword:(value:string)=>{passwordPrompt?.update(value);setPasswordPrompt(null);}};
}
