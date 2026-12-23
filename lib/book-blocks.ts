// Keep a page group or editorial paragraph intact at a window boundary.
export function bookBlocks<T>(items:T[],weight:(item:T)=>number,limit=10){
 const blocks:{start:number;end:number;units:number}[]=[];
 for(let i=0;i<items.length;i++){
  const units=Math.max(1,weight(items[i]));
  let block=blocks.at(-1);
  if(!block||block.units+units>limit){
   block={start:i,end:i,units:0};
   blocks.push(block);
  }
  block.end=i+1;
  block.units+=units;
 }
 return blocks;
}
