'use client';
import {escapeRef} from './interaction';
import {useEffect,useRef,useState} from 'react';
import {TutorBook} from './tutor-book';
import type {QuickTurn} from '@/lib/tutor-quick';
import {ChevronDown} from './study-icons';
import {PdfAiTutor} from './pdf-ai-tutor';
import {useApp} from './context';
import {weak,type Outcome} from '@/lib/socratic';
import {chatKey,type Session} from '@/lib/tutor-chat';
import {useTutorProfile} from './tutor-profile';
import './tutor-session.css';

type Props={warmup?:QuickTurn;resume?:(page:number,text:string,excerpt:boolean,pages?:string)=>void;locate:(q:string)=>void;pages?:string;pdfId:string;markId?:string;focus?:string;title:string;page:number;text:string;excerpt?:boolean;open:boolean;onClose:()=>void;onReset:()=>void};
export function PdfTutor({warmup,resume,locate,pages,pdfId,markId,focus,title,page,text,excerpt,open,onClose,onReset}:Props){
 const {state,userId}=useApp(),profile=useTutorProfile(pdfId,page);
 const reference=pages?.includes(',')?'páginas '+pages:'página '+page;
 const [failed,fail]=useState(false);
 const [prior]=useState(()=>profile.history&&profile.history!=='complete');
 const difficult=!!focus||!!(markId&&weak(state.learning?.marks[markId]))||state.flashcards.some(c=>c.origin_pdf_id===pdfId&&c.source_page===page&&(!markId||c.origin_annotation_id===markId)&&weak(c.memory));
 const base=chatKey(userId,pdfId,page,markId||(excerpt?'trecho:'+text.slice(0,90)+':'+text.length:'pagina'));
 const pointer=chatKey(userId,pdfId,0,'last');
 const [last,dismiss]=useState<{page:number;text:string;excerpt:boolean;pages?:string}|undefined>(()=>{
  try{
   const value=JSON.parse(localStorage.getItem(pointer)||'null');
   if(value&&Number.isInteger(value.page)&&value.page>0&&typeof value.text==='string'&&typeof value.excerpt==='boolean'&&(value.page!==page||text!==value.text))return value;
  }catch{}
 });
 function checkpoint(){
  if(!resume)return;
  try{localStorage.setItem(pointer,JSON.stringify({page,text,excerpt:!!excerpt,pages}));dismiss(undefined)}catch{fail(true)}
 }
 const [provider,select]=useState<Session['provider']>(()=>{
  try{const value=localStorage.getItem(base);if(value==='OpenAI'||value==='NVIDIA'||value==='Guiado')return value}catch{}
  try{if(localStorage.getItem(base+':Guiado'))return 'Guiado'}catch{}
  return text.trim().length>=25?'NVIDIA':'Guiado';
 });
 const [historySlot]=useState(()=>{try{return provider==='OpenAI'||(provider==='Guiado'&&localStorage.getItem(base+':OpenAI')&&!localStorage.getItem(base+':NVIDIA'))?'OpenAI':'NVIDIA'}catch{return 'NVIDIA'}});
 const [focused,focusOn]=useState(false);
 const material=focused&&focus?focus:text;
 function switchTo(v:Session['provider']){
  select(v);try{localStorage.setItem(base,v)}catch{fail(true)}
 }
 const storage=base+':'+provider+(focused&&focus?':focus':'');
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{if(open)heading.current?.focus()},[open]);
 function remember(v:Outcome){fail(!profile.remember(v))}
 return <aside id="pdf-tutor-panel" className="pdf-tutor-panel tc" hidden={!open} aria-labelledby="pdf-tutor-title" ref={escapeRef(()=>onClose())}>
 <header><div className="tc-brand"><TutorBook/></div>
 <div className="tc-title"><h2 ref={heading} tabIndex={-1} id="pdf-tutor-title">Tutor</h2><button title={title} onClick={()=>locate(material.slice(0,85))}>Socrático · {reference}</button></div>
 <select className="tc-provider" aria-label="Modo do Tutor" value={provider} onChange={e=>switchTo(e.target.value as Session['provider'])}>
 {(['Guiado',historySlot] as const).map(v=><option value={v} key={v} disabled={v!=='Guiado'&&material.trim().length<25}>{v==='Guiado'?'Guiado':'IA automática'}</option>)}</select>
 <button aria-label="Recolher Tutor" onClick={onClose}><ChevronDown/></button></header>
 {failed&&<small role="alert">Preferência não salva neste navegador.</small>}
 {focus&&<button className="tc-focus" onClick={()=>focusOn(!focused)}>{focused?'Voltar à página inteira':'Retomar grifo difícil'}</button>}
 {resume&&last&&<button className="tc-focus" onClick={()=>resume(last.page,last.text,last.excerpt,last.pages)}>Retomar conversa · p. {last.page}</button>}
 <PdfAiTutor warmup={focused?undefined:warmup} guidedFallback={()=>switchTo('Guiado')} checkpoint={checkpoint} key={storage} active={open} storage={storage} text={material} reference={reference} provider={provider} revisit={!!prior||difficult} remember={remember} page={page} pdf={pdfId} title={title} locate={locate} finish={onReset}/>
 </aside>
}
