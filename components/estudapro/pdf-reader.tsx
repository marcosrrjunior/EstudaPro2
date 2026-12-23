'use client';
import {indexLibrary,matchesDocument} from '@/lib/reader-library';
import {useFavorites} from './favorites';
import {prioritize} from '@/lib/review-priority';
import {selectFlashcards} from '@/lib/flashcards';
import {useReviewTime} from './practice-tools';
import {LayoutGrid,List,Star} from './study-icons';
import {PaperCover,ReadingProgress} from './paper-cover';
import {folderTone} from '@/lib/library-colors';
import {LibraryMenu} from './library-menu';
import {PdfFolderBrowser,saveFolder} from './pdf-folders';
import type {PdfFolders} from '@/lib/pdf-folders';
import {useCallback,useEffect,useMemo,useRef,useState,type FormEvent} from 'react';
import {FolderInput,ArrowRight,BookOpen,Download,FileText,FolderOpen,LoaderCircle,Plus,Search,ShieldCheck,Trash2,Upload,AlertCircle,Type,X,SlidersHorizontal,Pencil} from './study-icons';
import {resumablePdf} from '@/lib/today-study';
import './pdf-text-layer.css';
import './pdf-annotations.css';
import './pdf-refined.css';
import './pdf-clean.css';
import {ReviewFlashcards,ResumeRounds} from './flashcards';
import {CasePractice} from './case-practice';
import {MAX_PDF_BYTES,type PdfDocument} from '@/lib/pdf-types';
import {useApp} from './context';
import {Intro} from './catalog';
import {Button,Empty,Field,FilePicker,Loading,Modal,Panel} from './primitives';

import {lazy,Suspense} from 'react';
const DocumentReader=lazy(()=>import('./pdf-document-reader'));
const sizeLabel=(bytes:number)=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(bytes/1024/1024)+' MB';

