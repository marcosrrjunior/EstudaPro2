'use client';
import {useCallback,useEffect,useRef,useState,type PointerEvent} from 'react';
import type {PDFDocumentProxy,PDFPageProxy,RenderTask,TextLayer} from 'pdfjs-dist';
import {Loading} from './primitives';
import {RefreshCw} from './study-icons';
import {pdfColorStyle,clampPoint,rotatePoint,rotateRect,fitRect,annotationPayload,inkPathsOf,type PdfColor,type PdfAnnotation,type AnnotationInput,type Point,type PageLayout,type PageSize} from '@/lib/pdf-annotations';
import {inkGesture,eraseInkSet,type InkMode,type EraserMode} from '@/lib/pdf-ink';
import {canvasRatio,type PdfRenderQueue} from '@/lib/pdf-resources';
import {penShortcut,canAnnotate,type PdfInputMode} from '@/lib/pdf-input';
import {PdfSearchHighlights,type PdfSearchFocus} from './pdf-search-highlights';
export type PdfEngine=typeof import('pdfjs-dist');
export type PdfTool='select'|'highlight'|'text'|'ink'|'erase';
export interface PdfPageProps {
  spotlight?:string;
  searchFocus?:PdfSearchFocus|null;
  pdf:PDFDocumentProxy;engine:PdfEngine;number:number;layout:PageLayout;rotation:number;tool:PdfTool;color:PdfColor;inkWidth:number;inkMode:InkMode;eraserMode:EraserMode;eraserSize:number;
  inputMode:PdfInputMode;pixelLimit:number;renderQueue:PdfRenderQueue;annotations:PdfAnnotation[];pending:Record<string,unknown>;enabled:boolean;
  onSize:(page:number,size:PageSize)=>void;onRendered:(page:number,text:string|null)=>void;
  onApply:(inputs:AnnotationInput[],removed:string[])=>void;onGesture:(active:boolean)=>void;onPenEraser:(active:boolean)=>void;
  onCreate:(input:AnnotationInput)=>void;onEdit:(input:AnnotationInput)=>void;
}
export function PdfPage({spotlight,searchFocus,pdf,engine,number,layout,rotation,tool,color,inkWidth,inkMode,eraserMode,eraserSize,inputMode,pixelLimit,renderQueue,annotations,pending,enabled,onSize,onRendered,onCreate,onEdit,onApply,onGesture,onPenEraser}:PdfPageProps){
  const root=useRef<HTMLDivElement>(null),output=useRef<HTMLDivElement>(null),drawing=useRef<{kind:'ink'|'erase';id:number;points:Point[];original?:PdfAnnotation[];working?:PdfAnnotation[]}|null>(null),tap=useRef<(Point & {id:number})|null>(null);
  const [ready,setReady]=useState(false),[error,setError]=useState(''),[attempt,setAttempt]=useState(0),[stroke,setStroke]=useState<Point[]>([]);
  const [preview,setPreview]=useState<PdfAnnotation[]|null>(null),[cursor,setCursor]=useState<Point|null>(null);
  const shortcut=useRef<number|null>(null);
  const resetShortcut=useCallback(()=>{
    if(shortcut.current!==null){shortcut.current=null;onPenEraser(false);setCursor(null);}
  },[onPenEraser]);
  useEffect(()=>{
    const blur=()=>{
      const id=shortcut.current;
      if(id===null)return;
      resetShortcut();cancelGesture();
      if(root.current?.hasPointerCapture(id))root.current.releasePointerCapture(id);
    };
    window.addEventListener('blur',blur);
    return ()=>{window.removeEventListener('blur',blur);resetShortcut();};
  },[resetShortcut,onGesture]);
  const cancelGesture=useCallback(()=>{if(drawing.current){drawing.current=null;onGesture(false);}tap.current=null;setStroke([]);setPreview(null);setCursor(null);},[onGesture]);
  useEffect(()=>{
    const controller=new AbortController();
    const host=output.current;
    let cancelled=false,renderTask:RenderTask|undefined,textLayer:TextLayer|undefined,canvas:HTMLCanvasElement|undefined;
    setReady(false);setError('');onRendered(number,null);
    void(async()=>{
      const release=await renderQueue.acquire(controller.signal);if(!release)return;
      let page:PDFPageProxy|undefined;
      try{
        page=await pdf.getPage(number);if(cancelled)return;
        const base=page.getViewport({scale:1});onSize(number,{width:base.width,height:base.height});
        const viewport=page.getViewport({scale:layout.scale,rotation:(page.rotate+rotation)%360});
        const ratio=canvasRatio(viewport.width,viewport.height,window.devicePixelRatio,pixelLimit);
        canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.floor(viewport.width*ratio));canvas.height=Math.max(1,Math.floor(viewport.height*ratio));canvas.style.width=viewport.width+'px';canvas.style.height=viewport.height+'px';canvas.setAttribute('aria-hidden','true');
        const layer=document.createElement('div');layer.className='textLayer';layer.setAttribute('aria-hidden','true');
        layer.style.setProperty('--total-scale-factor',String(viewport.scale*page.userUnit));layer.style.setProperty('--scale-round-x','1px');layer.style.setProperty('--scale-round-y','1px');
        renderTask=page.render({canvas,viewport,annotationMode:pdf.annotationStorage.size?engine.AnnotationMode.ENABLE_STORAGE:engine.AnnotationMode.ENABLE,transform:ratio!==1?[ratio,0,0,ratio,0,0]:undefined});const rendered=renderTask.promise;void rendered.catch(()=>{});
        const content=await page.getTextContent();if(cancelled)return;
        textLayer=new engine.TextLayer({textContentSource:content,container:layer,viewport});
        await Promise.all([rendered,textLayer.render()]);if(cancelled)return;
        host?.replaceChildren(canvas,layer);setReady(true);
        onRendered(number,content.items.map(item=>'str' in item?item.str+('hasEOL' in item&&item.hasEOL?'\n':' '):'').join(''));
      }catch(error){if(!cancelled&&!(error instanceof Error&&error.name==='RenderingCancelledException'))setError('Não foi possível exibir esta página.');}
      finally{
        // Keep the slot until cancelled rendering settles; rapid scroll cannot
        // accumulate an unbounded number of still-running render tasks.
        if(renderTask)await renderTask.promise.catch(()=>{});
        try{page?.cleanup();}finally{
          if(cancelled&&canvas){canvas.width=0;canvas.height=0;}
          release();
        }
      }
    })();
    return()=>{cancelled=true;controller.abort();renderTask?.cancel();textLayer?.cancel();host?.replaceChildren();if(canvas){canvas.width=0;canvas.height=0;}onRendered(number,null);};
  },[pdf,engine,number,layout.scale,rotation,pixelLimit,renderQueue,onSize,onRendered,attempt]);
  useEffect(()=>{cancelGesture();return cancelGesture;},[tool,rotation,layout.scale,inkMode,eraserMode,eraserSize,inputMode,cancelGesture]);
  function point(event:PointerEvent<Element>){const rect=root.current!.getBoundingClientRect(),p=rotatePoint(clampPoint({x:(event.clientX-rect.left)/rect.width,y:(event.clientY-rect.top)/rect.height}),-rotation);return {x:Number(p.x.toFixed(6)),y:Number(p.y.toFixed(6))};}
  function erase(from:Point,to:Point){
    const current=drawing.current;if(current?.kind!=='erase'||!current.working)return;
    const result=eraseInkSet(current.working.filter(item=>!pending[item.id]),from,to,eraserSize/2,eraserMode,{width:layout.width,height:layout.height,rotation});
    const updated=new Map(result.inputs.map(input=>[input.id,input])),deleted=new Set(result.removed);
    current.working=current.working.filter(item=>!deleted.has(item.id)).map(item=>updated.has(item.id)?{...item,...updated.get(item.id)!} as PdfAnnotation:item);
    setPreview(current.working);
  }
  function down(event:PointerEvent<SVGSVGElement>){
    if(!enabled||!ready||event.button!==0||!event.isPrimary||!canAnnotate(event.pointerType,inputMode)||drawing.current)return;
    if(tool==='text'){tap.current={x:event.clientX,y:event.clientY,id:event.pointerId};return;}
    if(tool!=='ink'&&tool!=='erase')return;
    event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);onGesture(true);
    const points=[point(event)];drawing.current={kind:tool,id:event.pointerId,points,...(tool==='erase'?{original:annotations,working:annotations}:{})};
    if(tool==='erase'){setCursor(points[0]);erase(points[0],points[0]);}else setStroke(points);
  }
  function move(event:PointerEvent<SVGSVGElement>){
    if(!canAnnotate(event.pointerType,inputMode))return;
    const next=point(event);if(tool==='erase')setCursor(next);
    const current=drawing.current;if(!current||current.id!==event.pointerId)return;
    const last=current.points[current.points.length-1];
    if(current.kind==='erase'){erase(last,next);current.points=[next];return;}
    if(inkMode==='line'){current.points=[current.points[0],next];setStroke(current.points);return;}
    if(Math.hypot(next.x-last.x,next.y-last.y)<.0008)return;
    if(current.points.length>=798)current.points=current.points.filter((_,i)=>i%2===0);
    current.points.push(next);setStroke([...current.points]);
  }
  function up(event:PointerEvent<SVGSVGElement>){
    if(tool==='text'&&tap.current?.id===event.pointerId&&enabled&&ready){
      const start=tap.current;tap.current=null;
      if(Math.hypot(event.clientX-start.x,event.clientY-start.y)<8){const p=point(event);onEdit({id:crypto.randomUUID(),kind:'text',page:number,color,text:'',font_size:16,rect:fitRect({...p,width:.36,height:.13})});}
      return;
    }
    const current=drawing.current;if(!current||current.id!==event.pointerId)return;
    if(current.kind==='erase'){
      erase(current.points[current.points.length-1],point(event));
    }
    finish(current,point(event));
    if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function finish(current:NonNullable<typeof drawing.current>,last=current.points[current.points.length-1]){
    if(current.kind==='erase'){
      const next=new Map(current.working!.map(item=>[item.id,item])),inputs:AnnotationInput[]=[],removed:string[]=[];
      for(const old of current.original!){const item=next.get(old.id);if(!item)removed.push(old.id);else if(item!==old)inputs.push(annotationPayload(item));}
      if(inputs.length||removed.length)onApply(inputs,removed);
    }else{
      const points=inkGesture([...current.points,last],inkMode);
      if(points.some(p=>Math.hypot(p.x-points[0].x,p.y-points[0].y)>.003))onCreate({id:crypto.randomUUID(),kind:'ink',page:number,color,width:inkWidth,points});
    }
    drawing.current=null;setStroke([]);setPreview(null);onGesture(false);
  }
  // Capture before the text layer or active drawing tool can consume this sample.
  function barrel(event:PointerEvent<HTMLDivElement>){
    if(!enabled||!ready||event.pointerType!=='pen'||!event.isPrimary)return;
    const state=penShortcut(event),id=event.pointerId,current=drawing.current;
    if(state==='off'&&shortcut.current!==id)return;
    if(current&&current.id!==id)return;
    if(state==='off'&&event.type==='pointerdown'&&!current){resetShortcut();return;}
    event.preventDefault();event.stopPropagation();
    if(event.type==='pointercancel'){cancelGesture();resetShortcut();return;}
    if(state==='off'||state==='hover'){
      if(current?.kind==='erase'&&shortcut.current===id){
        if(event.type==='pointerup')erase(current.points[current.points.length-1],point(event));
        finish(current);
      }
      if(state==='off'){
        resetShortcut();
        if(event.currentTarget.hasPointerCapture(id))event.currentTarget.releasePointerCapture(id);
        return;
      }
    }
    if(shortcut.current===null){
      shortcut.current=id;onPenEraser(true);tap.current=null;
      if(current?.kind==='ink')finish(current);
      if(tool==='select'||tool==='highlight')window.getSelection()?.removeAllRanges();
    }
    const next=point(event);setCursor(next);
    if(state==='hover')return;
    if(!event.currentTarget.hasPointerCapture(id))event.currentTarget.setPointerCapture(id);
    if(!drawing.current){
      drawing.current={kind:'erase',id,points:[next],original:annotations,working:annotations};
      onGesture(true);
    }
    const gesture=drawing.current;
    erase(gesture.points[gesture.points.length-1],next);
    gesture.points=[next];
  }
  const visible=preview??annotations;
  const path=(points:Point[])=>points.map(p=>{const v=rotatePoint(p,rotation);return `${v.x},${v.y}`;}).join(' ');
  return <div ref={root}
    onPointerDownCapture={barrel} onPointerMoveCapture={barrel} onPointerUpCapture={barrel} onPointerCancelCapture={barrel}
    onPointerLeave={e=>{if(shortcut.current===e.pointerId&&!drawing.current)resetShortcut()}}
    onLostPointerCapture={e=>{if(e.target===e.currentTarget&&shortcut.current===e.pointerId){cancelGesture();resetShortcut()}}}
    onContextMenuCapture={e=>{if(shortcut.current!==null||(e.nativeEvent as globalThis.PointerEvent).pointerType==='pen')e.preventDefault()}}
    className={'pdf-page pdf-continuous-page '+(!ready?'pdf-page-pending':'')} data-pdf-page={number} role="group" aria-label={'Página '+number} aria-busy={!ready&&!error} style={{top:layout.top,width:layout.width,height:layout.height}}>
    {ready&&searchFocus&&<PdfSearchHighlights root={root} focus={searchFocus} page={number} scale={layout.scale} rotation={rotation}/>}
    <div ref={output} className="pdf-page-render"/>
    {ready&&<>
      <svg className={'pdf-annotation-layer '+(enabled&&(tool==='ink'||tool==='text'||tool==='erase')?'pdf-tool-'+tool:'')} viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={event=>{if(drawing.current?.id===event.pointerId||tap.current?.id===event.pointerId)cancelGesture();}} onLostPointerCapture={event=>{if(drawing.current?.id===event.pointerId&&shortcut.current!==event.pointerId)cancelGesture();}} onPointerLeave={()=>{if(!drawing.current)setCursor(null);}}>
        {visible.map(annotation=>annotation.kind==='highlight'?<g key={annotation.id} className={spotlight===annotation.id?"mark-spotlight":undefined} fill={pdfColorStyle(annotation.color).fill} opacity={.4}>{annotation.rects.map((rect,i)=><rect key={i} {...rotateRect(rect,rotation)}/>)}</g>:annotation.kind==='ink'?<g key={annotation.id}>{inkPathsOf(annotation).map((points,i)=><polyline key={i} points={path(points)} fill="none" stroke={pdfColorStyle(annotation.color).ink} strokeWidth={annotation.width} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>)}</g>:null)}
        {!!stroke.length&&<polyline points={path(stroke)} fill="none" stroke={pdfColorStyle(color).ink} strokeWidth={inkWidth} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>}
        {(tool==='erase'||shortcut.current!==null)&&cursor&&<ellipse cx={rotatePoint(cursor,rotation).x} cy={rotatePoint(cursor,rotation).y} rx={eraserSize/2/layout.width} ry={eraserSize/2/layout.height} fill="#ffffff40" stroke="#334155" strokeWidth={1} vectorEffect="non-scaling-stroke"/>}
      </svg>
      {annotations.map(annotation=>{
        if(annotation.kind!=='text')return null;
        const rect=rotateRect(annotation.rect,rotation),palette=pdfColorStyle(annotation.color);
        return <button key={annotation.id} data-text-id={annotation.id} className="pdf-text-box" style={{left:rect.x*100+'%',top:rect.y*100+'%',width:rect.width*100+'%',height:rect.height*100+'%',fontSize:annotation.font_size*(rotation%180?layout.height:layout.width)/612,color:palette.ink,background:palette.paper,borderColor:palette.ink}} disabled={!!pending[annotation.id]||!enabled} aria-label={'Editar caixa de texto: '+annotation.text} onClick={()=>onEdit(annotationPayload(annotation))}>{annotation.text}</button>;
      })}
    </>}
    {!ready&&<div className="pdf-page-placeholder" role={error?'alert':undefined}>{error?<><p>{error}</p><button className="text-action" onClick={()=>setAttempt(n=>n+1)}><RefreshCw size={16}/>Tentar novamente</button></>:<Loading area="page" label={`Preparando página ${number}`}/>}</div>}
    <span className="pdf-page-number" aria-hidden="true">{number}</span>
  </div>;
}
