'use client';
import type {LibraryIndex} from '@/lib/reader-library';
import {useApp} from './context';
import {folderTone} from '@/lib/library-colors';
import {LibraryMenu} from './library-menu';
import {useEffect,useRef,useState} from 'react';
import {FolderOpen,FolderPlus,Pencil,Trash2,Files,FolderInput} from './study-icons';
import {Button,Field,Modal} from './primitives';
import type {PdfDocument} from '@/lib/pdf-types';
import type {PdfFolder,PdfFolders} from '@/lib/pdf-folders';
import './pdf-folders.css';
export async function saveFolder(command:object){
 const response=await fetch('/api/pdf-folders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command)});
 const data=await response.json() as {error?:string};
 if(!response.ok)throw new Error(data.error??'Não foi possível salvar a organização.');
}
type Editor={op:'create';id:string}|{op:'rename'|'delete';folder:PdfFolder}|{op:'move';document:PdfDocument};
export function PdfFolderBrowser({index,data,scope,onScope,documents,onSaved,moving,onMoveClose}:{index:LibraryIndex;data:PdfFolders;scope:string;onScope:(scope:string)=>void;documents:PdfDocument[];onSaved:()=>Promise<void>;moving:PdfDocument|null;onMoveClose:()=>void}){
 const [editor,setEditor]=useState<Editor|null>(null),[name,setName]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[target,setTarget]=useState('');
 const {userId}=useApp();
 const key='paper:folders:'+userId;
 const [tones,paint]=useState<Record<string,string>>({});
 useEffect(()=>{try{paint(JSON.parse(localStorage.getItem(key)||'{}')||{})}catch{}},[key]);
 const lock=useRef(false);
 const {placement,counts,unfiled}=index;
 useEffect(()=>{setError('');setTarget(moving?placement.get(moving.id)??'':'');},[moving,placement]);
 const count=(id:string)=>counts.get(id)??0;
 const countLabel=(id:string)=>{const n=count(id);return n===0?'Pasta vazia':n===1?'1 documento':n+' documentos';};
 const active:Editor|null=moving?{op:'move',document:moving}:editor;
 function close(){if(lock.current)return;setEditor(null);onMoveClose();setError('');setTarget('');}
 function edit(value:Editor){setError('');setName(value.op==='rename'?value.folder.name:'');setEditor(value);}
 async function save(){
  if(!active||lock.current)return;lock.current=true;setBusy(true);setError('');
  try{
   if(active.op==='create')await saveFolder({op:'create',id:active.id,name});
   else if(active.op==='move')await saveFolder({op:'move',pdf_id:active.document.id,folder_id:target||null});
   else await saveFolder({op:active.op,id:active.folder.id,revision:active.folder.revision,...(active.op==='rename'?{name}:{})});
   await onSaved();
   if(active.op==='create')onScope(active.id);
   if(active.op==='delete'&&scope===active.folder.id)onScope('home');
   setEditor(null);onMoveClose();setTarget('');
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível salvar.');}finally{lock.current=false;setBusy(false);}
 }
 return <section className="pdf-folders" aria-label="Organização dos documentos">
  <div className="pdf-folder-navigation"><h2>Pastas</h2><nav aria-label="Localização na biblioteca">{[{id:'home',label:'Recentes',icon:FolderOpen},{id:'all',label:'Todos os documentos',icon:Files},{id:'none',label:`Sem pasta (${unfiled})`,icon:FolderInput}].map(item=><button key={item.id} type="button" aria-current={scope===item.id?'page':undefined} onClick={()=>onScope(item.id)}><item.icon size={17}/>{item.label}</button>)}</nav><Button variant="outline" onClick={()=>edit({op:'create',id:crypto.randomUUID()})}><FolderPlus size={17}/>Nova pasta</Button></div>
  {data.folders.length?<div className="pdf-folder-grid">{[...data.folders].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR',{numeric:true})).map(folder=><article key={folder.id} className="pdf-folder-card" data-empty={count(folder.id)===0} data-folder-tone={tones[folder.id]||folderTone(folder.id)}
 onDragOver={e=>{if(e.dataTransfer.types.includes('application/x-estudapro'))e.preventDefault()}}
 onDrop={e=>{e.preventDefault();const id=e.dataTransfer.getData('application/x-estudapro');const document=documents.find(d=>d.id===id);if(document&&!lock.current){setTarget(folder.id);edit({op:'move',document})}}}><button className="pdf-folder-open" aria-current={scope===folder.id?'page':undefined} onClick={()=>onScope(folder.id)}><FolderOpen size={18}/><span><strong>{folder.name}</strong><small>{countLabel(folder.id)}</small></span></button><LibraryMenu label={'Opções da pasta '+folder.name}><div className="paper-tones">{['blue','violet','teal','amber','rose'].map((tone,i)=><button key={tone} data-folder-tone={tone} aria-pressed={(tones[folder.id]||folderTone(folder.id))===tone} aria-label={['Azul','Roxo','Verde','Laranja','Rosa'][i]} onClick={()=>{const next={...tones,[folder.id]:tone};paint(next);try{localStorage.setItem(key,JSON.stringify(next))}catch{}}}/>)}</div><button aria-label={'Renomear pasta '+folder.name} onClick={()=>edit({op:'rename',folder})}><Pencil size={16}/>Renomear</button><button className="danger" aria-label={'Excluir pasta '+folder.name} onClick={()=>edit({op:'delete',folder})}><Trash2 size={16}/>Excluir pasta</button></LibraryMenu></article>)}</div>:<p className="form-note">Crie uma pasta para reunir suas apostilas por assunto, curso ou disciplina.</p>}
  {active&&<Modal title={active.op==='create'?'Nova pasta':active.op==='rename'?'Renomear pasta':active.op==='delete'?'Excluir pasta':'Mover documento'} onClose={close}><form onSubmit={event=>{event.preventDefault();void save();}}>
   {(active.op==='create'||active.op==='rename')&&<Field label="Nome da pasta"><input data-dialog-focus required maxLength={100} value={name} onChange={event=>setName(event.target.value)} disabled={busy} placeholder="Ex.: Direito Constitucional"/></Field>}
   {active.op==='delete'&&<p>Excluir a pasta <strong>{active.folder.name}</strong>? Os PDFs voltarão para <strong>Sem pasta</strong>. Os arquivos, marcações, flashcards e cadernos serão preservados.</p>}
   {active.op==='move'&&<><p>{active.document.title}</p><Field label="Pasta de destino"><select value={target} onChange={event=>setTarget(event.target.value)} disabled={busy}><option value="">Sem pasta</option>{data.folders.map(folder=><option value={folder.id} key={folder.id}>{folder.name}</option>)}</select></Field></>}
   {error&&<p className="form-warning" role="alert">{error}</p>}<div className="form-footer"><Button type="button" variant="outline" disabled={busy} onClick={close}>Cancelar</Button><Button type="submit" variant={active.op==='delete'?'destructive':'default'} disabled={busy||((active.op==='create'||active.op==='rename')&&!name.trim())}>{busy?'Salvando…':active.op==='delete'?'Excluir somente a pasta':active.op==='move'?'Mover documento':'Salvar pasta'}</Button></div>
  </form></Modal>}
 </section>;
}
