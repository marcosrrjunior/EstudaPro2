import {useEffect,useMemo,useState} from 'react';
import {invitation,levels,outcomes,type Level,type Outcome} from '@/lib/socratic';
import {useApp} from './context';

function read(key:string){
 try{return localStorage.getItem(key)??''}catch{return ''}
}
export function useTutorProfile(pdf:string,page:number){
 const {userId}=useApp();
 const base='estudapro:tutor:'+userId+':';
 const topic=base+pdf+':'+page;
 const [version,refresh]=useState(0);
 useEffect(()=>{
  const update=()=>refresh(n=>n+1);
  window.addEventListener('ep-tutor',update);
  window.addEventListener('storage',update);
  return()=>{window.removeEventListener('ep-tutor',update);window.removeEventListener('storage',update)};
 },[]);
 function save(key:string,value:string){
  try{localStorage.setItem(key,value);window.dispatchEvent(new Event('ep-tutor'));return true}catch{return false}
 }
 const [pref,last]=useMemo(()=>[read(base+'level'),read(topic)],[base,topic,version]);
 const level=Object.hasOwn(levels,pref)?pref as Level:'subtle';
 const history=Object.hasOwn(outcomes,last)?last as Outcome:undefined;
 return {enabled:read(base+'experimental')==='true',enable:(value:boolean)=>save(base+'experimental',String(value)),level,history,change:(v:Level)=>save(base+'level',v),remember:(v:Outcome)=>save(topic,v)};
}
export function useInvitation(pdf:string,page:number,text:string,important:boolean,enabled:boolean){
 const {level,history,enabled:experimental}=useTutorProfile(pdf,page);
 const [notice,set]=useState<{page:number;label:string;level:Level}>();
 const revisit=!!history&&history!=='complete';
 useEffect(()=>{
  set(undefined);
  const plan=invitation(level,text,revisit||important);
  if(!experimental||!enabled||!plan||history==='complete'&&!important)return;
  let id:number;
  function schedule(){
   clearTimeout(id);set(undefined);
   if(document.hidden||!plan)return;
   id=window.setTimeout(()=>set({page,label:plan.label,level}),plan.delay);
  }
  schedule();
  document.addEventListener('visibilitychange',schedule);
  return()=>{clearTimeout(id);document.removeEventListener('visibilitychange',schedule)};
 },[experimental,level,page,text,important,enabled,revisit,history,pdf]);
 return experimental&&enabled&&notice?.page===page&&notice.level===level?notice.label:undefined;
}
