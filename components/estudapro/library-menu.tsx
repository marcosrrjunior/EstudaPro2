'use client';
import {motionTime} from './interaction';
import {useLayoutEffect,useRef,useState,useEffect,type ReactNode} from 'react';
import {MoreVertical} from './study-icons';

export function LibraryMenu({label,children,trigger}:{label:string;children:ReactNode;trigger?:ReactNode}){
 const ref=useRef<HTMLDetailsElement>(null);
 const [open,setOpen]=useState(false);
 const [retain,setRetain]=useState(false);
 useEffect(()=>{
  if(open){setRetain(true);return}
  if(!retain)return;
  if(!CSS.supports('selector(details::details-content)')||matchMedia('(prefers-reduced-motion: reduce)').matches){setRetain(false);return}
  const timeout=window.setTimeout(()=>setRetain(false),motionTime(ref.current,'--menu-out'));
  return ()=>clearTimeout(timeout);
 },[open,retain]);
 useLayoutEffect(()=>{
  const root=ref.current;
  if(!open||!root?.open)return;
  const trigger=root.querySelector('summary')!;
  const menu=root.querySelector<HTMLElement>('.library-menu-options')!;
  function align(){
   const rect=trigger.getBoundingClientRect();
   const viewport=window.visualViewport;
   const left=(viewport?.offsetLeft??0)+10,top=(viewport?.offsetTop??0)+10;
   const right=left+(viewport?.width??document.documentElement.clientWidth)-20;
   const bottom=top+(viewport?.height??innerHeight)-20;
   const below=bottom-rect.bottom-6,above=rect.top-top-6;
   const up=menu.scrollHeight>below&&above>below;
   menu.dataset.side=up?'above':'below';
   menu.style.maxHeight=Math.max(44,up?above:below)+'px';
   menu.style.maxWidth=Math.max(0,right-left)+'px';
   menu.style.translate='none';
   const box=menu.getBoundingClientRect();
   const x=Math.max(left,Math.min(right-box.width,rect.right-box.width));
   const y=Math.max(top,Math.min(bottom-box.height,up?rect.top-box.height-6:rect.bottom+6));
   menu.style.translate=(x-box.left)+'px '+(y-box.top)+'px';
  }
  function outside(event:Event){
   if(event.target instanceof Node&&!root?.contains(event.target)&&root)root.open=false;
  }
  function keys(event:KeyboardEvent){
   if(!root?.open)return;
   if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
    if(!(event.target instanceof Node)||!root.contains(event.target))return;
    const actions=Array.from(menu.querySelectorAll<HTMLElement>('button:enabled,a[href]'));
    if(!actions.length)return;
    event.preventDefault();
    const index=actions.indexOf(document.activeElement as HTMLElement);
    const next=event.key==='Home'?0:event.key==='End'?actions.length-1:event.key==='ArrowDown'?(index+1)%actions.length:index<1?actions.length-1:index-1;
    actions[next].focus();
   }
   if(event.key==='Escape'&&root?.open){event.preventDefault();root.open=false;trigger.focus({preventScroll:true})}
  }
  function choose(event:Event){
   if(root&&event.target instanceof Element&&event.target.closest('button,a')){
    root.open=false;trigger.focus({preventScroll:true});
   }
  }
  const ctl=new AbortController(),signal=ctl.signal;
  document.addEventListener('pointerdown',outside,{signal,capture:true});
  document.addEventListener('focusin',outside,{signal});
  document.addEventListener('keydown',keys,{signal});
  menu.addEventListener('click',choose,{signal});
  window.addEventListener('resize',align,{signal});
  window.visualViewport?.addEventListener('resize',align,{signal});
  window.addEventListener('scroll',align,{signal,capture:true,passive:true});
  align();
  return()=>ctl.abort();
 },[open]);
 return <details ref={ref} onToggle={event=>setOpen(event.currentTarget.open)} className="library-menu">
  <summary aria-label={label} title={label}>{trigger??<MoreVertical/>}</summary>
  <div className="library-menu-options" inert={!open}>{(open||retain)&&children}</div>
 </details>;
}
