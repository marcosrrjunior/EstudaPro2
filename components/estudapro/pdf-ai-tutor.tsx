'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowUp,Lightbulb,Square,Check,RotateCcw,TriangleAlert} from './study-icons';
import {outcomes,questionSet,type Outcome,type Assessment} from '@/lib/socratic';
import {appendTurn,blank,restoreChat,type Session,type Turn} from '@/lib/tutor-chat';
import {TutorActions} from './tutor-actions';
const clues=[
 ['Qual é o tema?','Procure a ação principal e quem a pratica.','Complete: “A ideia principal é ___, desde que ___”.'],
 ['Localize a frase que embasa a conclusão.','Há uma condição ou exceção?','Complete: “Concluo ___ porque o texto afirma ___”.'],
 ['Escolha uma situação simples.','Mude uma condição do exemplo.','Compare: “Se ___, então ___. Se mudar ___, o resultado é ___”.']
];
const stages=['Compreensão','Fundamento','Aplicação'];
import type {QuickTurn} from '@/lib/tutor-quick';
type Props={warmup?:QuickTurn;guidedFallback:()=>void;checkpoint:()=>void;storage:string;text:string;provider:Session['provider'];revisit:boolean;remember:(v:Outcome)=>void;page:number;pdf:string;title:string;reference:string;locate:(q:string)=>void;finish:()=>void;active:boolean};
export function PdfAiTutor({warmup:entry,guidedFallback,checkpoint,storage,text,provider,revisit,remember,page,pdf,title,reference,locate,finish,active}:Props){
 const guided=provider==='Guiado';
 const warmup=entry;
 const starter=warmup?.answer.trim()?(warmup.correct?'Você escolheu “'+warmup.answer+'”. Que parte do trecho justifica ou contradiz essa escolha?':'Qual passagem da página fundamenta sua resposta?'):warmup?.question;
 const [session,set]=useState<Session>(()=>{
  try{const last=restoreChat(localStorage.getItem(storage),text);if(last&&last.provider===provider)return entry?{...last,warmup:entry}:last}catch{}
  return {warmup,source:guided?text:text.trim().slice(0,2500).trim(),provider,turns:[blank(guided?(starter||questionSet(text,revisit)[0]):'')],pending:[],finished:false};
 });
 const [busy,wait]=useState(false),[error,fail]=useState(''),[unsaved,warn]=useState(false);
 const [operation,showOp]=useState(''),[retry,setRetry]=useState<null|{mode:'question'|'feedback'|'hint';target:number}>(null);
 const controller=useRef<AbortController|null>(null),feed=useRef<HTMLDivElement>(null);
 const {turns,source,finished}=session,current=turns[turns.length-1],step=current.step;
 const latest=useRef(session);latest.current=session;
 const pristine=turns.length===1&&!step&&!current.answer&&!current.hints.length&&!current.shown&&guided;
 const dirty=useRef(false);
 const initial=useRef(session);
 useEffect(()=>{
  if(session===initial.current&&!entry)return;
  if(current.question&&(!pristine||session.warmup)&&!dirty.current){dirty.current=true;checkpoint()}
 },[session,pristine,current.question,checkpoint]);
 useEffect(()=>()=>{try{if(dirty.current&&latest.current.turns.at(-1)?.question)localStorage.setItem(storage,JSON.stringify(latest.current))}catch{}},[storage]);
 const update=(patch:Partial<Turn>)=>set(s=>({...s,turns:[...s.turns.slice(0,-1),{...s.turns[s.turns.length-1],...patch}]}));
 useEffect(()=>{
  if((!current.question||pristine)&&!session.warmup)return;
  const save=()=>{try{localStorage.setItem(storage,JSON.stringify(session))}catch{warn(true)}};
  const t=setTimeout(save,350);
  window.addEventListener('pagehide',save);
  return()=>{clearTimeout(t);window.removeEventListener('pagehide',save)};
 },[session,storage]);
 useEffect(()=>()=>controller.current?.abort(),[]);
 useEffect(()=>{
  const el=feed.current;
  if(active&&el)el.scrollTop=el.scrollHeight;
 },[active,current.question,current.shown,current.hints.length,busy,finished]);
 function cancel(){controller.current?.abort();controller.current=null;wait(false)}
 function clear(){
  cancel();dirty.current=false;try{localStorage.removeItem(storage)}catch{}
  set({...session,warmup:undefined,finished:false,pending:[],turns:[blank(guided?questionSet(source,revisit)[0]:'')]});fail('');
 }
 function advance(hard=false){
  if(guided){
   if(hard)remember('partial');else if(step===2&&!session.pending.length)remember('complete');
  }
  const next=hard?{...session,pending:[...session.pending,step]}:session;
  if(step===2){set({...next,finished:true});return}
  if(guided)set(appendTurn(next,blank(questionSet(source,revisit)[step+1],step+1)));
  else void ask('question',step+1);
 }
 async function ask(mode:'question'|'hint'|'feedback',target=step){
  if(controller.current)return;
  const ctl=new AbortController();controller.current=ctl;wait(true);fail('');setRetry(null);
  showOp(mode==='feedback'?'Conferindo sua resposta':mode==='hint'?'Preparando uma pista':'Preparando a pergunta');
  try{
   const r=await fetch('/api/pdf-tutor',{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({
    adaptive:true,step:target,mode,excerpt:source,
    ...(mode==='question'?{revisit:revisit||!!session.pending.length,previous:current.feedback?.follow||(!current.question&&session.warmup?(session.warmup.question+" Resposta do aluno: "+session.warmup.answer).slice(0,400):undefined)}:{question:current.question}),
    ...(mode==='hint'?{hintLevel:current.hints.length}:{}),...(mode==='feedback'?{answer:current.answer}:{})
   })});
   const data=await r.json() as {assessment?:Assessment;text?:string;error?:string};
   if(ctl.signal.aborted)return;
   if(!r.ok)throw Error(data.error||'Tente novamente.');
   if(mode==='feedback'&&data.assessment){
    const feedback=data.assessment,pending=session.pending.filter(n=>n!==step);
    if(feedback.status!=='complete')pending.push(step);
    set({...session,pending,turns:[...turns.slice(0,-1),{...current,feedback,shown:true}]});
    remember(pending.length&&feedback.status==='complete'?'partial':feedback.status);
   }else if(mode==='hint'&&data.text)update({hints:[...current.hints,data.text]});
   else if(mode==='question'&&data.text&&data.text.length<=1800){
    const item=blank(data.text,target);
    set(current.question?appendTurn(session,item):{...session,turns:[item]});
   }else throw Error('Resposta incompleta. Tente novamente.');
  }catch(e){if(!ctl.signal.aborted){setRetry({mode,target});fail(e instanceof Error&&!(e instanceof TypeError||e instanceof SyntaxError)?e.message:'Não foi possível conectar ao Tutor. Confira sua rede.')}}
  finally{if(controller.current===ctl){controller.current=null;wait(false)}}
 }
 return <>
 <div className="tc-stage"><span>{current.extra?'Aprofundamento':stages[step]}</span><span>{step+1} de 3</span></div>
 <progress aria-label="Etapa da prática" max={3} value={step+1}/>
 <div className="tc-feed" ref={feed} role="log" aria-label="Conversa com o Tutor">
 {session.warmup&&<article className="tc-recap">
 <details open={turns.length===1&&!current.shown}>
 <summary>Pergunta rápida · {reference}</summary>
 <p>{session.warmup.question}</p>
 {session.warmup.hinted&&<small>Pista · {session.warmup.hint}</small>}
 {session.warmup.answer&&<p className="tc-me">{session.warmup.answer}</p>}
 {session.warmup.answer&&session.warmup.correct&&<small>{session.warmup.answer===session.warmup.correct?'Correto.':'No PDF: '+session.warmup.correct}</small>}
 </details></article>}
 {!current.question&&!busy&&<>
  <div className="tc-start"><strong>O que você quer praticar?</strong>
  <p>{source.slice(0,145)}{source.length>145?'…':''}</p>
  <details><summary>Ajustar trecho · {source.length} caracteres</summary>
  <textarea aria-label="Texto do PDF" readOnly rows={5} value={text} onSelect={e=>{const t=e.currentTarget;if(t.selectionEnd>t.selectionStart)set({...session,source:t.value.slice(t.selectionStart,t.selectionEnd).trim()})}}/>
  <button onClick={()=>set({...session,source:text.trim().slice(0,2500).trim()})}>Usar trecho inicial</button>
  </details>{(source.length<25||source.length>2500)&&<small role="alert">Selecione de 25 a 2.500 caracteres.</small>}
  <small>Ao iniciar, a IA recebe o trecho, a indicação de retomada{session.warmup?" e a pergunta rápida com sua resposta":""}. As próximas respostas só são enviadas ao tocar em enviar.</small></div>

 </>}
 {turns.map((t,i)=>{
  if(!t.question)return null;
  const f=t.feedback,quote=f?.evidence||source,reply=f?f.comment+'\n\n“'+quote+'”':t.answer.trim()||quote;
  const status=f?.status;
  return <article key={i}>
   <p className="tc-question">{t.question}</p>
   {t.hints.map((h,j)=><aside key={j}><Lightbulb size={15}/> Pista {j+1} · {h}</aside>)}
   {t.shown&&<>
    <p className="tc-me">{t.answer||'Não sei'}</p>
    {f?<section className="tc-verdict tc-explanation" data-result={status}>
     <strong>{status==='complete'?<Check/>:status==='partial'?<TriangleAlert/>:<RotateCcw/>}{outcomes[f.status]}</strong>
     <p>{f.comment}</p><details><summary>Ver fundamento · {reference}</summary><blockquote>{quote}</blockquote></details>
     {source!==quote&&<details><summary>Ver contexto completo</summary><blockquote>{source}</blockquote></details>}
    </section>:<section className="tc-verdict"><strong>Confira com a fonte · {reference}</strong><blockquote>{source}</blockquote></section>}
    <TutorActions title={title} pdf={pdf} page={page} front={t.question} back={reply} quote={quote} locate={locate}/>
    {f&&!t.extra&&<p>{f.follow}</p>}
   </>}
  </article>
 })}
 {busy&&<p className="tc-thinking" role="status">{operation}…</p>}
  {error&&<div className="tc-failure" role="alert">{error}<div>
 {retry&&current.question&&<button onClick={()=>void ask(retry.mode,retry.target)}>Tentar novamente</button>}
 <button onClick={guidedFallback}>Usar modo Guiado</button></div></div>}
 {unsaved&&<small>Sem espaço para guardar a conversa neste navegador.</small>}
 </div>
 <div className="tc-foot">
 {busy?<button onClick={cancel}><Square size={14}/>Cancelar consulta</button>:!current.question?<button className="tc-primary tc-begin" disabled={source.length<25||source.length>2500} onClick={()=>void ask('question')}>{error?'Tentar novamente':'Gerar primeira pergunta'}</button>:finished?<><button onClick={clear}>Nova conversa</button><button onClick={finish}>Concluir</button></>:current.shown?<>
  {!guided&&!current.extra&&current.feedback&&<button onClick={()=>set(appendTurn(session,blank(current.feedback!.follow,step,true)))}>Aprofundar</button>}
  {guided?<button onClick={()=>advance(true)}>Preciso retomar</button>:<button onClick={()=>{fail('');update({feedback:undefined,shown:false})}}>Revisar resposta</button>}
  <button className="tc-primary" onClick={()=>advance()}>{step===2?'Finalizar':guided?'Entendi · próxima':'Próxima pergunta'}</button>
 </>:current.question?<div className="tc-compose">
  <textarea aria-label="Sua resposta" rows={2} maxLength={guided?6000:3000} placeholder="Responda com suas palavras…" value={current.answer} onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&current.answer.trim()&&!e.nativeEvent.isComposing){e.preventDefault();if(guided)update({shown:true});else void ask('feedback')}}} onChange={e=>update({answer:e.target.value})}/>
  <div><button disabled={current.hints.length>=3} onClick={()=>guided?update({hints:[...current.hints,clues[step][current.hints.length]]}):void ask('hint')}><Lightbulb size={16}/>Pista · {current.hints.length}/3</button>
  {guided&&!current.answer.trim()?<button onClick={()=>update({shown:true})}>Não sei</button>:<button className="tc-primary" aria-label="Enviar resposta" disabled={!current.answer.trim()} onClick={()=>guided?update({shown:true}):void ask('feedback')}><ArrowUp size={18}/></button>}</div>
 </div>:null}
 {!busy&&current.question&&!finished&&<button className="tc-reset" onClick={()=>{if(window.confirm('Apagar esta conversa neste navegador e recomeçar?'))clear()}}>Recomeçar</button>}
 </div>
 </>
}
