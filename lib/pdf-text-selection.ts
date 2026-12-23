import {mergeTextRects,rotateRect,type PdfRect} from './pdf-annotations';

/** UTF-16 offsets must never split accents or surrogate pairs. */
export function characterStops(text:string):number[]{
 const segmenter=new Intl.Segmenter('pt-BR',{granularity:'grapheme'});
 return [...new Set([0,...Array.from(segmenter.segment(text),s=>s.index),text.length])];
}
export function wordBounds(text:string,offset:number):[number,number]{
 const at=Math.max(0,Math.min(text.length-1,offset));
 // Long press treats hyphenated compounds as one word, never joining a line break.
 for(const m of text.matchAll(/[\p{L}\p{M}\p{N}]+(?:[-‐‑][\p{L}\p{M}\p{N}]+)+/gu)){
  if(at>=m.index&&at<m.index+m[0].length)return [m.index,m.index+m[0].length];
 }
 for(const part of new Intl.Segmenter('pt-BR',{granularity:'word'}).segment(text)){
  if(at>=part.index&&at<part.index+part.segment.length)return [part.index,part.index+part.segment.length];
 }
 return [0,0];
}
export type TextPoint={node:Text;offset:number};
/** Keep small vertical tremors on the current line, without delaying horizontal movement. */
export function steadySelectionY(y:number,top:number,bottom:number,limit=4):number{
 const height=bottom-top;if(height<=0)return y;
 const tolerance=Math.min(limit,height*.18);
 return y>=top-tolerance&&y<=bottom+tolerance?(top+bottom)/2:y;
}
export function textPointAt(layer:Element,x:number,y:number,previous?:TextPoint):TextPoint|null{
 if(previous&&layer.contains(previous.node)&&previous.node.isConnected){
  const r=layer.ownerDocument.createRange(),stops=characterStops(previous.node.data);
  const start=[...stops].reverse().find(n=>n<previous.offset)??0;
  const end=stops.find(n=>n>start)??previous.node.length;
  r.setStart(previous.node,start);r.setEnd(previous.node,end);const box=r.getBoundingClientRect();
  y=steadySelectionY(y,box.top,box.bottom);
 }
 const doc=layer.ownerDocument as Document&{caretPositionFromPoint?:(x:number,y:number)=>{offsetNode:Node;offset:number}|null;caretRangeFromPoint?:(x:number,y:number)=>Range|null};
 const caret=doc.caretPositionFromPoint?.(x,y),range=!caret?doc.caretRangeFromPoint?.(x,y):null;
 const node=caret?.offsetNode??range?.startContainer,offset=caret?.offset??range?.startOffset;
 if(node?.nodeType===3&&layer.contains(node)&&offset!==undefined)return {node:node as Text,offset};
 // Hit-test only the closest rendered span. Never index unrendered PDF pages.
 let nearest:Text|null=null,best=Infinity;
 const walker=doc.createTreeWalker(layer,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const n=walker.currentNode as Text;if(!n.data.trim())continue;
  const r=doc.createRange();r.selectNodeContents(n);const b=r.getBoundingClientRect();
  const dx=Math.max(b.left-x,0,x-b.right),dy=Math.max(b.top-y,0,y-b.bottom),distance=dx*dx+dy*dy*4;
  if(distance<best){best=distance;nearest=n;}
 }
 if(!nearest||best>48*48)return null;
 const stops=characterStops(nearest.data),r=doc.createRange();let answer=0;best=Infinity;
 for(let i=0;i<stops.length-1;i++){
  r.setStart(nearest,stops[i]);r.setEnd(nearest,stops[i+1]);const b=r.getBoundingClientRect();
  for(const [position,px] of [[stops[i],b.left],[stops[i+1],b.right]]){
   const d=(x-px)**2+Math.max(b.top-y,0,y-b.bottom)**2*4;
   if(d<best){best=d;answer=position;}
  }
 }
 return {node:nearest,offset:answer};
}
export function orderedRange(a:TextPoint,b:TextPoint):Range{
 const first=document.createRange(),last=document.createRange();first.setStart(a.node,a.offset);first.collapse(true);last.setStart(b.node,b.offset);last.collapse(true);
 const range=document.createRange(),forward=first.compareBoundaryPoints(Range.START_TO_START,last)<=0;
 const start=forward?a:b,end=forward?b:a;range.setStart(start.node,start.offset);range.setEnd(end.node,end.offset);return range;
}
/** Intersect the native range with a text node, including element-node endpoints. */
export function selectedNodeRange(selection:Range,node:Text):Range|null{
 const part=document.createRange();part.selectNodeContents(node);
 if(selection.compareBoundaryPoints(Range.END_TO_START,part)>=0||selection.compareBoundaryPoints(Range.START_TO_END,part)<=0)return null;
 if(selection.compareBoundaryPoints(Range.START_TO_START,part)>0)part.setStart(selection.startContainer,selection.startOffset);
 if(selection.compareBoundaryPoints(Range.END_TO_END,part)<0)part.setEnd(selection.endContainer,selection.endOffset);
 return part.collapsed?null:part;
}

