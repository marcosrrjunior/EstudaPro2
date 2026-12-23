import {optionsSchema,type Options} from './practice';
import type {Grade} from './fsrs';

export type Round={list:string[];opt:Options;guided:boolean;seed:number;index?:number;answers?:Record<string,Grade>;seconds?:number};

export function recoverRound(raw:string|null,available:Set<string>):Round|null{
 if(!raw)return null;
 try{
  const saved=JSON.parse(raw);
  if(!Array.isArray(saved.list)||typeof saved.guided!=='boolean'||!Number.isSafeInteger(saved.seed))return null;
  const opt=optionsSchema.parse(saved.opt);
  const list=[...new Set<string>(saved.list)].filter(id=>available.has(id));
  const answers:Record<string,Grade>={};
  for(const id of list){
   const grade=saved.answers?.[id];
   if(['again','hard','good','easy'].includes(grade))answers[id]=grade;
  }
  const pending=list.filter(id=>!answers[id]);
  if(!pending.length)return null;
  const seconds=Number.isSafeInteger(saved.seconds)&&saved.seconds>0?saved.seconds:0;
  const index=list.indexOf(saved.list[saved.index??0]);
  // If the current card was removed, never rate an already answered card twice.
  if(index<0||answers[list[index]]||(opt.minutes&&seconds>=opt.minutes*60))
   return {list:pending,opt,guided:saved.guided,seed:saved.seed,index:0,answers:{},seconds:opt.minutes&&seconds>=opt.minutes*60?0:seconds};
  return {list,opt,guided:saved.guided,seed:saved.seed,index,answers,seconds};
 }catch{return null}
}

export function roundKey(user:string,quick:boolean,guided=false){
 return 'estudapro:flash-round:'+user+(quick?':quick':guided?':written':'');
}
type StoragePort=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
function isWritten(raw:string|null){
 try{return !!raw&&JSON.parse(raw)?.guided===true}catch{return false}
}
export function readRound(storage:StoragePort,user:string,quick:boolean,guided:boolean){
 const value=storage.getItem(roundKey(user,quick,guided));
 if(quick)return value;
 if(!guided)return isWritten(value)?null:value;
 if(value!==null)return value;
 const legacy=storage.getItem(roundKey(user,false));
 return isWritten(legacy)?legacy:null;
}
export function saveRound(storage:StoragePort,user:string,quick:boolean,guided:boolean,value:string|null){
 const key=roundKey(user,quick,guided);
 const shared=roundKey(user,false);
 // Preserve an older written session before replacing the previously shared slot.
 if(!quick){
  const legacy=storage.getItem(shared);
  if(legacy&&isWritten(legacy)){
   const written=roundKey(user,false,true);
   if(storage.getItem(written)===null)storage.setItem(written,legacy);
   storage.removeItem(shared);
  }
 }
 if(value===null)storage.removeItem(key);
 else storage.setItem(key,value);
}
export function reviewProgress(ids:string[],answers:Record<string,Grade>){
 const remaining=ids.filter(id=>!answers[id]);
 return {remaining,count:ids.length-remaining.length};
}
