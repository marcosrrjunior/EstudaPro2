import {useEffect,useState,useRef} from 'react';
import {settings,remember,sideKey} from '@/lib/pdf-side';

const pending=new Map<string,Promise<void>>();
function send(key:string,id:string,patch:object){
 const job=(pending.get(key)??Promise.resolve()).catch(()=>{}).then(async()=>{
  const r=await fetch('/api/pdfs/'+id+'/reader',{method:'PATCH',keepalive:true,signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},body:JSON.stringify(patch)});
  if(!r.ok)throw Error();
 });
 pending.set(key,job);
 const clear=()=>{if(pending.get(key)===job)pending.delete(key)};
 job.then(clear,clear);
 return job;
}
export function useAccountSettings(user:string,id:string){
 const key=sideKey(user,id);
 const [ready,done]=useState<string[]|null>(null);
 useEffect(()=>{
  let live=true;let native:string[]=[];
  async function read(){
   try{
    await pending.get(key);
    const r=await fetch('/api/pdfs/'+id+'/reader',{cache:'no-store',signal:AbortSignal.timeout(3500)});
    if(!r.ok)throw Error();
    const data=await r.json() as {native?:string[];layout?:object;paper?:object;mode?:string;width?:number;height?:number};
    if(!live)return;native=data.native??[];
    for(const mode of ['width','height'] as const){
     const ratio=data[mode];
     if(ratio)remember('estudapro:dock:'+encodeURIComponent(key)+':'+mode+':book',ratio);
    }
    if(data.layout)remember(key,data.layout);
    const prior=settings(key+':panel');
    remember(key+':panel',{...prior,...(data.paper?{prefs:data.paper}:{}),...(data.mode&&prior.mode!=='Revisão'?{mode:data.mode}:{})});
   }catch{/* Local preferences remain available offline. */}
   finally{if(live)done(native)}
  }
  void read();return ()=>{live=false};
 },[id,key]);
 return ready;
}
export function useSyncSettings(key:string,id:string,patch:object){
 const encoded=JSON.stringify(patch);
 const [failed,fail]=useState(false);
 const latest=useRef(encoded),last=useRef('');
 useEffect(()=>{
  latest.current=encoded;
  const timer=setTimeout(flush,600);
  function flush(){
   if(last.current===latest.current)return;
   const value=latest.current;last.current=value;
   void send(key,id,JSON.parse(value)).then(()=>fail(false),()=>{
    if(last.current===value){last.current='';fail(true)}
   });
  }
  window.addEventListener('online',flush);
  return ()=>{clearTimeout(timer);window.removeEventListener('online',flush)};
 },[key,id,encoded]);
 useEffect(()=>{
  const flush=()=>{
   if(last.current===latest.current)return;
   last.current=latest.current;
   void send(key,id,JSON.parse(latest.current)).catch(()=>{last.current=''});
  };
  window.addEventListener('pagehide',flush);
  return ()=>{window.removeEventListener('pagehide',flush);flush()};
 },[key,id]);
 return failed;
}