// Work in page-local reading coordinates, so the same limits apply at every zoom and rotation.
type RunBox={left:number;right:number;top:number;bottom:number};
export function penRunAt<T extends RunBox>(runs:T[],x:number,y:number,previous?:T):T|null{
 if(previous)y=steadySelectionY(y,previous.top,previous.bottom,8);
 let best:T|null=null,distance=Infinity;
 for(const run of runs){
  if(y<run.top||y>run.bottom)continue;
  const dx=Math.max(0,run.left-x,x-run.right);
  // Bridge small word spaces, but never search across blank margins or columns.
  if(dx>Math.min(6,(run.bottom-run.top)*.35))continue;
  const score=dx+Math.abs(y-(run.top+run.bottom)/2);
  if(score<distance){distance=score;best=run}
 }
 return best;
}

// Cache only the touched page for the duration of a single pen gesture.
// Browser caret hit-testing can return unrelated text when the tip is over whitespace.
export function penSelection(layer:Element,viewport:Element,rotation:number){
 const angle=(rotation%360+360)%360;
 const local=(x:number,y:number,page:DOMRect)=>{
  if(angle===90)return [y-page.top,page.right-x];
  if(angle===180)return [page.right-x,page.bottom-y];
  if(angle===270)return [page.bottom-y,x-page.left];
  return [x-page.left,y-page.top];
 };
 const doc=layer.ownerDocument,range=doc.createRange(),walker=doc.createTreeWalker(layer,NodeFilter.SHOW_TEXT);
 const page=layer.getBoundingClientRect();
 type Run=RunBox&{node:Text;start:number;end:number;stops?:number[];centers?:number[]};
 const runs:Run[]=[];
 let previous:Run|undefined;
 while(walker.nextNode()){
  const node=walker.currentNode as Text,text=node.data;
  if(!text.trim())continue;
  const start=text.length-text.trimStart().length,end=text.trimEnd().length;
  range.setStart(node,start);range.setEnd(node,end);
  const b=range.getBoundingClientRect();
  if(!b.width||!b.height)continue;
  const [x1,y1]=local(b.left,b.top,page),[x2,y2]=local(b.right,b.bottom,page);
  runs.push({node,start,end,left:Math.min(x1,x2),right:Math.max(x1,x2),top:Math.min(y1,y2),bottom:Math.max(y1,y2)});
 }
 return (clientX:number,clientY:number):TextPoint|null=>{
  const bounds=layer.getBoundingClientRect();
  if(!layer.isConnected||bounds.width!==page.width||bounds.height!==page.height)return null;
  for(const b of [bounds,viewport.getBoundingClientRect()]){
   if(clientX<b.left||clientX>b.right||clientY<b.top||clientY>b.bottom)return null;
  }
  const [x,y]=local(clientX,clientY,bounds);
  const run=penRunAt(runs,x,y,previous);
  if(!run||!layer.contains(run.node))return null;
  previous=run;
  const stops=run.stops??=characterStops(run.node.data.slice(run.start,run.end)).map(n=>n+run.start);
  const centers=run.centers??=stops.slice(1).map((offset,i)=>{
   range.setStart(run.node,stops[i]);range.setEnd(run.node,offset);
   const b=range.getBoundingClientRect();
   return local((b.left+b.right)/2,(b.top+b.bottom)/2,bounds)[0];
  });
  const reverse=centers[0]>centers[centers.length-1];
  const index=centers.findIndex(center=>reverse?x>center:x<center);
  return {node:run.node,offset:index<0?run.end:stops[index]};
 };
}

// PDF.js can stretch a whitespace-only span to the full width of a margin.
// Measure visible words only and reconnect ordinary spaces in page coordinates.
export function selectedWords(text:string){
 return text.matchAll(/[^\s\u200b\u200e\u200f\u2060]+/gu);
}
export function selectionGeometry(layer:Element,selection:Range,bounds:DOMRect,rotation:number){
 const rects:PdfRect[]=[],text:string[]=[];
 const doc=layer.ownerDocument,word=doc.createRange(),walker=doc.createTreeWalker(layer,NodeFilter.SHOW_TEXT);
 if(!selection.intersectsNode(layer)||!bounds.width||!bounds.height)return {quote:'',rects};
 while(walker.nextNode()){
  const node=walker.currentNode as Text;
  if(!selection.intersectsNode(node))continue;
  const part=selectedNodeRange(selection,node);
  if(!part)continue;
  const value=part.toString();
  text.push(value);
  for(const match of selectedWords(value)){
   const start=part.startOffset+match.index;
   word.setStart(node,start);word.setEnd(node,start+match[0].length);
   for(const rect of word.getClientRects()){
    const left=Math.max(bounds.left,rect.left),right=Math.min(bounds.right,rect.right);
    const top=Math.max(bounds.top,rect.top),bottom=Math.min(bounds.bottom,rect.bottom);
    if(right-left<.5||bottom-top<.5)continue;
    rects.push(rotateRect({x:(left-bounds.left)/bounds.width,y:(top-bounds.top)/bounds.height,width:(right-left)/bounds.width,height:(bottom-top)/bounds.height},-rotation));
   }
  }
 }
 const aspect=rotation%180?bounds.width/bounds.height:bounds.height/bounds.width;
 return {quote:text.join(' ').replace(/\s+/g,' ').trim(),rects:mergeTextRects(rects,aspect)};
}
