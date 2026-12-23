import {escapeRef} from './interaction';
import {useEffect,useId,useState,useRef} from 'react';
import {ArrowUpRight,Lightbulb,X} from './study-icons';
import {useTutorProfile} from './tutor-profile';
import {useApp} from './context';
import {quickTurn,type QuickTurn} from '@/lib/tutor-quick';

export function TutorBook(){
 const id=useId();
 return <svg aria-hidden="true" viewBox="0 0 80 68" width="54" height="46" className="tc-book">
 <defs>
 <linearGradient id={id} x2="0" y2="1"><stop stopColor="#16b39f"/><stop offset="1" stopColor="#00564e"/></linearGradient>
 <linearGradient id={id+'p'}><stop stopColor="#e9deca"/><stop offset=".18" stopColor="#fffaf0"/><stop offset=".49" stopColor="#eee3d0"/><stop offset=".54" stopColor="#fffaf0"/><stop offset="1" stopColor="#f6ecd9"/></linearGradient>
 </defs>
 <g transform="rotate(-8 40 35)">
 <path d="M4 20Q4 16 8 16H72Q76 16 76 20V57Q76 61 72 61Q49 57 40 64Q30 57 8 61Q4 61 4 57Z" fill={'url(#'+id+')'}/>
 <path d="M9 16Q24 8 40 18Q57 8 71 16V56Q49 52 40 60Q28 53 9 56Z" fill="#cbb999"/>
 <path d="M11 13Q28 6 40 16Q53 6 69 13V53Q53 49 40 57Q26 49 11 53Z" fill={'url(#'+id+'p)'}/>
 <g fill="#19292c"><ellipse cx="29" cy="32" rx="3" ry="4.5"/><ellipse cx="51" cy="32" rx="3" ry="4.5"/><path d="M35 38Q40 40 45 38C44 46 36 46 35 38"/></g>
 <path d="M37 43Q40 40 43 43Q40 46 37 43" fill="#fa8777"/>
 <g fill="white"><circle cx="28" cy="30" r="1"/><circle cx="50" cy="30" r="1"/></g></g>
 <path fill="#ffb51c" d="M69 0Q70 9 77 10Q70 11 69 20Q68 11 61 10Q68 9 69 0"/>
 </svg>
}
type Question=QuickTurn & {why?:string;quote?:string};
const cache=new Map<string,Question>();
export function QuickTutor({pdf,page,text,cue,expand}:{pdf:string;page:number;text:string;cue:string|null|undefined;expand:(turn:QuickTurn)=>void}){
 const [turn,set]=useState<(QuickTurn & {why?:string;quote?:string})|null>(null),[open,show]=useState(false);
 const pet=useRef<HTMLButtonElement>(null);
 const {userId}=useApp();
 const {level}=useTutorProfile(pdf,page);
 const excerpt=text.trim().replace(/\s+/g,' ').slice(0,9000);
 const key=JSON.stringify([userId,pdf,page,excerpt]);
 const [busy,wait]=useState(false),[error,fail]=useState('');
 const request=useRef<AbortController|null>(null);
 useEffect(()=>()=>request.current?.abort(),[]);
 async function generate(){
  if(request.current)return;
  const ctl=new AbortController();request.current=ctl;wait(true);fail('');
  try{
   const r=await fetch('/api/pdf-tutor',{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'question',quick:true,excerpt,previous:turn?.question.slice(0,400)})});
   const data=await r.json() as QuickTurn & {why:string;quote:string;error?:string};
   if(!r.ok||!data.correct)throw Error(data.error||'Questão indisponível.');
   if(!ctl.signal.aborted){
    const q={...data,answer:'',hinted:false};
    {cache.set(key,q);if(cache.size>24)cache.delete(cache.keys().next().value!)}
    set(q);
   }
  }catch(e){if(!ctl.signal.aborted){if(!turn)set(quickTurn(excerpt));fail(e instanceof Error&&!(e instanceof TypeError||e instanceof SyntaxError)?e.message:'Falha de conexão com a IA.')}}
  finally{if(request.current===ctl){request.current=null;wait(false)}}
 }
 useEffect(()=>{
  if(turn||busy||error)return;
  if(excerpt.length<25){set(quickTurn(excerpt));return}
  const saved=cache.get(key);
  if(saved){set(saved);return}
  if(!open&&level==='quiet')return;
  let timer=0;
  function schedule(){
   clearTimeout(timer);
   if(!document.hidden)timer=window.setTimeout(()=>void generate(),open?0:6000);
  }
  schedule();
  document.addEventListener('visibilitychange',schedule);
  return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',schedule)};
 },[key,level,open,turn,busy,error]);
 function close(){show(false);pet.current?.focus()}
 return <>
 <button ref={pet} type="button" className="pdf-tutor-pet tc-pet" data-cue={!!cue||!!turn&&!open&&level!=='quiet'} aria-label={open?'Recolher Tutor':'Tutor · '+(cue||'Pergunta rápida')} aria-expanded={open} aria-controls={open?'tc-quick':undefined} title={cue||'Tutor'} onClick={()=>{show(!open)}} onKeyDown={e=>{if(open&&e.key==='Escape'){e.stopPropagation();close()}}}><TutorBook/></button>
 {open&&<section id="tc-quick" aria-label="Pergunta rápida do Tutor" ref={escapeRef(()=>close())}>
 <header><b>Tutor</b> · p. {page}<button aria-label="Fechar pergunta" onClick={close}><X size={17}/></button></header>
 {busy?<p role="status">Preparando questão com IA…</p>:<>
 {error&&<p role="alert">{error}</p>}
 {!turn&&<small>Preparando a pergunta…</small>}
 {turn&&!turn.why&&<small>Pergunta local</small>}
 {turn&&<>
 <strong>{turn.question}</strong>
 {turn.options.length?<div className="tc-choices">{turn.options.map(o=><button key={o} data-correct={turn.answer&&turn.why?turn.correct===o:undefined} disabled={!!turn.why&&!!turn.answer} aria-pressed={turn.answer===o} onClick={()=>set({...turn,answer:o})}>{o}</button>)}</div>:<textarea rows={2} aria-label="Resposta rápida" placeholder="Responda com suas palavras…" value={turn.answer} maxLength={600} onChange={e=>set({...turn,answer:e.target.value})}/>}
 {turn.why&&turn.answer?<section className="tc-explanation" data-result={turn.answer===turn.correct?'complete':'partial'}>
 <b role="status">{turn.answer===turn.correct?'Resposta correta':'Resposta correta: '+turn.correct}</b>
 <p>{turn.why}</p>
 <details><summary>Ver trecho · p. {page}</summary><blockquote>{turn.quote}</blockquote></details>
 </section>:<small role="status">{turn.answer&&turn.correct?(turn.answer===turn.correct?'Isso! Agora, por que esse termo se encaixa?':'Confira o trecho e tente outra vez. ')+(turn.answer!==turn.correct&&turn.hinted?turn.hint:''):turn.hinted?turn.hint:''}</small>}
 <footer><button onClick={()=>set({...turn,hinted:!turn.hinted})} disabled={!!turn.answer&&!!turn.correct}><Lightbulb size={16}/>{turn.hinted?'Ocultar pista':'Pedir pista'}</button><button onClick={()=>expand(turn)}>Aprofundar <ArrowUpRight size={16}/></button></footer>
 </>}
 {turn&&excerpt.length>=25&&<div><button onClick={()=>void generate()}>{error?'Tentar novamente':'Outra pergunta'}</button></div>}

 </>}
 </section>}
 </>
}
