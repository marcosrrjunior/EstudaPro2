'use client';
import {Favorites} from './favorites';
import {retryPositions} from '@/lib/position-outbox';
import {useContentTransition} from './use-content-transition';
import {Settings as Contrast} from './study-icons';
import {BrandMark,Wordmark} from './brand-mark';

import {lazy,Suspense,startTransition,useCallback,useEffect,useRef,useState} from 'react';
import {BookOpen,Layers,NotebookPen,Moon,Sun,LogOut,RefreshCw,X,PanelLeftClose,PanelLeftOpen} from './study-icons';
import {Context,type View} from './context';
import {Button,Loading} from './primitives';
import {SubjectManager} from './subject-manager';
import {readerView,type ReaderView} from '@/lib/reader-scope';
import {updateFilter,type ModuleFilters} from '@/lib/reader-library';
import type {Filter} from '@/lib/domain';
import type {Memory} from '@/lib/fsrs';
import type {Flashcard,ReaderState,State} from '@/lib/types';
import './reader-app.css';

import './clean-interface.css';
import './design-tokens.css';
import './typography.css';
import './forms.css';
import './paper.css';
import './buttons.css';
import './dialogs.css';
import './menus.css';
import './feedback.css';
import './loading.css';

const Preferences=lazy(()=>import('./preferences'));
const PdfReader=lazy(()=>import('./pdf-reader').then(module=>({default:module.PdfReader})));
const Flashcards=lazy(()=>import('./flashcards').then(module=>({default:module.Flashcards})));
const Notebooks=lazy(()=>import('./notebooks').then(module=>({default:module.Notebooks})));
const tabs=[{id:'pdf',label:'Meus PDFs',icon:BookOpen},{id:'flashcards',label:'Flashcards',icon:Layers},{id:'notebooks',label:'Cadernos',icon:NotebookPen}] as const;

