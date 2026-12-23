import {escapeRef} from './interaction';
import {PdfConsult} from './pdf-consult';
import {BookWindow} from './book-window';
import {useSyncSettings} from './pdf-account-settings';
import {settings,remember} from '@/lib/pdf-side';
import {useLayoutEffect,useEffect,useMemo,useRef,useState} from 'react';
import {X,Link2,Search,BookOpen,Palette,AlignJustify,Minus,Ellipsis,ArrowLeftRight,Maximize2,Plus,NotebookPen,Type,ArrowLeft,Files} from './study-icons';
import {composePassages,passageText} from '@/lib/notebook-summary';
import {Modal,Loading} from './primitives';
import {ReadingOptions} from './editorial';
import {defaults,cue,type Highlight} from '@/lib/editorial';
import {annotationPayload,pdfColorStyle,DEFAULT_PDF_FAVORITES,type PdfAnnotation,type PdfColor} from '@/lib/pdf-annotations';
import type {usePdfAnnotations} from './use-pdf-annotations';
import type {PdfDocument} from '@/lib/pdf-types';
import {NotebookReview} from './notebook-review';
import './pdf-notebook.css';

type Props={
 minimize:()=>void;reverse:boolean;flip:()=>void;focus:()=>void;
 documents:PdfDocument[];origin?:string;consult:(id:string,target?:{id:string;page:number})=>void;
 storage:string;target?:{id:string;tap:boolean};follow:boolean;sync:(active:boolean)=>void;
 pdf:PdfDocument;page:number;book:string;choose:(id:string)=>void;
 annotations:ReturnType<typeof usePdfAnnotations>;ordered:PdfAnnotation[];colors:PdfColor[];
 open:(id:string)=>void;close:()=>void;full:()=>void;card:(id:string)=>void;
};
type Book={id:string;name:string;subject_id:string|null};
type Link={id:string;section:string};
async function read<T>(params:string,signal:AbortSignal):Promise<T>{
 const res=await fetch('/api/notebooks'+params,{signal,cache:'no-store'});
 if(!res.ok)throw Error();
 return res.json();
}
export function PdfNotebook({minimize,reverse,flip,focus,documents,origin,consult,storage,target,follow,sync,pdf,page,book,choose,annotations:a,ordered,colors,open,close,full,card}:Props){
 const [books,list]=useState<Book[]>([]),[links,setLinks]=useState<{book:string;map:Map<string,string>}>();
 const [retry,reload]=useState(0),[failed,fail]=useState(false);
 const [prior]=useState(()=>settings(storage));
 const [mode,setMode]=useState<string>(prior.mode==='Resumo'||(prior.mode==='Revisão'&&prior.book===book&&prior.session?.length)?prior.mode:'Grifos');
 const [q,search]=useState<string>(typeof prior.q==='string'?prior.q:'');
 const [prefs,appearance]=useState<typeof defaults>(()=>({...defaults,justify:prior.justify===true,...prior.prefs}));
 const syncFailed=useSyncSettings(storage.slice(0,-6),pdf.id,{paper:prefs,...(mode==='Revisão'?{}:{mode})});
 const [sheet,turn]=useState<number>(Number.isInteger(prior.sheet)?Math.max(0,prior.sheet):0);
 const [dialog,show]=useState(''),[name,rename]=useState(''),[problem,error]=useState(''),[working,wait]=useState(false);
 const [note,edit]=useState<Highlight>(),[draft,write]=useState('');
 const [fileQuery,filterFiles]=useState(''),[preview,viewFile]=useState<PdfDocument>();
 const related=documents.filter(d=>d.id!==pdf.id).sort((a,b)=>Number(b.subject_id===pdf.subject_id)-Number(a.subject_id===pdf.subject_id));
 const matches=related.filter(d=>d.title.toLocaleLowerCase('pt-BR').includes(fileQuery.trim().toLocaleLowerCase('pt-BR')));
 const original=related.find(d=>d.id===origin);
 function dismiss(){
  if(working)return;
  if(note&&draft!==(note.comment||'')&&!window.confirm('Descartar as alterações da nota?'))return;
  show('');edit(undefined);error('');viewFile(undefined);filterFiles('');
 }
 function annotate(r:Highlight){edit(r);write(r.comment||'');error('');show('note')}
 async function saveNote(){
  if(!note||working)return;
  const mark=ordered.find(m=>m.id===note.id);
  if(!mark||mark.kind!=='highlight'||mark.revision!==note.revision||a.operations[note.id]){error('O grifo mudou. Reabra a nota para editar.');return}
  const value=annotationPayload(mark);
  if(value.kind!=='highlight')return;
  if(draft.trim())value.comment=draft.trim();else delete value.comment;
  if(!a.apply([value])){error('Não foi possível aplicar a nota. Verifique o tamanho.');return}
  edit(undefined);show('');
 }
 async function create(){
  if(!name.trim()||working)return;
  wait(true);error('');
  try{
   const response=await fetch('/api/notebooks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'create',subject:pdf.subject_id,name:name.trim()})});
   const data=await response.json() as {id:string;error?:string};
   if(!response.ok||!data.id)throw Error(data.error||'Não foi possível criar o caderno.');
   list(old=>[...old,{id:data.id,subject_id:pdf.subject_id,name:name.trim()}]);choose(data.id);
   setMode('Grifos');search('');rename('');show('');
  }catch(e){error(e instanceof Error?e.message:'Falha ao criar caderno.')}finally{wait(false)}
 }
 const [active,activate]=useState('');
 const edge=useRef<HTMLDivElement>(null);
 const handled=useRef<Props['target']>(undefined),pending=useRef(''),restored=useRef(false);
 const initialLimit=Number.isInteger(prior.limit)?Math.min(2000,Math.max(40,prior.limit)):40;
 const [palette,pick]=useState(''),[limit,more]=useState<number>(initialLimit),[locked,lock]=useState(false);
 const [session,start]=useState<string[]>(()=>Array.isArray(prior.session)?prior.session.filter((x:unknown)=>typeof x==='string'):[]);
 useEffect(()=>remember(storage,{book,mode,prefs,sheet,q,limit,session:mode==='Revisão'?session:[]}),[storage,book,mode,prefs,sheet,q,limit,session]);
 const body=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const ctl=new AbortController(),signal=ctl.signal;
  fail(false);
  read<{books:Book[]}>('',signal).then(data=>{
   if(signal.aborted)return;
   const valid=data.books.filter(b=>b.subject_id===pdf.subject_id);
   list(valid);
   if(book&&!valid.some(b=>b.id===book))choose('');
  }).catch(()=>{if(!signal.aborted)fail(true)});
  return ()=>ctl.abort();
 },[pdf.subject_id,retry,book,choose]);
 useEffect(()=>{
  if(!book)return;
  const ctl=new AbortController(),signal=ctl.signal;
  read<{links:Link[]}>('?dock='+pdf.id+'&book='+book,signal).then(data=>{
   if(!signal.aborted)setLinks({book,map:new Map(data.links.map(x=>[x.id,x.section]))});
  }).catch(()=>{if(!signal.aborted)fail(true)});
  return ()=>ctl.abort();
 },[pdf.id,book,retry]);
 const current=follow?page:0;
 const rows=useMemo(()=>{
  const items:Highlight[]=[],term=q.trim().toLocaleLowerCase('pt-BR');
  for(const m of ordered){
   if(m.kind!=='highlight'||(current&&m.page!==current))continue;
   const extra=(a.operations[m.id]?.restore??a.linked[m.id])?.find(x=>x.book===book);
   const section=(book&&links?.book===book?links.map.get(m.id):undefined)??extra?.section;
   if(book&&section===undefined&&a.operations[m.id]?.book!==book)continue;
   if(term&&!(m.quote+' '+(section||'')+' '+(m.comment||'')).toLocaleLowerCase('pt-BR').includes(term))continue;
   items.push({comment:m.comment,id:m.id,quote:m.quote,color:m.color,revision:m.revision,page:m.page,section:section||null,pdf_id:pdf.id,title:pdf.title});
  }
  return items;
 },[ordered,links,book,current,q,pdf,a.linked,a.operations]);
 const reviewing=mode==='Revisão',ready=a.loaded&&(!book||links?.book===book);
 const paged=mode==='Resumo'&&prefs.paged;
 const paragraphs=useMemo(()=>mode==='Resumo'?composePassages(paged?rows:rows.slice(0,limit)):[],[rows,mode,paged,limit]);
 const pages=Math.max(1,Math.ceil(paragraphs.length/3)),here=Math.min(sheet,pages-1);
 const shown=paged?paragraphs.slice(here*3,here*3+3):paragraphs;
 const byId=useMemo(()=>new Map(rows.map(r=>[r.id,r])),[rows]);
 function goSheet(index:number){
  turn(index);if(body.current){body.current.scrollTop=0;if(body.current.parentElement)body.current.parentElement.scrollTop=0}
 }
 const scope=JSON.stringify([book,q,mode,current]);
 const prev=useRef(scope);
 useLayoutEffect(()=>{
  if(prev.current===scope)return;
  prev.current=scope;turn(0);more(40);pick('');activate('');
  if(body.current){body.current.scrollTop=0;if(body.current.parentElement)body.current.parentElement.scrollTop=0}
 },[scope]);
 useLayoutEffect(()=>{
  const node=body.current,outer=node?.parentElement;
  if(!ready||!node||!outer||reviewing)return;
  const scroll=getComputedStyle(node).overflowY==='visible'?outer:node;
  if(!restored.current){
   restored.current=true;
   const saved=settings(storage+':scroll');
   if(saved.scope===scope&&Number.isFinite(saved.top))scroll.scrollTop=saved.top;
  }
  let timer=0;
  const save=()=>{if(scroll.clientHeight)remember(storage+':scroll',{scope,top:scroll.scrollTop})};
  const change=()=>{clearTimeout(timer);timer=window.setTimeout(save,180)};
  scroll.addEventListener('scroll',change);window.addEventListener('pagehide',save);
  return ()=>{clearTimeout(timer);save();scroll.removeEventListener('scroll',change);window.removeEventListener('pagehide',save)};
 },[storage,scope,ready,reviewing]);
 useEffect(()=>{
  const end=edge.current;
  if(paged||!end||!ready||reviewing||limit>=rows.length||typeof IntersectionObserver==='undefined')return;
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)){observer.disconnect();more(n=>Math.min(n+40,2000))}
  },{rootMargin:'0px 0px 240px 0px'});
  observer.observe(end);return ()=>observer.disconnect();
 },[paged,ready,reviewing,limit,rows.length,scope]);
 useLayoutEffect(()=>{
  if(!target||target===handled.current||!ready||locked||dialog)return;
  if(!target.tap&&(reviewing||!follow)){handled.current=target;return}
  if(target.tap&&(reviewing||q)){setMode('Grifos');search('');return}
  if(target.tap&&current&&ordered.some(m=>m.id===target.id&&m.page!==current)){sync(false);return}
  const at=rows.findIndex(r=>r.id===target.id);
  if(at<0&&!target.tap){handled.current=target;return}
  if(paged&&at>=0)turn(Math.floor(paragraphs.findIndex(p=>p.sources.some(r=>r.id===target.id))/3));
  if(!paged&&at>=limit){more(40*Math.ceil((at+1)/40));return}
  handled.current=target;activate(target.id);pending.current=target.id;
 },[target,ready,locked,reviewing,follow,current,ordered,rows,limit,q,sync,paged,paragraphs,dialog]);
 useLayoutEffect(()=>{
  if(!pending.current||pending.current!==active||!body.current)return;
  const row=body.current.querySelector<HTMLElement>('[data-active="true"]');
  if(!row)return;
  pending.current='';
  const node=body.current,scroll=getComputedStyle(node).overflowY==='visible'?node.parentElement!:node;
  const box=row.getBoundingClientRect(),view=scroll.getBoundingClientRect();
  if(box.top<view.top||box.bottom>view.bottom)scroll.scrollTop+=box.top-view.top-Math.max(0,(view.height-box.height)/2);
 });
 const outside=active&&book&&!rows.some(r=>r.id===active)?ordered.find(m=>m.id===active):null;
 const chosen=palette?ordered.find(m=>m.id===palette):undefined;
 function paint(color:PdfColor){
  if(chosen&&chosen.kind==='highlight'&&!a.operations[chosen.id]&&color!==chosen.color)
   a.save({...annotationPayload(chosen),color});
  pick('');
 }
 const visible=rows.slice(0,limit);
 return <section className="side-book" aria-label="Caderno deste PDF" ref={escapeRef(node=>{
  if(dialog||locked||node.closest('[data-double=true]'))return false;
  if(palette)pick('');else if(reviewing)setMode('Grifos');else close();
 })}>
 <div className="sb-head">
  <select disabled={reviewing} value={book} aria-label="Caderno de destino dos novos grifos" onChange={e=>choose(e.target.value)}>
   <option value="">Todos os grifos deste PDF</option>
   {books.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
  </select>
  <button disabled={locked} title="Opções do caderno" aria-label="Opções do caderno" onClick={()=>show('more')}><Ellipsis size={19}/></button>
  <button disabled={locked} title="Minimizar caderno" aria-label="Minimizar caderno" onClick={minimize}><Minus size={18}/></button>
  <button disabled={locked} aria-label="Fechar caderno" onClick={close}><X size={18}/></button>
 </div>
 {original&&<button className="sb-return" disabled={locked} onClick={()=>consult(original.id)}><ArrowLeft size={16}/>Voltar a {original.title}</button>}
 {dialog==='more'&&<Modal title="Opções do caderno" onClose={dismiss}><div className="sb-actions">
 <button onClick={()=>show('create')}><Plus size={18}/>Novo caderno</button>
 <button onClick={()=>show('others')}><NotebookPen size={18}/>Grifos de outros PDFs</button>
 <button onClick={()=>show('files')}><Files size={18}/>Consultar outro PDF</button>
 <button onClick={()=>{dismiss();flip()}}><ArrowLeftRight size={18}/>{reverse?'Restaurar ordem dos painéis':'Inverter painéis'}</button>
 <button onClick={()=>{dismiss();focus()}}><Maximize2 size={18}/>Modo imersivo duplo</button>
 <button onClick={()=>show('appearance')}><Type size={18}/>Aparência do resumo</button>
 <button onClick={()=>{dismiss();full()}}><BookOpen size={18}/>Abrir Cadernos em página inteira</button>
 </div></Modal>}
 {dialog==='others'&&<Modal title="Grifos de outros PDFs" description={books.find(b=>b.id===book)?.name||'Da mesma disciplina'} onClose={dismiss}>
 <OtherMarks pdf={pdf} book={book} select={r=>{dismiss();consult(r.pdf_id,r)}}/>
 </Modal>}
 {dialog==='files'&&<Modal title={preview?.title||'Consultar outro PDF'} wide={!!preview} onClose={dismiss}>
 {preview?<PdfConsult key={preview.id} file={preview} back={()=>viewFile(undefined)} replace={()=>{dismiss();consult(preview.id)}}/>:<div className="sb-actions">
 <input aria-label="Buscar na biblioteca" type="search" placeholder="Buscar em todos os PDFs" value={fileQuery} onChange={e=>filterFiles(e.target.value)}/>
 {matches.length?matches.map(d=><button key={d.id} onClick={()=>viewFile(d)}><BookOpen size={17}/>{d.title} · p. {d.current_page}</button>):<p>Nenhum outro PDF encontrado.</p>}
 </div>}
 </Modal>}
 {dialog==='appearance'&&<ReadingOptions value={prefs} set={appearance} close={dismiss}/>}
 {dialog==='create'&&<Modal title="Novo caderno" description="Será criado na mesma disciplina do PDF e selecionado para os próximos grifos." onClose={dismiss}>
 <form className="sb-form" onSubmit={e=>{e.preventDefault();void create()}}>
 <label>Nome do caderno<input data-dialog-focus required maxLength={100} value={name} disabled={working} onChange={e=>rename(e.target.value)}/></label>
 {problem&&<p role="alert">{problem}</p>}<button disabled={working||!name.trim()}>{working?'Criando…':'Criar e selecionar'}</button>
 </form></Modal>}
 {dialog==='note'&&note&&<Modal title="Minha nota" description="A nota acompanha este grifo nos cadernos. Apague o texto e salve para removê-la." onClose={dismiss}>
 <form className="sb-form" onSubmit={e=>{e.preventDefault();void saveNote()}}>
 <blockquote>{note.quote}</blockquote>
 <label>Nota após o grifo<textarea data-dialog-focus rows={6} maxLength={2500} value={draft} onChange={e=>write(e.target.value)}/></label>
 {problem&&<p role="alert">{problem}</p>}
 <button disabled={draft.trim()===(note.comment||'')}>{draft.trim()?'Salvar nota':'Remover nota'}</button>
 </form></Modal>}
 {book&&!reviewing&&<small>Novos grifos serão salvos neste caderno.</small>}
 <div className="sb-modes">{['Grifos','Resumo','Revisão'].map(m=><button key={m} aria-pressed={m===mode}
 disabled={locked||(m==='Revisão'&&(!ready||!rows.length||rows.some(r=>a.operations[r.id])))}
 onClick={()=>{if(m==='Revisão'&&!reviewing)start(rows.map(r=>r.id));setMode(m)}}>{m}</button>)}</div>
 {!reviewing&&<div className="sb-search">
  <label><Search size={16}/><input type="search" aria-label="Buscar nos grifos" placeholder="Buscar grifos" value={q} onChange={e=>search(e.target.value)}/></label>
  <button title="Mostrar apenas a página atual" aria-pressed={follow} onClick={()=>sync(!follow)}><Link2 size={16}/>{follow?'P. '+page:'Seguir'}</button>
  {mode==='Resumo'&&<button title="Aparência do resumo" aria-label="Aparência do resumo" onClick={()=>show('appearance')}><Type size={17}/></button>}
  {mode==='Resumo'&&<button aria-pressed={prefs.justify} title="Justificar texto" aria-label="Justificar texto" onClick={()=>appearance({...prefs,justify:!prefs.justify})}><AlignJustify size={17}/></button>}
 </div>}
 {syncFailed&&<small role="status">Aparência salva apenas neste dispositivo.</small>}
 {failed&&<p role="alert">Falha ao consultar cadernos. <button onClick={()=>reload(x=>x+1)}>Tentar de novo</button></p>}
 {chosen?.kind==='highlight'&&<div className="sb-colors">
 {[...new Set([...colors,...DEFAULT_PDF_FAVORITES,chosen.color])].map(c=><button disabled={!!a.operations[chosen.id]} aria-label={pdfColorStyle(c).label} key={c} aria-pressed={chosen.color===c} onClick={()=>paint(c)}><span style={{background:pdfColorStyle(c).fill}}/></button>)}
 <input type="color" aria-label="Cor personalizada" defaultValue={pdfColorStyle(chosen.color).fill} key={chosen.id}/>
 <button onClick={e=>{const c=e.currentTarget.parentElement?.querySelector('input')?.value;if(c)paint(c as PdfColor)}}>Aplicar</button>
 <button aria-label="Fechar cores" onClick={()=>pick('')}><X size={16}/></button></div>}
 <div ref={body} className="sb-body">
 {!reviewing&&outside?.kind==='highlight'&&<article className="sb-row" data-active="true"><button className="sb-mark" onClick={()=>open(outside.id)} style={{borderInlineStartColor:pdfColorStyle(outside.color).fill}}><small>Página {outside.page} · Fora deste caderno</small>{outside.quote}</button><button onClick={()=>activate('')} aria-label="Fechar trecho"><X size={16}/></button></article>}
 {reviewing?<NotebookReview compact query={'reader:'+pdf.id+':'+book} selected={session} hard={false} lockReview={lock}
 patches={Object.fromEntries(ordered.map(r=>[r.id,r]))} exit={()=>setMode('Grifos')} open={r=>open(r.id)}
 act={(_,r)=>card(r.id)} palette={r=>pick(r.id)}/>:
 !ready?(a.loadError?<p role="alert">{a.loadError}</p>:!failed?<Loading label="Carregando grifos"/>:null):
 !rows.length?<p>{q?'Nenhum trecho encontrado.':follow?'Nenhum grifo nesta página.':book?'Grife um trecho do PDF para começar este caderno.':'Os grifos deste PDF aparecerão aqui.'}</p>:
 mode==='Resumo'?<article className="sb-summary" data-paper={prefs.theme} style={{maxWidth:prefs.width,marginInline:'auto'}}>
 <h2>{pdf.title}</h2>
 <BookWindow items={shown} active={p=>p.sources.some(r=>r.id===active)} estimate={245} render={(p,i)=>{
  const first=p.sources[0],prev=shown[i-1]?.sources[0];
  return <div data-active={p.sources.some(r=>r.id===active)} key={first.id}>
  {first.section&&first.section!==prev?.section&&<h3>{first.section}</h3>}
  <p lang="pt-BR" style={{fontFamily:prefs.font,fontSize:prefs.size,lineHeight:prefs.line,textAlign:prefs.justify?'justify':'left'}}>
   {p.parts.map((part,j)=>{
    const row=byId.get(p.sources[j].id)!,key=cue(part.text).key||part.text.split(' ').slice(0,4).join(' '),at=part.text.indexOf(key);
    return <span key={j}>{j?' ':''}<em>{part.connector}</em>{prefs.colors&&at>=0?<>{part.text.slice(0,at)}<mark style={{color:'inherit',background:'color-mix(in srgb,'+pdfColorStyle(row.color).fill+' 30%, transparent)'}}>{key}</mark>{part.text.slice(at+key.length)}</>:part.text}</span>
   })}
  </p>
  <details><summary>Originais · {p.sources.length}</summary>{p.sources.map(r=><button key={r.id} onClick={()=>open(r.id)}>{r.quote} · p. {r.page}</button>)}</details>
  {p.sources.map(r=>byId.get(r.id)!).filter(r=>r.comment).map(r=><button key={r.id} className="sb-comment" onClick={()=>annotate(r)}>Minha nota · {r.comment}</button>)}
  </div>
 }}/>
 {prefs.margin&&shown.some(p=>cue(passageText(p)).key)&&<aside><h3>Para lembrar</h3>{shown.filter(p=>cue(passageText(p)).key).slice(0,6).map(p=><button key={p.sources[0].id} onClick={()=>open(p.sources[0].id)}>{cue(passageText(p)).key} · p. {p.sources[0].page}</button>)}</aside>}
 <h3>Fontes</h3>{[...new Map(shown.flatMap(p=>p.sources.map(r=>[r.page,r] as const))).values()].map(r=><button key={r.id} onClick={()=>{activate(r.id);open(r.id)}}>P. {r.page}</button>)}
 {paged&&pages>1&&<div className="sb-pages"><button disabled={!here} onClick={()=>goSheet(here-1)}>Anterior</button><span>{here+1} / {pages}</span><button disabled={here+1===pages} onClick={()=>goSheet(here+1)}>Próxima</button></div>}
 </article>:
 <BookWindow items={visible} active={r=>r.id===active} render={r=><article className="sb-row" data-active={r.id===active} data-current={r.page===page} key={r.id}>
 <button className="sb-mark" onClick={()=>{activate(r.id);open(r.id)}} style={{borderInlineStartColor:pdfColorStyle(r.color).fill}}>
 <small>Página {r.page}{r.section?' · '+r.section:''}{a.operations[r.id]?a.operations[r.id].error?' · Não salvo':' · Salvando…':''}</small>{r.quote}</button>
 <div className="sb-item-actions"><button disabled={!!a.operations[r.id]} aria-label={r.comment?'Editar nota':'Adicionar nota'} title="Minha nota" onClick={()=>annotate(r)}><NotebookPen size={17}/></button>
 <button title="Alterar cor" aria-label={'Alterar cor do grifo da página '+r.page} disabled={!!a.operations[r.id]} aria-pressed={palette===r.id} onClick={()=>pick(palette===r.id?'':r.id)}><Palette size={17}/></button></div>
 {r.comment&&<button className="sb-comment" disabled={!!a.operations[r.id]} onClick={()=>annotate(r)}>Minha nota · {r.comment}</button>}
 </article>}/>}
 {!paged&&!reviewing&&ready&&rows.length>limit&&<div ref={edge} className="sb-edge">{typeof IntersectionObserver==='undefined'?<button onClick={()=>more(limit+40)}>Mostrar mais</button>:<small>Carregando grifos…</small>}</div>}
 </div></section>
}

