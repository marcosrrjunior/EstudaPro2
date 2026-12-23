import {createContext,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {FavoriteQueue,type StarKind} from '@/lib/favorite-queue';
import {syncStudy} from './study-sync';

function useChannel(owner:string,kind:StarKind,warn:(message:string)=>void){
 const [queue]=useState(()=>{
  let storage:Storage|null=null;
  try{storage=window.localStorage}catch{}
  return new FavoriteQueue(storage,owner,kind);
 });
 const [ids,setIds]=useState(()=>queue.ids());
 const [confirmed,confirm]=useState(0);
 const lastConfirmed=useRef(ids);
 const run=useRef<(delay?:number)=>void>(()=>{});
 const clients=useRef(0);
 const subscribe=useMemo(()=>()=>{
  if(++clients.current===1)run.current(0);
  return ()=>{clients.current--};
 },[]);
 const publish=useMemo(()=>()=>{
  const next=queue.ids();
  setIds(old=>old.length===next.length&&old.every((id,i)=>id===next[i])?old:next);
 },[queue]);
 useEffect(()=>{
  let live=true,running=false,again=false,retry=1000,reported=false;
  let timer:number|undefined;
  function schedule(delay=180){
   clearTimeout(timer);
   if(live)timer=window.setTimeout(flush,delay);
  }
  async function flush(){
   clearTimeout(timer);
   if(!live||!navigator.onLine)return;
   if(running){again=true;return}
   running=true;
   try{
    const send=async()=>{
     if(!live)return;
     await queue.flush(body=>syncStudy<{ids:string[]}>(owner,body));
    };
    if(navigator.locks)await navigator.locks.request(queue.cache,send);
    else await send();
    if(!live)return;
    publish();
    if(!queue.pending){
     const next=queue.ids();
     if(next.length!==lastConfirmed.current.length||next.some((id,i)=>id!==lastConfirmed.current[i])){
      lastConfirmed.current=next;
      confirm(n=>n+1);
     }
    }
    retry=1000;reported=false;
    if(queue.pending)schedule();
   }catch{
    if(!live)return;
    if(queue.pending&&!reported){
     warn(queue.durable?'Favoritos pendentes. Vamos tentar sincronizar novamente.':'Não feche esta aba até sincronizar os favoritos.');
     reported=true;
    }
    if(queue.pending||clients.current){schedule(retry);retry=Math.min(60000,retry*2)}
   }finally{
    running=false;
    if(again){again=false;schedule(0)}
   }
  }
  function resume(){if(queue.pending||clients.current)schedule(0)}
  function leave(){if(queue.pending)void flush()}
  function visibility(){if(document.hidden)leave();else resume()}
  function storage(e:StorageEvent){
   if(e.key!==queue.cache&&!e.key?.startsWith(queue.prefix))return;
   queue.readPending();publish();
   if(queue.pending)schedule(400);
   else if(e.key===queue.cache&&kind==='mark')confirm(n=>n+1);
  }
  run.current=schedule;
  resume();
  window.addEventListener('online',resume);
  window.addEventListener('focus',resume);
  window.addEventListener('pageshow',resume);
  window.addEventListener('pagehide',leave);
  window.addEventListener('storage',storage);
  document.addEventListener('visibilitychange',visibility);
  return ()=>{
   live=false;clearTimeout(timer);
   window.removeEventListener('online',resume);
   window.removeEventListener('focus',resume);
   window.removeEventListener('pageshow',resume);
   window.removeEventListener('pagehide',leave);
   window.removeEventListener('storage',storage);
   document.removeEventListener('visibilitychange',visibility);
  };
 },[owner,kind,queue,publish,warn]);
 const set=useMemo(()=>(id:string,value:boolean)=>{
  queue.set(id,value);publish();run.current();
  if(!queue.durable)warn('Armazenamento local indisponível. Mantenha esta aba aberta até sincronizar.');
 },[queue,publish,warn]);
 const restored=useMemo(()=>(old:string,id:string)=>{
  queue.restore(old,id);publish();run.current(0);
 },[queue,publish]);
 return useMemo(()=>({ids,confirmed,set,subscribe,restored}),[ids,confirmed,set,subscribe,restored]);
}
const Channels=createContext<Record<StarKind,ReturnType<typeof useChannel>>|null>(null);
export function Favorites({owner,warn,children}:{owner:string;warn:(message:string)=>void;children:ReactNode}){
 const pdf=useChannel(owner,'pdf',warn),mark=useChannel(owner,'mark',warn),card=useChannel(owner,'card',warn);
 const value=useMemo(()=>({pdf,mark,card}),[pdf,mark,card]);
 return <Channels.Provider value={value}>{children}</Channels.Provider>
}
export function useFavorites(kind:StarKind,watch=true){
 const channels=useContext(Channels);
 if(!channels)throw Error('Favoritos indisponíveis');
 const channel=channels[kind];
 useEffect(()=>watch?channel.subscribe():undefined,[channel.subscribe,watch]);
 return channel;
}