export function PdfReader({request}:{request?:{id:string;page?:number;mark?:string}|null}) {
  const {state,filter,setFilter,refresh,navigate,userId}=useApp();
  const [documents,setDocuments]=useState<PdfDocument[]>([]),[selected,setSelected]=useState<string|null>(request?.id??null),[sourcePage,setSourcePage]=useState(request?.page);
  const [loading,setLoading]=useState(true),[error,setError]=useState(''),[query,setQuery]=useState('');
  const [filtersOpen,toggleFilters]=useState(false);
  const [sort,setSort]=useState('recent'),searchRef=useRef<HTMLInputElement>(null);
  const [editingDocument,setEditingDocument]=useState<PdfDocument|null>(null),[libraryNotice,setLibraryNotice]=useState('');
  const [uploadOpen,setUploadOpen]=useState(false),[deleting,setDeleting]=useState<PdfDocument|null>(null),[busy,setBusy]=useState(false);
  const [folders,setFolders]=useState<PdfFolders>({folders:[],placements:[]}),[scope,setScope]=useState('home'),[moving,setMoving]=useState<PdfDocument|null>(null);
  const [caseOpen,setCaseOpen]=useState(false);
  const [quickReview,setQuickReview]=useState<string[]|null>(null);
  const storage='paper:pdfs:'+userId;
  const [grid,gridSet]=useState(true),[onlyFav,filterFav]=useState(false);
  useEffect(()=>{try{gridSet(localStorage.getItem(storage+'view')!=='list')}catch{}},[storage]);
  function persist(key:string,value:string){try{localStorage.setItem(key,value)}catch{setLibraryNotice('Preferência aplicada nesta sessão.')}}
  const mounted=useRef(true);
  const load=useCallback(async(strict=false)=>{
    try {
      const [response,folderResponse]=await Promise.all([fetch('/api/pdfs',{cache:'no-store'}),fetch('/api/pdf-folders',{cache:'no-store'})]);
      const folderData=await folderResponse.json() as PdfFolders&{error?:string};
      if(!folderResponse.ok)throw new Error(folderData.error??'Não foi possível carregar as pastas.');
      const data=await response.json() as {documents:PdfDocument[];error?:string};
      if(!response.ok)throw new Error(data.error??'Não foi possível carregar seus PDFs.');
      if(mounted.current){setDocuments(data.documents);setFolders(folderData);setError('');}
    } catch(error) {if(mounted.current)setError(error instanceof Error?error.message:'Não foi possível carregar seus PDFs.');if(strict)throw error;}
    finally {if(mounted.current)setLoading(false);}
  },[]);
  useEffect(()=>{mounted.current=true;void load();return()=>{mounted.current=false};},[load]);
  useEffect(()=>{if(selected)window.scrollTo({top:0,left:0});},[selected]);
  const update=useCallback((document:PdfDocument)=>setDocuments(rows=>rows.map(row=>row.id===document.id?document:row)),[]);
  useEffect(()=>{
    const synced=(event:Event)=>{
      const {owner,doc}=(event as CustomEvent<{owner:string;doc:PdfDocument}>).detail;
      if(owner===userId)setDocuments(rows=>rows.map(r=>r.id===doc.id&&r.revision<doc.revision?doc:r));
    };
    window.addEventListener('ep:position',synced);
    return()=>window.removeEventListener('ep:position',synced);
  },[userId]);
  const [mark,setMark]=useState(request?.mark);
  useEffect(()=>{setMark(request?.mark);setConsult(undefined);setSelected(request?.id??null);setSourcePage(request?.page);},[request]);
  const [consult,setConsult]=useState<{origin:string;book:string;reverse:boolean}>();
  const [initialY,setInitialY]=useState<number>();
  function openDocument(id:string,page?:number,y?:number){
    setConsult(undefined);
    const open=()=>{libraryY.current=window.scrollY;setMark(undefined);setSourcePage(page);setInitialY(y);setSelected(id)};
    if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.startViewTransition(open);
    else open();
  }
  const libraryY=useRef<number|null>(null);
  useEffect(()=>{
    if(selected||loading||libraryY.current===null)return;
    const frame=requestAnimationFrame(()=>{
      if(libraryY.current!==null)window.scrollTo({top:libraryY.current,behavior:'instant'});
      libraryY.current=null;
    });
    return()=>cancelAnimationFrame(frame);
  },[selected,loading]);
  const active=documents.find(document=>document.id===selected);
  useEffect(()=>{if(selected)return;const search=(event:KeyboardEvent)=>{const target=event.target;if(event.key!=='/'||event.ctrlKey||event.metaKey||event.altKey||document.querySelector('dialog[open]')||target instanceof Element&&target.closest('input,textarea,select,[contenteditable="true"]'))return;event.preventDefault();searchRef.current?.focus();};window.addEventListener('keydown',search);return()=>window.removeEventListener('keydown',search);},[selected]);
  useEffect(()=>{if(!loading&&!['home','all','none'].includes(scope)&&!folders.folders.some(folder=>folder.id===scope))setScope('home');},[loading,scope,folders.folders]);
  const index=useMemo(()=>indexLibrary(documents,folders.placements),[documents,folders.placements]);
  const {placement}=index;
  const {ids:favorites,set:syncFavorite}=useFavorites('pdf');
  const favoriteSet=useMemo(()=>new Set(favorites),[favorites]);
  const term=query.trim().toLocaleLowerCase('pt-BR');
  const filterCount=Number(onlyFav)+Number(!!filter.subjectId)+Number(!!filter.examId);
  const filtered=!!term||filterCount>0;
  function clearLibraryFilters(){
   setQuery('');filterFav(false);setFilter({});searchRef.current?.focus({preventScroll:true});
  }
  const rows=useMemo(()=>documents.filter(doc=>
   matchesDocument(doc,scope,placement,favoriteSet,onlyFav,filter.subjectId,term)
   &&(!filter.examId||!!doc.subject_id&&state.examSubjects.some(link=>link.exam_id===filter.examId&&link.subject_id===doc.subject_id))
  ).sort((a,b)=>sort==='name'?a.title.localeCompare(b.title,'pt-BR',{numeric:true}):b.updated_at.localeCompare(a.updated_at)),
  [documents,scope,placement,favoriteSet,onlyFav,filter.subjectId,filter.examId,term,state.examSubjects,sort]);

  const resume=resumablePdf(rows,state,filter);
  const reviewTime=useReviewTime();
  const visibleIds=new Set(rows.map(row=>row.id));
  const candidates=active?[]:selectFlashcards(state,filter).filter(card=>
   ((scope==='home'||scope==='all')&&!term&&!onlyFav)||!!card.pdf_id&&visibleIds.has(card.pdf_id));
  const quickCards=prioritize(candidates,c=>c.memory,state.learning?.retention??90,reviewTime).slice(0,5);

  if(loading&&selected&&!active&&!error)return <Loading area="page"/>;
  if(active)return <Suspense fallback={<Loading area="page"/>}><DocumentReader key={active.id} document={active} documents={documents} consult={consult}
    mark={mark} switchDocument={(id,book,reverse,target)=>{
      const next=documents.find(d=>d.id===id);if(!next)return;
      const origin=consult?.origin??active.id;
      if(id===origin)setConsult(undefined);
      else setConsult({origin,book:next.subject_id===active.subject_id?book:'',reverse});
      setMark(target?.id);setSourcePage(target?.page);setInitialY(undefined);setSelected(id);
    }} initialPage={sourcePage} initialY={initialY} onUpdate={update} onClose={()=>{setConsult(undefined);setSelected(null);setSourcePage(undefined);setInitialY(undefined);void load();}}/></Suspense>;

  return <section className="pdf-library-layout library-explorer">
    <div className="paper-heading"><h1>Meus PDFs</h1><Button onClick={()=>setUploadOpen(true)}><Plus size={18}/>Adicionar PDF</Button></div>
    <div className="library-toolbar" role="search" aria-label="Pesquisar e organizar PDFs">
     <div className="library-query"><Search size={18} aria-hidden="true"/><input type="search" ref={searchRef} aria-keyshortcuts="/" title="Atalho: / para buscar" aria-label="Buscar PDFs pelo título nesta localização" placeholder="Buscar PDFs" value={query} onChange={event=>setQuery(event.target.value)}/></div>
     <button type="button" className="paper-toggle library-filter-toggle" aria-expanded={filtersOpen} aria-controls="pdf-library-filters" onClick={()=>toggleFilters(!filtersOpen)}>
      <SlidersHorizontal size={18}/>Filtros{filterCount>0&&<span>{filterCount}</span>}
     </button>
     <div id="pdf-library-filters" data-open={filtersOpen}>
      <select aria-label="Filtrar por disciplina" value={filter.subjectId??''} onChange={event=>setFilter({...filter,subjectId:event.target.value||undefined})}><option value="">Todas as disciplinas</option>{state.subjects.map(subject=><option key={subject.id} value={subject.id}>{subject.name}</option>)}</select>
      <button className="paper-toggle" aria-pressed={onlyFav} onClick={()=>filterFav(!onlyFav)}><Star size={16} fill={onlyFav?'currentColor':'none'}/>Favoritos</button>
      <label className="library-sort"><span>Ordenar por</span><select aria-label="Ordenar documentos" value={sort} onChange={event=>setSort(event.target.value)}><option value="recent">Mais recentes</option><option value="name">Nome (A–Z)</option></select></label>
     </div>
     <div className="paper-switch" role="group" aria-label="Exibição dos documentos">{[true,false].map(mode=><button key={String(mode)} aria-label={mode?'Grade':'Lista'} aria-pressed={mode===grid} onClick={()=>{gridSet(mode);persist(storage+'view',mode?'grid':'list')}}>{mode?<LayoutGrid size={19}/>:<List size={19}/>}</button>)}</div>
    </div>
    {filtered&&rows.length>0&&!loading&&!error&&<div className="library-results">
     <span role="status" aria-atomic="true">{rows.length===1?'1 documento':rows.length+' documentos'}{filter.subjectId?' · '+(state.subjects.find(s=>s.id===filter.subjectId)?.name??'Disciplina indisponível'):''}{onlyFav?' · Favoritos':''}</span>
     <button className="text-action" onClick={clearLibraryFilters}><X size={15}/>Limpar filtros</button>
    </div>}
    {scope==='home'&&!term&&!onlyFav&&resume&&<section className="paper-resume"><h2>Continuar lendo</h2>
     <button onClick={()=>openDocument(resume.id)}><PaperCover pdf={resume} user={userId}/><span>{resume.subject_id&&<small className="resume-subject">{state.subjects.find(s=>s.id===resume.subject_id)?.name}</small>}<strong>{resume.title}</strong><small><span className="resume-page">Página {resume.current_page} de {resume.total_pages}</span></small><ReadingProgress pdf={resume}/></span><b>Continuar <ArrowRight size={17}/></b></button></section>}
    {caseOpen&&<CasePractice userId={userId} onClose={()=>setCaseOpen(false)}/>}
    {quickReview&&<ReviewFlashcards quick ids={quickReview} onClose={()=>setQuickReview(null)}/>}
    {!loading&&selected&&!active&&<p className="form-warning" role="status">Este PDF não está disponível na sua biblioteca.</p>}
    <div className="library-workspace"><aside className="library-folder-sidebar">{!loading&&<PdfFolderBrowser index={index} data={folders} scope={scope} onScope={value=>{setScope(value);setQuery('');}} documents={documents} moving={moving} onMoveClose={()=>setMoving(null)} onSaved={()=>load(true)}/>}</aside><div className="library-documents-main">
    <nav className="library-breadcrumb" aria-label="Caminho da biblioteca">{scope==='home'?<span aria-current="location">Meus PDFs</span>:<><button type="button" className="text-action" onClick={()=>{setScope('home');setQuery('');}}>Meus PDFs</button><span aria-hidden="true">/</span><span aria-current="location">{scope==='all'?'Todos os documentos':scope==='none'?'Sem pasta':folders.folders.find(folder=>folder.id===scope)?.name??'Pasta'}</span></>}</nav>
    <div className="library-list-heading"><h2>{onlyFav?'Favoritos':scope==='home'?'Documentos':scope==='none'?'Documentos sem pasta':folders.folders.find(folder=>folder.id===scope)?.name??'Documentos'} {!filtered&&<span>{rows.length}</span>}</h2></div>
    {libraryNotice&&<p role="status" className="form-note">{libraryNotice}</p>}
    {error&&<div className="sync-warning" role="alert"><AlertCircle size={18}/><span>{error}</span><Button variant="outline" size="sm" onClick={()=>void load()}>Tentar novamente</Button></div>}
    {loading?<Loading area="pdf"/>:rows.length?<div className="library-document-list" data-grid={grid}><div className="library-column-labels"><span>Nome</span><span>Tamanho</span><span>Leitura</span><span>Ações</span></div>{rows.map(document=>{
      const subject=state.subjects.find(subject=>subject.id===document.subject_id);
      const folderName=folders.folders.find(folder=>folder.id===placement.get(document.id))?.name;
      return <article key={document.id} className="library-document-row" draggable onDragStart={e=>{e.dataTransfer.setData('application/x-estudapro',document.id);e.dataTransfer.effectAllowed='move'}}>
      {grid&&<button className="paper-book" aria-label={'Abrir '+document.title} onClick={()=>openDocument(document.id)}><PaperCover pdf={document} user={userId}/><ReadingProgress pdf={document}/></button>}<span className="library-file-symbol"><FileText size={24}/><small>PDF</small></span><div className="library-document-info"><button className="library-document-title" onClick={()=>openDocument(document.id)} title={document.title}>{favoriteSet.has(document.id)&&<Star className="saved-star" size={15} fill="currentColor" aria-label="Favorito"/>}{document.title}</button><p><span className="library-subject-badge"><span className="material-subject-dot" style={{background:subject?.color??'var(--muted)'}} aria-hidden="true"/>{subject?.name??'Sem disciplina'}</span><span className="library-inline-size"> · {sizeLabel(document.bytes)}</span></p>{(scope==='all'||scope==='home')&&folderName&&folderName.trim().localeCompare(subject?.name.trim()??'','pt-BR',{sensitivity:'base'})!==0&&<small className="library-folder-badge" data-folder-tone={folderTone(placement.get(document.id)??'')}><FolderOpen size={13}/>{folderName??'Sem pasta'}</small>}</div><span className="library-size-column">{sizeLabel(document.bytes)}</span><div className="library-document-position"><span>{document.total_pages?`Página ${document.current_page} de ${document.total_pages}`:'Ainda não aberto'}</span>{!!document.total_pages&&<progress aria-label="Posição no PDF" value={document.current_page} max={document.total_pages}/>}</div><Button variant="outline" onClick={()=>openDocument(document.id)}>{document.total_pages?'Continuar':'Ler PDF'}</Button><LibraryMenu label={'Opções de '+document.title}><button onClick={()=>syncFavorite(document.id,!favoriteSet.has(document.id))}><Star size={17}/>{favoriteSet.has(document.id)?'Desfavoritar':'Favoritar'}</button><button onClick={()=>setMoving(document)}><FolderInput size={17}/>Mover para pasta</button><button onClick={()=>setEditingDocument(document)}><Pencil size={17}/>Editar informações</button><a href={`/api/pdfs/${document.id}/content?download=1`}><Download size={17}/>Baixar original</a><button className="danger" onClick={()=>setDeleting(document)}><Trash2 size={17}/>Excluir PDF</button></LibraryMenu></article>;

    })}</div>:error?null:filtered?<Panel><Empty icon={Search} title={onlyFav&&!term&&!filter.subjectId?'Nenhum favorito nesta localização':'Nenhum documento encontrado'} description="Tente outra busca ou limpe os filtros para ver os documentos." action={<Button variant="outline" onClick={clearLibraryFilters}>Limpar filtros</Button>}/></Panel>:<Panel><Empty icon={FolderOpen} title={documents.length?'Nenhum documento aqui':'Seu próximo estudo pode começar em uma página'} description={documents.length?'Adicione um PDF nesta pasta ou use Todos os documentos para mover arquivos existentes.':'Adicione uma apostila, edital ou outro material em PDF. Seus arquivos e sua posição de leitura ficam salvos na conta.'} action={!documents.length?<Button onClick={()=>setUploadOpen(true)}><Upload size={17}/>Adicionar meu primeiro PDF</Button>:undefined}/></Panel>}
    <div className="paper-extras"><ResumeRounds onlyQuick key={String(!!quickReview)}/>{quickCards.length>0&&<Button variant="outline" onClick={()=>setQuickReview(quickCards.map(card=>card.id))}>{quickCards[0].memory?'Revisar agora':'Estudar novos cartões'} · {quickCards.length}</Button>}<Button variant="outline" onClick={()=>setCaseOpen(true)}>Treinar um caso</Button></div>
    <footer className="library-footnote"><span><ShieldCheck size={15}/>Biblioteca privada · até 20 MB por PDF</span><details><summary>Sobre a leitura</summary><p>A posição indica a última página aberta, não a conclusão do conteúdo. Desfazer/refazer mantém até 50 ações desta abertura. O cronômetro acompanha a leitura neste navegador.</p></details></footer></div></div>
    {editingDocument&&<EditPdfMetadata key={editingDocument.id} document={editingDocument} onClose={()=>setEditingDocument(null)} onSaved={document=>{update(document);setEditingDocument(null);setLibraryNotice('Informações atualizadas. Se o material não aparecer, confira a busca, a pasta e o filtro de disciplina.');}}/>}
    {uploadOpen&&<UploadPdf documents={documents} onClose={()=>setUploadOpen(false)} onUploaded={(document,page,y)=>{setDocuments(rows=>[document,...rows.filter(row=>row.id!==document.id)]);setUploadOpen(false);if(folders.folders.some(folder=>folder.id===scope)){void saveFolder({op:'move',pdf_id:document.id,folder_id:scope}).then(()=>{setFolders(data=>({...data,placements:[...data.placements.filter(item=>item.pdf_id!==document.id),{pdf_id:document.id,folder_id:scope}]}));openDocument(document.id,page,y);}).catch(()=>{setScope('none');setError('O PDF foi enviado, mas não pôde ser colocado na pasta. Ele está em Sem pasta; use Mover para tentar novamente.');});}else openDocument(document.id,page,y);}}/>}
    {deleting&&<Modal title="Excluir PDF" onClose={()=>{if(!busy)setDeleting(null);}}><p className="confirm-copy">Excluir <strong>{deleting.title}</strong>, a posição salva e todas as anotações? Os flashcards já criados e as sessões de estudo serão preservados.</p><div className="form-footer"><Button variant="outline" disabled={busy} onClick={()=>setDeleting(null)}>Cancelar</Button><Button variant="destructive" disabled={busy} onClick={async()=>{
      setBusy(true);try{const response=await fetch('/api/pdfs/'+deleting.id,{method:'DELETE'});const data=await response.json() as {error?:string};if(!response.ok)throw new Error(data.error);setDocuments(rows=>rows.filter(row=>row.id!==deleting.id));setDeleting(null);void refresh().catch(()=>setError('PDF excluído. Atualize a página para conferir as referências dos flashcards.'));}catch(error){setError(error instanceof Error?error.message:'Não foi possível excluir.');setDeleting(null);}finally{setBusy(false);}
    }}>{busy?'Excluindo…':'Excluir PDF'}</Button></div></Modal>}
  </section>;
}