function OtherMarks({pdf,book,select}:{pdf:PdfDocument;book:string;select:(row:Highlight)=>void}){
 const [term,search]=useState(''),[offset,move]=useState(0);
 const [data,show]=useState<{rows:Highlight[];more:boolean}>(),[failed,fail]=useState(false);
 useEffect(()=>{
  const ctl=new AbortController();
  show(undefined);fail(false);
  const timer=setTimeout(()=>{
   const p=new URLSearchParams({subject:pdf.subject_id||'',book,exclude:pdf.id,q:term,offset:String(offset)});
   read<{rows:Highlight[];more:boolean}>('?'+p,ctl.signal).then(d=>{if(!ctl.signal.aborted)show(d)}).catch(()=>{if(!ctl.signal.aborted)fail(true)});
  },180);
  return()=>{clearTimeout(timer);ctl.abort()};
 },[pdf.id,pdf.subject_id,book,term,offset]);
 return <div className="sb-actions">
  <input type="search" maxLength={200} placeholder="Trecho, PDF, nota ou seção" aria-label="Buscar grifos de outros PDFs" value={term} onChange={e=>{search(e.target.value);move(0)}}/>
  {failed?<p role="alert">Não foi possível consultar os grifos.</p>:!data?<p role="status">Buscando…</p>:!data.rows.length?<p>Nenhum outro grifo encontrado.</p>:data.rows.map(r=>
   <article key={r.id} style={{borderInlineStart:'3px solid '+pdfColorStyle(r.color).fill,paddingInlineStart:12,overflowWrap:'anywhere'}}>
    <strong>{r.title} · p. {r.page}</strong><p>{r.quote}</p>{r.comment&&<p>{r.comment}</p>}
    <button onClick={()=>select(r)}>Abrir no trecho ↗</button>
   </article>)}
  {offset>0&&<button onClick={()=>move(offset-30)}>Anteriores</button>}
  {data?.more&&<button onClick={()=>move(offset+30)}>Próximos</button>}
 </div>
}
