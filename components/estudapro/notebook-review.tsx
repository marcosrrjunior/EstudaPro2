import {Loading} from './primitives';
import {scopeHash,syncStudy} from './study-sync';
type Remote={scope:string;revision:number;offline?:boolean};
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Undo2,ExternalLink,X} from './study-icons';
import {Reason,Setup,MemoryInfo,Report,usePracticeTime,duration} from './practice-tools';
import {defaults,promptFor,type Options} from '@/lib/practice';
import {preview} from '@/lib/fsrs';
import {resumeIndex,reviewQueue,type Item} from '@/lib/notebook-review';
import {grades} from '@/lib/flashcard-schedule';
import {recordRetention,removeRetention} from '@/lib/flashcard-retention';
import type {Highlight} from '@/lib/editorial';
import {useApp} from './context';
import './notebook-review.css';

type Grade=typeof grades[number]['id'];
type Extras={copy:(r:Highlight)=>void;download:(format:'doc'|'md',r:Highlight)=>void;favorite:(id:string)=>void;stars:string[]};
type Props={lockReview:(value:boolean)=>void;patches:Record<string,Pick<Highlight,'revision'|'color'>>;query:string;selected:string[];hard:boolean;exit:()=>void;open:(row:Highlight)=>void;act:(action:string,row:Highlight,text:string)=>void;palette:(row:Highlight)=>void;} & (Extras & {compact?:false}|{compact:true;copy?:never;download?:never;stars?:never;favorite?:never});
async function read<T>(params:string,signal:AbortSignal){
 const response=await fetch('/api/notebooks?'+params,{cache:'no-store',signal});
 if(!response.ok)throw Error();
 return await response.json() as T;
}
export function NotebookReview(props:Props){
 const {state,userId}=useApp();
 const [cards]=useState(state.flashcards);
 const [queue,setQueue]=useState<Item[]|null>(null),[failed,fail]=useState(false),[retry,again]=useState(0);
 const [round,run]=useState<{list:Item[];opt:Options;seed:number;resume:boolean;study?:boolean}>();
 const [remote,setRemote]=useState<Remote>();
 const ids=props.selected.join(',');
 const storage='estudapro:practice:v2:'+JSON.stringify([userId,props.query,ids]);
 useEffect(()=>{
  const controller=new AbortController(),signal=controller.signal;
  fail(false);
  (async()=>{
   const sources=ids?ids.split(','):(await read<{ids:string[]}>(props.query+'&queue=1',signal)).ids;
   const queue=reviewQueue(sources,cards,props.hard);
   const scope=await scopeHash(JSON.stringify([props.query.split('&').filter(x=>!x.startsWith('ids=')).join('&'),ids]));
   let remote:Remote={scope,revision:0,offline:true};
   try{
    let result=await syncStudy<{revision:number;value:unknown}>(userId,{type:'review',scope});
    if(signal.aborted)return;
    const pending=localStorage.getItem(storage+':dirty');
    // Replay an unsent checkpoint only if the account still has its base revision.
    if(pending!==null&&Number(pending)===result.revision){
     const saved=localStorage.getItem(storage);
     result=await syncStudy<{revision:number;value:unknown}>(userId,{type:'review',scope,revision:result.revision,value:JSON.parse(saved??'null')});
     if(signal.aborted)return;
     if(localStorage.getItem(storage)===saved&&localStorage.getItem(storage+':dirty')===pending)
      localStorage.removeItem(storage+':dirty');
    }else if(result.revision&&Number(pending??-1)!==result.revision){
     if(pending!==null)localStorage.setItem(storage+':backup',localStorage.getItem(storage)||'{}');
     if(result.value)localStorage.setItem(storage,JSON.stringify(result.value));else localStorage.removeItem(storage);
     localStorage.removeItem(storage+':dirty');
    }
    remote={scope,revision:result.revision};
   }catch{}
   if(!signal.aborted){setRemote(remote);setQueue(queue)}
  })().catch(()=>{if(!signal.aborted)fail(true)});
  return ()=>controller.abort();
 },[ids,cards,props.query,props.hard,retry]);
 if(failed)return <p role="alert">Não foi possível carregar as perguntas. <button className="paper-toggle" onClick={()=>again(x=>x+1)}>Tentar novamente</button></p>;
 if(!queue||!remote)return <Loading area="flashcards" label="Preparando revisão"/>;
 if(!queue.length)return <div className="nb-empty">Nenhum grifo disponível para esta revisão. <button className="paper-toggle" onClick={props.exit}>Voltar aos grifos</button></div>;
 function start(list:Item[],opt:Options,study=false){
  run({list,opt,seed:Math.floor(Math.random()*1000000),resume:false,study});
 }
 if(!round){
  let saved:{list?:string[];options?:Options;seed?:number;at?:string;answers?:Record<string,Grade>}|null=null;
  try{saved=JSON.parse(localStorage.getItem(storage)||'null')}catch{}
  const lookup=new Map(queue.map(i=>[i.key,i]));
  const available:Item[]=saved?.list?.map((k:string)=>lookup.get(k)).filter((i):i is Item=>!!i)??queue;
  const resumed=available.some(i=>i.key===saved?.at&&!saved?.answers?.[i.key])?available:available.filter(i=>!saved?.answers?.[i.key]);
  return <Setup items={queue} start={start} exit={props.exit} resume={saved&&resumed.length?()=>run({list:resumed,opt:saved?.options||{...defaults,limit:0},seed:saved?.seed??0,resume:true}):undefined}/>;
 }
 return <Session key={round.seed} remote={remote} {...props} queue={round.list} storage={storage} options={round.opt} seed={round.seed} resume={round.resume} study={!!round.study} startRound={start}/>;
}

