import {useLayoutEffect,useRef} from 'react';
import {selectionMenu} from '@/lib/reader-fit';

export function useSelectionMenu(visible:boolean){
 const ref=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const menu=ref.current;
  if(!visible||!menu)return;
  const viewport=window.visualViewport;
  let frame=0;
  function align(){
   const current=window.getSelection();
   if(!menu||!current?.rangeCount||current.isCollapsed)return;
   const anchor=current.getRangeAt(0).getBoundingClientRect();
   const view={left:viewport?.offsetLeft??0,top:viewport?.offsetTop??0,
    width:viewport?.width??document.documentElement.clientWidth,height:viewport?.height??innerHeight};
   menu.style.maxWidth=Math.max(0,view.width-16)+'px';
   menu.style.maxHeight=Math.max(0,view.height-16)+'px';
   const pos=selectionMenu(anchor,view,menu.offsetWidth,menu.offsetHeight);
   menu.style.left=pos.left+'px';
   menu.style.top=pos.top+'px';
   menu.style.visibility=anchor.top>view.top+view.height||anchor.bottom<view.top?'hidden':'visible';
  }
  function schedule(){
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(align);
  }
  const resize=new ResizeObserver(schedule);
  resize.observe(menu);
  const anchor=window.getSelection()?.anchorNode?.parentElement;
  if(anchor)resize.observe(anchor);
  const controller=new AbortController(),signal=controller.signal;
  document.addEventListener('selectionchange',schedule,{signal});
  window.addEventListener('scroll',schedule,{signal,capture:true,passive:true});
  window.addEventListener('resize',schedule,{signal});
  viewport?.addEventListener('resize',schedule,{signal});
  viewport?.addEventListener('scroll',schedule,{signal});
  align();
  return ()=>{controller.abort();resize.disconnect();cancelAnimationFrame(frame)};
 },[visible]);
 return ref;
}
