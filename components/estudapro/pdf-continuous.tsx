'use client';
import {settings,remember} from '@/lib/pdf-side';
import {forwardRef,useCallback,useEffect,useImperativeHandle,useLayoutEffect,useMemo,useRef,useState} from 'react';
import type {PDFDocumentProxy} from 'pdfjs-dist';
import type {PdfSearchFocus} from './pdf-search-highlights';
import {PdfPage,type PdfEngine,type PdfTool} from './pdf-page';
import {pdfLayout,pageAtOffset,type PageSize,type PdfColor,type PdfAnnotation,type AnnotationInput} from '@/lib/pdf-annotations';
import {createRenderQueue,canvasPixelLimit} from '@/lib/pdf-resources';
import type {PdfInputMode} from '@/lib/pdf-input';
import {usePdfInput} from './use-pdf-input';
import {PdfSelectionHandles} from './pdf-selection-handles';
import {selectionGeometry} from '@/lib/pdf-text-selection';
import type {InkMode,EraserMode} from '@/lib/pdf-ink';
export interface PdfViewportHandle {go:(page:number,mark?:{x:number;y:number})=>void;read:()=>AnnotationInput[];}
interface Props {
  positionKey:string;resume:boolean;
  spotlight?:string;
  searchFocus?:PdfSearchFocus|null;
  pdf:PDFDocumentProxy;engine:PdfEngine;initialPage:number;initialY?:number;zoom:string;rotation:number;tool:PdfTool;color:PdfColor;inkWidth:number;inkMode:InkMode;eraserMode:EraserMode;eraserSize:number;
  inputMode:PdfInputMode;annotations:PdfAnnotation[];pending:Record<string,unknown>;enabled:boolean;
  onApply:(inputs:AnnotationInput[],removed:string[])=>void;onGesture:(active:boolean)=>void;onPenEraser:(active:boolean)=>void;
  onPage:(page:number,text:string)=>void;onSelection:(selected:boolean)=>void;onCreate:(input:AnnotationInput)=>void;onEdit:(input:AnnotationInput)=>void;onError:(error:string)=>void;
}

// Restrict the selection to text nodes from PDF.js, so margins and inter-line
// gaps are not painted. Rectangle geometry is stored independent of screen size.
function selectedText(root:HTMLDivElement,rotation:number,color:PdfColor):AnnotationInput[]{
  const selection=window.getSelection();if(!selection?.rangeCount||selection.isCollapsed)return [];
  const range=selection.getRangeAt(0),result:AnnotationInput[]=[];
  for(const page of root.querySelectorAll<HTMLDivElement>('[data-pdf-page]')){
    const layer=page.querySelector('.textLayer');if(!layer)continue;
    const {quote,rects:merged}=selectionGeometry(layer,range,page.getBoundingClientRect(),rotation);
    if(merged.length&&quote){if(merged.length>200||quote.length>4000)throw new Error('Selecione um trecho menor para marcar (até 4.000 caracteres por página).');result.push({id:crypto.randomUUID(),kind:'highlight',page:Number(page.dataset.pdfPage),color,quote,rects:merged});}
  }
  return result;
}