function Session({options,seed,resume,study,startRound,remote,compact,copy,download,lockReview,patches,favorite,stars,queue,storage,exit,open,act,palette,selected}:Props&{options:Options;seed:number;resume:boolean;study:boolean;startRound:(list:Item[],opt:Options,study?:boolean)=>void;remote:Remote;queue:Item[];storage:string}){
 const {state,userId,mutate,busy,serverOffset}=useApp();
 const [saved]=useState(()=>{
  if(!resume)return {};
  try{return JSON.parse(localStorage.getItem(storage)||'{}')??{}}catch{return {}}
 });
 const [index,go]=useState(()=>resumeIndex(queue,saved.at));
 const [shown,show]=useState(false),[done,finish]=useState(false);
 const [answers,setAnswers]=useState<Record<string,Grade>>(()=>Object.fromEntries(queue.filter(q=>grades.some(g=>g.id===saved.answers?.[q.key])).map(q=>[q.key,saved.answers[q.key]])));
 const [last,setLast]=useState<{index:number;operation:string;revision:number}|null>(null);
 const [problem,error]=useState(''),[retry,reload]=useState(0),[failed,fail]=useState(false);
 const [block,load]=useState<{start:number;rows:Highlight[]}|null>(null);
 const [operation,renew]=useState(()=>crypto.randomUUID());
 const [waiting,wait]=useState(false),lock=useRef(false);
 const [revision,snapshot]=useState<number|null>(null);
 const panel=useRef<HTMLDivElement>(null);
 const start=Math.floor(index/20)*20,item=queue[index];
 const source=block?.start===start?block.rows.find(r=>r.id===item.source):undefined;
 const patch=patches[item.source];
 const row=source&&patch&&patch.revision>source.revision?{...source,...patch}:source;
 const card=item.card?state.flashcards.find(c=>c.id===item.card):undefined;
 const rated=answers[item.key];
 const stale=!!item.card&&(!card||(revision!==null&&card.revision!==revision&&!rated));
 const disabled=busy||waiting;
 const [paused,pause]=useState(false);
 const clock=usePracticeTime(!done&&!paused&&!!row&&!failed&&!disabled,saved.seconds??0);
 const expired=options.minutes>0&&clock.seconds>=options.minutes*60;
 useEffect(()=>{if(expired&&!disabled&&!done)finish(true)},[expired,disabled,done]);
 const memory=card?.memory??(!card?state.learning?.marks[item.source]:undefined);
 const checkpoint=Math.floor(clock.seconds/15);
 const elapsed=useRef(clock.seconds);elapsed.current=clock.seconds;

 useEffect(()=>{
  const ctl=new AbortController();
  fail(false);
  const ids=[...new Set(queue.slice(start,start+20).map(x=>x.source))];
  read<{rows:Highlight[]}>('practice='+ids.join(','),ctl.signal).then(data=>{
   if(!ctl.signal.aborted)load({start,rows:data.rows});
  }).catch(()=>{if(!ctl.signal.aborted)fail(true)});
  return ()=>ctl.abort();
 },[start,queue,retry]);
 const [syncError,alertSync]=useState(remote.offline?'Revisão local. Reabra ao conectar para sincronizar.':'');
 const saveNow=useRef<()=>void>(()=>{});
 const chain=useRef(Promise.resolve()),lastSent=useRef<string|undefined>(undefined);
 saveNow.current=()=>{
  if(study)return;
  const value=done&&Object.keys(answers).length===queue.length?null:{at:done?queue.find(q=>!answers[q.key])?.key:item.key,answers,options,seed,list:queue.map(q=>q.key),seconds:expired?0:elapsed.current};
  const encoded=JSON.stringify(value);
  if(lastSent.current===encoded)return;
  const initial=lastSent.current===undefined;
  lastSent.current=encoded;
  try{
   if(initial&&resume&&remote.revision&&!localStorage.getItem(storage+':dirty'))return;
   if(value)localStorage.setItem(storage,encoded);else localStorage.removeItem(storage);
   localStorage.setItem(storage+':dirty',String(remote.revision));
  }catch{}
  if(remote.offline)return;
  chain.current=chain.current.then(async()=>{
   if(lastSent.current!==encoded)return;
   const result=await syncStudy<{revision:number}>(userId,{type:'review',scope:remote.scope,revision:remote.revision,value});
   remote.revision=result.revision;
   alertSync('');
   try{if(lastSent.current===encoded)localStorage.removeItem(storage+':dirty');else localStorage.setItem(storage+':dirty',String(result.revision))}catch{}
  }).catch(e=>alertSync(e.message));
 };
 useEffect(()=>{saveNow.current()},[storage,item.key,done,answers,queue,userId,remote,checkpoint,paused,study,options,seed,resume]);
 useEffect(()=>{
  const flush=()=>saveNow.current();
  const reconnect=()=>{
   void chain.current.then(()=>{
    if(!live)return;
    try{
     if(localStorage.getItem(storage+':dirty')!==String(remote.revision))return;
     remote.offline=false;lastSent.current=undefined;flush();
    }catch{}
   });
  };
  let live=true;
  window.addEventListener('online',reconnect);
  window.addEventListener('pagehide',flush);
  return()=>{live=false;window.removeEventListener('online',reconnect);window.removeEventListener('pagehide',flush);flush()};
 },[storage,remote]);
 useEffect(()=>{
  if(row&&panel.current&&panel.current.getBoundingClientRect().top<0)panel.current.scrollIntoView({block:'start'});
 },[row?.id,index,done]);
 function move(to:number){
  if(lock.current||busy)return;
  show(false);snapshot(null);error('');renew(crypto.randomUUID());
  finish(to===queue.length);go(Math.max(0,Math.min(queue.length-1,to)));
 }
 function reveal(){
  if(!row||disabled||stale||study||paused)return;
  snapshot(card?.revision??row.revision);show(!shown);
 }
 async function rate(grade:Grade){
  if(study||paused||expired||!row||rated||!shown||disabled||stale||lock.current||revision===null)return;
  lock.current=true;lockReview(true);wait(true);error('');
  const result=grade==='again'?'forgot':'remembered';
  try{
   const ok=await mutate({action:card?'reviewFlashcard':'gradeHighlight',id:card?.id??row.id,data:{revision,operation_id:operation,result,grade}},'');
   if(!ok){error('A avaliação não foi confirmada. Confira a conexão ou reabra a revisão.');return}
   if(card)recordRetention(userId,card.last_reviewed_at,Date.now()+serverOffset,result,false,operation);
   setLast({index,operation,revision:revision+1});
   setAnswers(prev=>({...prev,[item.key]:grade}));
   lock.current=false;move(index+1);
  }finally{lock.current=false;lockReview(false);wait(false)}
 }
 async function undo(){
  if(!last||lock.current||disabled)return;
  lock.current=true;lockReview(true);wait(true);error('');
  const target=queue[last.index];
  try{
   if(!await mutate({action:target.card?'undoCardGrade':'undoHighlight',id:target.card??target.source,data:{revision:last.revision,operation_id:last.operation}},'')){
    error('Não foi possível desfazer. Confira se o item foi alterado em outra sessão.');return;
   }
   if(target.card)removeRetention(userId,last.operation);
   setAnswers(prev=>{const copy={...prev};delete copy[target.key];return copy});
   setLast(null);lock.current=false;move(last.index);
  }finally{lock.current=false;lockReview(false);wait(false)}
 }
 useEffect(()=>{
  function keys(e:KeyboardEvent){
   if(compact&&(!(e.target instanceof Element)||!panel.current?.contains(e.target)))return;
   if(e.repeat||e.defaultPrevented||disabled||document.querySelector('dialog[open]')||(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable=true]')))return;
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&last){e.preventDefault();void undo();return}
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.key==='Escape'){exit();return}
   if(done||paused)return;
   if(e.code==='Space'&&!(e.target instanceof Element&&e.target.closest('button:not(.nb-modes button),summary'))){e.preventDefault();reveal()}
   if(shown&&/^[1-4]$/.test(e.key)){e.preventDefault();void rate(grades[Number(e.key)-1].id)}
   if(e.key==='ArrowLeft'&&index>0)move(index-1);
   if(e.key==='ArrowRight')move(index+1);
  }
  window.addEventListener('keydown',keys);
  return ()=>window.removeEventListener('keydown',keys);
 });
 const question=row?promptFor(options.format,index,row.quote,card,seed):null;
 const retryList=(includeHard:boolean)=>queue.filter(q=>answers[q.key]==='again'||(includeHard&&answers[q.key]==='hard'));
 function continueRound(){clock.reset();move(queue.findIndex(x=>!answers[x.key]))}
 const count=Object.keys(answers).length;
 return <div ref={panel} className="nb-practice" data-conceal={compact&&!shown&&!done&&!study}>
  <div className="practice-head">
   <span aria-live="polite">{done?'Fim da sequência':'Questão '+(index+1)+' de '+queue.length}</span>
   {!done&&!study&&<button disabled={disabled} onClick={()=>pause(!paused)}>{duration(options.minutes?Math.max(0,options.minutes*60-clock.seconds):clock.seconds)} · {paused?'Retomar':'Pausar'}</button>}
   <small>{selected.length&&!compact?'Seleção · ':''}{count} de {queue.length} avaliadas</small>
   <button disabled={disabled} onClick={exit} aria-label="Sair da revisão" title="Sair da revisão"><X size={19}/></button>
  </div>
  <progress aria-label="Questões avaliadas" value={count} max={queue.length}/>
  {syncError&&<p role="status">{syncError}</p>}
  {problem&&<p role="alert">{problem}</p>}
  {paused?<button className="primary" onClick={()=>pause(false)}>Retomar revisão</button>:done?study?<button className="primary" onClick={exit}>Concluir reestudo</button>:
    <Report expired={expired} answers={answers} total={queue.length} seconds={clock.seconds} exit={exit}
     repeat={()=>startRound(retryList(false),{...options,minutes:0})} study={()=>startRound(retryList(true),{...options,minutes:0},true)}>
     {count<queue.length&&<button onClick={continueRound}>Retomar não avaliadas ({queue.length-count})</button>}
     <button disabled={disabled} onClick={()=>startRound(queue,options)}>Recomeçar</button>
    </Report>:failed?<p role="alert">Falha ao carregar. <button onClick={()=>reload(x=>x+1)}>Tentar novamente</button></p>:
   !row||!question?<p role="status">{block?.start===start?'Grifo não disponível. Avance ou reabra a revisão.':'Carregando trecho…'}</p>:
   study?<div className="practice-card"><small>{row.title} · p. {row.page}</small><blockquote>{row.quote}</blockquote>
    {card&&<p>{card.front} · {card.back}</p>}{row.comment&&<p>{row.comment}</p>}
    <button onClick={()=>open(row)}>Abrir no PDF</button></div>:
   <div className="practice-card" key={item.key}>
    {(options.strategy==='smart'||options.strategy==='due')&&!rated&&<Reason memory={memory}/>}
    <small>{question.kind} · {row.title} · p. {row.page}</small>
    <h2 aria-live="polite">{question.front}</h2>
    {stale?<p role="alert">O cartão mudou. Reabra a revisão.</p>:<>
    {!shown?<button className="primary" disabled={disabled} onClick={reveal}>Mostrar resposta</button>:<>
     <div className="practice-answer"><small>Resposta</small><p>{question.back}</p></div>
     <MemoryInfo m={memory}/>
     {rated?<p>Avaliação salva: {grades.find(g=>g.id===rated)?.label}</p>:
     <div className="practice-grades">{grades.map((g,i)=><button key={g.id} disabled={disabled} onClick={()=>void rate(g.id)}><strong>{g.label}</strong><small>{preview(memory,g.id,state.learning?.retention,Date.now()+serverOffset)}</small></button>)}</div>}
     <details><summary>Grifo original e ações</summary><blockquote>{row.quote}</blockquote>
      <button disabled={disabled} onClick={()=>open(row)}>{compact?'Localizar no PDF':'Abrir PDF'} <ExternalLink size={15}/></button>
      <button disabled={disabled} onClick={()=>act('card',row,row.quote)}>Criar flashcard</button>
      {!compact&&<><button disabled={disabled} onClick={()=>copy(row)}>Copiar grifo</button>
      <button disabled={disabled} onClick={()=>download('doc',row)}>Word</button>
      <button disabled={disabled} onClick={()=>download('md',row)}>Markdown</button>
      <button disabled={disabled} onClick={()=>window.print()}>Imprimir / PDF</button></>}
      <button disabled={disabled} onClick={()=>palette(row)}>Alterar cor</button>
      {!compact&&<button disabled={disabled} onClick={()=>favorite(row.id)}>{stars.includes(row.id)?'Retirar dos favoritos':'Favoritar'}</button>}
     </details>
     <button disabled={disabled} onClick={reveal}>Ocultar resposta</button>
    </>}</>}
   </div>}
  {!paused&&<nav aria-label="Navegação da revisão">
   {!done&&<button disabled={!index||disabled} onClick={()=>move(index-1)}><ArrowLeft size={16}/>Anterior</button>}
   {last&&<button disabled={disabled} onClick={()=>void undo()}><Undo2 size={16}/>Desfazer</button>}
   {!done&&<button disabled={disabled} onClick={()=>move(index+1)}>{rated||study?'Próxima':'Pular'}<ArrowRight size={16}/></button>}
  </nav>}
 </div>
}
