'use client';
import {recoverRound,readRound,saveRound,reviewProgress,type Round} from '@/lib/resume-cards';
import {CardCoach,DraftCheck,useRecurring} from './card-coach';
import {identical,type Draft} from '@/lib/card-quality';
import {prioritize,priorityFor} from '@/lib/review-priority';
import {Reason,useReviewTime,Setup,MemoryInfo,History,Report,usePracticeTime,duration} from './practice-tools';
import {defaults,promptFor,type Options} from '@/lib/practice';
import {preview,type Grade} from '@/lib/fsrs';
import {Pause,Bookmark,Upload} from './study-icons';
import {grades,nextFlashcardReview} from '@/lib/flashcard-schedule';
import {useFavorites} from './favorites';
import {useMemo,useEffect,useRef,useState} from 'react';
import {Layers,Pencil,Trash2,BookOpen,Play,CheckCircle2,RotateCcw,ArrowRight,Download,ArrowLeftRight} from './study-icons';
import {recordRetention,retentionAttempts,retentionSummary} from '@/lib/flashcard-retention';
import {ImportFlashcards} from './import-flashcards';
import {LibraryMenu} from './library-menu';
import {useApp} from './context';
import {Button,Field,Modal,Empty,Tag} from './primitives';

import {annotationText,selectFlashcards} from '@/lib/flashcards';
import type {Flashcard} from '@/lib/types';
import type {PdfDocument} from '@/lib/pdf-types';
import type {PdfAnnotation} from '@/lib/pdf-annotations';
import './flashcards.css';
export type CardSource={pdf:Pick<PdfDocument,"id"|"title">;annotation:PdfAnnotation|import('@/lib/pdf-annotations').AnnotationInput;ensureSaved?:()=>Promise<PdfAnnotation|undefined>};

function Source({card,onOpen,hideReader=false}:{card:Flashcard;onOpen?:()=>void;hideReader?:boolean}){const {navigate}=useApp();if(card.source_kind==='import')return <p className="flashcard-source">Cartão importado · sem vínculo com PDF</p>;return <div className="flashcard-source"><span>{card.source_title} · página {card.source_page}</span>{card.pdf_id?<>{!hideReader&&<button className="text-action" onClick={()=>{onOpen?.();navigate('pdf',{id:card.pdf_id!,page:card.source_page,mark:card.annotation_id??undefined});}}><BookOpen size={14}/>Ver página no leitor</button>}<a href={`/api/pdfs/${card.pdf_id}/content#page=${card.source_page}`} target="_blank" rel="noreferrer"><BookOpen size={14}/>Abrir PDF original<span className="sr-only"> em outra aba</span></a></>:<span>PDF original removido · conteúdo do cartão preservado</span>}{card.source_text&&<details><summary>Trecho usado na criação</summary><blockquote>{card.source_text}</blockquote></details>}</div>}

