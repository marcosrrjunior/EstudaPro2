'use client';
import {escapeRef} from './interaction';
import {selectedRows} from '@/lib/study-selection';
import {LibraryMenu} from './library-menu';
import {NotebookPen,Infinity as Continuous,FileText,Printer,FileDown,Type} from './study-icons';
import {useFavorites} from './favorites';
import {BookWindow} from './book-window';
import {useNotebookScroll} from './notebook-scroll';
import {Editorial,ReadingOptions} from './editorial';
import {defaults,categories,uniqueRows,cue} from '@/lib/editorial';
import {PdfTutor} from './pdf-tutor';
import './editorial.css';
import {NotebookReview} from './notebook-review';
import {NotebookColor} from './notebook-color';
import {Layers,Check,Palette,SquareCheck,Clock3,Highlighter,Inbox,Brain,FolderOpen,X,SlidersHorizontal,Star,Folder,PanelLeft,Plus,Copy,Search,Settings2,Download,ChevronLeft,ChevronRight} from './study-icons';
import {useEffect,useMemo,useState} from 'react';
import {NotebookNotes} from './notebook-notes';
import {useApp} from './context';
import {Button,Modal,Loading,Empty} from './primitives';
import {FlashcardEditor,type CardSource} from './flashcards';
import {pdfColorStyle,type PdfColor} from '@/lib/pdf-annotations';
import {useRef} from "react";
import {markdownNotes,notebookSummary,composePassages,exportPassages,parseLinks,type Link} from '@/lib/notebook-summary';
import './notebooks.css';
type Book={n:number;id:string;name:string;subject_id:string|null};
type Row={comment?:string;section:string|null;id:string;pdf_id:string;page:number;title:string;quote:string;color:PdfColor;revision:number};
type Meta={counts:{subject_id:string|null;n:number}[];books:Book[]};
const blank={filter:'',color:'',section:'',subject:'',book:'',q:'',offset:0,anchor:''};
const positions=new Map<string,typeof blank & {review?:boolean;reading?:boolean;selection?:string[]}>();
async function api<T>(url:string,init?:RequestInit){const res=await fetch('/api/notebooks'+url,{cache:'no-store',...init});const d=await res.json() as T&{error?:string};if(!res.ok)throw Error(d.error||'Falha ao consultar os cadernos.');return d}
import {useTutorProfile} from './tutor-profile';
export function Notebooks(){
 const {enabled:tutorEnabled}=useTutorProfile('',0);
 const {state,navigate,userId}=useApp(),[v,set]=useState(()=>positions.get(userId)??blank),[meta,M]=useState<Meta|null>(null),[rows,R]=useState<Row[]|null>(null),[more,P]=useState(false),[error,E]=useState(''),[msg,G]=useState(''),[rev,V]=useState(0),[ids,setIds]=useState<string[]>(()=>positions.get(userId)?.selection??[]),[dest,D]=useState(''),[name,N]=useState(''),[create,C]=useState(false),[busy,B]=useState(false),[card,F]=useState<CardSource|null>(null);
 const store='estudapro:editorial:'+userId;
 const [options,update]=useState(()=>{
  const initial={infinite:false,prefs:defaults,labels:categories,stars:[] as string[],covers:{} as Record<string,string>};
  try{const saved=JSON.parse(localStorage.getItem(store)||'{}');return {...initial,...saved,prefs:{...defaults,...saved.prefs}} as typeof initial}catch{return initial}
 });
 useEffect(()=>{try{localStorage.setItem(store,JSON.stringify(options))}catch{E('Não foi possível salvar as preferências neste dispositivo.')}},[options,store]);
 const [shelfView,setShelfView]=useState<'subjects'|'books'>('subjects');
 const [bookQuery,setBookQuery]=useState('');
 const [library,toggleLibrary]=useState(()=>!positions.get(userId)?.reading&&typeof window!=='undefined'&&window.innerWidth>=1150);
 const [appearance,showAppearance]=useState(false),[finder,find]=useState(''),[insert,setInsert]=useState(''),[noteBook,setNoteBook]=useState(''),[tutor,setTutor]=useState<{r:Row;text:string}|null>(null);
 const [choosing,choose]=useState(false);
 const {ids:stars,set:syncFavorite,confirmed}=useFavorites('mark');
 const starKey=v.filter==='stars'?(stars.length>120?'account':stars.join(',')):'';
 const filters=[['','Todos os grifos'],['stars','Favoritos'],['recent','Recentes'],['free','Sem classificação'],['hard','Com dificuldade']];
 function favorite(id:string){
  syncFavorite(id,!stars.includes(id));
  if(v.filter==='stars')change({});
 }
 function open(r:Row){const pageIndex=Math.max(0,visible.findIndex(x=>x.id===r.id));positions.set(userId,{...v,offset:review?v.offset:v.offset+30*Math.floor(pageIndex/30),anchor:r.id,review,reading:composed,selection:review?ids:[]});navigate('pdf',{id:r.pdf_id,page:r.page,mark:r.id})}
 function act(action:string,r:Row,text:string){
  if(action==='pdf')open(r);
  if(action==='card')F({pdf:{id:r.pdf_id,title:r.title},annotation:{...r,quote:text,kind:'highlight',rects:[],created_at:'',updated_at:''}});
  if(tutorEnabled&&action==='tutor')setTutor({r,text});
  if(action==='note'){
   setInsert('“'+text+'” — '+r.title+' · p. '+r.page);setNoteBook(v.book);
   if(v.book)showNotes(true);else choose(true);
  }
 }
  const [panel,setPanel]=useState<'filters'|'settings'|null>(null);
 const searchInput=useRef<HTMLInputElement>(null),searchButton=useRef<HTMLButtonElement>(null);
 const activeCount=Number(!!v.color)+Number(!!v.section);
 const filteredEmpty=!!(activeCount||v.q||v.filter);
 function closeSearch(){organizing(false);setPanel(null);searchButton.current?.focus()}
 const [manage,setManage]=useState(false),[forSelection,createForSelection]=useState(false);
 const [notice,notify]=useState('');
 const press=useRef<{x:number;y:number;moved:boolean}|null>(null);
 const held=useRef(new Map<string,{row:Row;order:number}>());
 function I(next:string[]){
  held.current=next.length?selectedRows(next,visible,v.offset,held.current):new Map();
  setIds(next);
 }
 function clearMarks(){I([]);notify('');D('');setSectionName('')}
 const [organize,organizing]=useState(false);
 const [notesOpen,showNotes]=useState(false),[copyFallback,setCopyFallback]=useState('');
 const [review,setReview]=useState(()=>positions.get(userId)?.review??false),[rename,setRename]=useState(false),[sectionName,setSectionName]=useState(''),[sections,setSections]=useState<string[]>([]);
 useEffect(()=>{let live=true;setSections([]);if(v.book)api<{sections:{section:string}[]}>('?sections='+v.book).then(d=>{if(live)setSections(d.sections.map(x=>x.section))}).catch(e=>{if(live)E(e.message)});return()=>{live=false}},[v.book,rev]);
 const subject=v.subject||null,books=meta?.books.filter(b=>b.subject_id===subject)??[];
 function change(p:Partial<typeof blank>){if(review){positions.delete(userId);setReview(false)}set({...v,...('subject' in p?{filter:'',color:''}:{}),offset:0,anchor:'',...(('book' in p)?{section:''}:{}),...p});R(null);if(!('offset' in p&&Object.keys(p).length===1))clearMarks();G('')}
 useEffect(()=>{let live=true;E('');api<Meta>('').then(d=>{if(live)M(d)}).catch(e=>{if(live)E(e.message)});return()=>{live=false}},[rev]);
 async function save(payload:object){B(true);E('');try{const d=await api<{id:string}>('',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});if(create&&forSelection){
   createForSelection(false);C(false);N('');D(d.id);setManage(true);
   M(old=>old?{...old,books:[...old.books,{id:d.id,name:name.trim(),subject_id:subject,n:0}]}:old);
   return;
  }
  V(x=>x+1);clearMarks();setManage(false);if(create){C(false);N('');setBookQuery('');setShelfView('books');change({book:d.id,filter:'',color:''});if(insert){setNoteBook(d.id);showNotes(true)};G('Caderno criado. Em Todos os grifos, selecione os trechos para adicionar.')}else {setRename(false);G('Alterações salvas.');}}catch(e){E((e as Error).message)}finally{B(false)}}
 async function copySummary(one?:Row){
   const chosen=one?[one]:selected;
   if(!chosen.length)return;
   const {text,html}=output()??notebookSummary(chosen,state.subjects.find(s=>s.id===subject)?.name??'',books.find(b=>b.id===v.book)?.name);
   G('');
   try{
     await navigator.clipboard.write([new ClipboardItem({
       'text/plain':new Blob([text],{type:'text/plain'}),
       'text/html':new Blob([html],{type:'text/html'})
     })]);
   }catch{
     try{await navigator.clipboard.writeText(text)}
     catch{setCopyFallback(text);return}
   }
   if(ids.length&&!composed){notify('Copiado');return}
   G(chosen.length===1?'Resumo copiado com 1 grifo.':'Resumo copiado com '+chosen.length+' grifos.');
 }
 const [reviewSelection,selectReview]=useState<string[]>(()=>positions.get(userId)?.selection??[]);
 const [reviewBusy,lockReview]=useState(false);
 function toggleReview(){
  if(reviewBusy)return;
  if(review){
   positions.delete(userId);setReview(false);
   if(v.filter==='hard')change({});
  }else{
   selectReview(ids.length?selected.map(r=>r.id):[]);
   setReview(true);organizing(false);
   window.scrollTo({top:0});
  }
 }
  const count=(s:string|null)=>meta?.counts.find(x=>x.subject_id===s)?.n??0;
 const title=books.find(b=>b.id===v.book)?.name||'Todos os grifos';
 const discipline=state.subjects.find(s=>s.id===subject)?.name||'Sem disciplina';
 const [mode,setMode]=useState<'Original'|'Coeso'|'Inteligente'>(positions.get(userId)?.reading?'Coeso':'Original');
 const infinite=!!options.infinite;
 const query=new URLSearchParams({filter:v.filter,ids:starKey,color:v.color,subject:v.subject,book:v.book,section:v.section,q:v.q}).toString();
 useEffect(()=>{
  const controller=new AbortController(),{signal}=controller;
  let frame=0;
  const start=window.setTimeout(async()=>{
   try{
    const d=await api<{rows:Row[];more:boolean}>('?'+query+'&offset='+v.offset,{signal});
    if(signal.aborted)return;
    R(d.rows);P(d.more);
    if(v.anchor)frame=requestAnimationFrame(()=>document.getElementById('grifo-'+v.anchor)?.scrollIntoView({block:'center'}));
   }catch(e){if(!signal.aborted)E((e as Error).message)}
  },v.q&&!v.offset&&!v.anchor?180:0);
  return()=>{clearTimeout(start);cancelAnimationFrame(frame);controller.abort()};
 },[v,rev,query,starKey==='account'?confirmed:0]);
 const scroll=useNotebookScroll(infinite,rows,more,query,v.offset,review||(mode!=='Original'&&ids.length>0));
 const [palette,setPalette]=useState<Row[]|null>(null);
 const [updates,setUpdates]=useState<Record<string,{revision:number;color:PdfColor;comment?:string}>>({});
 const [editing,edit]=useState<Row|null>(null),[draft,write]=useState(''),[noteError,failNote]=useState('');
 async function saveComment(){
  if(!editing||busy)return;
  B(true);failNote('');
  const comment=draft.trim();
  try{
   await api('',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'comment',id:editing.id,revision:editing.revision,comment})});
   setUpdates(old=>({...old,[editing.id]:{color:editing.color,revision:editing.revision+1,comment}}));
   edit(null);notify(comment?'Nota salva':'Nota removida');
   if(v.q)V(n=>n+1);
  }catch(e){failNote(e instanceof Error?e.message:'Não foi possível salvar.')}finally{B(false)}
 }
 const visible=useMemo(()=>(scroll.items??[]).map(r=>{
  const patch=updates[r.id];
  return patch&&patch.revision>r.revision?{...r,...patch}:r;
 }),[scroll.items,updates]);
 useEffect(()=>{
  if(!notice)return;
  const timer=setTimeout(()=>notify(''),5000);
  return ()=>clearTimeout(timer);
 },[notice]);
 useEffect(()=>{
  if(!ids.length||review||mode!=='Original')return;
  function escape(e:KeyboardEvent){
   if(e.key==='Escape'&&!e.defaultPrevented&&!document.querySelector('dialog[open]')&&!(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable=true]')))clearMarks();
  }
  document.addEventListener('keydown',escape);
  return ()=>document.removeEventListener('keydown',escape);
 },[ids.length,review,mode]);
 function toggleMark(id:string,range=false){
  const next=new Set(ids);
  const anchor=visible.findIndex(r=>r.id===ids.at(-1));
  const target=visible.findIndex(r=>r.id===id);
  if(range&&anchor>=0&&target>=0){
   for(const row of visible.slice(Math.min(anchor,target),Math.max(anchor,target)+1))next.add(row.id);
  }else if(next.has(id))next.delete(id);
  else next.add(id);
  if(next.size>30){notify('Máximo: 30');return}
  if(!next.size){clearMarks();return}
  notify('');I([...next]);
 }
  async function recolor(color:PdfColor,changed:Row[]){
  const items=changed.map(({id,revision})=>({id,revision}));
  await api('',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'color',items,color})});
  setUpdates(previous=>{
   const next={...previous};
   for(const item of items)next[item.id]={...next[item.id],color,revision:item.revision+1};
   return next;
  });
  setPalette(null);
  if(v.color&&!review)change({});else if(v.color&&review)V(x=>x+1);
  if(ids.length&&!v.color){notify('Cor salva');return}
  G(changed.length===1?'Cor do grifo atualizada.':'Cor atualizada em '+changed.length+' grifos.');
 }
 const samePdf=visible.every(r=>r.pdf_id===visible[0].pdf_id);
 const batch=visible.slice(0,30);
 function switchScroll(){
  update({...options,infinite:!infinite,prefs:{...options.prefs,paged:false}});

 }

 const groups:{first:Row;items:Row[]}[]=[];
 for(const row of visible){
  const group=groups.at(-1);
  if(group&&group.first.pdf_id===row.pdf_id&&group.first.section===row.section&&group.first.page===row.page)group.items.push(row);
  else groups.push({first:row,items:[row]});
 }

 const [generation,updateGeneration]=useState<{key:string;plan?:Link[];error?:string}|null>(null);
 const request=useRef<AbortController|null>(null);
 const marked=useMemo(()=>new Set(ids),[ids]);
 const starred=useMemo(()=>new Set(stars),[stars]);
 const selected=useMemo(()=>{
 const picked=ids.length?selectedRows(ids,visible,v.offset,held.current):null;
 return picked?[...picked.values()].sort((a,b)=>a.order-b.order).map(({row,order})=>{
  const patch=updates[row.id];
  return {...row,...(patch&&patch.revision>row.revision?patch:{}),order};
 }):visible.map((r,order)=>({...r,order}));
 },[ids,visible,v.offset,updates]);
 const outside=ids.length?ids.length-visible.filter(r=>marked.has(r.id)).length:0;

 const key=useMemo(()=>JSON.stringify([selected.map(r=>[r.id,r.revision])]),[selected]);
 const result=generation?.key===key?generation:null;
 const pending=!!result&&!result.error&&!result.plan;
 const smart=!review&&mode==='Inteligente';
 const composed=!review&&mode!=='Original';
 const plan=smart?result?.plan:undefined;
 const passages=useMemo(()=>{
  if(!composed)return [];
  const distinct=uniqueRows(selected);
  return composePassages(distinct,plan?distinct.map(r=>plan[selected.indexOf(r)]):undefined);
 },[composed,selected,plan]);
 const output=()=>composed?exportPassages(passages,discipline,title,options.prefs.justify):null;
 useEffect(()=>{
   updateGeneration(old=>old?.plan&&old.key===key?old:null);
   return ()=>request.current?.abort();
 },[key,mode,review]);
 async function generate(){
   if(!selected.length||pending)return;
   if(selected.length>30){E('Selecione até 30 grifos para conectar com IA.');return}
   const controller=new AbortController();
   request.current=controller;
   updateGeneration({key});G('');
   try{
    const excerpts=selected.map(r=>r.quote);
    const body=JSON.stringify({mode:'cohesion',excerpts});
    if(new Blob([body]).size>32000||excerpts.some(x=>x.length>12000))throw Error('Selecione menos texto em Grifos para usar a IA.');
    const response=await fetch('/api/pdf-tutor',{method:'POST',headers:{'Content-Type':'application/json'},body,signal:controller.signal});
    const data=await response.json() as {plan?:unknown;error?:string};
    if(!response.ok)throw Error(data.error||'Não foi possível gerar o resumo.');
    const plan=parseLinks(data.plan,selected.length);
    if(!controller.signal.aborted)updateGeneration({key,plan});
   }catch(e){
    if(!controller.signal.aborted)updateGeneration({key,error:e instanceof Error?e.message:'Falha na conexão com a IA.'});
   }
 }
 async function exportPage(format:'doc'|'md',one?:Row){
  const list=one?[one]:selected;
  if(format==='doc'){
   try{
    const {word}=await import('@/lib/editorial-word');
    const blob=await word(composed?passages:list.map(r=>({sources:[r],parts:[{text:r.quote,connector:''}]})),title,discipline,{...options.prefs,justify:composed&&options.prefs.justify});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='EstudaPro-resumo.docx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
   }catch{E('Não foi possível gerar o documento Word.')}
   return;
  }


  const data=output()?.markdown??'# '+title+'\n\n'+list.map(r=>'**'+r.title+' · p. '+r.page+'**\n\n'+r.quote+markdownNotes(r)).join('\n\n');
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([data],{type:'text/markdown'}));link.download='EstudaPro-resumo.'+format;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);
 }
 const covers=['#345495','#58734b','#98384c','#ae8054','#514578','#217478'];
 const colors=[...new Set([...Object.keys(options.labels),...(rows??[]).map(r=>r.color)])];
 const label=(c:string)=>options.labels[c]||pdfColorStyle(c as PdfColor).label;
 const normalize=(str:string)=>str.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase('pt-BR');
 const shelfSubjects=[{id:'',name:'Sem disciplina',color:'#8591a3'},...state.subjects].filter(s=>normalize(s.name).includes(normalize(finder)));
 const shelfBooks=books.filter(b=>normalize(b.name).includes(normalize(bookQuery)));
 const shortcuts=[Highlighter,Star,Clock3,Inbox,Brain];
 function selectShelf(book:string,filter=''){
  change({book,filter,color:'',q:''});
  if(window.innerWidth<1150)toggleLibrary(false);
 }
 return <section className="nb ed" data-infinite={infinite} data-open={library}>
 <div className="ed-top"><button disabled={reviewBusy} className="ed-library-toggle" title={library?"Recolher biblioteca":"Abrir biblioteca"} aria-label="Biblioteca" aria-expanded={library} onClick={()=>toggleLibrary(!library)}><PanelLeft size={19}/></button>
 <span className="ed-path" title={discipline+" / "+title}><span>{discipline}</span><ChevronRight size={14} aria-hidden="true"/><b>{title}</b></span>
 <div className="nb-modes" role="group" aria-label="Visualização">
 {['Grifos','Resumo','Revisão'].map((m,i)=><button key={m} disabled={reviewBusy} aria-pressed={i===(review?2:composed?1:0)} onClick={()=>{
 if(i===2){if(!review)toggleReview()}else{if(review)toggleReview();setMode(i?'Coeso':'Original')}
 if(i||window.innerWidth<1150)toggleLibrary(false);G('')
 }}>{m}</button>)}</div>
 {!review&&<button className="ed-infinite" aria-pressed={infinite} onClick={switchScroll}><Continuous size={20}/>Rolagem infinita</button>}
 <button ref={searchButton} hidden={review} className="ed-search-open" title="Buscar e organizar" aria-label="Buscar e organizar" aria-controls="ed-search" aria-expanded={organize} onClick={()=>{if(organize)closeSearch();else{organizing(true);requestAnimationFrame(()=>searchInput.current?.focus())}}}><Search size={19}/></button>
 {v.book&&<button onClick={()=>{setNoteBook(v.book);setInsert('');showNotes(true)}}>Notas</button>}
 {!review&&<>{composed?<button aria-label="Aparência do resumo" onClick={()=>showAppearance(true)}><Type size={20}/></button>:<button disabled={!selected.length} aria-label="Copiar resumo" onClick={()=>void copySummary()}><Copy size={18}/></button>}

 <LibraryMenu label="Exportar página" trigger={<Download/>}>
  <small>{infinite?'Seleção ou grifos carregados':'Seleção ou página atual'}</small>
  <button disabled={!selected.length} onClick={()=>void exportPage('doc')}><FileText/>Word (.docx)</button>
  <button disabled={!selected.length} onClick={()=>void exportPage('md')}><FileDown/>Markdown</button>
  <button disabled={!selected.length} onClick={()=>window.print()}><Printer/>Imprimir / PDF</button>
 </LibraryMenu></>}</div>
 {library&&<aside className="ed-shelf" aria-label="Biblioteca e cadernos" data-view={shelfView}>
  <div className="shelf-switch" role="group" aria-label="Navegar na biblioteca">
   <button aria-pressed={shelfView==='subjects'} onClick={()=>setShelfView('subjects')}>Biblioteca</button>
   <button aria-pressed={shelfView==='books'} onClick={()=>setShelfView('books')}>Cadernos</button>
  </div>
  <section className="shelf-subjects" aria-label="Biblioteca">
   <h2>Biblioteca</h2>
   <div className="shelf-query"><Search size={16} aria-hidden="true"/><input type="search" placeholder="Buscar disciplina" aria-label="Buscar disciplina" value={finder} onChange={e=>find(e.target.value)}/></div>
   <div className="shelf-list">
    {shelfSubjects.map(s=>{
     const Icon=v.subject===s.id?FolderOpen:Folder;
     const n=count(s.id||null);
     return <button key={s.id} aria-pressed={v.subject===s.id} onClick={()=>{setBookQuery('');setShelfView('books');change({subject:s.id,book:'',q:''})}}>
      <Icon size={18} color={s.color} fill={s.color} fillOpacity={0.14}/>
      <span>{s.name}</span><small className="shelf-count" aria-label={n+' grifos'}>{n}</small>
     </button>
    })}
    {!shelfSubjects.length&&<p>Nenhuma disciplina encontrada.</p>}
   </div>
  </section>
  <section className="shelf-books" aria-label="Cadernos">
   <div className="shelf-title"><h2>Cadernos</h2><button aria-label="Novo caderno" title="Novo caderno" onClick={()=>{N('');C(true)}}><Plus size={19}/></button></div>
   <div className="shelf-query"><Search size={16} aria-hidden="true"/><input type="search" placeholder="Buscar caderno" aria-label="Buscar caderno" value={bookQuery} onChange={e=>setBookQuery(e.target.value)}/></div>
   <div className="shelf-list" key={v.subject}>
    <button aria-pressed={!v.book&&!v.filter} onClick={()=>selectShelf('')}><Highlighter size={17}/>Todos os grifos</button>
    {shelfBooks.map(b=><button key={b.id} aria-pressed={v.book===b.id} onClick={()=>selectShelf(b.id)}>
     <i aria-hidden="true" style={{backgroundColor:options.covers[b.id]||covers[books.indexOf(b)%covers.length]}}/>
     <span>{b.name}<small>{b.n} {b.n===1?'grifo':'grifos'}</small></span>
    </button>)}
    {meta&&!shelfBooks.length&&<p>{bookQuery?'Nenhum caderno encontrado.':'Use + para criar o primeiro caderno.'}</p>}
    <h3>Atalhos</h3>
    {filters.slice(1).map(([key,name],i)=>{
     const Icon=shortcuts[i+1];
     return <button key={key} aria-pressed={!v.book&&v.filter===key} onClick={()=>selectShelf('',key)}><Icon size={17}/>{name}</button>
    })}
   </div>
  </section>
 </aside>}
 <div className="ed-body" data-actions={composed||ids.length>0}>
  {review&&error&&<p role="alert">{error}</p>}
  {review?<NotebookReview copy={row=>void copySummary(row)} download={(format,row)=>void exportPage(format,row)} key={JSON.stringify([query,reviewSelection])} query={query} hard={v.filter==='hard'} selected={reviewSelection} exit={toggleReview} open={open} act={act} palette={r=>setPalette([r])} lockReview={lockReview} patches={updates} favorite={favorite} stars={stars}/>:<>
  <div id="ed-search" className="ed-search" hidden={!organize||review} ref={escapeRef(()=>{if(panel){setPanel(null);searchInput.current?.focus()}else closeSearch()})}>
 <div className="ed-search-line" role="search" aria-label="Grifos do caderno">
  <div className="ed-query">
   <Search size={18} aria-hidden="true"/>
   <input ref={searchInput} type="search" aria-label="Buscar nos grifos" maxLength={200} placeholder="Trecho, PDF, nota ou seção" value={v.q} onChange={e=>change({q:e.target.value})}/>
   {v.q&&<button title="Limpar pesquisa" aria-label="Limpar pesquisa" onClick={()=>{change({q:''});searchInput.current?.focus()}}><X size={16}/></button>}
  </div>
  <button title="Filtros" aria-label="Filtros" aria-expanded={panel==='filters'} aria-controls="ed-filter-panel" onClick={()=>setPanel(panel==='filters'?null:'filters')}><SlidersHorizontal size={17}/><span>Filtros</span>{activeCount>0&&<b>{activeCount}</b>}</button>
  <button title="Organizar" aria-label="Organizar" aria-expanded={panel==='settings'} aria-controls="ed-settings-panel" onClick={()=>setPanel(panel==='settings'?null:'settings')}><Settings2 size={18}/><span>Organizar</span></button>
  <button title="Fechar pesquisa" aria-label="Fechar pesquisa" onClick={closeSearch}><X size={18}/></button>
 </div>
 <div className="ed-filters" id="ed-filter-panel" hidden={panel!=='filters'}>
  <label>Categoria<select value={v.color} onChange={e=>change({color:e.target.value})}><option value="">Todas as cores</option>{colors.map(c=><option key={c} value={c}>{label(c)}</option>)}</select></label> {!review&&v.book&&sections.length>0&&<label >Seção<select value={v.section} onChange={e=>change({section:e.target.value})}><option value="">Todas as seções</option>{sections.map(s=><option key={s}>{s}</option>)}</select></label>}
 </div>
 <div className="ed-filters" id="ed-settings-panel" hidden={panel!=='settings'}>
  {v.book&&<label>Capa<input type="color" value={options.covers[v.book]||covers[books.findIndex(b=>b.id===v.book)%6]||covers[0]} onChange={e=>update({...options,covers:{...options.covers,[v.book]:e.target.value}})}/></label>} {v.book&&<div className="nb-tools">{!review&&<Button variant="outline" onClick={()=>{N(books.find(b=>b.id===v.book)?.name||'');setRename(true)}}>Renomear</Button>}</div>} <details><summary>Personalizar cores</summary>{colors.map(c=><label key={c}><span style={{color:pdfColorStyle(c as PdfColor).fill}}>●</span>{pdfColorStyle(c as PdfColor).label}<input maxLength={40} value={options.labels[c]??''} onChange={e=>update({...options,labels:{...options.labels,[c]:e.target.value}})}/></label>)}</details>
 </div></div>
  {error&&<p role="alert">{error} <button onClick={()=>V(x=>x+1)}>Tentar novamente</button></p>}{msg&&<p className="ep-confirm" role="status">{msg}</p>}

 {!rows&&!error&&<Loading area="notebooks"/>}{!error&&rows?.length===0&&<Empty icon={Highlighter}
 title={filteredEmpty?'Nenhum grifo encontrado':v.book?'Este caderno está vazio':'Ainda não há grifos nesta disciplina'}
 description={filteredEmpty?'Tente outra busca ou limpe os filtros para ver os grifos.':v.book?'Selecione trechos em Todos os grifos e use Organizar para adicioná-los aqui.':'Grife um trecho no leitor para encontrá-lo aqui.'}
 action={filteredEmpty?<Button variant="outline" onClick={()=>change({filter:'',q:'',section:'',color:''})}>Limpar filtros</Button>:v.book?<Button variant="outline" onClick={()=>selectShelf('')}>Ver todos os grifos</Button>:<Button variant="outline" onClick={()=>navigate('pdf')}>Abrir biblioteca</Button>}/>}
 {rows?.length!==0&&(!organize&&v.q||v.color||v.filter||v.section)&&<div className="ed-chips">
 {([['filter',filters.find(f=>f[0]===v.filter&&v.filter)?.[1]],['color',v.color&&label(v.color)],['section',v.section],['q',!organize&&v.q]] as const).map(([key,value])=>value?<button key={key} aria-label={'Remover filtro: '+value} onClick={()=>change({[key]:''})}><span>{value}</span><X size={14}/></button>:null)}
 {activeCount+Number(!!v.filter)+Number(!!v.q)>1&&<button onClick={()=>change({filter:'',q:'',section:'',color:''})}>Limpar tudo</button>}</div>}
 {infinite&&v.offset>0&&<button className="paper-toggle" onClick={()=>change({offset:v.offset-30})}>Ver grifos anteriores</button>}
 {composed&&!!rows?.length&&<div className="nb-composition">
 <small>{ids.length?'Seleção':infinite?'Carregados':'Página atual'} · {selected.length} grifos</small>
 <button className="text-action" aria-pressed={smart} onClick={()=>setMode(smart?'Coeso':'Inteligente')}>{smart?'Usar conexão local':'Conectar com IA'}</button>
    {smart&&<div className="nb-ai">
    <Button disabled={pending} onClick={()=>void generate()}>{pending?'Organizando…':result?.plan?'Gerar novamente':'Gerar com IA'}</Button>
    <small role="status">{result?.plan?'Conexões sugeridas pela IA. Confira os originais abaixo.':'Conexões locais. Ao gerar, apenas o texto desses grifos será enviado à IA.'}</small>
    {result?.error&&<p role="alert">{result.error}</p>}
   </div>}
 </div>}
 {!review&&!composed&&rows&&rows.length>0&&<div className="nb-batch">
  <span>{visible.length} {visible.length===1?'grifo':'grifos'} {infinite?'· rolagem infinita':'nesta página'}</span>
  <button className="ed-select-page" onClick={()=>ids.length?clearMarks():I(batch.map(row=>row.id))}>{ids.length?<X size={16}/>:<SquareCheck size={17}/>}{ids.length?'Limpar seleção':visible.length>30?'Selecionar primeiros 30':'Selecionar página'}</button>
 </div>}
 {composed&&selected.length>0&&<Editorial activeId={ids.length===1?ids[0]:undefined} infinite={infinite} anchor={v.anchor} key={infinite?query+mode+v.offset:key+mode} rows={selected} passages={passages} prefs={options.prefs} title={v.section||(v.book?title:selected.every(r=>r.pdf_id===selected[0].pdf_id)?selected[0].title:discipline)} discipline={discipline} index={v.offset/30} open={open} act={act} copy={()=>void copySummary()}/>}
 {!composed&&visible.length>0&&<div className="paper-sheet"><small>{discipline}</small><h2>{v.book?title:samePdf?visible[0].title:title}</h2>
 <BookWindow enabled={infinite} items={groups} estimate={190} weight={g=>g.items.length}
  active={g=>!!v.anchor&&g.items.some(item=>item.id===v.anchor)}
  render={({first:r,items},i)=><section key={r.id}>
 {r.section&&r.section!==groups[i-1]?.first.section&&<h3>{r.section}</h3>}
 {(!samePdf||v.book)&&r.pdf_id!==groups[i-1]?.first.pdf_id&&<h3 className="nb-document-title">{r.title}</h3>}
 <div className="ed-group">{items.map(item=>{
  const checked=marked.has(item.id),category=cue(item.quote).label,fill=pdfColorStyle(item.color).fill;
  return <div className="ed-excerpt" data-selected={checked} key={item.id} id={'grifo-'+item.id}>
   <div className="ed-tag">
    {!review&&<button className="ed-select-mark" aria-pressed={checked} aria-label={'Selecionar grifo: '+item.quote.slice(0,70)} onClick={e=>toggleMark(item.id,e.shiftKey)}><span>{checked&&<Check size={15} strokeWidth={3}/>}</span></button>}
    <button className="ed-tint" title={'Alterar cor · '+label(item.color)} aria-label={'Alterar cor do grifo: '+label(item.color)} onClick={()=>setPalette([item])}><i style={{backgroundColor:fill}}/></button>
    {category&&category!==label(item.color)&&<span>{category}</span>}
    {(checked||starred.has(item.id))&&<button className="ed-favorite"  aria-pressed={starred.has(item.id)} aria-label="Favorito" onClick={()=>favorite(item.id)}><Star size={16} fill={starred.has(item.id)?'currentColor':'none'}/></button>}
    <LibraryMenu label={'Ações do grifo: '+item.quote.slice(0,55)}>
     {!checked&&!starred.has(item.id)&&<button onClick={()=>favorite(item.id)}><Star size={17}/>Adicionar aos favoritos</button>}
     <button onClick={()=>act('card',item,item.quote)}><Layers size={17}/>Criar flashcard</button>
     <button onClick={()=>{edit(item);write(item.comment||'');failNote('')}}><NotebookPen size={17}/>{item.comment?'Editar nota':'Adicionar nota'}</button>
    </LibraryMenu>
   </div>
   <button type="button" className="paper-mark" aria-pressed={checked} title="Selecionar grifo" style={{backgroundColor:'color-mix(in srgb,'+fill+' 32%, transparent)'}} onPointerDown={e=>{press.current={x:e.clientX,y:e.clientY,moved:false}}}
    onPointerMove={e=>{const p=press.current;if(p&&e.buttons&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>8)p.moved=true}}
    onPointerCancel={()=>{if(press.current)press.current.moved=true}}
    onClick={e=>{
     const selection=window.getSelection();
     if(e.detail&&(press.current?.moved||e.detail>1||(selection&&!selection.isCollapsed&&selection.containsNode(e.currentTarget,true))))return;
     toggleMark(item.id,e.shiftKey);
    }}>{item.quote}</button>
    {item.comment&&<span className="sb-personal"><strong>Minha nota</strong> {item.comment}</span>}
  </div>
 })}</div>
 <div className="paper-cite"><button aria-label={`Abrir ${r.title} na página ${r.page}`} onClick={()=>open(r)}>Página {r.page} <span aria-hidden="true">↗</span></button>

 </div></section>}/></div>}
 {infinite&&(composed&&ids.length?<button className="paper-toggle" onClick={()=>I([])}>Ver todos os grifos</button>:scroll.footer)}
 {!review&&!infinite&&(v.offset>0||more)&&rows&&<nav className="nb-pagination nb-dock" aria-label="Páginas do caderno">
   <Button variant="outline" aria-label="Página anterior" disabled={!v.offset} onClick={()=>change({offset:v.offset-30})}>
    <ChevronLeft size={18} aria-hidden="true"/><span>Anterior</span>
   </Button>
   <span className="nb-page-current" aria-live="polite" aria-atomic="true">{composed?'Lote':'Página'} <strong>{1+v.offset/30}</strong></span>
   <Button variant="outline" aria-label="Próxima página" disabled={!more} onClick={()=>change({offset:v.offset+30})}>
    <span>Próxima</span><ChevronRight size={18} aria-hidden="true"/>
   </Button>
 </nav>}
 {!review&&!composed&&ids.length>0&&<div className="nb-copy-bar nb-dock" role="group" aria-label="Ações dos grifos selecionados">
   <span role="status" aria-live="polite">{notice||ids.length+(ids.length===1?' grifo':' grifos')+(outside>0?' · '+outside+' fora da página':'')}</span>
   <button title="Revisar seleção" aria-label="Revisar seleção" onClick={()=>{toggleLibrary(false);toggleReview()}}><Brain size={18}/><span>Revisar</span></button>
   <button title="Alterar cor" aria-label="Alterar cor" disabled={busy} onClick={()=>setPalette(selected)}><Palette size={18}/><span>Cor</span></button>
   <button title="Organizar seleção" aria-label="Organizar seleção" disabled={busy} onClick={()=>{setSectionName('');D('');setManage(true)}}><Folder size={18}/><span>Organizar</span></button>
   <button title="Copiar resumo" aria-label="Copiar resumo" onClick={()=>void copySummary()}><Copy size={17}/><span>Copiar</span></button>
   <button className="ed-clear" title="Limpar seleção" aria-label="Limpar seleção" onClick={clearMarks}><X size={18}/></button>
 </div>}
 </>}
 </div>
 {editing&&<Modal title="Minha nota" description={editing.title+' · p. '+editing.page} onClose={()=>{if(!busy)edit(null)}}>
  <form onSubmit={e=>{e.preventDefault();void saveComment()}}>
   <label className="field">Nota do grifo<textarea data-dialog-focus value={draft} rows={6} maxLength={2500} onChange={e=>write(e.target.value)} disabled={busy}/></label>
   {noteError&&<p role="alert">{noteError}</p>}
   <div className="form-footer"><Button type="button" variant="outline" disabled={busy} onClick={()=>edit(null)}>Cancelar</Button><Button type="submit" disabled={busy||draft.trim()===(editing.comment||'')}>{draft.trim()?'Salvar nota':'Remover nota'}</Button></div>
  </form></Modal>}
 {manage&&ids.length>0&&<Modal title="Organizar seleção" description={ids.length===1?'1 grifo selecionado':ids.length+' grifos selecionados'} onClose={()=>{if(!busy)setManage(false)}}>
  <div className="ed-organize">
   {books.some(b=>b.id!==v.book)&&<div><label>Caderno de destino<select value={dest} onChange={e=>D(e.target.value)}><option value="">Escolher caderno</option>{books.filter(b=>b.id!==v.book).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
   <Button disabled={!dest||busy} onClick={()=>save({op:'add',book:dest,ids})}>Adicionar</Button></div>}
   {!v.book&&!books.length&&<Button onClick={()=>{setManage(false);createForSelection(true);N('');C(true)}}>Criar caderno</Button>}
   {v.book&&<><div><label>Seção em {title}<input list="nb-sections" maxLength={100} value={sectionName} onChange={e=>setSectionName(e.target.value)} placeholder="Escolher ou criar seção"/><datalist id="nb-sections">{sections.map(s=><option key={s} value={s}/>)}</datalist></label>
    <Button disabled={busy} onClick={()=>save({op:'section',book:v.book,section:sectionName,ids})}>{sectionName.trim()?'Mover para seção':'Deixar sem seção'}</Button></div>
    <Button variant="outline" disabled={busy} onClick={()=>save({op:'remove',book:v.book,ids})}>Remover deste caderno</Button></>}
   {error&&<p role="alert">{error}</p>}
  </div>
 </Modal>}
 {palette&&<NotebookColor targets={palette} userId={userId} labels={options.labels} save={recolor} close={()=>setPalette(null)} reload={()=>{setPalette(null);I([]);V(x=>x+1)}}/>}
 {appearance&&<ReadingOptions value={options.prefs} set={prefs=>update({...options,prefs,infinite:prefs.paged?false:options.infinite})} close={()=>showAppearance(false)}/>}
 {tutorEnabled&&tutor&&<Modal title="Tutor" onClose={()=>setTutor(null)}><PdfTutor locate={()=>open(tutor.r)} pdfId={tutor.r.pdf_id} markId={tutor.r.id} title={tutor.r.title} page={tutor.r.page} text={tutor.text} excerpt open onClose={()=>setTutor(null)} onReset={()=>setTutor(null)}/></Modal>}
 {choosing&&<Modal title="Anotar em qual caderno?" onClose={()=>{choose(false);setInsert('')}}>{books.map(b=><button className="paper-toggle" key={b.id} onClick={()=>{setNoteBook(b.id);choose(false);showNotes(true)}}>{b.name}</button>)}{!books.length&&<button className="paper-toggle" onClick={()=>{choose(false);N('');C(true)}}>Criar caderno para a nota</button>}</Modal>}
 {rename&&<Modal title="Renomear caderno" onClose={()=>!busy&&setRename(false)}><form onSubmit={e=>{e.preventDefault();void save({op:'rename',book:v.book,name})}}><label className="field">Nome<input data-dialog-focus required maxLength={100} value={name} onChange={e=>N(e.target.value)}/></label>{error&&<p role="alert">{error}</p>}<div className="form-footer"><Button type="button" variant="outline" disabled={busy} onClick={()=>setRename(false)}>Cancelar</Button><Button type="submit" disabled={busy||!name.trim()}>Salvar nome</Button></div></form></Modal>}
 {create&&<Modal title="Novo caderno" onClose={()=>{if(!busy){C(false);createForSelection(false);setInsert('')}}}><form onSubmit={e=>{e.preventDefault();void save({op:'create',subject,name})}}><label className="field">Nome do caderno<input data-dialog-focus required maxLength={100} value={name} onChange={e=>N(e.target.value)} placeholder="Ex.: Direitos fundamentais"/></label>{error&&<p role="alert">{error}</p>}<div className="form-footer"><Button type="button" variant="outline" disabled={busy} onClick={()=>{C(false);createForSelection(false)}}>Cancelar</Button><Button type="submit" disabled={busy||!name.trim()}>Criar caderno</Button></div></form></Modal>}
 {notesOpen&&noteBook&&<NotebookNotes book={noteBook} insert={insert} onClose={()=>{setInsert('');showNotes(false)}}/>}
 {copyFallback&&<Modal title="Copiar resumo" onClose={()=>setCopyFallback('')}><p>Selecione o texto abaixo e copie. O navegador não permitiu a cópia automática.</p><textarea aria-label="Resumo com referências" rows={12} readOnly value={copyFallback} onFocus={e=>e.target.select()}/></Modal>}
 {card&&<FlashcardEditor source={card} onClose={()=>F(null)}/>}</section>
}
