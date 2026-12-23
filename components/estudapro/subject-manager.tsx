'use client';
import {focusEditor} from './interaction';
import {useState} from 'react';
import {BookOpen,Check,Pencil,Plus,Search} from './study-icons';
import type {Subject} from '@/lib/types';
import {useApp} from './context';
import {Button,Field,Modal} from './primitives';

const colors=[
 ['Azul','#2456e8'],['Violeta','#7942ce'],['Verde','#087c71'],
 ['Laranja','#cb5b18'],['Rosa','#be376a'],['Índigo','#6366f1']
];
const normalize=(value:string)=>value.trim().replace(/\s+/g,' ').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();

export function SubjectManager({close,error}:{close:()=>void;error:string}){
 const {state,busy,mutate}=useApp();
 const [query,search]=useState('');
 const [draft,edit]=useState<Subject|null>(null);
 const [failed,fail]=useState(false);
 const [status,notify]=useState('');
 const matches=state.subjects.filter(s=>normalize(s.name).includes(normalize(query)))
   .sort((a,b)=>a.name.localeCompare(b.name,'pt-BR',{numeric:true}));
 const creating=draft&&!state.subjects.some(s=>s.id===draft.id);
 const duplicate=draft&&state.subjects.some(s=>s.id!==draft.id&&normalize(s.name)===normalize(draft.name));
 function start(subject?:Subject){
  fail(false);notify('');
  edit(subject??{id:crypto.randomUUID(),name:query.trim().slice(0,180),color:colors[state.subjects.length%colors.length][1],difficulty:3,knowledge:0});
 }
 async function save(){
  if(!draft||!draft.name.trim()||duplicate||busy)return;
  fail(false);
  const {id,color,difficulty,knowledge}=draft;
  const subject={name:draft.name.trim(),color,difficulty,knowledge};
  const message=creating?'Disciplina criada.':'Disciplina atualizada.';
  const ok=await mutate(creating?{action:'subject',id,data:{subject,exam_id:null,weight:1}}:
   {action:'update',entity:'subjects',id,data:subject},message);
  if(!ok){fail(true);return}
  edit(null);search('');notify(message);
 }
 return <Modal title={draft?(creating?'Nova disciplina':'Editar disciplina'):'Organizar disciplinas'}
  description={draft?undefined:'As disciplinas são compartilhadas entre PDFs, flashcards e cadernos.'}
  onClose={()=>{if(!busy){if(draft)edit(null);else close()}}}>
  <div className="subject-manager">
   {draft?<form onSubmit={e=>{e.preventDefault();void save()}}>
    <Field label="Nome da disciplina"><input ref={focusEditor} required maxLength={180} disabled={busy} value={draft.name}
     placeholder="Ex.: Direito Civil" onChange={e=>edit({...draft,name:e.target.value})}/></Field>
    {duplicate&&<p role="alert">Já existe uma disciplina com esse nome.</p>}
    <fieldset disabled={busy}><legend>Cor da disciplina</legend>
     <div className="subject-colors">{(colors.some(([,hex])=>hex===draft.color)?colors:[...colors,['Atual',draft.color]]).map(([label,hex])=>
      <button key={hex} type="button" aria-label={label} title={label} aria-pressed={draft.color===hex} onClick={()=>edit({...draft,color:hex})}>
       <span style={{background:hex}}>{draft.color===hex&&<Check size={17} aria-hidden="true"/>}</span>
      </button>)}</div>
    </fieldset>
    {failed&&<p role="alert">{error||'Não foi possível salvar. Tente novamente.'}</p>}
    <div className="form-footer"><Button type="button" variant="outline" disabled={busy} onClick={()=>edit(null)}>Cancelar</Button>
     <Button type="submit" disabled={busy||!draft.name.trim()||!!duplicate}>{busy?'Salvando…':creating?'Criar disciplina':'Salvar alterações'}</Button></div>
   </form>:<>
    <div className="subject-actions">
     <label><Search size={18} aria-hidden="true"/><input type="search" aria-label="Buscar disciplina" placeholder="Buscar disciplina" value={query} onChange={e=>search(e.target.value)}/></label>
     <Button onClick={()=>start()} disabled={busy}><Plus size={18}/>Nova disciplina</Button>
    </div>
    <div className="subject-count" role="status">{status} {matches.length} {matches.length===1?'disciplina':'disciplinas'}</div>
    {matches.length?<ul>{matches.map(s=><li key={s.id}>
     <button type="button" aria-label={'Editar '+s.name} onClick={()=>start(s)}>
      <span style={{backgroundColor:'color-mix(in srgb,'+s.color+' 14%,var(--sheet))',color:'color-mix(in srgb,'+s.color+' 72%,var(--ink))'}}><BookOpen size={19}/></span>
      {s.name}<Pencil size={16} aria-hidden="true"/>
     </button>
    </li>)}</ul>:<p>{query?'Nenhuma disciplina encontrada. Você pode criar uma com esse nome.':'Crie sua primeira disciplina para organizar os materiais.'}</p>}
   </>}
  </div>
 </Modal>
}
