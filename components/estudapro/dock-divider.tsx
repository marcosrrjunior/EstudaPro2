import {useLayoutEffect,useRef} from 'react';

export function DockDivider({userId,book=false,reverse=false,onRatio}:{userId:string;book?:boolean;reverse?:boolean;onRatio?:(mode:string,ratio:number)=>void}){
 const ref=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const handle=ref.current!, dock=handle.parentElement!, area=dock.parentElement!;
  let drag:{id:number,start:number,size:number}|undefined;
  let mode='', size=0, min=0, max=0, total=0, vertical=false, lastTap=0;
  const key=()=> 'estudapro:dock:'+encodeURIComponent(userId)+':'+mode+(book?':book':'');
  function set(value:number){
   size=Math.max(min,Math.min(max,Math.round(value)));
   dock.style.setProperty('--dock-'+mode,size+'px');
   handle.setAttribute('aria-valuenow',String(size));
   handle.setAttribute('aria-valuetext',Math.round(size/total*100)+'%');
  }
  function save(){if(book&&(mode==='height'||mode==='width'))onRatio?.(mode,size/total);try{localStorage.setItem(key(),String(size/total))}catch{}}
  const initial=()=>vertical?total*.45:book?total*(total<1280?.35:.4):350;
  function reset(){set(initial());save()}
  function measure(){
   const next=getComputedStyle(dock).getPropertyValue('--dock-mode').trim()||'width';
   vertical=next==='height';
   const length=vertical?area.clientHeight:area.clientWidth;
   if(!length||next===mode&&length===total)return;
   mode=next;total=length;drag=undefined;
   max=Math.floor(total*(mode==='width' ? .5 : .65));
   min=Math.min(max,vertical?Math.ceil(Math.min(180,total*.32)):300);
   handle.setAttribute('aria-orientation',vertical?'horizontal':'vertical');
   handle.setAttribute('aria-valuemin',String(Math.ceil(min)));
   handle.setAttribute('aria-valuemax',String(max));
   let ratio=0;
   try{ratio=Number(localStorage.getItem(key()))}catch{}
   set(ratio>0&&ratio<=max/total+.001?ratio*total:initial());
  }
  const pos=(e:PointerEvent)=>vertical?e.clientY:e.clientX;
  handle.onpointerdown=e=>{
   if(e.button!==0||drag)return;
   handle.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,start:pos(e),size};
  };
  handle.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const delta=(drag.start-pos(e))*(reverse?-1:1);
   if(Math.abs(delta)<3&&size===drag.size)return;
   const value=drag.size+delta;
   const snap=[.25,1/3,.4,.5].find(r=>Math.abs(value-total*r)<9);
   set(snap?total*snap:value);
  };
  handle.onpointerup=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   if(Math.abs(pos(e)-drag.start)<5&&size===drag.size){
    if(lastTap&&e.timeStamp-lastTap<380){reset();lastTap=0}
    else lastTap=e.timeStamp;
   }else{save();lastTap=0}
   drag=undefined;
  };
  handle.onlostpointercapture=()=>{if(drag)set(drag.size);drag=undefined};
  handle.onkeydown=e=>{
   if(e.key==='Enter')reset();
   else if(e.key==='Home')set(min);
   else if(e.key==='End')set(max);
   else if(e.key===(vertical?'ArrowUp':'ArrowLeft'))set(size+(reverse?-16:16));
   else if(e.key===(vertical?'ArrowDown':'ArrowRight'))set(size+(reverse?16:-16));
   else return;
   e.preventDefault();e.stopPropagation();save();
  };
  const observer=new ResizeObserver(measure);
  observer.observe(area);observer.observe(dock);window.addEventListener('resize',measure);measure();
  return ()=>{observer.disconnect();window.removeEventListener('resize',measure)};
 },[userId,book,reverse,onRatio]);
 return <div ref={ref} className="dock-divider" role="separator" aria-keyshortcuts="Home End Enter ArrowUp ArrowDown ArrowLeft ArrowRight" tabIndex={0} aria-label="Redimensionar painel de estudo" title="Arraste para ajustar · Toque duas vezes para restaurar"/>;
}
