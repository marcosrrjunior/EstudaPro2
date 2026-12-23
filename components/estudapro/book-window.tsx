import {useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import {bookBlocks} from '../../lib/book-blocks';

// One viewport observer shared by the notebook, references and split reader.
const listeners=new Map<Element,(near:boolean)=>void>();
let observer:IntersectionObserver|undefined;
function observe(el:HTMLElement,update:(near:boolean)=>void){
 observer??=new IntersectionObserver(entries=>{
  for(const entry of entries)listeners.get(entry.target)?.(entry.isIntersecting);
 },{rootMargin:'900px 0px'});
 listeners.set(el,update);
 observer.observe(el);
 return ()=>{
  listeners.delete(el);
  observer?.unobserve(el);
  if(!listeners.size){observer?.disconnect();observer=undefined}
 };
}

function Block({pin,estimate,children}:{pin:boolean;estimate:number;children:()=>ReactNode}){
 const node=useRef<HTMLDivElement>(null),height=useRef(0);
 const [near,setNear]=useState(typeof IntersectionObserver==='undefined');
 const [focused,setFocused]=useState(false);
 const [expanded,setExpanded]=useState(false);
 const [selected,setSelected]=useState(false);
 const mounted=near||pin||focused||expanded||selected;
 useLayoutEffect(()=>{
  const el=node.current;
  if(!el||typeof IntersectionObserver==='undefined')return;
  return observe(el,setNear);
 },[]);
 useLayoutEffect(()=>{
  const el=node.current;
  if(!el||!mounted)return;
  const measure=()=>{if(el.offsetHeight)height.current=el.offsetHeight};
  const toggle=()=>setExpanded(!!el.querySelector('details[open]'));
  const selection=()=>{
   const s=window.getSelection();
   setSelected(!!s&&!s.isCollapsed&&s.containsNode(el,true));
  };
  measure();
  const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);
  resize?.observe(el);
  el.addEventListener('toggle',toggle,true);
  document.addEventListener('selectionchange',selection);
  return ()=>{
   resize?.disconnect();
   el.removeEventListener('toggle',toggle,true);
   document.removeEventListener('selectionchange',selection);
  };
 },[mounted]);
 return <div ref={node} className="sb-chunk" style={{display:'flow-root',height:mounted?'auto':height.current||estimate}}
  onFocusCapture={()=>setFocused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setFocused(false)}}>
  {mounted?children():null}
 </div>;
}

const unit=()=>1;
export function BookWindow<T>({items,active,render,estimate=125,enabled=true,weight=unit}:{
 items:T[];active:(row:T)=>boolean;render:(row:T,index:number)=>ReactNode;
 estimate?:number;enabled?:boolean;weight?:(row:T)=>number;
}){
 const [printing,setPrinting]=useState(false);
 useLayoutEffect(()=>{
  if(!enabled)return;
  const before=()=>flushSync(()=>setPrinting(true));
  const after=()=>setPrinting(false);
  window.addEventListener('beforeprint',before);
  window.addEventListener('afterprint',after);
  return ()=>{window.removeEventListener('beforeprint',before);window.removeEventListener('afterprint',after)};
 },[enabled]);
 if(!enabled)return <>{items.map(render)}</>;
 return <>{bookBlocks(items,weight).map(({start,end,units})=>{
  const group=items.slice(start,end);
  return <Block key={start} pin={printing||start===0||group.some(active)} estimate={estimate*units}>
   {()=>group.map((r,j)=>render(r,start+j))}
  </Block>
 })}</>;
}