function EditPdfMetadata({document:initial,onClose,onSaved}:{document:PdfDocument;onClose:()=>void;onSaved:(document:PdfDocument)=>void}){
  const {state}=useApp();
  const [title,setTitle]=useState(initial.title),[subject,setSubject]=useState(initial.subject_id??''),[revision,setRevision]=useState(initial.revision);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[conflict,setConflict]=useState<PdfDocument|null>(null);
  const lock=useRef(false);
  async function submit(event:FormEvent){
    event.preventDefault();if(lock.current||conflict||!title.trim())return;
    lock.current=true;setBusy(true);setError('');
    try{
      const response=await fetch('/api/pdfs/'+initial.id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'metadata',title:title.trim(),subject_id:subject||null,revision})});
      const data=await response.json() as {document?:PdfDocument;error?:string};
      if(response.status===409&&data.document)setConflict(data.document);
      if(!response.ok||!data.document)throw new Error(data.error??'Não foi possível salvar as informações.');
      onSaved(data.document);
    }catch(error){setError(error instanceof Error?error.message:'Não foi possível salvar. Tente novamente.');}
    finally{lock.current=false;setBusy(false);}
  }
  return <Modal title="Editar informações do PDF" description="Atualize o título e a disciplina sem reenviar o arquivo." onClose={()=>{if(!lock.current)onClose();}}><form onSubmit={submit}>
    <Field label="Título do material"><input data-dialog-focus required maxLength={180} value={title} disabled={busy} onChange={event=>setTitle(event.target.value)}/></Field>
    <Field label="Disciplina (opcional)"><select value={subject} disabled={busy} onChange={event=>setSubject(event.target.value)}><option value="">Sem disciplina</option>{subject&&!state.subjects.some(item=>item.id===subject)&&<option value={subject}>Disciplina indisponível — escolha outra</option>}{state.subjects.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
    <p className="form-note">Arquivo original: {initial.original_name}. A página salva, as marcações e os flashcards serão mantidos. Os flashcards já criados conservam sua disciplina e referência originais.</p>
    {error&&<p className="form-warning" role="alert">{error}</p>}
    {conflict&&<Button type="button" variant="outline" onClick={()=>{setTitle(conflict.title);setSubject(conflict.subject_id??'');setRevision(conflict.revision);setConflict(null);setError('Versão atual carregada. Confira os campos antes de salvar.');}}>Carregar versão atual</Button>}
    <div className="form-footer"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button><Button type="submit" disabled={busy||!!conflict||!title.trim()}>{busy?'Salvando…':'Salvar alterações'}</Button></div>
  </form></Modal>;
}

