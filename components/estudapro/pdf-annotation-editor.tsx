'use client';
import {tones,mixColor} from '@/lib/pdf-color-names';
import {useState,type FormEvent} from 'react';
import {Trash2,Check,Layers} from './study-icons';
import {DEFAULT_PDF_FAVORITES,pdfColorStyle,fitRect,type AnnotationInput,type PdfColor} from '@/lib/pdf-annotations';
import {Modal,Field,Button} from './primitives';

type FavoriteProps={favorites?:PdfColor[];onFavoritesChange?:(colors:PdfColor[])=>void};
function swatchInk(fill:string){
 const luma=[1,3,5].reduce((sum,i,k)=>{
  const channel=parseInt(fill.slice(i,i+2),16)/255;
  return sum+[.2126,.7152,.0722][k]*(channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4);
 },0);
 return luma>.179?'#000':'#fff';
}
export function PdfColorPicker({value,onChange,disabled=false,compact=false,favorites=DEFAULT_PDF_FAVORITES,onFavoritesChange}:{value:PdfColor;onChange:(color:PdfColor)=>void;disabled?:boolean;compact?:boolean}&FavoriteProps){
 const [open,setOpen]=useState(false),[slot,setSlot]=useState(0),[message,setMessage]=useState('');
 const [tone,setTone]=useState(()=>tones(pdfColorStyle(value).fill));
 const current=pdfColorStyle(value);
 function change(index:number,n:number){
  const next:[number,number,number]=[...tone];next[index]=n;
  setTone(next);onChange(mixColor(next));setMessage('');
 }
 return <div className="reader-colors" data-expanded={open} role="group" aria-label="Cor da anotação">
  <div className="reader-swatches">
   {(!compact||open)&&favorites.map((color,i)=>{
    const style=pdfColorStyle(color);
    return <button type="button" key={i} disabled={disabled} title={style.label} aria-label={style.label} aria-pressed={value===color} style={{background:style.fill,color:style.fill.startsWith("#")&&style.fill.length===7?swatchInk(style.fill):style.paper}} onMouseDown={e=>e.preventDefault()} onClick={()=>{setTone(tones(style.fill));onChange(color);setMessage('')}}>{value===color&&<Check size={15}/>}</button>
   })}
   <button type="button" className="reader-spectrum" disabled={disabled} aria-expanded={open} title={'Personalizar cor · '+current.label} aria-label={'Personalizar cor · '+current.label} onClick={()=>{setTone(tones(current.fill));setOpen(!open);setMessage('')}}>{compact&&!open&&<i style={{background:current.fill}}/>}</button>
   {!compact&&!open&&<small className="reader-color-name">{current.label}</small>}
  </div>
  {open&&<div className="reader-mixer">
   <strong><i style={{background:current.fill}}/>{current.label}</strong>
   {['Cor','Intensidade','Brilho'].map((label,i)=>{
    const gradient=i===0?'linear-gradient(90deg,red,yellow,lime,cyan,blue,magenta,red)':i===1?'linear-gradient(90deg,white,'+mixColor([tone[0],100,100])+')':'linear-gradient(90deg,black,'+mixColor([tone[0],tone[1],100])+')';
    return <label key={label}>{label}<input type="range" min={0} max={i?100:359} value={Math.round(tone[i])} aria-valuetext={i?Math.round(tone[i])+'%':current.label} style={{background:gradient}} onChange={e=>change(i,Number(e.target.value))}/></label>
   })}
   {onFavoritesChange&&<div className="reader-favorite"><select aria-label="Substituir favorita" value={slot} onChange={e=>{setSlot(Number(e.target.value));setMessage('')}}>{favorites.map((color,i)=><option key={i} value={i}>{i+1} · {pdfColorStyle(color).label}</option>)}</select>
    <button type="button" onClick={()=>{onFavoritesChange(favorites.map((c,i)=>i===slot?value:c));setMessage('Favorita atualizada.')}}>Favoritar</button></div>}
   <div className="reader-favorite"><small role="status">{message}</small><button type="button" onClick={()=>setOpen(false)}>Pronto</button></div>
  </div>}
 </div>;
}
export const strokeNames=['Muito fino','Fino','Regular','Médio','Encorpado','Grosso','Muito grosso','Extra grosso'];
export function SizeControl({value,change,font=false}:{value:number;change:(v:number)=>void;font?:boolean}){
 const name=font?(value<=11?'Muito pequeno':value<=14?'Pequeno':value<=18?'Médio':value<=23?'Grande':value<=28?'Muito grande':'Extra grande'):strokeNames[Math.round(value)-1];
 return <label className="reader-size"><span>{font?'Tamanho':'Espessura'} <strong>{name}</strong></span>
  {font?<b aria-hidden="true" style={{fontSize:value}}>Aa</b>:<i style={{height:value}}/>}
  <input type="range" aria-label={font?'Tamanho do texto':'Espessura do traço'} aria-valuetext={name} min={font?10:1} max={font?32:8} value={value} onChange={e=>change(Number(e.target.value))}/>
 </label>
}
export const annotationLabel=(item:AnnotationInput)=>item.kind==='highlight'?'Marca-texto':item.kind==='text'?'Caixa de texto':'Sublinhado com pincel';
export function PdfAnnotationEditor({input,existing,onClose,onSave,onDelete,onCreateFlashcard,favorites,onFavoritesChange}:{input:AnnotationInput;existing:boolean;onClose:()=>void;onSave:(input:AnnotationInput)=>void;onDelete:()=>void;onCreateFlashcard?:()=>void}&FavoriteProps){
  const [draft,setDraft]=useState(input),[confirmDelete,setConfirmDelete]=useState(false);
  function rectField(key:'x'|'y'|'width'|'height',value:number){if(draft.kind==='text')setDraft({...draft,rect:fitRect({...draft.rect,[key]:value/100})});}
  function submit(event:FormEvent){event.preventDefault();if(draft.kind==='text'&&!draft.text.trim())return;onSave(draft);onClose();}
  return <Modal title={(existing?'Editar ':'Inserir ')+annotationLabel(input).toLocaleLowerCase('pt-BR')} description={'Página '+input.page+' · alteração salva na sua conta'} onClose={onClose}>
    <form onSubmit={submit}>
      <fieldset className="pdf-editor-colors"><legend>Cor</legend><PdfColorPicker favorites={favorites} onFavoritesChange={onFavoritesChange} value={draft.color} onChange={color=>setDraft({...draft,color})}/></fieldset>
      {draft.kind==='highlight'&&<blockquote className="pdf-selected-quote">{draft.quote}</blockquote>}
      {draft.kind==='ink'&&<SizeControl value={draft.width} change={width=>setDraft({...draft,width})}/>}
      {draft.kind==='text'&&<>
        <Field label="Texto da caixa"><textarea value={draft.text} maxLength={2000} rows={5} required data-dialog-focus placeholder="Escreva sua observação…" onChange={event=>setDraft({...draft,text:event.target.value})}/></Field>
        <SizeControl font value={draft.font_size} change={font_size=>setDraft({...draft,font_size})}/>
        <fieldset className="pdf-box-geometry"><legend>Posição e tamanho na página (%)</legend>{(['x','y','width','height'] as const).map(key=><Field key={key} label={{x:'Da esquerda',y:'Do topo',width:'Largura',height:'Altura'}[key]}><input type="number" min={key==='width'||key==='height'?1:0} max={100} step="1" value={Math.round(draft.rect[key]*100)} onChange={event=>rectField(key,Number(event.target.value))}/></Field>)}</fieldset>
      </>}
      {onCreateFlashcard&&<div><Button data-function="practice" type="button" variant="outline" disabled={JSON.stringify(draft)!==JSON.stringify(input)} onClick={onCreateFlashcard}><Layers size={16}/>Criar flashcard</Button>{JSON.stringify(draft)!==JSON.stringify(input)&&<p className="form-note">Salve suas alterações antes de criar o flashcard.</p>}</div>}
      {confirmDelete&&<p className="form-warning" role="alert">Excluir esta anotação? O PDF original será preservado.</p>}
      <div className="form-footer">{existing&&<Button type="button" variant="destructive" onClick={()=>{if(confirmDelete){onDelete();onClose();}else setConfirmDelete(true);}}><Trash2 size={15}/>{confirmDelete?'Confirmar exclusão':'Excluir'}</Button>}<Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={draft.kind==='text'&&!draft.text.trim()}>Salvar</Button></div>
    </form>
  </Modal>;
}
