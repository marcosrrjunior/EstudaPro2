import {rotatePoint,rotateRect,type PdfAnnotation} from './pdf-annotations';

export function sideKey(user:string,pdf:string){
 return 'estudapro:side:v1:'+JSON.stringify([user,pdf]);
}
export function settings(key:string){
 try{return JSON.parse(localStorage.getItem(key)||'{}')??{}}catch{return {}}
}
export function remember(key:string,value:unknown){
 try{localStorage.setItem(key,JSON.stringify(value))}catch{}
}
export function touchedHighlight(items:PdfAnnotation[],page:number,rotation:number,x:number,y:number){
 const pt=rotatePoint({x,y},-rotation);
 let nearest='',distance=Infinity;
 for(const m of items){
  if(m.page!==page||m.kind!=='highlight')continue;
  for(const r of m.rects){
   if(pt.x<r.x||pt.x>r.x+r.width||pt.y<r.y||pt.y>r.y+r.height)continue;
   const d=Math.abs(pt.y-r.y-r.height/2);
   if(d<distance){distance=d;nearest=m.id}
  }
 }
 return nearest;
}
export function closestMark(items:PdfAnnotation[],page:number,rotation:number,y:number){
 let best='',dist=Infinity;
 for(const m of items){
  if(m.page!==page||m.kind!=='highlight')continue;
  for(const r of m.rects){
   const delta=Math.abs(rotateRect(r,rotation).y-y);
   if(delta<dist){best=m.id;dist=delta}
  }
 }
 return best;
}