export function FlashcardEditor({source,record,onClose,tutor}:{tutor?:Draft&{pdf:string;page:number;excerpt:string;title:string};source?:CardSource;record?:Flashcard;onClose:()=>void}){
 const {state,mutate,busy:appBusy}=useApp(),[saving,setSaving]=useState(false),busy=appBusy||saving,[id]=useState(()=>record?.id??crypto.randomUUID()),[front,setFront]=useState(record?.front??tutor?.front??''),[back,setBack]=useState(record?.back??tutor?.back??(source?annotationText(source.annotation):'')),[error,setError]=useState('');
 const [suggested,selectIdea]=useState<Draft>();
 const [second,split]=useState<Draft|null>(null);
 const material=(source?annotationText(source.annotation):record?.source_text||tutor?.excerpt||'').trim();
 const excerpt=(material||(record?.source_kind==='import'?record.back:'')).slice(0,2500);
 const same=second&&front.trim()===second.front.trim()&&back.trim()===second.back.trim();
 const [accepted,accept]=useState('');
 const key=JSON.stringify([front,back,second]);
 const tooLong=front.trim().length>1000||back.trim().length>6000;
 const current=record?state.flashcards.find(c=>c.id===record.id):undefined,stale=!!record&&current?.revision!==record.revision;
 return <Modal tone="practice" wide title={record?'Editar flashcard':tutor?'Criar flashcard do Tutor':'Criar flashcard da marcação'} description={tutor?tutor.title+' · página '+tutor.page:record?.source_kind==='import'?'Cartão importado':record?`${record.source_title} · página ${record.source_page}`:source?`${source.pdf.title} · página ${source.annotation.page}`:undefined} onClose={()=>{if(!busy)onClose();}}>
 <form onSubmit={async event=>{event.preventDefault();if(tooLong||busy||stale||same||!front.trim()||!back.trim()||(second&&(!second.front.trim()||!second.back.trim())))return;
 if(accepted!==key&&[{front,back},...(second?[second]:[])].some(q=>identical(state.flashcards,q,record?.id))){
  accept(key);setError('Já existe um cartão igual. Confira o conteúdo e clique novamente em salvar se quiser manter a cópia.');return;
 }
 setSaving(true);setError('');
 try{
  const annotation=source?.ensureSaved?await source.ensureSaved():source?.annotation;
  if(!record&&!tutor&&(!annotation||!('revision' in annotation))){setError('Não foi possível salvar o grifo. Tente novamente.');return}
  const data=record?{front,back,revision:record.revision,second:second??undefined}:tutor?{front,back,pdf_id:tutor.pdf,page:tutor.page,excerpt:tutor.excerpt}:{front,back,pdf_id:source!.pdf.id,annotation_id:annotation!.id,source_revision:(annotation as PdfAnnotation).revision};
 if(await mutate({action:record?'editFlashcard':tutor?'tutorCard':'createFlashcard',id,data},second?'Cartão dividido.':record?'Flashcard atualizado.':'Flashcard salvo. Você pode revisá-lo na área Flashcards.'))onClose();else setError('Não foi possível salvar. Seu texto foi mantido para tentar novamente. Se a marcação mudou, feche esta janela, atualize as anotações e confira o trecho.');}finally{setSaving(false)}}}>
 {stale&&<p className="form-warning" role="alert">O cartão foi alterado ou excluído em outra aba. Copie suas alterações e reabra a versão atual antes de salvar.</p>}
 {source?.ensureSaved&&<p className="form-note">Salvar o cartão também salva o grifo no PDF.</p>}
 {source&&<p className="form-note">{source.annotation.kind==='ink'?'Este traço não contém texto extraível. Digite a pergunta e a resposta com base no trecho sublinhado.':'Edite os dois lados ou inverta a pergunta e a resposta.'}</p>}
 {material&&<details className="ep-coach"><summary>Conferir trecho de origem</summary><blockquote>{material}</blockquote></details>}
 {excerpt.length>=25&&<CardCoach excerpt={excerpt} original={record} busy={busy} apply={idea=>{selectIdea(idea);setFront(idea.front);setBack(idea.back);setError('')}}/>}
 <div className="flashcard-compose"><div className="flashcard-compose-question"><Field label="Frente · pergunta" hint="Faça uma pergunta que possa ser respondida sem consultar o PDF."><textarea data-dialog-focus required rows={3} maxLength={1000} value={front} onChange={e=>setFront(e.target.value)} placeholder="Ex.: Quais são os requisitos deste instituto?" disabled={busy}/></Field>
 </div><div className="flashcard-swap"><Button type="button" variant="outline" disabled={busy} onClick={()=>{setFront(back);setBack(front)}}><ArrowLeftRight size={18}/>Inverter pergunta e resposta</Button></div><div className="flashcard-compose-answer"><Field label="Verso · resposta"><textarea required rows={7} maxLength={6000} value={back} onChange={e=>setBack(e.target.value)} placeholder="Escreva a resposta que deseja memorizar." disabled={busy}/></Field>
 </div></div>
 {suggested&&'evidence' in suggested&&(suggested.front!==front||suggested.back!==back)&&<small>Rascunho alterado. A análise da IA vale apenas para a sugestão original.</small>}
 <DraftCheck front={front} back={back} source={material} id={record?.id}/>
 {record&&<div className="ep-split">
 <Button type="button" disabled={busy} variant="outline" onClick={()=>split(second?null:{front:'',back:''})}>{second?'Cancelar divisão':'Dividir cartão'}</Button>
 {second&&<><p>Separe as ideias nos dois cartões. O primeiro mantém o histórico; o segundo começa sem revisões.</p>
 <Field label="Segunda pergunta"><textarea required maxLength={1000} disabled={busy} value={second.front} onChange={e=>split({...second,front:e.target.value})}/></Field>
 <Field label="Segunda resposta"><textarea required maxLength={6000} disabled={busy} value={second.back} onChange={e=>split({...second,back:e.target.value})}/></Field>
 <DraftCheck {...second} source={material} id={record.id}/>
 {same&&<p role="alert">Diferencie os dois cartões antes de salvar.</p>}</>}</div>}
 {tooLong&&<p className="form-warning" role="alert">O texto foi preservado. Reduza a pergunta para até 1.000 caracteres e a resposta para até 6.000 antes de salvar.</p>}
 <p className="form-note">{record?.source_kind==='import'?'Este cartão foi importado e não está vinculado a um PDF.':'O cartão guarda a referência do PDF e da página. Alterações futuras na marcação não modificam o cartão.'}</p>
 {error&&<p className="form-warning" role="alert">{error}</p>}
 <div className="form-footer"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button><Button type="submit" disabled={busy||stale||tooLong||!!same||!!second&&(!second.front.trim()||!second.back.trim())||!front.trim()||!back.trim()}><Layers size={16}/>{busy?'Salvando…':second?'Salvar dois cartões':'Salvar flashcard'}</Button></div>
 </form></Modal>;
}