// This entry contains only the reader workflow. The identity must come from the
// authenticated host; native code must not fabricate a user or reuse service tokens.
export function ReaderApp({user}:{user:{userId:string;displayName:string;email:string}}){
  const [state,setState]=useState<State|null>(null),[view,setView]=useState<ReaderView>('pdf');
  const contentTransition=useContentTransition(view);
  const [filters,setFilters]=useState<ModuleFilters>({});
  const filter=filters[view]??{};
  const setFilter=useCallback((value:Filter)=>setFilters(current=>updateFilter(current,view,value)),[view]);
  const [request,setRequest]=useState<{id:string;page?:number;mark?:string}|null>(null);
  const [warningNotice,warnNotice]=useState(false);
  const notify=useCallback((text:string,warning=false)=>{warnNotice(warning);setNotice(text)},[]);
  const warnFavorites=useCallback((text:string)=>notify(text,true),[notify]);
  const [error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
  const [collapsed,setCollapsed]=useState(false),[dark,setDark]=useState(false),[reduce,setReduce]=useState(false),[online,setOnline]=useState(true);
  const [holdNotice,hold]=useState(false);
  useEffect(()=>{
    if(!notice||holdNotice)return;
    const timer=window.setTimeout(()=>setNotice(''),5000);
    return()=>clearTimeout(timer);
  },[notice,holdNotice]);
  useEffect(()=>{if(!notice)hold(false)},[notice]);
  const [subjectsOpen,setSubjectsOpen]=useState(false),[offset,setOffset]=useState(0);
  const lock=useRef(false),sequence=useRef(0),active=useRef(true),currentView=useRef<ReaderView>('pdf');
  const refresh=useCallback(async()=>{
    const number=++sequence.current;
    const response=await fetch('/api/state?scope=reader',{cache:'no-store'});
    if(response.status===401)throw new Error('Sua sessão expirou. Entre novamente para acessar sua biblioteca.');
    if(!response.ok)throw new Error('Não foi possível atualizar sua conta. Tente novamente.');
    const data=await response.json() as ReaderState;
    if(active.current&&number===sequence.current){
      // Maintain the shared context shape without requesting retired modules.
      setState({studyTargets:[],targetEntries:[],exams:[],examSubjects:[],topics:[],examTopics:[],sessions:[],
        questions:[],reviews:[],reviewEvents:[],plans:[],planItems:[],mocks:[],mockResults:[],
        goals:[],auditLogs:[],...data});
      setOffset(data.serverTime-Date.now());setError('');}
  },[]);
  useEffect(()=>{
    const retry=()=>{if(navigator.onLine)void retryPositions(user.userId,doc=>window.dispatchEvent(new CustomEvent('ep:position',{detail:{owner:user.userId,doc}})))};
    retry();window.addEventListener('online',retry);
    return()=>window.removeEventListener('online',retry);
  },[user.userId]);
  const report=useCallback((cause:unknown)=>{if(active.current)setError(cause instanceof Error?cause.message:'Não foi possível acessar sua conta.');},[]);
  useEffect(()=>{
    active.current=true;currentView.current=readerView(location.hash.slice(1));setView(currentView.current);
    try{const value=localStorage.getItem('estudapro-appearance')==='dark';setDark(value);document.documentElement.classList.toggle('dark',value);setReduce(localStorage.getItem('estudapro:reduce-transparency:'+encodeURIComponent(user.userId))==='true');}catch{}
    setOnline(navigator.onLine);void refresh().catch(report);
    const connected=()=>{setOnline(navigator.onLine);if(navigator.onLine&&!lock.current)void refresh().catch(report);};
    const visible=()=>{if(document.visibilityState==='visible'&&!lock.current)void refresh().catch(report);};
    const followHash=()=>{
      const next=readerView(location.hash.slice(1));if(next===currentView.current)return;
      if(!window.dispatchEvent(new Event('estudapro:before-navigate',{cancelable:true}))){history.replaceState(null,'','#'+currentView.current);return;}
      currentView.current=next;
      startTransition(()=>{setView(next);setRequest(null)});
    };
    window.addEventListener('online',connected);window.addEventListener('offline',connected);
    window.addEventListener('hashchange',followHash);document.addEventListener('visibilitychange',visible);
    return()=>{active.current=false;++sequence.current;window.removeEventListener('online',connected);window.removeEventListener('offline',connected);window.removeEventListener('hashchange',followHash);document.removeEventListener('visibilitychange',visible);};
  },[refresh,report,user.userId]);
  function navigate(target:View,pdf?:{id:string;page?:number;mark?:string}){
    if(!window.dispatchEvent(new Event('estudapro:before-navigate',{cancelable:true})))return;
    const next=readerView(target);
    currentView.current=next;
    // Keep the current Suspense boundary visible while the next module loads.
    startTransition(()=>{setView(next);setRequest(pdf??null)});
    if(location.hash!=='#'+next)history.pushState(null,'','#'+next);
    if(next===view)window.scrollTo({top:0,behavior:'instant'});
  }
  async function mutate(body:Record<string,unknown>,success='Alteração salva.'){
    if(lock.current)return false;lock.current=true;setBusy(true);
    try{
      const response=await fetch('/api/actions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const data=await response.json() as {error?:string;change?:
        {kind:'card';id:string;fields:Pick<Flashcard,'revision'|'review_count'|'last_reviewed_at'|'last_result'|'grade'|'updated_at'|'memory'>}|
        {kind:'mark';id:string;memory:Memory|null}};
      if(!response.ok){if(response.status===409)await refresh();throw new Error(data.error??'Não foi possível salvar.');}
      const delta=data.change;
      if(delta&&delta.id===body.id&&state?.learning&&
        (delta.kind==='mark'||state.flashcards.some(c=>c.id===delta.id&&delta.fields.revision===c.revision+1))){
        ++sequence.current;
        setState(old=>{
          if(!old?.learning)return old;
          if(delta.kind==='card')return {...old,flashcards:old.flashcards.map(c=>c.id===delta.id&&c.revision<delta.fields.revision?
            {...c,...delta.fields,memory:delta.fields.memory??undefined}:c)};
          const marks={...old.learning.marks};
          if(delta.memory)marks[delta.id]=delta.memory;else delete marks[delta.id];
          return {...old,learning:{...old.learning,marks}};
        });
        setError('');notify(success);return true;
      }
      try{await refresh();notify(success);}catch{setError('A alteração foi salva, mas os dados não puderam ser atualizados. Toque em Atualizar.');}
      return true;
    }catch(cause){report(cause);return false;}finally{lock.current=false;if(active.current)setBusy(false);}
  }
  function changeAppearance(kind:'dark'|'reduce',value:boolean){
    if(kind==='dark'){setDark(value);document.documentElement.classList.toggle('dark',value);}else setReduce(value);
    try{localStorage.setItem(kind==='dark'?'estudapro-appearance':'estudapro:reduce-transparency:'+encodeURIComponent(user.userId),kind==='dark'?(value?'dark':'light'):String(value));}
    catch{notify('Preferência aplicada apenas nesta sessão.',true);}
  }
  return <div data-sidebar-collapsed={collapsed} data-library-view={view} className="app-shell reader-app clean-interface" data-reader-theme="paper" data-reduce-transparency={reduce}>
    <a className="skip-link" href="#main-content" onClick={event=>{event.preventDefault();contentTransition.current?.focus();contentTransition.current?.scrollIntoView({block:'start'})}}>Ir para o conteúdo</a>
    <header className="topbar reader-topbar">
      <div className="reader-brand-row"><strong className="reader-brand"><BrandMark size={28}/><span><Wordmark/></span></strong><button className="icon-button sidebar-toggle" aria-label={collapsed?'Expandir navegação':'Recolher navegação'} aria-expanded={!collapsed} aria-controls="reader-navigation" onClick={()=>setCollapsed(value=>!value)}>{collapsed?<PanelLeftOpen size={20}/>:<PanelLeftClose size={20}/>}</button></div>
      <nav id="reader-navigation" aria-label="Navegação do leitor">{tabs.map(tab=><button key={tab.id} data-section={tab.id} aria-label={tab.label} title={tab.label} type="button" disabled={busy} aria-current={view===tab.id?'page':undefined} onClick={()=>navigate(tab.id)}><tab.icon size={18}/><span>{tab.label}</span></button>)}</nav>
      <div className="reader-profile"><span className="reader-avatar" aria-hidden="true">{user.displayName.slice(0,1).toUpperCase()}</span><span>{user.displayName}</span></div><div className="reader-account"><button type="button" className="ep-settings-link" title="Configurações" aria-label="Configurações" aria-current={view==='settings'?'page':undefined} disabled={busy} onClick={()=>navigate('settings')}><Contrast size={20}/><span>Configurações</span></button><a className="icon-button" href="/signout-with-chatgpt?return_to=%2Fleitor" target="_top" aria-label="Sair da conta"><LogOut size={18}/></a></div>
    </header>
    <main ref={contentTransition} id="main-content" className="main-content" aria-label={view==='settings'?'Configurações':tabs.find(t=>t.id===view)?.label} data-function={view==='flashcards'?'practice':'content'} tabIndex={-1}>
      {!online&&<p className="sync-warning" role="status">Sem conexão. Reconecte-se para carregar e salvar alterações.</p>}
      {error&&<div className="sync-warning" role="alert"><span>{error}</span><Button variant="outline" disabled={busy} onClick={()=>void refresh().catch(report)}><RefreshCw size={16}/>Atualizar</Button><a href="/signin-with-chatgpt?return_to=%2Fleitor" target="_top">Entrar novamente</a></div>}
      {state?<Favorites key={user.userId} owner={user.userId} warn={warnFavorites}><Context.Provider value={{userId:user.userId,state,filter,setFilter,view,navigate,busy,mutate,refresh,serverOffset:offset,open:()=>setSubjectsOpen(true),remove:()=>{}}}>

        <Suspense fallback={<Loading area={view==='pdf'&&request?.id?'page':view}/>}>{view==='settings'?<Preferences dark={dark} reduce={reduce} change={changeAppearance} manage={()=>setSubjectsOpen(true)}/>:view==='pdf'?<PdfReader request={request}/>:view==='flashcards'?<Flashcards hasPeriodFilter={false}/>:<Notebooks/>}</Suspense>
        {subjectsOpen&&<SubjectManager error={error} close={()=>setSubjectsOpen(false)}/>}
      </Context.Provider></Favorites>:!error?<Loading area={view==='pdf'&&request?.id?'page':view}/>:null}
      <footer className="reader-footer">{user.displayName} · Biblioteca privada · Integrada à sua conta</footer>
    </main>
    {notice&&<div className="toast" data-warning={warningNotice} role="status" aria-atomic="true" onPointerEnter={()=>hold(true)} onPointerLeave={e=>hold(e.currentTarget.matches(':focus-within'))} onFocus={()=>hold(true)} onBlur={()=>hold(false)}><span>{notice}</span><button onKeyDown={e=>{if(e.key==='Escape'){setNotice('');contentTransition.current?.focus({preventScroll:true})}}} aria-label="Fechar aviso"  onClick={()=>setNotice('')}><X size={17}/></button></div>}
  </div>;
}