export const PdfContinuous=forwardRef<PdfViewportHandle,Props>(function PdfContinuous({positionKey,resume,spotlight,searchFocus,pdf,engine,initialPage,initialY,zoom,rotation,tool,color,inkWidth,inkMode,eraserMode,eraserSize,inputMode,annotations,pending,enabled,onPage,onSelection,onCreate,onEdit,onError,onApply,onGesture,onPenEraser},ref){
  const renderQueue=useMemo(()=>createRenderQueue(2),[pdf]);
  const inputHandlers=usePdfInput(tool,inputMode);
  const stage=useRef<HTMLDivElement>(null),selection=useRef<AnnotationInput[]>([]),initialized=useRef(false),frame=useRef(0);
  const [sizes,setSizes]=useState<Record<number,PageSize>>({}),[fallback,setFallback]=useState<PageSize>({width:612,height:792});
  const [view,setView]=useState({top:0,height:700,width:800}),[texts,setTexts]=useState<Record<number,string>>({});
  const layout=useMemo(()=>pdfLayout(pdf.numPages,sizes,fallback,view.width,zoom,rotation),[pdf.numPages,sizes,fallback,view.width,zoom,rotation]);
  const [saved]=useState(()=>resume?settings(positionKey):{});
  const previous=useRef<typeof layout|null>(null),layoutRef=useRef(layout);layoutRef.current=layout;
  const measure=useCallback(()=>{const element=stage.current;if(!element)return;const css=getComputedStyle(element);setView({top:element.scrollTop,height:element.clientHeight,width:Math.max(160,element.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight))});},[]);
  useEffect(()=>{const element=stage.current;if(!element)return;const observer=new ResizeObserver(measure);observer.observe(element);measure();return()=>{observer.disconnect();cancelAnimationFrame(frame.current);};},[measure]);
  useEffect(()=>{let alive=true;void pdf.getPage(initialPage).then(page=>{if(!alive)return;const base=page.getViewport({scale:1});const size={width:base.width,height:base.height};setFallback(size);setSizes(all=>({...all,[initialPage]:size}));}).catch(()=>onError('Não foi possível preparar a página inicial.'));return()=>{alive=false;};},[pdf,initialPage,onError]);
  useLayoutEffect(()=>{
    const element=stage.current;if(!element)return;
    const old=previous.current;
    if(!initialized.current){
      const start=layout.pages[Math.max(0,initialPage-1)];
      if(start&&saved.page===initialPage&&Number.isFinite(saved.offset)&&Math.abs(saved.offset)<=1){
        element.scrollTop=start.top+start.height*saved.offset;
        if(Number.isFinite(saved.left))element.scrollLeft=element.scrollWidth*saved.left;
      }else element.scrollTop=start?start.top+Math.max(0,(initialY??0)*start.height-element.clientHeight*.35):0;
      initialized.current=true;
    }
    else if(old&&old!==layout){const index=pageAtOffset(old.pages,element.scrollTop),fraction=(element.scrollTop-old.pages[index].top)/old.pages[index].height;element.scrollTop=layout.pages[index].top+fraction*layout.pages[index].height;}
    previous.current=layout;measure();
  },[layout,initialPage,initialY,measure]);
  const onSize=useCallback((page:number,size:PageSize)=>setSizes(all=>all[page]?.width===size.width&&all[page]?.height===size.height?all:{...all,[page]:size}),[]);
  const onRendered=useCallback((page:number,text:string|null)=>setTexts(all=>{if(text===null){if(!(page in all))return all;const next={...all};delete next[page];return next;}return all[page]===text?all:{...all,[page]:text};}),[]);
  const centeredImport=useRef(false);
  useLayoutEffect(()=>{
    const element=stage.current,start=layout.pages[initialPage-1];
    if(initialY===undefined||centeredImport.current||!element||!start||texts[initialPage]===undefined)return;
    centeredImport.current=true;
    element.scrollTop=start.top+Math.max(0,initialY*start.height-element.clientHeight*.35);
    measure();
  },[texts,layout,initialPage,initialY,measure]);
  const atBottom=view.top>0&&view.top+view.height>=layout.height-2;
  const active=atBottom?pdf.numPages:pageAtOffset(layout.pages,view.top+Math.min(view.height*.2,140))+1;
  useEffect(()=>{if(texts[active]!==undefined)onPage(active,texts[active]);},[active,texts,onPage]);
  useLayoutEffect(()=>{
    const el=stage.current;if(!el)return;
    let timer=0;
    function save(){
      if(!el)return;
      const current=layoutRef.current,top=el.scrollTop;
      const page=top>0&&top+el.clientHeight>=current.height-2?pdf.numPages:pageAtOffset(current.pages,top+Math.min(el.clientHeight*.2,140))+1;
      const box=current.pages[page-1];
      if(box&&box.height&&el.scrollWidth)remember(positionKey,{page,offset:(top-box.top)/box.height,left:el.scrollLeft/el.scrollWidth});
    }
    const schedule=()=>{clearTimeout(timer);timer=window.setTimeout(save,240)};
    el.addEventListener('scroll',schedule,{passive:true});window.addEventListener('pagehide',save);
    return ()=>{clearTimeout(timer);save();el.removeEventListener('scroll',schedule);window.removeEventListener('pagehide',save)};
  },[positionKey,pdf]);
  const go=useCallback((page:number,mark?:{x:number;y:number})=>{const index=Math.max(0,Math.min(pdf.numPages-1,page-1));const el=stage.current,box=layoutRef.current.pages[index];
    if(el)el.scrollTo({top:box.top+(mark?Math.max(0,box.height*mark.y-el.clientHeight*.23):0),
      left:mark&&el.scrollWidth>el.clientWidth?box.width*mark.x-el.clientWidth*.16:el.scrollLeft});
    measure();},[pdf.numPages,measure]);
  const capture=useCallback(()=>{try{selection.current=stage.current?selectedText(stage.current,rotation,color):[];onSelection(selection.current.length>0);}catch(error){selection.current=[];onSelection(false);onError(error instanceof Error?error.message:'Não foi possível selecionar o texto.');}},[rotation,color,onSelection,onError]);
  useEffect(()=>{let pending=0;const changed=()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(capture)};document.addEventListener('selectionchange',changed);return()=>{cancelAnimationFrame(pending);document.removeEventListener('selectionchange',changed)};},[capture]);
  useImperativeHandle(ref,()=>({go,read:()=>selection.current}),[go]);
  const start=pageAtOffset(layout.pages,Math.max(0,view.top-200)),end=Math.min(start+11,pageAtOffset(layout.pages,view.top+view.height+200));
  const pages=Array.from({length:end-start+1},(_,i)=>start+i+1);
  const byPage=useMemo(()=>{const map=new Map<number,PdfAnnotation[]>();for(const item of annotations)map.set(item.page,[...(map.get(item.page)??[]),item]);return map;},[annotations]);
  return <div ref={stage} {...inputHandlers} onCopy={event=>{
    const current=window.getSelection();
    if(!current?.rangeCount||current.isCollapsed||!event.currentTarget.contains(current.getRangeAt(0).commonAncestorContainer))return;
    try{
      const quote=selectedText(event.currentTarget,rotation,color).map(item=>item.kind==='highlight'?item.quote:'').join('\n');
      if(quote){event.clipboardData.setData('text/plain',quote);event.preventDefault()}
    }catch{ /* Keep native copy for selections beyond annotation limits. */ }
  }} className={'pdf-stage pdf-continuous pdf-input-'+inputMode+' pdf-active-'+tool} role="region" tabIndex={0} aria-keyshortcuts="PageUp PageDown ArrowLeft ArrowRight" aria-label="Leitura com rolagem vertical. Use Page Down e Page Up para rolar; setas esquerda e direita para trocar de página." onScroll={()=>{cancelAnimationFrame(frame.current);frame.current=requestAnimationFrame(measure);}} onKeyDown={event=>{
    if(event.target!==event.currentTarget||window.getSelection()?.toString())return;
    if(event.key==='ArrowRight'){event.preventDefault();go(active+1);}else if(event.key==='ArrowLeft'){event.preventDefault();go(active-1);}
  }}>
    <div className="pdf-pages" style={{width:layout.width,height:layout.height}}>
      {pages.map(page=><PdfPage spotlight={spotlight} searchFocus={searchFocus} key={page} renderQueue={renderQueue} pixelLimit={canvasPixelLimit(pages.length)} inputMode={inputMode} pdf={pdf} engine={engine} number={page} layout={layout.pages[page-1]} rotation={rotation} tool={tool} color={color} inkWidth={inkWidth} inkMode={inkMode} eraserMode={eraserMode} eraserSize={eraserSize} onApply={onApply} onGesture={onGesture} onPenEraser={onPenEraser} annotations={byPage.get(page)??[]} pending={pending} enabled={enabled} onSize={onSize} onRendered={onRendered} onCreate={onCreate} onEdit={onEdit}/>)}
    </div>
    <PdfSelectionHandles rotation={rotation} stage={stage} active={tool==='select'||tool==='highlight'} layoutKey={zoom+':'+rotation+':'+view.width}/>
  </div>;
});
