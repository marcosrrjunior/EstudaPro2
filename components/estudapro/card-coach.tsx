import {useEffect,useMemo,useState} from 'react';
import {quality,nearest,styles,type Style,type Draft,type Idea} from '@/lib/card-quality';
import {makeQuestion} from '@/lib/notebook-review';
import {Button,Field} from './primitives';
import {useApp} from './context';
import './card-coach.css';

export function CardCoach({excerpt,original,apply,busy}:{excerpt:string;original?:Draft&{id:string;source_kind:string};apply:(card:Draft)=>void;busy:boolean}){
 const {state}=useApp();
 const [style,format]=useState<Style>('direct');
 const [compare,allow]=useState(false),[loading,wait]=useState(false),[error,fail]=useState('');
 const [ideas,show]=useState<Idea[]>([]);
 const gap=useMemo(()=>makeQuestion(excerpt),[excerpt]);
 const [cache]=useState(()=>new Map<string,Idea[]>());
 function clear(){show([]);fail('')}
 async function generate(simplify=false){
  const key=JSON.stringify([style,compare,simplify,excerpt]);
  clear();
  const saved=cache.get(key);
  if(saved){show(saved);return}
  wait(true);
  try{
   const candidates=compare?(await nearest(state.flashcards,{front:original?.front??'',back:excerpt},original?.id))
    .map(({card})=>({front:card.front.slice(0,400),back:card.back.slice(0,500)})):undefined;
   const res=await fetch('/api/pdf-tutor',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({mode:'flashcard',excerpt,style:simplify?'direct':style,candidates,simplify,question:simplify?original?.front:undefined})});
   const data=await res.json() as {cards?:Idea[];error?:string};
   if(!res.ok||!data.cards?.length){fail(data.error||'Não há sugestão para este trecho.');return}
   cache.set(key,data.cards);show(data.cards);
  }catch{fail('A IA não respondeu. Você pode continuar manualmente.')}
  finally{wait(false)}
 }
 return <details className="ep-coach"><summary>Gerar e conferir com IA</summary>
 <div>
 <div className="ep-coach-pair">
 <Field label="Formato"><select value={style} disabled={loading} onChange={e=>{format(e.target.value as Style);clear()}}>{Object.entries(styles).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></Field>
 </div>
 <small>Gerar envia {original?.source_kind==='import'?'a resposta importada como referência':'o trecho'} ({excerpt.length} caracteres) à IA para criação e análise. Simplificar envia também a pergunta original.</small>
 <label><input type="checkbox" checked={compare} disabled={loading} onChange={e=>{allow(e.target.checked);clear()}}/> Comparar por sentido com até três cartões semelhantes, enviando partes deles ao provedor.</label>
 <div className="button-row">
 <Button type="button" disabled={busy||loading} onClick={()=>void generate()}>{loading?'Gerando e conferindo…':'Gerar sugestões'}</Button>
 {original&&<Button type="button" variant="outline" disabled={busy||loading} onClick={()=>void generate(true)}>Simplificar pergunta</Button>}
 {gap.kind==='Lacuna'&&gap.front.length<=1000&&<Button type="button" variant="outline" disabled={busy||loading} onClick={()=>apply(gap)}>Usar lacuna sem IA</Button>}
 </div>
 {error&&<p role="alert">{error}</p>}
 <div aria-live="polite">{ideas.map((idea,i)=><section key={i}>
 <strong>{idea.front}</strong><p>{idea.back}</p>
 <blockquote>“{idea.evidence}”</blockquote>
 <small>Análise da IA · confira a citação antes de salvar.</small>
 {idea.warnings.map((w,j)=><p key={j}>{w}</p>)}
 <Button type="button" variant="outline" disabled={busy} onClick={()=>apply(idea)}>Usar no rascunho</Button>
 </section>)}</div>
 </div></details>
}

export function DraftCheck({front,back,source,id}:{front:string;back:string;source:string;id?:string}){
 const {state}=useApp();
 const [match,set]=useState<Awaited<ReturnType<typeof nearest>>[number]>();
 useEffect(()=>{
  set(undefined);
  if(!front.trim()||!back.trim())return;
  const ctl=new AbortController();
  const timer=setTimeout(async()=>{
   const matches=await nearest(state.flashcards,{front,back},id,ctl.signal);
   if(!ctl.signal.aborted)set(matches[0]);
  },450);
  return()=>{ctl.abort();clearTimeout(timer)};
 },[front,back,id,state.flashcards]);
 const warnings=quality({front,back},source);
 if(!warnings.length&&(!match||match.score<.68))return null;
 return <div className="ep-check" role="status"><strong>Antes de salvar</strong>
 {warnings.map(w=><p key={w}>{w}</p>)}
 {match&&match.score>=.68&&<details><summary>{match.score===2?'Já existe um cartão igual':'Há um cartão parecido'}</summary><p>{match.card.front}</p><p>{match.card.back}</p></details>}
 </div>
}

export function useRecurring(){
 const {state}=useApp();
 const [counts,set]=useState<Record<string,number>>({});
 useEffect(()=>{
  set({});
  if(!state.flashcards.some(c=>c.review_count>=5&&(c.memory?.lapses??4)>=4))return;
  const ctl=new AbortController();
  fetch('/api/notebooks?recurring=1',{cache:'no-store',signal:ctl.signal}).then(async r=>{
   if(!r.ok)return;
   const rows=await r.json() as Record<string,number>;
   if(!ctl.signal.aborted)set(rows);
  }).catch(()=>{});
  return()=>ctl.abort();
 },[state.flashcards]);
 return counts;
}
