import {useSelectionMenu} from './use-selection-menu';
import {BookWindow} from './book-window';
import {useEffect,useMemo,useState,type CSSProperties} from 'react';
import {cue,defaults,type Highlight} from '@/lib/editorial';
import {pdfColorStyle} from '@/lib/pdf-annotations';
import {passageHeading,type Passage} from '@/lib/notebook-summary';
import {Modal} from './primitives';

export function ReadingOptions({value:p,set,close}:{value:typeof defaults;set:(v:typeof defaults)=>void;close:()=>void}){
 return <Modal title="Aparência do resumo" onClose={close}><div className="ed-options">
 <label>Fonte<select value={p.font} onChange={e=>set({...p,font:e.target.value})}>{['Georgia','Times New Roman','Arial','system-ui'].map(f=><option key={f} value={f}>{f==='system-ui'?'Sistema':f}</option>)}</select></label>
 <label>Fundo<select value={p.theme} onChange={e=>set({...p,theme:e.target.value})}><option value="white">Branco</option><option value="sepia">Sépia</option><option value="night">Escuro</option></select></label>
 {([['size','Tamanho',16,30,1],['line','Entrelinhas',1.3,2.2,0.1],['width','Largura da página',660,1320,30]] as const).map(([k,label,min,max,step])=><label key={k}>{label} · {p[k].toLocaleString('pt-BR')}<input type="range" min={min} max={max} step={step} value={p[k]} onChange={e=>set({...p,[k]:Number(e.target.value)})}/></label>)}
 {([['justify','Texto justificado'],['colors','Exibir cores dos grifos'],['margin','Mostrar “Para lembrar”'],['paged','Ler por páginas em vez de rolar']] as const).map(([k,label])=><label key={k}><input type="checkbox" checked={p[k]} onChange={()=>set({...p,[k]:!p[k]})}/>{label}</label>)}
 <button className="paper-toggle" onClick={()=>set(defaults)}>Restaurar padrão</button><button className="paper-toggle" onClick={close}>Concluir</button></div></Modal>
}
type Props={activeId?:string;infinite:boolean;anchor?:string;rows:Highlight[];passages:Passage[];prefs:typeof defaults;title:string;discipline:string;index:number;open:(r:Highlight)=>void;act:(action:string,r:Highlight,text:string)=>void;copy:()=>void};
import {useTutorProfile} from './tutor-profile';
export function Editorial({activeId,infinite,anchor,rows,passages,prefs:p,title,discipline,index,open,act,copy}:Props){
 const {enabled:tutorEnabled}=useTutorProfile('',0);
 const perPage=3;
 const [page,turn]=useState(()=>anchor?Math.max(0,Math.floor(passages.findIndex(a=>a.sources.some(r=>r.id===anchor))/perPage)):0),[selection,pick]=useState<{r:Highlight;text:string}|null>(null);
 const menu=useSelectionMenu(!!selection);
 const [choosing,choose]=useState(false),[limit,setLimit]=useState(20);
 const lookup=useMemo(()=>new Map(rows.map(r=>[r.id,r])),[rows]);
 const total=Math.ceil(passages.length/perPage);
 const here=Math.min(page,total-1);
 useEffect(()=>{
  function select(){
   const s=window.getSelection();
   const node=s?.anchorNode?.parentElement?.closest<HTMLElement>('[data-excerpt]');
   const end=node?.contains(s?.focusNode??null);
   const r=node?.dataset.excerpt?lookup.get(node.dataset.excerpt):undefined;
   if(!s||!s.rangeCount||!r||!end||!s.toString().trim()){pick(null);return}
   pick({r,text:s.toString().trim()});
  }
  document.addEventListener('selectionchange',select);
  return ()=>document.removeEventListener('selectionchange',select);
 },[lookup]);
 const refs=Array.from(new Map(rows.map(r=>[r.pdf_id+':'+r.page,r])).values());
 const numbers=new Map(refs.map((r,i)=>[r.pdf_id+':'+r.page,i+1]));
 const number=(r:Highlight)=>numbers.get(r.pdf_id+':'+r.page);
 const active=passages.filter((_,i)=>!p.paged||Math.floor(i/perPage)===here);
 const activeSet=new Set(active);
 const sourceIds=new Set(active.flatMap(a=>a.sources.map(s=>s.id)));
 const shown=rows.filter(r=>sourceIds.has(r.id));
 const points=shown.filter(r=>cue(r.quote).key).slice(0,6);
 return <><div className="paper-sheet ed-sheet" data-paper={p.theme} style={{'--ed-size':p.size+'px','--ed-line':p.line,'--ed-font':p.font+', serif',maxWidth:p.width} as CSSProperties}>
 <small>{String(index+1).padStart(2,'0')}　/　{discipline}</small><h2>{title}</h2>
 <div className="ed-columns"><div><BookWindow enabled={infinite&&!p.paged} items={passages} estimate={160}
 weight={a=>a.sources.length} active={a=>!!anchor&&a.sources.some(r=>r.id===anchor)} render={(a,i)=>{
 const first=lookup.get(a.sources[0].id)!;
 const heading=first.section||first.title;
 return <section className={activeSet.has(a)?'':'ed-off'} key={first.id}>
 {(!i||passageHeading(passages[i-1])!==passageHeading(a)||p.paged&&i%perPage===0)&&heading!==title&&<h3>{heading}</h3>}
 <p lang="pt-BR" style={p.justify?{textAlign:'justify',textAlignLast:'start',hyphens:'auto'}:undefined}>{a.parts.map((part,j)=>{
 const r=lookup.get(a.sources[j].id)!;
 const key=cue(part.text).key||part.text.split(/[,;:.]/)[0].split(' ').slice(0,4).join(' ');
 const at=part.text.indexOf(key);
 return <span key={r.id} id={'grifo-'+r.id}>{j?' ':''}{part.connector&&<em>{part.connector}</em>}<span data-excerpt={r.id}>{p.colors&&key?<>{part.text.slice(0,at)}<mark style={{background:'color-mix(in srgb,'+pdfColorStyle(r.color).fill+' 32%,transparent)'}}>{key}</mark>{part.text.slice(at+key.length)}</>:part.text}</span><sup><button aria-label={'Fonte '+number(r)+', página '+r.page} onClick={()=>open(r)}>{number(r)}</button></sup></span>
 })}</p>
 {a.sources.map(r=>r.comment&&<blockquote className="ed-personal" key={r.id}><strong>Minha nota · Página {r.page}</strong>{r.comment}</blockquote>)}
 <details><summary>{a.sources.length===1?'Ver trecho original':'Ver '+a.sources.length+' trechos originais'}</summary>{a.sources.map(s=><blockquote key={s.id}>{s.quote} <button onClick={()=>open(lookup.get(s.id)!)}>p. {s.page} ↗</button></blockquote>)}</details>
 </section>}}/></div>
 <aside>{p.margin&&points.length>0&&<><h4>Para lembrar</h4>{points.map(r=><button className="ed-point" key={r.id} onClick={()=>open(r)}><strong>{cue(r.quote).key}</strong><span>{cue(r.quote).label} · p. {r.page}</span><span>{r.quote.length>155?r.quote.slice(0,152)+'…':r.quote}</span></button>)}</>}
 <h4>Fontes</h4><BookWindow enabled={infinite&&!p.paged} items={refs} estimate={78} active={r=>r.id===anchor} render={r=><button className="ed-ref" key={r.id} onClick={()=>open(r)}><span>{number(r)}</span><span>{r.title}<small>Página {r.page} ↗</small></span></button>}/></aside></div></div>
 <div className="ed-dock nb-dock" role="group" aria-label="Ações do resumo">{p.paged&&total>1&&<><button disabled={!here} aria-label="Folha anterior" onClick={()=>turn(here-1)}>‹</button><span className="nb-page-current ed-folio" aria-live="polite" aria-atomic="true">Folha <strong>{here+1}</strong> de {total}</span><button disabled={here===total-1} aria-label="Folha seguinte" onClick={()=>turn(here+1)}>›</button></>}<button onClick={copy}>Copiar resumo</button><button disabled={!shown.length} onMouseDown={e=>e.preventDefault()} onClick={()=>{
   if(selection&&sourceIds.has(selection.r.id)){
    act('card',selection.r,selection.text);pick(null);window.getSelection()?.removeAllRanges();return;
   }
   const active=activeId?lookup.get(activeId):undefined;
   if(active){act('card',active,active.quote);return}
   setLimit(20);choose(true);
  }}>Criar flashcard</button></div>
 {choosing&&<Modal title="Escolha um grifo" description="O trecho escolhido será usado no flashcard." onClose={()=>choose(false)}>
  <div className="ed-card-sources">{shown.slice(0,limit).map(r=>
   <button key={r.id} type="button" onClick={()=>{choose(false);act('card',r,r.quote)}}>
    <small>{r.title} · p. {r.page}</small><span>{r.quote}</span>
   </button>)}
   {shown.length>limit&&<button type="button" onClick={()=>setLimit(n=>n+20)}>Mostrar mais grifos</button>}
  </div>
 </Modal>}
 {selection&&<div className="ed-context" role="group" aria-label="Ações da seleção" ref={menu}>{[['card','Criar flashcard'],['note','Anotar'],['tutor','Tutor'],['pdf','Abrir PDF']].filter(([k])=>k!=='tutor'||tutorEnabled).map(([k,label])=><button onMouseDown={e=>e.preventDefault()} key={k} onClick={()=>{act(k,selection.r,selection.text);pick(null);window.getSelection()?.removeAllRanges()}}>{label}</button>)}</div>}</>
}
