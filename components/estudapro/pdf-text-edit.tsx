import {Move,MoveDiagonal2,Ellipsis} from 'lucide-react';
import {selectionMenu} from '@/lib/reader-fit';
import {focusEditor} from './interaction';
import {useLayoutEffect,useRef,useState,type PointerEvent} from 'react';
import {fitRect,pdfColorStyle,rotateRect,type AnnotationInput,type PdfRect} from '@/lib/pdf-annotations';
import {PdfAnnotationEditor,PdfColorPicker,SizeControl} from './pdf-annotation-editor';

type Box=Extract<AnnotationInput,{kind:'text'}>;
type Props=React.ComponentProps<typeof PdfAnnotationEditor>&{rotation:number};
export function ReaderEditor({rotation,...props}:Props){
 if(props.input.kind!=='text')return <PdfAnnotationEditor {...props}/>;
 return <TextEdit {...props} input={props.input} rotation={rotation}/>;
}
function TextEdit({rotation,...props}:Props&{input:Box}){
 const [draft,set]=useState<Box>(props.input),[advanced,more]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null),menu=useRef<HTMLDivElement>(null);
 const [page,measure]=useState<DOMRect>();
 const start=useRef<{id:number;x:number;y:number;rect:PdfRect;resize:boolean}|null>(null);
 const r=rotateRect(draft.rect,rotation),color=pdfColorStyle(draft.color);
 useLayoutEffect(()=>{
  if(advanced)return;
  const host=dialog.current!,root=host.closest('.pdf-reader')!;
  const sheet=root.querySelector<HTMLElement>('[data-pdf-page="'+draft.page+'"]');
  if(!sheet){more(true);return}
  const original=sheet.querySelector<HTMLElement>('[data-text-id="'+draft.id+'"]');
  if(original)original.style.visibility='hidden';
  const bounds=sheet.getBoundingClientRect(),stage=sheet.closest('.pdf-stage')!;
  const view=stage.getBoundingClientRect();
  const center=bounds.top+(r.y+r.height/2)*bounds.height;
  if(center<view.top+75||center>view.bottom-75)stage.scrollTop+=center-(view.top+view.bottom)/2;
  const update=()=>measure(sheet.getBoundingClientRect());
  update();host.showModal();
  const obs=new ResizeObserver(update);obs.observe(sheet);
  window.addEventListener('resize',update);stage.addEventListener('scroll',update);
  return()=>{obs.disconnect();window.removeEventListener('resize',update);stage.removeEventListener('scroll',update);host.close();if(original)original.style.visibility=''};
 },[advanced,draft.id,draft.page,rotation]);
 useLayoutEffect(()=>{
  const bar=menu.current;if(!bar||!page)return;
  const viewport=window.visualViewport;
  const anchor={left:page.left+r.x*page.width,top:page.top+r.y*page.height,width:r.width*page.width,height:r.height*page.height};
  let frame=0;
  function place(){
   if(!bar)return;
   const view={left:viewport?.offsetLeft??0,top:viewport?.offsetTop??0,
    width:viewport?.width??innerWidth,height:viewport?.height??innerHeight};
   bar.style.maxWidth=Math.max(0,view.width-16)+'px';
   const above=anchor.top-view.top-18,below=view.top+view.height-anchor.top-anchor.height-18;
   const available=Math.max(above,below);
   bar.style.maxHeight=Math.max(0,Math.min(view.height-16,available>=88?available:view.height*.48))+'px';
   const box=selectionMenu(anchor,view,bar.offsetWidth,bar.offsetHeight);
   bar.style.left=box.left+'px';bar.style.top=box.top+'px';
  }
  function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(place)}
  place();
  const observer=new ResizeObserver(schedule);observer.observe(bar);
  viewport?.addEventListener('resize',schedule);
  viewport?.addEventListener('scroll',schedule);
  return()=>{
   observer.disconnect();cancelAnimationFrame(frame);
   viewport?.removeEventListener('resize',schedule);
   viewport?.removeEventListener('scroll',schedule);
  };
 },[page,r.x,r.y,r.width,r.height,advanced]);
 function begin(e:PointerEvent<HTMLButtonElement>,resize:boolean){
  if(!e.isPrimary||e.button!==0)return;
  e.currentTarget.setPointerCapture(e.pointerId);
  start.current={id:e.pointerId,x:e.clientX,y:e.clientY,rect:r,resize};
 }
 function move(e:PointerEvent<HTMLButtonElement>){
  const d=start.current;if(!d||!page||d.id!==e.pointerId||!e.currentTarget.hasPointerCapture(d.id))return;
  const dx=(e.clientX-d.x)/page.width,dy=(e.clientY-d.y)/page.height,b=d.rect;
  const rect=d.resize?{...b,width:Math.min(1-b.x,Math.max(72/page.width,b.width+dx)),height:Math.min(1-b.y,Math.max(40/page.height,b.height+dy))}:fitRect({...b,x:b.x+dx,y:b.y+dy});
  set(old=>({...old,rect:fitRect(rotateRect(rect,-rotation))}));
 }
 if(advanced)return <PdfAnnotationEditor {...props} input={draft} onCreateFlashcard={JSON.stringify(draft)===JSON.stringify(props.input)?props.onCreateFlashcard:undefined}/>;
 return <dialog ref={dialog} className="text-edit-layer" aria-label="Editar texto na página" onCancel={e=>{e.preventDefault();props.onClose()}}>
 {page&&<>
  <div className="inline-note" style={{left:page.left+r.x*page.width,top:page.top+r.y*page.height,width:r.width*page.width,height:r.height*page.height}}>
   <textarea ref={focusEditor} aria-label="Texto da caixa" placeholder="Escreva…" maxLength={2000} value={draft.text} onChange={e=>set({...draft,text:e.target.value})} style={{background:color.paper,color:color.ink,fontSize:draft.font_size*(rotation%180?page.height:page.width)/612}}/>
   <button aria-label="Redimensionar caixa" title="Arraste para redimensionar" onPointerDown={e=>begin(e,true)} onPointerMove={move}><MoveDiagonal2 size={17}/></button>
  </div>
  <div className="note-menu" ref={menu}>
   <button aria-label="Mover caixa" title="Arraste para mover" onPointerDown={e=>begin(e,false)} onPointerMove={move}><Move size={18}/></button>
   <PdfColorPicker compact favorites={props.favorites} onFavoritesChange={props.onFavoritesChange} value={draft.color} onChange={color=>set({...draft,color})}/>
   <details className="reader-font"><summary aria-label="Tamanho do texto">Aa</summary><SizeControl font value={draft.font_size} change={font_size=>set({...draft,font_size})}/></details>
   <button aria-label="Mais opções de texto" onClick={()=>more(true)}><Ellipsis size={18}/></button>
   <button onClick={props.onClose}>Cancelar</button>
   <button disabled={!draft.text.trim()} onClick={()=>{props.onSave(draft);props.onClose()}}>Salvar</button>
  </div>
 </>}
 </dialog>
}
