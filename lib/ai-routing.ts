export async function automaticAI(keys:readonly (string|undefined)[], signal:AbortSignal, run:(index:number,key:string)=>Promise<string|undefined>){
 for(const [i,value] of keys.entries()){
  const key=value?.trim();
  if(!key||signal.aborted)continue;
  try{
   const result=await run(i,key);
   if(result?.trim())return result;
  }catch{
   if(signal.aborted)break;
  }
 }
}
