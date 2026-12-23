import type {RefObject} from 'react';

export function focusEditor(node:HTMLElement|null){
 node?.focus({preventScroll:true});
}

// Escape belongs to the innermost open surface, before document-level shortcuts.
export function escapeRef<T extends HTMLElement=HTMLElement>(
 dismiss:(node:T)=>void|boolean, target?:RefObject<T|null>
){
 return (node:T|null)=>{
  if(!node)return;
  if(target)target.current=node;
  function key(event:KeyboardEvent){
   if(!node||event.defaultPrevented||event.key!=='Escape'||event.isComposing)return;
   if(event.target instanceof Element&&event.target.closest('dialog[open]'))return;
   if(dismiss(node)===false)return;
   event.preventDefault();
   event.stopPropagation();
  }
  node.addEventListener('keydown',key);
  return ()=>{
   node.removeEventListener('keydown',key);
   if(target?.current===node)target.current=null;
  };
 };
}

export function motionTime(node:Element|null,token:string){
 const value=node&&getComputedStyle(node).getPropertyValue(token).trim();
 if(!value||node?.closest('[data-reduce-motion=true]')||matchMedia('(prefers-reduced-motion: reduce)').matches)return 0;
 return (parseFloat(value)||0)*(value.endsWith('ms')?1:1000);
}