function RetentionSummary({refreshKey}:{refreshKey:unknown}){
 const {userId}=useApp();
 const [rows,setRows]=useState<ReturnType<typeof retentionSummary>>([]);
 useEffect(()=>{setRows(retentionSummary(retentionAttempts(userId)));},[userId,refreshKey]);
 return <details className="fc-origin"><summary>Minha retenção</summary><p className="form-note">Tentativas registradas neste navegador, por tempo desde a revisão anterior. Os resultados são autoavaliados.</p><ul>{rows.map(row=><li key={row.label}><strong>{row.label}:</strong> {row.unaided.total?row.unaided.recalled+'/'+row.unaided.total+' sem pista':'sem tentativas sem pista'} · {row.aided.total?row.aided.recalled+'/'+row.aided.total+' com pista':'sem tentativas com pista'}</li>)}</ul></details>;
}

function LearningMap({onReview}:{onReview:(ids:string[])=>void}){
 const {state,busy}=useApp();
 const now=useReviewTime();
 const rows=useMemo(()=>{
 const groups=new Map<string|null,Flashcard[]>();
 for(const card of state.flashcards){const group=groups.get(card.subject_id);if(group)group.push(card);else groups.set(card.subject_id,[card]);}
 return [...groups].map(([id,cards])=>{
  const due=prioritize(cards,c=>c.memory,state.learning?.retention??90,now,false);
  const urgency=due.length?priorityFor(due[0].memory,state.learning?.retention??90,now).score:-1;
  return {urgency,id,name:state.subjects.find(subject=>subject.id===id)?.name??'Sem disciplina',total:cards.length,due,reviewed:cards.filter(c=>c.last_result!==null).length,forgot:cards.filter(c=>c.last_result==='forgot').length};
 }).sort((a,b)=>b.urgency-a.urgency||b.due.length-a.due.length||b.forgot-a.forgot||a.name.localeCompare(b.name,'pt-BR'));
 },[state,now]);
 if(!rows.length)return null;
 return <details className="fc-origin fc-map"><summary>Mapa de aprendizagem · todas as disciplinas</summary><p className="form-note">Retrato dos seus flashcards por disciplina. “Não lembrei” considera o último resultado de cada cartão.</p><ul>{rows.map(row=><li key={row.id??'unassigned'}><div><strong>{row.name}</strong><p>{row.reviewed} de {row.total} revisados · {row.forgot} não lembrei · {row.due.length} para revisar</p></div>{row.due.length>0&&<Button variant="outline" disabled={busy} aria-label={'Revisar cartões de '+row.name} onClick={()=>onReview(row.due.slice(0,5).map(card=>card.id))}>Revisar {Math.min(5,row.due.length)}</Button>}</li>)}</ul></details>;
}

