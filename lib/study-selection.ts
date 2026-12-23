export function selectedRows<T extends {id:string}>(ids:string[],visible:T[],offset:number,previous:Map<string,{row:T;order:number}>){
 const wanted=new Set(ids);
 const found=new Map([...previous].filter(([id])=>wanted.has(id)));
 visible.forEach((row,i)=>{if(wanted.has(row.id))found.set(row.id,{row,order:offset+i})});
 return found;
}
export function favoriteIds(storage:Storage,user:string){
 const prefix='paper:saved:'+user+':';
 const ids=new Set<string>();
 for(const key of Object.keys(storage)){
  if(key.startsWith(prefix)&&storage.getItem(key)==='1')ids.add(key.slice(prefix.length));
 }
 return ids;
}
