import type {AnnotationInput} from './pdf-annotations';
export type AnnotationChange={before?:AnnotationInput;after?:AnnotationInput};
export type HistoryState={past:AnnotationChange[][];future:AnnotationChange[][]};
export const emptyHistory=():HistoryState=>({past:[],future:[]});
export const sameAnnotation=(a:AnnotationInput,b:AnnotationInput)=>JSON.stringify(a)===JSON.stringify(b);
export function pushHistory(history:HistoryState,changes:AnnotationChange[]):HistoryState {
  const useful=changes.filter(change=>change.before&&change.after?!sameAnnotation(change.before,change.after):!!(change.before||change.after));
  if(!useful.length)return history;
  const past=[...history.past,useful].slice(-50);
  while(past.length>1&&JSON.stringify(past).length>2_000_000)past.shift();
  return {past,future:[]};
}
// A restored record receives a fresh ID, so an old tab cannot edit it using the
// revision of a deleted record. Remap every historical reference together.
export function historyStep(history:HistoryState,direction:'undo'|'redo',current:AnnotationInput[],newId:()=>string){
  const stack=direction==='undo'?history.past:history.future,entry=stack[stack.length-1];if(!entry)return null;
  const ids=new Set(current.map(item=>item.id)),mapping=new Map<string,string>();
  for(const change of entry){const target=direction==='undo'?change.before:change.after;if(target&&!ids.has(target.id))mapping.set(target.id,newId());}
  const remap=(input:AnnotationInput|undefined)=>input&&mapping.has(input.id)?{...input,id:mapping.get(input.id)!}:input;
  const mapEntry=(changes:AnnotationChange[])=>changes.map(change=>({before:remap(change.before),after:remap(change.after)}));
  const past=history.past.map(mapEntry),future=history.future.map(mapEntry),moved=mapEntry(entry);
  const inputs:AnnotationInput[]=[],removed:string[]=[];
  for(const change of entry){const target=direction==='undo'?change.before:change.after,source=direction==='undo'?change.after:change.before;if(target)inputs.push(remap(target)!);else if(source&&ids.has(source.id))removed.push(source.id);}
  const next:HistoryState=direction==='undo'?{past:past.slice(0,-1),future:[...future,moved]}:{past:[...past,moved],future:future.slice(0,-1)};
  return {history:next,inputs,removed,mapping};
}

// Walk each stack in execution order. A skipped batch invalidates earlier
// actions on any of its members, but independent edits remain reversible.
export function reconcileHistory(history:HistoryState,changed:Set<string>):HistoryState{
 if(!changed.size)return history;
 function keep(stack:AnnotationChange[][]){
  const blocked=new Set(changed),out:AnnotationChange[][]=[];
  for(let i=stack.length-1;i>=0;i--){
   const ids=stack[i].flatMap(c=>[c.before?.id,c.after?.id].filter((id):id is string=>!!id));
   if(ids.some(id=>blocked.has(id)))ids.forEach(id=>blocked.add(id));
   else out.push(stack[i]);
  }
  return out.reverse();
 }
 return {past:keep(history.past),future:keep(history.future)};
}
