'use client';
import {useEffect,useRef,useState,type RefObject} from 'react';
export interface PdfSearchFocus {query:string;page:number;occurrence:number}
interface Rect {left:number;top:number;width:number;height:number;active:boolean}
// Ephemeral overlays on mounted pages only. Never saved as annotations.
export function PdfSearchHighlights({root,focus,page,scale,rotation}:{root:RefObject<HTMLDivElement|null>;focus:PdfSearchFocus;page:number;scale:number;rotation:number}){
 const [rects,setRects]=useState<Rect[]>([]),active=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const host=root.current,layer=host?.querySelector('.textLayer');if(!host||!layer)return;
  const walker=document.createTreeWalker(layer,NodeFilter.SHOW_TEXT),positions:{node:Node;offset:number}[]=[];
  let text='',node:Node|null,previousParent:Node|null=null;
  while((node=walker.nextNode())){
   if(previousParent&&previousParent!==node.parentNode&&text&&!text.endsWith(' ')){text+=' ';positions.push({node,offset:0});}
   const value=node.textContent??'';
   for(let i=0;i<value.length;i++){const c=/\s/.test(value[i])?' ':value[i];if(c===' '&&text.endsWith(' '))continue;text+=c;positions.push({node,offset:i});}
   previousParent=node.parentNode;
  }
  const needle=focus.query.trim().replace(/\s+/g,' ').toLowerCase(),lower=text.toLowerCase(),bounds=host.getBoundingClientRect(),found:Rect[]=[];
  if(!needle){setRects([]);return;}
  let offset=0,index:number,count=0;
  while(count<1000&&(index=lower.indexOf(needle,offset))>=0){
   const start=positions[index],end=positions[index+needle.length-1];
   if(start&&end){const range=document.createRange();range.setStart(start.node,start.offset);range.setEnd(end.node,end.offset+1);
    for(const rect of range.getClientRects()){if(rect.width>.5&&rect.height>.5)found.push({left:rect.left-bounds.left,top:rect.top-bounds.top,width:rect.width,height:rect.height,active:page===focus.page&&count===focus.occurrence});}
   }
   count++;offset=index+needle.length;
  }
  setRects(found);
 },[root,focus,page,scale,rotation]);
 useEffect(()=>{active.current?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});},[rects]);
 let first=true;
 return <div className="pdf-search-highlights" aria-hidden="true">{rects.map((rect,i)=>{const target=rect.active&&first;if(target)first=false;return <div key={i} ref={target?active:undefined} className={rect.active?'current':''} style={{left:rect.left,top:rect.top,width:rect.width,height:rect.height}}/>;})}</div>;
}