function UploadPdf({documents,onClose,onUploaded}:{documents:PdfDocument[];onClose:()=>void;onUploaded:(document:PdfDocument,page?:number,y?:number)=>void}) {
  const {state,filter,userId}=useApp();
  const [notes,setNotes]=useState<(Awaited<ReturnType<typeof import('@/lib/samsung-notes').importSamsung>> & {native?:Record<string,string>})|null>(null);
  const [progress,setProgress]=useState('');
  const existing=notes&&documents.find(d=>d.id===notes.id);
  const [file,setFile]=useState<File|null>(null),[title,setTitle]=useState(''),[subject,setSubject]=useState(filter.subjectId??'');
  const [error,setError]=useState(''),[busy,setBusy]=useState(false),[uploadId,setUploadId]=useState<string>(()=>crypto.randomUUID());
  const lock=useRef(false);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(lock.current||!file||(existing&&notes?.items.length===0))return;lock.current=true;setBusy(true);setError('');
    try{
      const response=await fetch('/api/pdfs?uploadId='+uploadId,{method:'POST',headers:{'Content-Type':'application/pdf','X-File-Name':encodeURIComponent(file.name),'X-Pdf-Title':encodeURIComponent(title),'X-Subject-Id':subject},body:file});
      const data=await response.json() as {document:PdfDocument;error?:string};
      if(!response.ok)throw new Error(data.error??'Não foi possível enviar o PDF.');
      if(notes){
        for(let i=0;i<notes.items.length;){
          const batch=notes.items.slice(i,i+40);
          while(batch.length>1&&new Blob([JSON.stringify(batch)]).size>54000)batch.pop();
          setProgress('Salvando grifos: '+i+' de '+notes.items.length+'…');
          const saved=await fetch('/api/pdfs/'+data.document.id+'/annotations?import=samsung',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(notes.native?{items:batch,refs:batch.map(m=>notes.native![m.id])}:batch)});
          if(!saved.ok)throw Error((await saved.json() as {error?:string}).error||'PDF salvo. Tente novamente para completar os grifos.');
          i+=batch.length;
        }
      }
      const first=notes?.items[0];
      if(first&&first.kind==='highlight'){
        setProgress('Conferindo os grifos salvos…');
        const missing=new Set(notes!.items.map(item=>item.id));
        let after:string|null=null;
        let target:{page:number;y:number}|undefined;
        do{
          const check=await fetch('/api/pdfs/'+data.document.id+'/annotations'+(after?'?after='+encodeURIComponent(after):''),{cache:'no-store'});
          if(!check.ok)throw Error('Não foi possível confirmar os grifos. Tente importar novamente.');
          const batch=await check.json() as {annotations:import('@/lib/pdf-annotations').AnnotationInput[];next:string|null};
          for(const item of batch.annotations){
            if(item.kind!=='highlight')continue;
            missing.delete(item.id);
            if(item.id===first.id)target={page:item.page,y:item.rects[0].y};
          }
          after=batch.next;
        }while(after&&missing.size);
        if(missing.size||!target)throw Error('O PDF foi salvo, mas faltam grifos. Repita a importação para completar.');
        onUploaded(data.document,target.page,target.y);
      }else onUploaded(data.document);
    }catch(error){setError(error instanceof Error?error.message:'Não foi possível enviar. Tente novamente.');}finally{lock.current=false;setBusy(false);}
  }
  return <Modal title="Adicionar PDF" description="O arquivo ficará disponível somente na sua conta." onClose={()=>{if(!busy)onClose();}}><form onSubmit={submit}>
    <div className="pdf-upload-area"><Upload size={27}/><Field label="PDF, Samsung Notes ou pacote EstudaPro" hint="PDF até 20 MB · Samsung Notes (.sdocx) ou pacote EstudaPro (.zip) até 40 MB."><FilePicker name={file?.name}><input type="file" accept="application/pdf,.pdf,.sdocx,.zip,application/zip" required disabled={busy} onChange={async event=>{
      const next=event.target.files?.[0];setError('');setFile(null);setUploadId(crypto.randomUUID());if(!next)return;
      setNotes(null);setProgress('');
      if(/\.(sdocx|zip)$/i.test(next.name)){
        setBusy(true);setProgress('Lendo Samsung Notes…');
        try{
          const {importSamsung}=await import('@/lib/samsung-notes');
          const result=await importSamsung(next,userId,setProgress);
          const found=documents.find(d=>d.id===result.id);
          setNotes(result);setUploadId(result.id);setFile(result.original);
          setTitle(found?.title??result.original.name.slice(0,-4).slice(0,180));
          if(found)setSubject(found.subject_id??'');
        }catch(e){setError(e instanceof Error?e.message:'Não foi possível ler a nota.')}
        finally{setBusy(false);setProgress('')}
        return;
      }
      if(!/\.pdf$/i.test(next.name)){setError('Selecione um arquivo com extensão .pdf.');return;}
      if(next.size>MAX_PDF_BYTES){setError('O limite é 20 MB por PDF.');return;}
      setFile(next);setTitle(next.name.replace(/\.pdf$/i,'').slice(0,180));
    }}/></FilePicker></Field></div>
    {file&&!notes&&<Button type="button" variant="outline" disabled={busy} onClick={async()=>{
     setBusy(true);setError('');
     try{
      const {importNative}=await import('@/lib/samsung-notes');
      const result=await importNative(file,userId,setProgress);
      if(!result.items.length){setError('Nenhum grifo de texto compatível. Você ainda pode enviar o PDF original.');return}
      setNotes(result);setUploadId(result.id);
      const found=documents.find(d=>d.id===result.id);
      if(found){setTitle(found.title);setSubject(found.subject_id||'')}
     }catch(e){setError(e instanceof Error?e.message:'Falha ao procurar grifos.')}finally{setBusy(false);setProgress('')}
    }}>Reconhecer grifos do PDF</Button>}
    {notes&&<section className="samsung-preview">
      <strong>Importação · {notes.items.length} {notes.items.length===1?'grifo':'grifos'} com texto</strong>
      {notes.items.length?<p>O leitor abrirá no primeiro grifo, na página {notes.items[0].page}.</p>:<p role="alert">
       {notes.skipped?'Os traços foram detectados, mas não foi possível associá-los ao texto.':'Nenhum traço de marca-texto compatível foi encontrado nesta nota.'}
       {existing?' O PDF já está na biblioteca. Nenhum dado será alterado. Selecione outra nota.':' Apenas o PDF original será salvo.'}
      </p>}
      {notes.items.length>0&&<p>{existing?'PDF já importado. Novos grifos serão adicionados e espaços indevidos em grifos não editados poderão ser corrigidos.':'Será salvo o PDF original com os grifos reconhecidos. Escrita livre não será importada.'}</p>}
      {notes.skipped>0&&<p>{notes.skipped} marcações sem texto utilizável ficarão de fora.</p>}
      {notes.items.length>0&&<details><summary>Conferir trechos e cores</summary>
       <ol>{notes.items.map(item=>item.kind==='highlight'&&<li key={item.id} style={{borderLeft:'5px solid '+item.color}}>Pág. {item.page} · {item.quote}</li>)}</ol>
      </details>}
    </section>}
    <Field label="Título do material"><input value={title} onChange={event=>setTitle(event.target.value)} required maxLength={180} disabled={busy||!!existing} placeholder="Ex.: Direito Constitucional"/></Field>
    <Field label="Disciplina (opcional)"><select value={subject} onChange={event=>setSubject(event.target.value)} disabled={busy||!!existing}><option value="">Sem disciplina</option>{state.subjects.map(subject=><option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></Field>
    {error&&<p className="form-warning" role="alert">{error}</p>}
    {busy&&<p className="pdf-upload-status" role="status"><LoaderCircle className="spin" size={17}/>{progress||'Enviando PDF…'}</p>}
    <div className="form-footer"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button>{!(existing&&notes?.items.length===0)&&<Button type="submit" disabled={busy||!file||!title.trim()}><Upload size={16}/>{busy?'Aguarde…':existing?'Atualizar grifos':notes?notes.items.length?'Importar e abrir':'Abrir sem grifos':'Enviar e abrir'}</Button>}</div>
  </form></Modal>;
}
