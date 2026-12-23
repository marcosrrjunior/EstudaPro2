'use client';
import {useFavorites} from './favorites';
import {useCallback,useEffect,useRef,useState} from 'react';
import {reconcileHistory,emptyHistory,pushHistory,historyStep,sameAnnotation,type HistoryState,type AnnotationChange} from '@/lib/pdf-annotation-history';
import {annotationInput,annotationPayload,type AnnotationInput,type PdfAnnotation} from '@/lib/pdf-annotations';

type Links={book:string;section:string}[];
type Pending={previousId?:string;restore?:Links;book?:string;method:'POST'|'PATCH'|'DELETE';input?:AnnotationInput;previous?:PdfAnnotation;error?:string;running:boolean};
export function usePdfAnnotations(pdfId:string,refresh:()=>Promise<unknown>){
  const {restored}=useFavorites('mark',false);
  const [linked,setLinked]=useState<Record<string,Links>>({});
  const [items,setItems]=useState<PdfAnnotation[]>([]),[loaded,setLoaded]=useState(false),[loadError,setLoadError]=useState(''),[notice,setNotice]=useState('');
  const [history,setHistory]=useState<HistoryState>(emptyHistory),historyRef=useRef<HistoryState>(emptyHistory());
  const changeHistory=useCallback((next:HistoryState)=>{historyRef.current=next;setHistory(next);},[]);
  const [operations,setOperations]=useState<Record<string,Pending>>({});
  const rows=useRef(items),pending=useRef(operations),requests=useRef(new Map<string,Promise<void>>()),alive=useRef(true);
  const activeRequests=useRef(0),waitingRequests=useRef<Array<()=>void>>([]);
  const changeRows=useCallback((fn:(value:PdfAnnotation[])=>PdfAnnotation[])=>{rows.current=fn(rows.current);if(alive.current)setItems(rows.current);},[]);
  const changePending=useCallback((fn:(value:Record<string,Pending>)=>Record<string,Pending>)=>{pending.current=fn(pending.current);if(alive.current)setOperations(pending.current);},[]);
  const refreshId=useRef(0),loading=useRef(false);
  const load=useCallback(async()=>{
    if(Object.keys(pending.current).length)return;
    const request=++refreshId.current;
    loading.current=true;setLoaded(false);setLoadError('');
    try{
      const result:PdfAnnotation[]=[];let after:string|null=null;
      do{
        const response=await fetch(`/api/pdfs/${pdfId}/annotations${after?'?after='+after:''}`,{cache:'no-store',signal:AbortSignal.timeout(15000)});
        const data=await response.json() as {annotations:PdfAnnotation[];next:string|null;error?:string};
        if(!response.ok)throw new Error(data.error??'Não foi possível carregar suas anotações.');
        result.push(...data.annotations);after=data.next;
      }while(after&&alive.current);
      if(!alive.current||request!==refreshId.current)return;
      const old=historyRef.current;
      if(old.past.length||old.future.length){
        const prior=new Map(rows.current.map(row=>[row.id,row.revision]));
        const changed=new Set<string>();
        for(const row of result){
          if(prior.get(row.id)!==row.revision)changed.add(row.id);
          prior.delete(row.id);
        }
        prior.forEach((_,id)=>changed.add(id));
        const next=reconcileHistory(old,changed);
        changeHistory(next);
        setNotice(next.past.length+next.future.length<old.past.length+old.future.length
          ?'Grifos atualizados. As ações em conflito foram removidas do histórico de desfazer e refazer.':'');
      }else setNotice('');
      changeRows(()=>result);setLoaded(true);
    }catch(error){if(alive.current&&request===refreshId.current)setLoadError(error instanceof Error?error.message:'Não foi possível carregar as anotações.');}
    finally{if(request===refreshId.current)loading.current=false}
  },[pdfId,changeRows,changeHistory]);
  useEffect(()=>{alive.current=true;void load();return()=>{alive.current=false;};},[load]);
  useEffect(()=>{
    const unload=(event:BeforeUnloadEvent)=>{if(Object.keys(pending.current).length){event.preventDefault();event.returnValue='';}};
    const navigate=(event:Event)=>{if(Object.keys(pending.current).length){event.preventDefault();setNotice('Há anotações não salvas. Aguarde o envio ou tente salvar novamente antes de sair.');}};
    window.addEventListener('beforeunload',unload);window.addEventListener('estudapro:before-navigate',navigate);
    return()=>{window.removeEventListener('beforeunload',unload);window.removeEventListener('estudapro:before-navigate',navigate);};
  },[]);
  const send=useCallback((id:string)=>{
    const operation=pending.current[id];if(!operation||requests.current.has(id))return Promise.resolve();
    changePending(all=>({...all,[id]:{...operation,running:true,error:undefined}}));
    const work=(async()=>{
      await new Promise<void>(resolve=>{if(activeRequests.current<4){activeRequests.current++;resolve();}else waitingRequests.current.push(resolve);});
      try{
        const body=operation.method==='POST'?operation.restore&&!operation.previousId?{annotation:operation.input,links:operation.restore}:operation.input:operation.method==='PATCH'?{annotation:operation.input,revision:operation.previous!.revision}:{revision:operation.previous!.revision};
        const response=await fetch(`/api/pdfs/${pdfId}/annotations${operation.method==='POST'?(operation.previousId?'?undo='+operation.previousId:operation.restore?'?restore=1':operation.book?'?book='+encodeURIComponent(operation.book):''):'/'+id}`,{method:operation.method,signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
        const data=await response.json() as {annotation?:PdfAnnotation;error?:string;links?:Links;refresh?:boolean};
        if(!response.ok)throw new Error(data.error??'Não foi possível salvar a anotação.');
        if(operation.previousId)restored(operation.previousId,id);
        if(data.refresh)void refresh().catch(()=>{if(alive.current)setNotice('Grifo restaurado. Atualize para rever os cartões.')});
        const links=data.links??(operation.book?[{book:operation.book,section:''}]:undefined);
        if(links&&alive.current)setLinked(old=>({...old,[id]:links}));
        changeRows(all=>operation.method==='DELETE'?all.filter(item=>item.id!==id):all.map(item=>item.id===id?data.annotation!:item));
        changePending(all=>{const next={...all};delete next[id];return next;});
        if(alive.current)setNotice(operation.restore&&links&&links.length<operation.restore.length?'Grifo restaurado. Um caderno foi removido ou mudou de disciplina.':'');
      }catch(error){changePending(all=>({...all,[id]:{...operation,running:false,error:error instanceof Error?error.message:'Falha ao salvar. Tente novamente.'}}));}
      finally{requests.current.delete(id);activeRequests.current--;const next=waitingRequests.current.shift();if(next){activeRequests.current++;next();}}
    })();
    requests.current.set(id,work);return work;
  },[pdfId,changePending,changeRows,refresh,restored]);
  const apply=useCallback((inputs:AnnotationInput[],removed:string[]=[],recordHistory=true,book?:string|Map<string,Links>,originals?:Map<string,string>)=>{
    if(!loaded||loading.current)return false;
    const ids=[...inputs.map(input=>input.id),...removed];
    if(new Set(ids).size!==ids.length||ids.some(id=>pending.current[id])){setNotice('Aguarde o salvamento destes traços antes de alterá-los novamente.');return false;}
    const normalized:AnnotationInput[]=[];
    for(const input of inputs){
      const parsed=annotationInput.safeParse(input);
      if(!parsed.success){setNotice(parsed.error.issues[0]?.message??'Anotação inválida.');return false;}
      if(new TextEncoder().encode(JSON.stringify(parsed.data)).byteLength>60000){setNotice('O traço ficou muito fragmentado. Desfaça o último recorte ou apague o traço inteiro.');return false;}
      normalized.push(parsed.data);
    }
    const before=new Map(rows.current.map(row=>[row.id,row])),changes:AnnotationChange[]=[],nextPending:Record<string,Pending>={};
    for(const input of normalized){
      const previous=before.get(input.id),old=previous?annotationPayload(previous):undefined;
      if(old&&sameAnnotation(old,input))continue;
      changes.push({before:old,after:input});nextPending[input.id]={previousId:input.kind==='highlight'?originals?.get(input.id):undefined,book:!previous&&input.kind==='highlight'&&typeof book==='string'?book:undefined,restore:book instanceof Map?book.get(input.id):undefined,method:previous?'PATCH':'POST',input,previous,running:false};
    }
    for(const id of removed){const previous=before.get(id);if(previous){changes.push({before:annotationPayload(previous)});nextPending[id]={method:'DELETE',previous,running:false};}}
    if(!changes.length)return false;
    if(recordHistory)changeHistory(pushHistory(historyRef.current,changes));
    const now=new Date().toISOString(),optimistic=new Map(rows.current.map(row=>[row.id,row]));
    for(const [id,operation] of Object.entries(nextPending)){
      if(operation.method==='DELETE')optimistic.delete(id);
      else optimistic.set(id,{...operation.input!,revision:operation.previous?.revision??0,created_at:operation.previous?.created_at??now,updated_at:now} as PdfAnnotation);
    }
    changeRows(()=>[...optimistic.values()]);changePending(all=>({...all,...nextPending}));
    for(const id of Object.keys(nextPending))void send(id);
    return true;
  },[loaded,changeRows,changePending,changeHistory,send]);
  const save=useCallback((input:AnnotationInput)=>{apply([input]);},[apply]);
  const remove=useCallback((id:string)=>{apply([],[id]);},[apply]);
  const step=useCallback((direction:'undo'|'redo')=>{
    if(!loaded||loading.current||Object.keys(pending.current).length)return;
    const result=historyStep(historyRef.current,direction,rows.current.map(annotationPayload),()=>crypto.randomUUID());
    if(!result)return;
    const targets=new Map<string,Links>();
    for(const [old,id] of result.mapping)if(linked[old]?.length)targets.set(id,linked[old]);
    if(apply(result.inputs,result.removed,false,targets,new Map([...result.mapping].map(([old,id])=>[id,old]))))changeHistory(result.history);
  },[loaded,apply,changeHistory,linked]);
  const undo=useCallback(()=>step('undo'),[step]),redo=useCallback(()=>step('redo'),[step]);
  const discard=useCallback((id:string)=>{
    const operation=pending.current[id];if(!operation||operation.running)return;
    changeRows(all=>operation.previous?[...all.filter(row=>row.id!==id),operation.previous]:all.filter(row=>row.id!==id));
    changeHistory(emptyHistory());
    changePending(all=>{const next={...all};delete next[id];return next;});setNotice('');
  },[changePending,changeRows,changeHistory]);
  const wait=useCallback(async()=>{await Promise.all([...requests.current.values()]);const ok=!Object.keys(pending.current).length;if(!ok)setNotice('Salve ou descarte as alterações pendentes antes de sair.');return ok;},[]);
  async function ensureSaved(input:AnnotationInput,book?:string){
    const id=input.id;
    if(pending.current[id]&&!pending.current[id].running)await send(id);
    if(!rows.current.some(a=>a.id===id)&&!apply([input],[],true,book))return;
    await requests.current.get(id);
    return pending.current[id]?undefined:rows.current.find(a=>a.id===id);
  }
  return {clearNotice:()=>setNotice(""),linked,ensureSaved,items,loaded,loadError,notice,operations,apply,undo,redo,canUndo:loaded&&!Object.keys(operations).length&&!!history.past.length,canRedo:loaded&&!Object.keys(operations).length&&!!history.future.length,save,remove,discard,retry:send,reload:load,wait,annotationPayload};
}
