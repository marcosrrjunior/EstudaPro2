'use client';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {rotateRect} from '@/lib/pdf-annotations';
import {selectionGeometry,characterStops,orderedRange,penSelection,textPointAt,wordBounds,type TextPoint} from '@/lib/pdf-text-selection';
type Gap={left:number;top:number;width:number;height:number};
type Grip={x:number;y:number};
type End='start'|'end';
export function PdfSelectionHandles({stage,active,layoutKey,rotation=0}:{rotation?:number;stage:RefObject<HTMLDivElement|null>;active:boolean;layoutKey:string}){
 const [grips,setGrips]=useState<{start:Grip;end:Grip;gaps:Gap[]}|null>(null);
 const held=useRef<Range|null>(null),drag=useRef<{id:number;fixed:TextPoint;layer:Element;dx:number;dy:number;hit?:ReturnType<typeof penSelection>}|null>(null);
 useEffect(()=>{
  const root=stage.current;if(!root||!active){setGrips(null);held.current=null;return}
  // Magnify only a tiny patch of the existing canvas; never render another page.
  const lens=document.createElement('canvas');lens.width=300;lens.height=108;
  lens.className='paper-lens';lens.setAttribute('aria-hidden','true');
  function magnify(layer:Element,x:number,y:number){
   const source=layer.parentElement?.querySelector('canvas'),ctx=lens.getContext('2d');
   if(!source?.width||!ctx)return;
   const b=source.getBoundingClientRect(),stageBox=root!.getBoundingClientRect();
   if(!b.width||!b.height)return;
   const scaleX=source.width/b.width,scaleY=source.height/b.height;
   ctx.fillStyle='#fff';ctx.fillRect(0,0,300,108);
   ctx.drawImage(source,(x-b.left-42)*scaleX,(y-b.top-15)*scaleY,84*scaleX,30*scaleY,0,0,300,108);
   ctx.fillStyle='#2456e8';ctx.fillRect(149,22,2,64);
   lens.style.left=Math.max(0,Math.min(stageBox.width-150,x-stageBox.left-75))+root!.scrollLeft+'px';
   lens.style.top=(y-stageBox.top<90?y+28:y-86)-stageBox.top+root!.scrollTop+'px';
   if(!lens.isConnected)root!.appendChild(lens);
  }
  let lastPointer='',timer:ReturnType<typeof setTimeout>|undefined,pen:{id:number;anchor:TextPoint;layer:Element;hit:ReturnType<typeof penSelection>}|null=null;
  let mouse:{id:number;anchor:TextPoint;hit:ReturnType<typeof penSelection>;layer:Element}|null=null;
  let press:{id:number;x:number;y:number;layer:Element}|null=null,frame=0;
  const clearTimer=()=>{clearTimeout(timer);timer=undefined;press=null};
  const update=()=>{
   const selection=window.getSelection();
   if(!selection?.rangeCount||selection.isCollapsed){if(!drag.current){held.current=null;setGrips(null)}return}
   const range=selection.getRangeAt(0);
   const layer=(range.startContainer.parentElement)?.closest('.textLayer');
   if(!layer||!root.contains(layer)||!root.contains(range.endContainer)){held.current=null;setGrips(null);return}
   held.current=range.cloneRange();
   const rects=Array.from(range.getClientRects()).filter(r=>r.width>0&&r.height>0);
   if(!rects.length){setGrips(null);return}
   const box=root.getBoundingClientRect(),a=rects[0],b=rects[rects.length-1];
   if(root.classList.contains('pdf-pen-preview')&&layer.contains(range.endContainer)){
    const page=layer.closest('[data-pdf-page]')??layer,bounds=page.getBoundingClientRect();
    const {rects:marks}=selectionGeometry(layer,range,bounds,rotation);
    const gaps=marks.map(mark=>{
     const r=rotateRect(mark,rotation);
     return {left:bounds.left-box.left+root.scrollLeft+r.x*bounds.width,
      top:bounds.top-box.top+root.scrollTop+r.y*bounds.height,width:r.width*bounds.width,height:r.height*bounds.height};
    });
    const first=gaps[0],last=gaps[gaps.length-1];
    if(!first){setGrips(null);return}
    setGrips({gaps,start:{x:first.left,y:first.top+first.height},end:{x:last.left+last.width,y:last.top+last.height}});
    return;
   }
   // PDF.js positions words independently. Paint only the missing part of a word space.
   const gaps:Gap[]=[];
   const vertical=rotation%180!==0;
   for(let i=1;i<rects.length;i++){
    const prev=rects[i-1],next=rects[i];
    const [first,second]=(vertical?prev.top<=next.top:prev.left<=next.left)?[prev,next]:[next,prev];
    const gap=vertical?second.top-first.bottom:second.left-first.right;
    const size=vertical?Math.min(first.width,second.width):Math.min(first.height,second.height);
    const overlap=vertical?Math.min(first.right,second.right)-Math.max(first.left,second.left):Math.min(first.bottom,second.bottom)-Math.max(first.top,second.top);
    if(gap<=0||gap>size*.65||overlap<size*.8)continue;
    gaps.push({left:(vertical?Math.max(first.left,second.left):first.right)-box.left+root.scrollLeft,
     top:(vertical?first.bottom:Math.max(first.top,second.top))-box.top+root.scrollTop,
     width:vertical?overlap:gap,height:vertical?gap:overlap});
   }
   setGrips({gaps,start:{x:a.left-box.left+root.scrollLeft,y:a.bottom-box.top+root.scrollTop},end:{x:b.right-box.left+root.scrollLeft,y:b.bottom-box.top+root.scrollTop}});
  };
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update)};
  const show=(range:Range)=>{const s=window.getSelection();s?.removeAllRanges();s?.addRange(range);schedule()};
  const hover=(e:PointerEvent)=>{if(!pen)root.classList.toggle('pdf-pen-selecting',e.pointerType==='pen')};
  const down=(e:PointerEvent)=>{
   if((e.target as Element).closest('.pdf-selection-grip')||!e.isPrimary||e.button!==0)return;
   lastPointer=e.pointerType;if(pen&&e.pointerType==='touch')return;
   clearTimer();
   const layer=(e.target as Element).closest('.textLayer');if(!layer)return;
   if(e.pointerType!=='pen'&&!pen&&root.classList.contains('pdf-pen-preview')){
    root.classList.remove('pdf-pen-preview');schedule();
   }
   if(e.pointerType==='mouse'&&!e.shiftKey&&e.detail<2){
    const hit=penSelection(layer,root,rotation),point=hit(e.clientX,e.clientY);
    if(!point){e.preventDefault();window.getSelection()?.removeAllRanges();return}
    // Prevent native drag selection/autoscroll; the PDF stays still under the cursor.
    e.preventDefault();mouse={id:e.pointerId,anchor:point,hit,layer};
    root.setPointerCapture(e.pointerId);show(orderedRange(point,point));
   }else if(e.pointerType==='pen'){
    e.preventDefault();
    const hit=penSelection(layer,root,rotation),point=hit(e.clientX,e.clientY);if(!point)return;
    root.classList.add('pdf-pen-preview');
    pen={id:e.pointerId,anchor:point,layer,hit};layer.setPointerCapture(e.pointerId);show(orderedRange(point,point));
   }else if(e.pointerType==='touch'){
    press={id:e.pointerId,x:e.clientX,y:e.clientY,layer};
    timer=setTimeout(()=>{
     if(!press)return;const point=penSelection(layer,root,rotation)(press.x,press.y);if(!point)return;
     const [start,end]=wordBounds(point.node.data,point.offset);show(orderedRange({node:point.node,offset:start},{node:point.node,offset:end}));press=null;
    },450);
   }
  };
  const move=(e:PointerEvent)=>{
   if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)clearTimer();
   if(mouse?.id===e.pointerId){
    e.preventDefault();
    // Only rendered pages under the pointer can extend the selection. Moving into
    // toolbar/margins freezes the endpoint instead of jumping to remote text.
    const box=root.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)return;
    const layer=Array.from(root.querySelectorAll('.textLayer')).find(layer=>{
     const r=layer.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
    });
    if(!layer)return;
    if(layer!==mouse.layer){mouse.layer=layer;mouse.hit=penSelection(layer,root,rotation)}
    const point=mouse.hit(e.clientX,e.clientY);
    if(point){show(orderedRange(mouse.anchor,point));}
   }
   if(pen?.id===e.pointerId){
    e.preventDefault();const point=pen.hit(e.clientX,e.clientY);if(point&&pen.anchor.node.isConnected){show(orderedRange(pen.anchor,point));magnify(pen.layer,e.clientX,e.clientY)}else lens.remove();
   }
  };
  const end=(e:PointerEvent)=>{clearTimer();if(mouse?.id===e.pointerId){mouse=null;if(root.hasPointerCapture(e.pointerId))root.releasePointerCapture(e.pointerId)}if(pen?.id===e.pointerId){const owner=pen.layer;lens.remove();pen=null;if(owner.hasPointerCapture(e.pointerId))owner.releasePointerCapture(e.pointerId)}};
  const context=(e:Event)=>{if(lastPointer!=='mouse'&&held.current&&(e.target as Element).closest('.textLayer'))e.preventDefault()};
  const scroll=()=>{clearTimer();schedule()};
  root.addEventListener('pointerover',hover);root.addEventListener('pointerdown',down);root.addEventListener('pointermove',move);root.addEventListener('pointerup',end);root.addEventListener('pointercancel',end);root.addEventListener('lostpointercapture',end);
  root.addEventListener('contextmenu',context);root.addEventListener('scroll',scroll);document.addEventListener('selectionchange',schedule);
  update();
  return()=>{lens.remove();clearTimer();if(pen&&pen.layer.hasPointerCapture(pen.id))pen.layer.releasePointerCapture(pen.id);pen=null;if(mouse&&root.hasPointerCapture(mouse.id))root.releasePointerCapture(mouse.id);mouse=null;cancelAnimationFrame(frame);const selection=window.getSelection();if(selection?.anchorNode&&root.contains(selection.anchorNode))selection.removeAllRanges();root.classList.remove('pdf-pen-selecting','pdf-pen-preview');root.removeEventListener('pointerover',hover);root.removeEventListener('pointerdown',down);root.removeEventListener('pointermove',move);root.removeEventListener('pointerup',end);root.removeEventListener('pointercancel',end);root.removeEventListener('lostpointercapture',end);root.removeEventListener('contextmenu',context);root.removeEventListener('scroll',scroll);document.removeEventListener('selectionchange',schedule);drag.current=null;held.current=null;};
 },[active,stage,layoutKey,rotation]);
 function fixedPoint(end:End):TextPoint|null{
  const r=held.current;if(!r)return null;const node=end==='start'?r.endContainer:r.startContainer;
  return node.nodeType===3?{node:node as Text,offset:end==='start'?r.endOffset:r.startOffset}:null;
 }
 function apply(point:TextPoint,fixed:TextPoint){if(!point.node.isConnected||!fixed.node.isConnected)return;const range=orderedRange(point,fixed);if(range.collapsed)return;held.current=range;const s=window.getSelection();s?.removeAllRanges();s?.addRange(range)}
 if(!active||!grips)return null;
 return <>{grips.gaps.map((gap,i)=><span key={i} aria-hidden="true" style={{...gap,position:'absolute',pointerEvents:'none',zIndex:3,background:'rgb(45 101 223 / .35)'}}/>)}{(['start','end'] as const).map(end=><button key={end} type="button" className={'pdf-selection-grip pdf-selection-'+end}
  style={{left:grips[end].x,top:grips[end].y}} aria-label={end==='start'?'Ajustar início da seleção':'Ajustar fim da seleção'}
  title="Arraste para ajustar; use as setas para mover um caractere"
  onPointerDown={e=>{
   e.preventDefault();e.stopPropagation();const fixed=fixedPoint(end),r=held.current;if(!fixed||!r)return;
   const layer=(end==='start'?r.startContainer:r.endContainer).parentElement?.closest('.textLayer');if(!layer)return;
   const box=e.currentTarget.getBoundingClientRect();
   if(e.pointerType==='pen')stage.current?.classList.add('pdf-pen-preview');
   drag.current={id:e.pointerId,fixed,layer,hit:stage.current?penSelection(layer,stage.current,rotation):undefined,dx:e.clientX-(box.left+box.width/2),dy:e.clientY-box.top+4};
   e.currentTarget.setPointerCapture(e.pointerId);
  }}
  onPointerMove={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();const p=d.hit?d.hit(e.clientX-d.dx,e.clientY-d.dy):textPointAt(d.layer,e.clientX-d.dx,e.clientY-d.dy);if(p)apply(p,d.fixed)}}
  onPointerUp={e=>{if(drag.current?.id===e.pointerId){drag.current=null;e.currentTarget.releasePointerCapture(e.pointerId)}}}
  onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}
  onKeyDown={e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();e.stopPropagation();
   const r=held.current,fixed=fixedPoint(end);if(!r||!fixed)return;
   const node=(end==='start'?r.startContainer:r.endContainer) as Text;if(node.nodeType!==3)return;
   const offset=end==='start'?r.startOffset:r.endOffset,stops=characterStops(node.data);
   const next=e.key==='ArrowLeft'?[...stops].reverse().find(x=>x<offset):stops.find(x=>x>offset);
   if(next!==undefined)apply({node,offset:next},fixed);
  }}><span aria-hidden="true"/></button>)}</>;
}