export function Flashcards(_props:{hasPeriodFilter?:boolean}={}){
 const {state,filter,setFilter,navigate,busy}=useApp(),[query,setQuery]=useState(''),[pdf,setPdf]=useState(''),[status,setStatus]=useState('all'),[limit,setLimit]=useState(30),[editing,setEditing]=useState<Flashcard|null>(null),[deleting,setDeleting]=useState<Flashcard|null>(null),[reviewing,setReviewing]=useState<string[]|null>(null),[guided,setGuided]=useState<string[]|null>(null);
 const recurring=useRecurring();
 const base=useMemo(()=>selectFlashcards(state,filter),[state,filter]);
 const sources=useMemo(()=>[...new Map(base.map(c=>[c.origin_pdf_id,c.source_title])).entries()],[base]);
 const subjectName=state.subjects.find(s=>s.id===filter.subjectId)?.name;
 function discipline(value:string){
  setFilter({...filter,subjectId:value||undefined});setPdf('');setLimit(30);
 }
 const [importOpen,setImportOpen]=useState(false);
 const term=query.trim().toLocaleLowerCase('pt-BR');
 const matching=useMemo(()=>base.filter(c=>(!pdf||c.origin_pdf_id===pdf)&&(!term||c.front.toLocaleLowerCase('pt-BR').includes(term)||c.back.toLocaleLowerCase('pt-BR').includes(term))),[base,pdf,term]);
 const now=useReviewTime();
 const [boost,begin]=useState<string[]|null>(null);
 const target=state.learning?.retention??90;
 const due=useMemo(()=>prioritize(matching,c=>c.memory,target,now,false),[matching,target,now]);
 const {ids:favoriteList}=useFavorites('card');
 const favorites=useMemo(()=>new Set(favoriteList),[favoriteList]);
 const saved=useMemo(()=>matching.filter(c=>favorites.has(c.id)),[matching,favorites]);
 const fresh=useMemo(()=>matching.filter(c=>!c.review_count),[matching]);
 const forgot=useMemo(()=>matching.filter(c=>c.last_result==='forgot'),[matching]);
 const queues=[{id:'saved',label:'Favoritos',rows:saved},{id:'due',label:'Para revisar',rows:due},{id:'all',label:'Todos',rows:matching},{id:'new',label:'Novos',rows:fresh},{id:'forgot',label:'Não lembrei',rows:forgot}];
 const queue=(queues.find(q=>q.id===status)??queues[0]).rows;
 const cards=useMemo(()=>status==='due'?queue:[...queue].sort((a,b)=>a.review_count-b.review_count||a.created_at.localeCompare(b.created_at)),[status,queue]);
 const recommended=useMemo(()=>{
  if(status==='all'||status==='due')return due;
  const eligible=new Set(cards.map(c=>c.id));
  return due.filter(c=>eligible.has(c.id));
 },[status,cards,due]);
 const first=recommended[0];
 const narrowed=Boolean(query||pdf||filter.subjectId||status!=='all');
 function clearSelection(){setQuery('');discipline('');setStatus('all')}
 const params=new URLSearchParams({type:'flashcards',format:'csv'});for(const [key,value] of Object.entries(filter))if(value)params.set(key,value);
 return <div className="flashcards-page"><div className="paper-heading"><h1>Flashcards</h1><div className="button-row"><Button data-function="content" variant="outline" onClick={()=>navigate('pdf')}><BookOpen size={16}/>Criar no leitor</Button><Button variant="outline" onClick={()=>setImportOpen(true)}><Upload/>Importar flashcards</Button></div></div>
 <section aria-label="Biblioteca de cartões" className="flashcards-panel"><div className="flashcards-body">
 {filter.subjectId&&<Button variant="outline" aria-label="Remover filtro de disciplina" onClick={()=>discipline('')}>Disciplina: {subjectName||'Indisponível'} ×</Button>}
 <ResumeRounds key={String(!!boost)+String(!!reviewing)+String(!!guided)} fallback={first?(
 <div className="ep-next">
  <div><strong>{state.subjects.find(s=>s.id===first.subject_id)?.name||first.source_title}</strong>
   <small>{priorityFor(first.memory,target,now).reason} · {recommended.length} {recommended.length===1?'pendente':'pendentes'}</small></div>
  <button disabled={busy} onClick={()=>begin(recommended.slice(0,5).map(c=>c.id))}><Play size={16}/>Revisar agora · {Math.min(5,recommended.length)}</button>
 </div>):cards.length?<div className="ep-next"><strong>{cards.length} {cards.length===1?'cartão disponível':'cartões disponíveis'}</strong><button disabled={busy} onClick={()=>setReviewing(cards.map(c=>c.id))}><Play size={16}/>Revisar seleção</button></div>:null}/>
 <div className="fc-queue-bar"><div className="fc-queues" role="group" aria-label="Selecionar cartões para revisar">{queues.map(q=><button key={q.id} aria-pressed={status===q.id} onClick={()=>{setStatus(q.id);setLimit(30);}}>{q.label} <span>{q.rows.length}</span></button>)}</div></div>
 <div className="paper-options">
 <details className="paper-filters"><summary>Busca e filtros{query||pdf||filter.subjectId?' · ativos':''}</summary><div className="flashcards-filters"><label>Buscar<input type="search" value={query} placeholder="Pergunta ou resposta" onChange={e=>{setQuery(e.target.value);setLimit(30);}}/></label><label>Disciplina<select value={filter.subjectId??''} onChange={e=>discipline(e.target.value)}><option value="">Todas as disciplinas</option>{state.subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label>Material<select value={pdf} onChange={e=>{setPdf(e.target.value);setLimit(30);}}><option value="">Todos os materiais</option>{sources.map(([id,title])=><option value={id} key={id}>{title}</option>)}</select></label></div>{(query||pdf||filter.subjectId)&&<button className="text-action" onClick={()=>{setQuery('');discipline('')}}>Limpar filtros</button>}</details>
 <details className="fc-advanced"><summary>Planejamento e desempenho</summary>
 <Button variant="outline" disabled={!cards.length||busy} onClick={()=>setReviewing(cards.map(c=>c.id))}>Planejar revisão ({cards.length})</Button>
 <LearningMap onReview={setReviewing}/>
 <History/>
 <RetentionSummary refreshKey={state.flashcards}/>
 </details></div>
 {cards.length?<div className="flashcards-grid">{cards.slice(0,limit).map(card=>{const next=nextFlashcardReview(card);return <article className="flashcard-tile" key={card.id}><div className="flashcard-tile-top"><Tag tone={card.review_count?'neutral':'blue'}>{card.review_count?`${card.review_count} ${card.review_count===1?'revisão':'revisões'}`:'Novo'}</Tag>{next!==null&&<span>{next<=now?'Pendente':'Revisão em '+new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Fortaleza'}).format(next)}</span>}<span>{state.subjects.find(s=>s.id===card.subject_id)?.name??'Sem disciplina'}</span></div><span className="flashcard-side-label">Pergunta</span><h3>{card.front}</h3><MemoryInfo m={card.memory}/>{recurring[card.id]&&<details className="ep-coach"><summary>{recurring[card.id]} erros nas últimas 5 tentativas</summary>
 <p>O enunciado pode estar dificultando a revisão.</p>
 <Button type="button" variant="outline" disabled={busy} onClick={()=>setEditing(card)}>Simplificar ou dividir</Button>
 <details><summary>Reestudar {card.source_kind==='import'?'resposta':'trecho'}</summary><p>{card.source_text||card.back}</p><Source card={card}/></details></details>}<details className="flashcard-answer"><summary>Ver resposta</summary><p>{card.back}</p></details><details className="fc-origin"><summary>{card.source_kind==='import'?'Cartão importado':'Origem · página '+card.source_page}</summary><Source card={card}/></details><div className="flashcard-actions"><Button variant="outline" size="sm" disabled={busy} onClick={()=>setReviewing([card.id])}><Play size={15}/>Revisar</Button><LibraryMenu label="Mais opções do flashcard"><button disabled={busy} onClick={()=>setGuided([card.id])}><BookOpen size={16}/>Praticar por escrito</button><button disabled={busy} onClick={()=>setEditing(card)}><Pencil size={16}/>Editar cartão</button><button className="danger" disabled={busy} onClick={()=>setDeleting(card)}><Trash2 size={16}/>Excluir cartão</button></LibraryMenu></div></article>;})}</div>:<Empty icon={Layers}
 title={narrowed?'Nenhum cartão nesta seleção':'Você ainda não tem flashcards'}
 description={narrowed?'Tente outra busca ou limpe os filtros para ver todos os cartões.':'Crie um cartão a partir de um grifo ou importe uma coleção.'}
 action={narrowed?<Button variant="outline" onClick={clearSelection}>Limpar filtros</Button>:<Button data-function="content" variant="outline" onClick={()=>navigate('pdf')}>Abrir leitor de PDF<ArrowRight size={16}/></Button>}/> }
 {cards.length>limit&&<Button variant="outline" onClick={()=>setLimit(n=>n+30)}>Mostrar mais cartões</Button>}
 <div className="flashcards-export"><a className="text-action" href={'/api/export?'+params}><Download size={15}/>Exportar cartões em CSV</a><p>A busca e a fila selecionada não limitam a exportação.</p></div>
 </div></section>
 {importOpen&&<ImportFlashcards onClose={()=>setImportOpen(false)}/>}
 {editing&&<FlashcardEditor record={editing} onClose={()=>setEditing(null)}/>}
 {deleting&&<DeleteFlashcard record={deleting} onClose={()=>setDeleting(null)}/>}
 {guided&&<ReviewFlashcards guided ids={guided} onClose={()=>setGuided(null)}/>}
 {boost&&<ReviewFlashcards quick ids={boost} onClose={()=>begin(null)}/>}
 {reviewing&&<ReviewFlashcards ids={reviewing} onClose={()=>setReviewing(null)}/>}
 </div>;
}

function DeleteFlashcard({record,onClose}:{record:Flashcard;onClose:()=>void}){const {state,mutate,busy}=useApp(),[error,setError]=useState(''),current=state.flashcards.find(c=>c.id===record.id),stale=current?.revision!==record.revision;return <Modal title="Excluir flashcard" onClose={()=>{if(!busy)onClose();}}><p className="confirm-copy">Excluir o cartão <strong>{record.front}</strong>? {record.source_kind!=='import'&&'A marcação no PDF será preservada.'}</p>{stale&&<p className="form-warning">O cartão mudou. Feche e confira a versão atual antes de excluir.</p>}{error&&<p className="form-warning" role="alert">{error}</p>}<div className="form-footer"><Button variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button><Button variant="destructive" disabled={busy||stale} onClick={async()=>{if(await mutate({action:'deleteFlashcard',id:record.id,data:{revision:record.revision}},'Flashcard excluído.'))onClose();else setError('Não foi possível excluir. Tente novamente.');}}>Excluir cartão</Button></div></Modal>}


export function ResumeRounds({onlyQuick=false,fallback}:{onlyQuick?:boolean;fallback?:React.ReactNode}){
 const {state,userId,busy}=useApp();
 const [active,setActive]=useState<{quick:boolean;round:Round}|null>(null);
 const rounds=useMemo(()=>{
  if(active)return [];
  try{
   const available=new Set(state.flashcards.map(c=>c.id));
   return (onlyQuick?[[true,false]]:[[true,false],[false,false],[false,true]]).flatMap(([quick,guided])=>{
    const round=recoverRound(readRound(localStorage,userId,quick,guided),available);
    return round?[{quick,round}]:[];
   });
  }catch{return []}
 },[active,onlyQuick,state.flashcards,userId]);
 if(active)return <ReviewFlashcards quick={active.quick} guided={active.round.guided} initial={active.round} ids={active.round.list} onClose={()=>setActive(null)}/>;
 if(!rounds.length)return fallback??null;
 if(!onlyQuick){
  const [first,...others]=rounds;
  const label=(r:typeof first)=>r.quick?'Revisão rápida':r.round.guided?'Prática escrita':'Revisão';
  const pending=(r:typeof first)=>r.round.list.length-Object.keys(r.round.answers??{}).length;
  return <>
   <div className="ep-next"><div><strong>{label(first)}</strong><small>{pending(first)} {pending(first)===1?'cartão restante':'cartões restantes'}</small></div>
    <button disabled={busy} onClick={()=>setActive(first)}><Play size={16}/>Continuar sessão</button>
   </div>
   {(others.length>0||fallback)&&<details className="fc-others"><summary>Outras opções de revisão</summary>{fallback}{others.map(r=><Button key={label(r)} disabled={busy} variant="outline" onClick={()=>setActive(r)}>{label(r)} · {pending(r)}</Button>)}</details>}
  </>;
 }
 return <>{rounds.map(r=><Button key={String(r.quick)+String(r.round.guided)} disabled={busy} variant="outline" onClick={()=>setActive(r)}>
  <Play size={16}/>{r.quick?'Retomar revisão rápida':r.round.guided?'Retomar prática escrita':'Retomar revisão'} · {r.round.list.length-Object.keys(r.round.answers??{}).length}
 </Button>)}</>;
}
export function ReviewFlashcards({ids,onClose,guided=false,quick=false,initial}:{quick?:boolean;ids:string[];onClose:()=>void;guided?:boolean;initial?:Round}){
 const {state,busy,userId}=useApp();
 const [pool]=useState(()=>ids.map(id=>({key:'c:'+id,id})));

 const [saved]=useState<Round|null>(()=>{
  try{
   const last=recoverRound(readRound(localStorage,userId,quick,guided),new Set(state.flashcards.map(c=>c.id)));
   return last?.guided===guided?last:null;
  }catch{return null}
 });
 const [round,run]=useState<Round|null>(()=>initial??(quick||ids.length===1?{list:ids,opt:{...defaults,strategy:quick?'smart':'original',retention:state.learning?.retention??90},seed:quick?Math.floor(Math.random()*1000000)+1:0,guided}:null));
 const [study,read]=useState(false);
 function start(list:string[],opt:Options,reading=false){
  read(reading);run({list,opt,seed:Math.floor(Math.random()*1000000)+1,guided});
 }
 return <Modal tone="practice" title={guided?'Prática por escrito':'Revisar flashcards'} onClose={()=>{if(!busy)onClose()}}>
  {round?<CardRound key={round.seed} round={round} study={study} start={start} quick={quick} onClose={onClose}/>:
   <Setup items={pool} exit={onClose} start={(list,opt)=>start(list.map(i=>i.id),opt)} resume={saved?()=>run(saved):undefined}/>}
 </Modal>
}
function CardRound({round,study,start,quick,onClose}:{round:Round;study:boolean;start:(list:string[],opt:Options,read?:boolean)=>void;quick:boolean;onClose:()=>void}){
 const {state,busy,userId}=useApp();
 const {list,opt,seed,guided}=round;
 const [index,go]=useState(round.index??0),[paused,pause]=useState(false);
 const [answers,rate]=useState<Record<string,Grade>>(round.answers??{});
 const [end,finish]=useState(false);
 const done=index>=list.length||end;
 const clock=usePracticeTime(!done&&!paused&&!busy,round.seconds??0);
 const expired=opt.minutes>0&&clock.seconds>=opt.minutes*60;
 useEffect(()=>{if(expired&&!busy)finish(true)},[expired,busy]);
 const card=useMemo(()=>state.flashcards.find(c=>c.id===list[index]),[state.flashcards,list,index]);
 const {remaining,count}=useMemo(()=>reviewProgress(list,answers),[list,answers]);
 const question=useMemo(()=>card&&!study?promptFor(opt.format,index,card.source_text,card,seed):null,[card,study,opt.format,index,seed]);
 const checkpoint=Math.floor(clock.seconds/15),seconds=useRef(clock.seconds);seconds.current=clock.seconds;
 useEffect(()=>{
  if(study||!seed)return;
  try{
   if(done){
    saveRound(localStorage,userId,quick,guided,remaining.length?JSON.stringify({...round,list:remaining,index:0,answers:{},seconds:0}):null);
   }
   else {
    function save(){try{saveRound(localStorage,userId,quick,guided,JSON.stringify({...round,index,answers,seconds:seconds.current}))}catch{}}
    save();window.addEventListener('pagehide',save);
    return()=>{window.removeEventListener('pagehide',save);save()};
   }
  }catch{}
 },[index,answers,done,userId,quick,guided,remaining,study,round,paused,checkpoint,seed]);
 const redo=(hard:boolean)=>start(list.filter(id=>answers[id]==='again'||(hard&&answers[id]==='hard')),{...opt,minutes:0},hard);

 if(done)return study?<Button onClick={onClose}>Concluir reestudo</Button>:
  <Report seconds={clock.seconds} total={list.length} answers={answers} expired={expired} exit={onClose} study={()=>redo(true)} repeat={()=>redo(false)}>
   {remaining.length>0&&<button onClick={()=>start(remaining,opt)}>Retomar não avaliados ({remaining.length})</button>}
  </Report>;
 return <>
  <div className="paper-review-head"><span className="round-count">{index+1} / {list.length} · {duration(opt.minutes?Math.max(0,opt.minutes*60-clock.seconds):clock.seconds)}</span>
   <span className="sr-only" role="status">{busy?'Salvando…':'Cartão '+(index+1)+' de '+list.length}</span>
   <div className="fc-completion"><progress className="fc-progress" aria-label={study?'Cartão em leitura':'Cartões avaliados'} value={study?index+1:count} max={list.length}/>
    {!study&&<small>{count} {count===1?'avaliado':'avaliados'}</small>}</div>
   <button aria-label={paused?'Continuar revisão':'Pausar revisão'} disabled={busy} onClick={()=>pause(!paused)}>{paused?<Play size={20}/>:<Pause size={20}/>}</button>
  </div>
  {paused&&<Button onClick={()=>pause(false)}>Retomar revisão</Button>}
  <div hidden={paused}>
  {!card?<><p>Cartão indisponível.</p><Button onClick={()=>go(i=>i+1)}>Avançar</Button></>:
   study?<div className="ep-report"><h3>{card.front}</h3><p>{card.back}</p>{card.source_text&&card.source_text!==card.back&&<blockquote>{card.source_text}</blockquote>}<Source card={card} onOpen={onClose}/><Button onClick={()=>go(i=>i+1)}>Avançar</Button></div>:
   <>{(opt.strategy==='smart'||opt.strategy==='due')&&<Reason memory={card.memory}/>}<ReviewCard key={card.id} card={card} question={question!} guided={guided} onSkip={()=>go(i=>i+1)} onRated={grade=>{rate(old=>({...old,[card.id]:grade}));go(i=>i+1)}}/></>}
  </div>
 </>
}
function ReviewCard({card,question,onRated,onSkip,guided}:{card:Flashcard;question:ReturnType<typeof promptFor>;guided:boolean;onRated:(result:Grade)=>void;onSkip:()=>void}){
 const {state,navigate,mutate,busy,userId,serverOffset}=useApp(),[hint,setHint]=useState(false),[draft,setDraft]=useState(''),[snapshot,setSnapshot]=useState(card),[revealed,setRevealed]=useState(false),[operation,setOperation]=useState(()=>crypto.randomUUID()),[error,setError]=useState(''),stale=snapshot.revision!==card.revision;
 const stars=useFavorites('card');
 const marked=stars.ids.includes(card.id);
 const saving=useRef(false);
 async function rate(grade:typeof grades[number]['id']){
 if(saving.current||busy||stale||!revealed)return;
 saving.current=true;
 try{
 const result=grade==='again'?'forgot':'remembered';setError('');if(await mutate({action:'reviewFlashcard',id:card.id,data:{revision:snapshot.revision,operation_id:operation,result,grade}},'')){recordRetention(userId,snapshot.last_reviewed_at,Date.now()+serverOffset,result,hint);onRated(grade);}else setError('Não foi possível salvar esta revisão. Tente novamente ou carregue a versão atual se o cartão mudou.');
 }catch{setError('Não foi possível confirmar a avaliação. Tente novamente.')}
 finally{saving.current=false}
 }
 const surface=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const element=surface.current;
  const dialog=element?.closest('dialog');
  if(dialog)dialog.scrollTop=0;
  if(dialog?.open&&!guided)element?.focus({preventScroll:true});
 },[guided]);
 const swipe=useRef<{x:number;y:number}|null>(null);
 const category=state.subjects.find(s=>s.id===card.subject_id)?.name;
 return <div className="flashcard-review" onKeyDown={e=>{
  if(e.defaultPrevented||e.nativeEvent.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||
   (e.target as Element).closest('input,textarea,select,summary,a,button,[contenteditable]'))return;
  if(e.code!=='Space'&&!(revealed&&/^[1-4]$/.test(e.key)))return;
  e.preventDefault();
  if(e.repeat||busy||stale||saving.current||!window.getSelection()?.isCollapsed)return;
  if(e.code==='Space')setRevealed(!revealed);
  else void rate(grades[Number(e.key)-1].id);
 }}><div className="paper-question" ref={surface} tabIndex={-1} role="group" aria-labelledby="review-prompt" onTouchStart={e=>{
  const t=e.touches[0];swipe.current=e.touches.length===1&&!(e.target as Element).closest('button,input,textarea,details')?{x:t.clientX,y:t.clientY}:null;
 }} onTouchCancel={()=>{swipe.current=null}} onTouchEnd={e=>{
  const origin=swipe.current;swipe.current=null;if(!origin||busy||stale||saving.current||e.touches.length||window.getSelection()?.isCollapsed===false)return;
  const t=e.changedTouches[0],dx=t.clientX-origin.x;
  if(Math.abs(dx)>90&&Math.abs(t.clientY-origin.y)<35){
   if(!revealed)setRevealed(true);else if(dx<0&&!guided)onSkip();else setRevealed(false);
  }
 }}>
 <button className="paper-bookmark" aria-label="Favorito" aria-pressed={marked} onClick={()=>stars.set(card.id,!marked)}><Bookmark size={22} fill={marked?'currentColor':'none'}/></button>
 <span className="flashcard-side-label">{category||card.source_title||'Flashcards'}</span><h3 id="review-prompt">{question.front}</h3>{stale&&<div className="form-warning" role="alert"><p>Este cartão mudou em outra aba. Confira a versão atual antes de responder.</p><Button variant="outline" onClick={()=>{setSnapshot(card);setDraft('');setRevealed(false);setHint(false);setOperation(crypto.randomUUID());setError('');}}>Carregar versão atual</Button></div>}
 {guided&&<div className="fc-written"><label htmlFor="fc-written-answer">Sua resposta</label><textarea id="fc-written-answer" rows={4} maxLength={6000} value={draft} readOnly={revealed} onChange={e=>setDraft(e.target.value)} placeholder="Explique com suas palavras, sem consultar o material."/></div>}
 {revealed&&<><div className="flashcard-revealed"><p data-short={question.back.length<65}>{question.back}</p></div>
 <details className="fc-origin"><summary>{card.source_kind==='import'?'Cartão importado':'Fonte e trecho original'}</summary>{card.pdf_id&&<button className="text-action" onClick={()=>navigate('pdf',{id:card.pdf_id!,page:card.source_page,mark:card.annotation_id??undefined})}>Ver no PDF · p. {card.source_page} ↗</button>}
 <Source card={card} hideReader/></details></>}
 </div>
 {revealed?<div className="flashcard-rating" role="group" aria-label="Avaliar resposta" aria-busy={busy}>{grades.map((g,i)=><button key={g.id} aria-keyshortcuts={String(i+1)} disabled={busy||stale} onClick={()=>void rate(g.id)}><strong><kbd aria-hidden="true">{i+1}</kbd>{g.label}</strong><span>{preview(card.memory,g.id,card.retention,Date.now()+serverOffset)}</span></button>)}</div>:<><p className="form-note">Tente responder de memória antes de revelar.{!guided&&<span className="fc-key-tip"> Espaço para revelar · 1 a 4 para avaliar.</span>}</p>{snapshot.source_kind!=='import'&&(hint?<p className="form-note">Pista: {snapshot.source_title} · página {snapshot.source_page}</p>:<Button variant="outline" disabled={busy||stale} onClick={()=>setHint(true)}>Ver pista de origem</Button>)}<Button disabled={busy||stale} onClick={()=>{setRevealed(true);surface.current?.focus({preventScroll:true})}}>{guided?(draft.trim()?'Comparar respostas':'Não sei — ver referência'):'Revelar resposta'}</Button></>}
 {error&&<p className="form-warning" role="alert">{error}</p>}<button className="text-action" onClick={onSkip} disabled={busy}>Pular sem registrar<ArrowRight size={15}/></button></div>;
}
