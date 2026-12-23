import {paletteEdge,paletteTracks,floatingPanel} from '@/lib/reader-fit';
import {useLayoutEffect,useRef,useState,type PointerEvent,type MouseEvent,type KeyboardEvent} from 'react';

type Placement={x:number;y:number;vertical:boolean};
const home:Placement={x:.5,y:0,vertical:false};
const clamp=(n:number,max:number)=>Math.max(0,Math.min(max,n));

export function usePdfPalette(userId:string,close:()=>void){
 const key='estudapro:palette:v1:'+userId;
 const bar=useRef<HTMLDivElement>(null),popup=useRef<HTMLDivElement>(null);
 const [place,set]=useState<Placement>(()=>{
  try{
   const p=JSON.parse(localStorage.getItem(key)||'null');
   if(Number.isFinite(p?.x)&&Number.isFinite(p.y)&&typeof p.vertical==='boolean')return p as Placement;
  }catch{}
  return home;
 });
 const drag=useRef<{id:number;x:number;y:number;dx:number;dy:number;moving:boolean}|null>(null);
 const suppress=useRef(false);
 function save(p:Placement){
  set(p);close();
  try{localStorage.setItem(key,JSON.stringify(p))}catch{}
 }
 useLayoutEffect(()=>{
  const el=bar.current,parent=el?.parentElement,menu=popup.current;
  if(!el||!parent)return;
  function align(){
   if(!el||!parent||!el.offsetWidth||drag.current?.moving)return;
   const w=parent.clientWidth,h=parent.clientHeight;
   const tracks=String(paletteTracks(place.vertical?h:w));
   if(el.style.getPropertyValue('--tracks')!==tracks)el.style.setProperty('--tracks',tracks);
   if(el.dataset.single!==String(tracks==='9'))el.dataset.single=String(tracks==='9');
   const bw=el.offsetWidth,bh=el.offsetHeight;
   if(el.style.getPropertyValue('--reader-height')!==h+'px')el.style.setProperty('--reader-height',h+'px');
   const x=6+clamp(place.x*w-bw/2-6,w-bw-12),y=6+clamp(place.y*h-bh/2-6,h-bh-12);
   el.style.left=x+'px';el.style.top=y+'px';
   if(!menu)return;
   const content=menu.firstElementChild as HTMLElement|null;
   if(!content)return;
   const mw=Math.min(w-12,content.classList.contains('palette-quick')?330:336),mh=content.offsetHeight;
   const box=floatingPanel(w,h,x,y,bw,bh,mw,mh,place.vertical);
   menu.style.maxWidth=box.maxWidth+'px';menu.style.maxHeight=box.maxHeight+'px';
   menu.style.setProperty('--panel-width',box.maxWidth+'px');
   menu.style.left=box.left+'px';menu.style.top=box.top+'px';
  }
  align();
  const obs=new ResizeObserver(align);
  obs.observe(parent);obs.observe(el);if(menu?.firstElementChild)obs.observe(menu.firstElementChild);
  return()=>obs.disconnect();
 });
 function finish(e:PointerEvent<HTMLDivElement>){
  const d=drag.current;
  if(!d||d.id!==e.pointerId)return;
  drag.current=null;
  if(!d.moving)return;
  const el=e.currentTarget,r=el.parentElement!.getBoundingClientRect();
  delete el.dataset.dragging;
  delete el.dataset.edge;
  if(e.type!=='pointerup'){set({...place});return}
  const w=el.offsetWidth,h=el.offsetHeight;
  const left=clamp(e.clientX-r.left-d.dx,r.width-w),top=clamp(e.clientY-r.top-d.dy,r.height-h);
  const center={x:(left+w/2)/r.width,y:(top+h/2)/r.height};
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  const edge=paletteEdge(left,top,r.width-w,r.height-h,dx,dy);
  if(edge==='left'||edge==='right')save({vertical:true,x:edge==='left'?0:1,y:center.y});
  else if(edge)save({vertical:false,x:center.x,y:edge==='top'?0:1});
  else save({...center,vertical:place.vertical});
 }
 return {popup,vertical:place.vertical,reset:()=>save(home),rotate:()=>save({...place,vertical:!place.vertical}),handlers:{
  ref:bar,
  onPointerDown(e:PointerEvent<HTMLDivElement>){
   if(!e.isPrimary||e.button!==0)return;
   suppress.current=false;
   const target=(e.target as Element).closest('button')??e.currentTarget;
   target.setPointerCapture(e.pointerId);
   const r=e.currentTarget.getBoundingClientRect();
   drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top,moving:false};
  },
  onPointerMove(e:PointerEvent<HTMLDivElement>){
   const d=drag.current,el=e.currentTarget;
   if(!d||d.id!==e.pointerId||(!e.buttons&&e.pointerType==='mouse'))return;
   if(!d.moving){
    if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return;
    el.setPointerCapture(d.id);d.moving=true;suppress.current=true;el.dataset.dragging='true';close();
   }
   const r=el.parentElement!.getBoundingClientRect();
   const freeX=r.width-el.offsetWidth,freeY=r.height-el.offsetHeight;
   const left=clamp(e.clientX-r.left-d.dx,freeX),top=clamp(e.clientY-r.top-d.dy,freeY);
   const edge=paletteEdge(left,top,freeX,freeY,e.clientX-d.x,e.clientY-d.y);
   if(edge!==el.dataset.edge){
    if(edge)el.dataset.edge=edge;
    else delete el.dataset.edge;
   }
   el.style.left=left+'px';el.style.top=top+'px';
  },
  onPointerUp:finish,onPointerCancel:finish,
  onLostPointerCapture(e:PointerEvent<HTMLDivElement>){if(e.target===e.currentTarget)finish(e)},
  onClickCapture(e:MouseEvent){if(suppress.current&&e.detail){e.preventDefault();e.stopPropagation();suppress.current=false}},
  onKeyDown(e:KeyboardEvent){
   if(!e.altKey||!e.key.startsWith('Arrow'))return;
   e.preventDefault();
   if(e.key==='ArrowLeft'||e.key==='ArrowRight')save({vertical:true,x:e.key==='ArrowLeft'?0:1,y:.5});
   else save({vertical:false,x:.5,y:e.key==='ArrowUp'?0:1});
  }
 }};
}
