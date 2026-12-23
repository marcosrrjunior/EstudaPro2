import {useState} from 'react';
import {Check} from './study-icons';
import {pdfColorStyle,parsePdfReaderPreferences,pdfReaderPreferencesKey,DEFAULT_PDF_FAVORITES,type PdfColor} from '@/lib/pdf-annotations';
import {Modal,Button} from './primitives';
import type {Highlight} from '@/lib/editorial';

export function NotebookColor({targets,userId,labels,save,close,reload}:{
 targets:Highlight[];userId:string;labels:Record<string,string>;
 save:(color:PdfColor,changed:Highlight[])=>Promise<void>;close:()=>void;reload:()=>void
}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const [palette]=useState(()=>{
  let favorites:PdfColor[]=[];
  try{favorites=parsePdfReaderPreferences(localStorage.getItem(pdfReaderPreferencesKey(userId))).favorites}catch{}
  return [...new Set<PdfColor>([...favorites,...DEFAULT_PDF_FAVORITES,'#f97316','#ef4444','#14b8a6',...targets.map(t=>t.color)])];
 });
 const [color,select]=useState<PdfColor|null>(()=>targets.every(t=>t.color===targets[0].color)?targets[0].color:null);
 const changed=targets.filter(t=>t.color!==color);
 async function confirm(){
  if(!color||!changed.length||busy)return;
  setBusy(true);setError('');
  try{await save(color,changed)}
  catch(e){setError(e instanceof Error?e.message:'Não foi possível salvar a cor.');setBusy(false)}
 }
 return <Modal title="Alterar cor" description={targets.length===1?'A nova cor aparecerá no leitor e nos cadernos que usam este grifo.':'A nova cor será aplicada a '+targets.length+' grifos no leitor e nos cadernos.'} onClose={()=>{if(!busy)close()}}>
  <div className="nb-color-grid" role="group" aria-label="Cores do marca-texto">
   {palette.map(c=>{
    const style=pdfColorStyle(c);
    return <button key={c} disabled={busy} aria-pressed={color===c} onClick={()=>select(c)}>
     <span style={{backgroundColor:style.fill,color:style.paper==='#ffffff'?'white':'#171717'}}>{color===c&&<Check size={18}/>}</span>
     <span>{style.label}{labels[c]&&<small>{labels[c]}</small>}</span>
    </button>
   })}
  </div>
  <label className="nb-color-custom">Cor personalizada<input type="color" disabled={busy} value={pdfColorStyle(color??'yellow').fill} onChange={e=>select(e.target.value as PdfColor)}/></label>
  <p className="nb-color-preview"><mark style={{background:color?'color-mix(in srgb,'+pdfColorStyle(color).fill+' 35%, transparent)':'transparent',color:'inherit'}}>{targets[0].quote}</mark></p>
  {error&&<p role="alert">{error} <button className="text-action" onClick={reload}>Atualizar grifos</button></p>}
  <div className="form-footer"><Button variant="outline" disabled={busy} onClick={close}>Cancelar</Button><Button disabled={busy||!color||!changed.length} onClick={()=>void confirm()}>{busy?'Salvando…':'Aplicar cor'}</Button></div>
 </Modal>
}
