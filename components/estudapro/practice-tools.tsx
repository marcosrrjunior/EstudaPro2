import {useEffect,useMemo,useRef,useState} from 'react';
import {useApp} from './context';
import {priorityFor} from '@/lib/review-priority';
import {defaults,strategies,formats,plan,summarize,type Options} from '@/lib/practice';
import {dueAt,recall,type Memory,type Grade} from '@/lib/fsrs';
import {grades} from '@/lib/flashcard-schedule';
import './practice-tools.css';

export function useReviewTime(){
 const {serverOffset}=useApp();
 const [time,tick]=useState(Date.now);
 useEffect(()=>{
  const update=()=>tick(Date.now());
  const timer=setInterval(update,15000);
  document.addEventListener('visibilitychange',update);
  return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update)};
 },[]);
 return time+serverOffset;
}
export function Reason({memory}:{memory?:Memory}){
 const {state,serverOffset}=useApp();
 const p=priorityFor(memory,state.learning?.retention??90,Date.now()+serverOffset);
 return <small className="ep-why">{p.reason}</small>;
}
type ListItem={key:string};
export function Setup<T extends ListItem>({items,start,resume,exit}:{items:T[];start:(list:T[],options:Options)=>void;resume?:()=>void;exit:()=>void}){
 const {state,mutate,busy}=useApp();
 const now=useReviewTime();
 const [opt,set]=useState<Options>(()=>({...defaults,...state.learning?.options}));
 const [error,fail]=useState(false);
 const memories=useMemo(()=>{
  const map:Record<string,Memory|undefined>={};
  for(const c of state.flashcards)map['c:'+c.id]=c.memory;
  for(const [id,m] of Object.entries(state.learning?.marks??{}))map['h:'+id]=m;
  return map;
 },[state]);
 const adaptive=opt.strategy==='smart'||opt.strategy==='due';
 const asOf=adaptive?now:0;
 const list=useMemo(()=>plan(items,memories,opt,asOf),[items,memories,opt,asOf]);
 const first=list[0]&&priorityFor(memories[list[0].key],opt.retention,now);
 const fresh=list.filter(i=>!memories[i.key]).length;
 const due=items.filter(i=>memories[i.key]&&dueAt(memories[i.key]!,opt.retention)<=now).length;
 function choices(key:'limit'|'minutes'|'retention',label:string,values:number[],suffix:string){
  return <fieldset><legend>{label}</legend><div>{values.map(v=><button key={v} type="button" aria-pressed={opt[key]===v} onClick={()=>set({...opt,[key]:v})}>{v?v+suffix:key==='minutes'?'Livre':'Todos'}</button>)}</div></fieldset>;
 }
 async function launch(){
  if(!list.length||busy)return;
  if(!await mutate({action:'learningOptions',data:opt},'')){fail(true);return}
  start(list,opt);
 }
 return <section className="ep-setup">
  <header><h2>Planejar revisão</h2><small>{items.length} na seleção · {due} pendentes</small></header>
  {resume&&<button className="ep-go" disabled={busy} onClick={resume}>Retomar sessão anterior</button>}
  {choices('limit','Quantidade',[5,10,20,0],'')}
  {choices('minutes','Duração',[5,10,20,0],' min')}
  <div className="ep-pair"><label>Estratégia<select value={opt.strategy} onChange={e=>set({...opt,strategy:e.target.value as Options['strategy']})}>{Object.entries(strategies).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
  <label>Formato<select value={opt.format} onChange={e=>set({...opt,format:e.target.value as Options['format']})}>{Object.entries(formats).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div>
  {adaptive&&first&&<details className="ep-priority"><summary>{list.length-fresh} para revisar · {fresh} inéditos</summary>
    <p>Primeiro item: {first.reason.toLocaleLowerCase('pt-BR')}. A ordem considera a recordação estimada, o atraso, as dificuldades e os esquecimentos anteriores.</p>
    <p>Os itens agendados para mais tarde ficam de fora.</p>
  </details>}
  {!list.length&&(adaptive?<div role="status"><p>Nenhuma revisão pendente nesta seleção.</p><button onClick={()=>set({...opt,strategy:'original'})}>Estudar na ordem do material</button></div>:<p role="status">Nenhum item nessa estratégia. Escolha outra opção.</p>)}
  {error&&<p role="alert">Não foi possível salvar a configuração. Tente outra vez.</p>}
  <footer><button disabled={busy} onClick={exit}>Voltar</button><button className="ep-go" disabled={!list.length||busy} onClick={()=>void launch()}>{resume?'Nova sessão':'Iniciar'} · {list.length}</button></footer>
 </section>
}
export const duration=(n:number)=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
export function usePracticeTime(active:boolean,initial:number){
 const [seconds,tick]=useState(initial);
 const total=useRef(initial*1000);
 useEffect(()=>{
  if(!active)return;
  let last=performance.now(),visible=!document.hidden;
  function update(){
   const now=performance.now();
   if(visible)total.current+=now-last;
   last=now;visible=!document.hidden;
   tick(Math.floor(total.current/1000));
  }
  const timer=setInterval(update,1000);
  document.addEventListener('visibilitychange',update);
  return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update)};
 },[active]);
 return {seconds,reset(){total.current=0;tick(0)}};
}
export function MemoryInfo({m}:{m?:Memory}){
 const {state,serverOffset}=useApp();
 if(!m)return null;
 return <details className="ep-memory"><summary>Memória · {Math.round(100*recall(m,Date.now()+serverOffset))}% de recordação estimada</summary>
 <p>Dificuldade {m.d.toFixed(1).replace('.',',')}/10 · Estabilidade {m.s.toLocaleString('pt-BR',{maximumFractionDigits:2})} dias · Esquecimentos: {m.lapses}</p>
 <p>Próxima revisão: {new Date(dueAt(m,state.learning?.retention)).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}</p></details>
}
type History={items:{id:string;item:string;title:string;grade:Grade;at:string}[];more:boolean};
export function History(){
 const [open,toggle]=useState(false),[offset,move]=useState(0),[data,load]=useState<History>(),[failed,fail]=useState(false);
 const {state}=useApp();
 useEffect(()=>{
  if(!open)return;
  const ctl=new AbortController();fail(false);load(undefined);
  fetch('/api/notebooks?history='+offset,{cache:'no-store',signal:ctl.signal}).then(r=>{if(!r.ok)throw Error();return r.json() as Promise<History>}).then(r=>{if(!ctl.signal.aborted)load(r)}).catch(()=>{if(!ctl.signal.aborted)fail(true)});
  return()=>ctl.abort();
 },[offset,open,state]);
 return <details className="fc-origin ep-history" onToggle={e=>toggle(e.currentTarget.open)}><summary>Histórico de aprendizagem</summary>
 {failed?'Falha ao carregar o histórico.':!data?'Carregando…':!data.items.length?'Nenhuma avaliação.':data.items.map(r=><article key={r.id}>
 <small>{r.item.startsWith('c:')?'Flashcard':'Grifo'} · {new Date(r.at).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})} · {grades.find(g=>g.id===r.grade)?.label}</small><p>{r.title}</p>
 </article>)}
 {offset>0&&<button onClick={()=>move(offset-20)}>Mais recentes</button>} {data?.more&&<button onClick={()=>move(offset+20)}>Mais antigas</button>}
 </details>
}
export function Report({answers,seconds,total,repeat,study,exit,expired,children}:{answers:Record<string,Grade>;seconds:number;total:number;repeat:()=>void;study:()=>void;exit:()=>void;expired:boolean;children?:React.ReactNode}){
 const {count,remembered,errors,hard,percent}=summarize(answers);
 return <section className="ep-report">
 <small>{expired?'Tempo concluído':'Fim da rodada'} · {duration(seconds)}</small>
 <h2>{percent===null?'Sem avaliações':percent+'% de recordação'}</h2>
 <p>{remembered} de {count} lembrados por autoavaliação · {total-count} sem avaliar</p>
 <p>Não lembrei: {errors} · Difícil: {hard}</p>
 {errors>0&&<button className="ep-go" onClick={repeat}>Revisar erros ({errors})</button>}
 {(errors>0||hard>0)&&<button onClick={study}>Reestudar trechos ({errors+hard})</button>}
 {children}<button onClick={exit}>Concluir</button></section>
}
