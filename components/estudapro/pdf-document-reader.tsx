'use client';
import {escapeRef,motionTime} from './interaction';
import {sideKey,settings,remember,touchedHighlight,closestMark} from '@/lib/pdf-side';
import {useAccountSettings,useSyncSettings} from './pdf-account-settings';
import {NotebookPen} from './study-icons';
import {PdfNotebook} from './pdf-notebook';
import {rotateRect} from '@/lib/pdf-annotations';
import {DockDivider} from './dock-divider';
import {QuickActions,type Highlight} from './pdf-quick-actions';
import './pdf-menus.css';
import {useToolDefaults} from './use-tool-defaults';
import {BrandMark} from './brand-mark';
import {usePdfPalette} from './use-pdf-palette';
import {annotationsInReadingOrder} from '@/lib/pdf-annotations';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,BookOpen,CheckCircle2,Download,Maximize2,Minimize2,Plus,RotateCw,Search,AlertCircle,MousePointer2,Highlighter,Type,List,RefreshCw,Eraser,Undo2,Redo2,X,Layers,Underline,MoreVertical,PenLine} from './study-icons';
import {usePdfDocument} from './use-pdf-document';
import type {PdfSearchFocus} from './pdf-search-highlights';
import {FlashcardEditor,type CardSource} from './flashcards';
import {PdfOutline} from './pdf-outline';
import {PdfContinuous,type PdfViewportHandle} from './pdf-continuous';
import {weak} from '@/lib/socratic';
import {useInvitation,useTutorProfile} from './tutor-profile';
import {QuickTutor} from './tutor-book';
import type {QuickTurn} from '@/lib/tutor-quick';
import {PdfTutor} from './pdf-tutor';
import {PdfSearch} from './pdf-search';
import {discardPosition,pendingPosition,PositionConflict,sendPosition,stagePosition,trackPosition,type Position} from '@/lib/position-outbox';
import {PdfReadingTimer} from './pdf-reading-timer';
import {usePdfAnnotations} from './use-pdf-annotations';
import {ReaderEditor} from './pdf-text-edit';
import {PdfColorPicker,SizeControl,annotationLabel} from './pdf-annotation-editor';
import type {InkMode,EraserMode} from '@/lib/pdf-ink';
import type {PdfInputMode} from '@/lib/pdf-input';
import type {PdfTool} from './pdf-page';
import {usePdfReaderPreferences} from './use-pdf-reader-preferences';
import {pdfColorStyle,type PdfColor,type AnnotationInput} from '@/lib/pdf-annotations';
import {type PdfDocument} from '@/lib/pdf-types';
import {useApp} from './context';
import {Button,Field,Modal,Loading} from './primitives';


type ReaderProps={document:PdfDocument;documents:PdfDocument[];consult?:{origin:string;book:string;reverse:boolean};switchDocument:(id:string,book:string,reverse:boolean,target?:{id:string;page:number})=>void;mark?:string;initialPage?:number;initialY?:number;onUpdate:(document:PdfDocument)=>void;onClose:()=>void}
export default function DocumentReader(props:ReaderProps){
 const {userId}=useApp();
 const ready=useAccountSettings(userId,props.document.id);
 return ready?<ReadyReader {...props} native={ready}/>:<Loading area="page"/>;
}
function ReadyReader({native,mark,document:record,documents,consult,switchDocument,initialPage,initialY,onUpdate,onClose}:ReaderProps&{native:string[]}){
  const {navigate,state,userId,refresh}=useApp();
  const {preferences,updatePreferences,preferenceError}=usePdfReaderPreferences(userId);
  const key=sideKey(userId,record.id);
  const [prior]=useState(()=>({...settings(key),...(consult?{side:true,book:consult.book,mini:false,reverse:consult.reverse}:{})}));
  const [reverse,flip]=useState(prior.reverse===true),[mini,minimize]=useState(prior.mini===true&&prior.side===true);
  const [target,focusBook]=useState<{id:string;tap:boolean}>();
  const [follow,setFollow]=useState(prior.follow===true);
  const [cardSource,setCardSource]=useState<CardSource|null>(null),[notesTab,setNotesTab]=useState<'annotations'|'cards'|'outline'|'book'>(prior.side?'book':'annotations'),[cardLimit,setCardLimit]=useState(30);
  const documentCards=useMemo(()=>state.flashcards.filter(card=>card.origin_pdf_id===record.id),[record.id,state.flashcards]);
  const [draft]=useState(()=>pendingPosition(userId,record.id));
  const [openingPage]=useState(initialPage&&Number.isFinite(initialPage)?Math.max(1,Math.trunc(initialPage)):draft?.page??record.current_page);
  const [initial]=useState(record);
  const [page,setPage]=useState(openingPage),[jump,setJump]=useState(false),[zoom,setZoom]=useState<string>(['50','75','100','125','150','175','200'].includes(prior.zoom)?prior.zoom:'fit'),[rotation,setRotation]=useState<number>([90,180,270].includes(prior.rotation)?prior.rotation:0);
  const [renderedPage,setRenderedPage]=useState(0),[plainText,setPlainText]=useState('');
  const [tutor,setTutor]=useState<{warmup?:QuickTurn;page:number;text:string;excerpt?:boolean;pages?:string}|null>(null);
  const {enabled:tutorEnabled}=useTutorProfile(initial.id,page);
  const [requestedTutor,setTutorOpen]=useState(false);
  const tutorOpen=tutorEnabled&&requestedTutor;
  useEffect(()=>{if(!tutorEnabled){setTutorOpen(false);setTutor(null)}},[tutorEnabled]);
  function openPageTutor(){if(!tutor||tutor.page!==page)setTutor({page:renderedPage,text:plainText});setListOpen(false);setTutorOpen(true);}
  const annotations=usePdfAnnotations(initial.id,refresh);
  const orderedAnnotations=useMemo(()=>annotationsInReadingOrder(annotations.items),[annotations.items]);
  const [penEraser,setPenEraser]=useState(false);
  const [tool,setTool]=useState<PdfTool>('select');
  const [inkMode,setInkMode]=useState<InkMode>('free'),[eraserMode,setEraserMode]=useState<EraserMode>('stroke'),[gesturing,setGesturing]=useState(false);
  const {values:prefs,patch}=useToolDefaults(userId);
  const toolKey=tool==='ink'?(inkMode==='line'?'line':'ink'):tool==='text'?'text':'highlight';
  const color=prefs[toolKey],inkWidth=inkMode==='line'?prefs.lineWidth:prefs.inkWidth,eraserSize=prefs.eraser;
  const setColor=(next:PdfColor)=>patch({[toolKey]:next});
  const setInkWidth=(width:number)=>patch(inkMode==='line'?{lineWidth:width}:{inkWidth:width});
  const setEraserSize=(eraser:number)=>patch({eraser});
  const [selection,setSelection]=useState(false),[editing,setEditing]=useState<AnnotationInput|null>(null),[toolError,setToolError]=useState(''),[listOpen,setListOpen]=useState(prior.side===true),[listLimit,setListLimit]=useState(100);
  const [book,chooseBook]=useState<string>(typeof prior.book==='string'?prior.book:''),[spot,setSpot]=useState<{id:string}>();
  const side=listOpen&&notesTab==='book',destination=side&&book?book:undefined;
  useEffect(()=>remember(key,{side,book,follow,zoom,rotation,reverse,mini}),[key,side,book,follow,zoom,rotation,reverse,mini]);
  useEffect(()=>{if(!side){focusBook(undefined);minimize(false)}},[side]);
  const [ratios,setRatios]=useState<Record<string,number>>({});
  const onRatio=useCallback((mode:string,ratio:number)=>setRatios(old=>({...old,[mode]:ratio})),[]);
  const syncFailed=useSyncSettings(key,record.id,{...ratios,layout:{side,book,follow,zoom,rotation,reverse,mini}});
  const applyMarks=useCallback((inputs:AnnotationInput[],removed:string[])=>annotations.apply(inputs,removed,true,destination),[annotations.apply,destination]);
  const saveMark=useCallback((input:AnnotationInput)=>applyMarks([input],[]),[applyMarks]);
  useEffect(()=>{if(!spot)return;const timer=setTimeout(()=>setSpot(undefined),2400);return()=>clearTimeout(timer)},[spot]);
  function locate(id:string){
   const item=annotations.items.find(m=>m.id===id);
   if(!item||item.kind!=='highlight'||!viewport.current)return;
   setSpot({id});setPage(item.page);viewport.current.go(item.page,rotateRect(item.rects[0],rotation));
   if(!immersive&&window.matchMedia('(max-width:600px)').matches)minimize(true);
  }
  const located=useRef('');
  useEffect(()=>{
   if(!mark||located.current===mark||!annotations.loaded||!renderedPage||!viewport.current)return;
   located.current=mark;locate(mark);
  },[mark,annotations.loaded,renderedPage]);
  const [inputMode,setInputMode]=useState<PdfInputMode>('pen');
  const [searchOpen,setSearchOpen]=useState(false);
  const [annotating,setAnnotating]=useState(true);
  const [searchFocus,setSearchFocus]=useState<PdfSearchFocus|null>(null);
  const onDocumentReady=useCallback((start:number)=>{setPage(start);setSaveState('Abrindo página…');},[]);
  const {engine,pdf,error,progress,passwordPrompt,submitPassword}=usePdfDocument(initial.id,openingPage,onDocumentReady,native);
  const searchToggle=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    const find=(event:KeyboardEvent)=>{if(shell.current?.dataset.immersive!=='true'&&(event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='f'&&pdf&&!window.document.querySelector('dialog[open]')){event.preventDefault();setSearchOpen(true);requestAnimationFrame(()=>window.document.querySelector<HTMLInputElement>('#pdf-search-panel input')?.focus());}};
    window.addEventListener('keydown',find);return()=>window.removeEventListener('keydown',find);
  },[pdf]);
  const optionsToggle=useRef<HTMLButtonElement>(null),moreMenu=useRef<HTMLDetailsElement>(null);
  const [optionsOpen,setOptionsOpen]=useState(false);
  useEffect(()=>{
    const dismiss=(event:PointerEvent)=>{const target=event.target;if(!(target instanceof Element))return;if(!target.closest('.pdf-tools-region,.palette-popup,dialog')&&!optionsToggle.current?.contains(target))setOptionsOpen(false);if(moreMenu.current?.open&&!moreMenu.current.contains(target))moreMenu.current.open=false;};
    window.document.addEventListener('pointerdown',dismiss);return()=>window.document.removeEventListener('pointerdown',dismiss);
  },[]);
  const [saveState,setSaveState]=useState('Aguardando abertura'),[saveError,setSaveError]=useState(''),[saveConflict,setSaveConflict]=useState(false);

  const [password,setPassword]=useState(''),[expanded,setExpanded]=useState(true);
  const shell=useRef<HTMLDivElement>(null),viewport=useRef<PdfViewportHandle>(null);
  const [minimalControlsVisible,setMinimalControlsVisible]=useState(true);
  useEffect(()=>{
    const reader=shell.current;if(!reader||!preferences.controlsHidden)return;
    let timer:ReturnType<typeof setTimeout>;
    const show=()=>{clearTimeout(timer);setMinimalControlsVisible(true);timer=setTimeout(()=>setMinimalControlsVisible(false),2000);};
    const events=['pointermove','pointerdown','wheel','scroll','keydown'] as const;
    for(const event of events)reader.addEventListener(event,show,{capture:true,passive:true});
    show();
    return()=>{clearTimeout(timer);for(const event of events)reader.removeEventListener(event,show,true);};
  },[preferences.controlsHidden]);
  useEffect(()=>{
    const stage=shell.current?.querySelector<HTMLElement>('.pdf-stage');
    if(!stage||!pdf||!side||mini)return;
    let tap:{id:number;x:number;y:number;time:number;node:HTMLElement}|undefined;
    function down(e:PointerEvent){
      tap=undefined;
      if(!e.isPrimary||e.button!==0||e.buttons>1||!['select','highlight'].includes(tool)||!(e.target instanceof Element)||e.target.closest('button,input,textarea'))return;
      const node=e.target.closest<HTMLElement>('[data-pdf-page]');
      if(node)tap={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,node};
    }
    function cancel(){tap=undefined}
    function move(e:PointerEvent){
      if(tap&&(e.pointerId!==tap.id||e.buttons>1||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>6))cancel();
    }
    function up(e:PointerEvent){
      move(e);
      const start=tap;cancel();
      if(!start||e.timeStamp-start.time>450||!start.node.isConnected)return;
      const box=start.node.getBoundingClientRect();
      const id=touchedHighlight(orderedAnnotations,Number(start.node.dataset.pdfPage),rotation,(e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height);
      if(id){focusBook({id,tap:true});setSpot({id})}
    }
    stage.addEventListener('pointerdown',down,true);stage.addEventListener('pointermove',move,true);
    stage.addEventListener('pointercancel',cancel,true);stage.addEventListener('pointerup',up,true);
    return ()=>{stage.removeEventListener('pointerdown',down,true);stage.removeEventListener('pointermove',move,true);
      stage.removeEventListener('pointercancel',cancel,true);stage.removeEventListener('pointerup',up,true)};
  },[side,mini,pdf,tool,orderedAnnotations,rotation]);
  useEffect(()=>{
    const stage=shell.current?.querySelector<HTMLElement>('.pdf-stage');
    if(!stage||!pdf||!side||mini||!follow)return;
    let timer=0;
    const track=()=>{
      clearTimeout(timer);
      timer=window.setTimeout(()=>{
       const rect=stage.querySelector('[data-pdf-page="'+page+'"]')?.getBoundingClientRect();
       if(!rect?.height)return;
       const id=closestMark(orderedAnnotations,page,rotation,(stage.getBoundingClientRect().top+stage.clientHeight*.32-rect.top)/rect.height);
       if(id)focusBook(old=>old?.id===id?old:{id,tap:false});
      },180);
    };
    stage.addEventListener('scroll',track,{passive:true});track();
    return ()=>{clearTimeout(timer);stage.removeEventListener('scroll',track)};
  },[side,mini,pdf,page,follow,orderedAnnotations,rotation]);
  const saved=useRef(record),latest=useRef<Position|null>(null),conflict=useRef(false);
  const sequence=useRef(0),queue=useRef<Promise<void>>(Promise.resolve());
  useEffect(()=>trackPosition(userId,initial.id),[userId,initial.id]);
  useEffect(()=>{
    if(draft&&draft.revision!==initial.revision&&draft.page!==initial.current_page){
      conflict.current=true;setSaveConflict(true);
      setSaveError('Há uma posição pendente neste dispositivo. Na conta: página '+initial.current_page+'.');
    }
  },[draft,initial]);
  const persist=useCallback((position:Position)=>{
    if(conflict.current)return queue.current;
    const ticket=++sequence.current;
    const entry={...position,revision:saved.current.revision};
    const durable=stagePosition(userId,initial.id,entry);
    queue.current=queue.current.then(async()=>{
      if(ticket!==sequence.current||conflict.current)return;
      const current=saved.current;
      if(current.current_page===position.page&&current.total_pages===position.total){
        discardPosition(userId,initial.id,entry);
        setSaveState('Posição salva na conta');setSaveError('');return;
      }
      const pending={...position,revision:current.revision};
      if(entry.revision!==current.revision)stagePosition(userId,initial.id,pending);
      setSaveState('Salvando posição…');
      try{
        const doc=await sendPosition(userId,initial.id,pending);
        saved.current=doc;onUpdate(doc);
        if(ticket===sequence.current){setSaveState('Posição salva na conta');setSaveError('')}
      }catch(error){
        if(error instanceof PositionConflict){
          conflict.current=true;setSaveConflict(true);
          if(error.latest){saved.current=error.latest;onUpdate(error.latest)}
          setSaveError(error.latest?'Na conta, este PDF está na página '+error.latest.current_page+'. Escolha onde continuar.':'A posição mudou. Reabra o PDF para comparar.');
        }else if(ticket===sequence.current){
          setSaveError(durable?'Posição salva neste dispositivo. Sincronização pendente.':'Não foi possível guardar a posição. Tente novamente antes de sair.');
        }
        setSaveState('Sincronização pendente');
      }
    });
    return queue.current;
  },[userId,initial.id,onUpdate]);

  const displayed=useCallback((number:number,text:string)=>{
    setPage(number);setRenderedPage(number);setPlainText(text);
    if(pdf)latest.current={page:number,total:pdf.numPages};
  },[pdf]);

  useEffect(()=>{
    if(!pdf||renderedPage!==page)return;
    if(!conflict.current&&(page!==saved.current.current_page||pdf.numPages!==saved.current.total_pages))
      stagePosition(userId,initial.id,{page,total:pdf.numPages,revision:saved.current.revision});
    const timer=window.setTimeout(()=>void persist({page,total:pdf.numPages}),500);
    return()=>window.clearTimeout(timer);
  },[pdf,renderedPage,page,persist,userId,initial.id]);
  useEffect(()=>{
    const flush=()=>{if(latest.current)void persist(latest.current)};
    const hidden=()=>{if(document.hidden)flush()};
    document.addEventListener('visibilitychange',hidden);
    window.addEventListener('pagehide',flush);
    window.addEventListener('online',flush);
    return()=>{window.removeEventListener('pagehide',flush);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('online',flush);flush()};
  },[persist]);
  useEffect(()=>{
    if(!expanded)return;
    const container=shell.current,previous=window.document.activeElement as HTMLElement|null,overflow=window.document.body.style.overflow;
    const outside=[...Array.from(container?.parentElement?.children??[]).filter(element=>element!==container),...Array.from(window.document.querySelectorAll('.sidebar,.topbar'))] as HTMLElement[];
    const previousInert=outside.map(element=>element.inert);outside.forEach(element=>{element.inert=true;});window.document.body.style.overflow='hidden';container?.focus();
    const keydown=(event:KeyboardEvent)=>{
      if(window.document.querySelector('dialog[open]'))return;
      if(event.key==='Escape'&&!event.defaultPrevented&&container?.dataset.immersive!=='true'){event.preventDefault();setExpanded(false);return;}
      if(event.key!=='Tab')return;
      const items=Array.from(container?.querySelectorAll<HTMLElement>('button:not(:disabled),a,textarea:not(:disabled),input:not(:disabled),select:not(:disabled),summary,[tabindex="0"]')??[]).filter(element=>element.getClientRects().length>0);
      const first=items[0],last=items[items.length-1];
      if(event.shiftKey&&(window.document.activeElement===first||window.document.activeElement===container)){event.preventDefault();last?.focus();}else if(!event.shiftKey&&window.document.activeElement===last){event.preventDefault();first?.focus();}
    };
    window.document.addEventListener('keydown',keydown);
    return()=>{outside.forEach((element,index)=>{element.inert=previousInert[index];});window.document.body.style.overflow=overflow;window.document.removeEventListener('keydown',keydown);previous?.focus();};
  },[expanded]);

  useEffect(()=>{
    const keydown=(event:KeyboardEvent)=>{
      if(!(event.ctrlKey||event.metaKey)||event.altKey||gesturing||window.document.querySelector('dialog[open]'))return;
      const target=event.target as HTMLElement|null;
      if(!target||!shell.current?.contains(target)||target.closest('.nb-practice,input,textarea,select,[contenteditable="true"]'))return;
      const key=event.key.toLowerCase();if(key!=='z'&&key!=='y')return;
      event.preventDefault();if(key==='y'||event.shiftKey){if(annotations.canRedo)annotations.redo();}else if(annotations.canUndo)annotations.undo();
    };
    window.addEventListener('keydown',keydown);return()=>window.removeEventListener('keydown',keydown);
  },[annotations.undo,annotations.redo,annotations.canUndo,annotations.canRedo,gesturing]);

  function closeMore(){
    const menu=moreMenu.current;
    if(menu){menu.open=false;menu.querySelector('summary')?.focus()}
  }
  async function leave(){if(!await annotations.wait())return;if(latest.current)await persist(latest.current);onClose();}
  async function study(){if(!await annotations.wait())return;if(latest.current)await persist(latest.current);navigate('notebooks');}
  async function showCards(){if(!await annotations.wait())return;if(latest.current)await persist(latest.current);navigate('flashcards');}
  function createCard(id:string){const annotation=annotations.items.find(item=>item.id===id);if(!annotation||annotations.operations[id])return;setEditing(null);setCardSource({pdf:initial,annotation});}
  const [immersive,immerse]=useState(false),[folded,fold]=useState(false);
  const beforeFocus=useRef<{tool:PdfTool;annotating:boolean;expanded:boolean}|null>(null);
  function doubleFocus(){
   beforeFocus.current={tool,annotating,expanded};
   setExpanded(true);setTool('select');setAnnotating(false);setSearchOpen(false);setOptionsOpen(false);immerse(true);
  }
  const exitFocus=useCallback(()=>{
   const old=beforeFocus.current;
   if(old){setTool(old.tool);setAnnotating(old.annotating);setExpanded(old.expanded);beforeFocus.current=null}
   immerse(false);
  },[]);
  async function consultPdf(id:string,target?:{id:string;page:number}){
   if(gesturing||!await annotations.wait())return;
   if(latest.current)await persist(latest.current);
   if(!await annotations.wait())return;
   switchDocument(id,book,reverse,target);
  }
  const [message,notify]=useState('');
  useEffect(()=>{if(!message)return;const t=setTimeout(()=>notify(''),5000);return()=>clearTimeout(t)},[message]);
  async function action(items:Highlight[],kind:string,book?:string){
   const first=items[0],text=items.map(item=>item.quote).join(' ');
   if(!first)return;
   setToolError('');
   if(kind==='copy'){
    try{await navigator.clipboard.writeText(text);notify('Trecho copiado.')}catch{setToolError('Não foi possível copiar. Use o comando de cópia do dispositivo.')}
    return;
   }
   if(kind==='card'){
    if(items.length!==1){setToolError('Selecione texto de uma única página para criar um cartão.');return}
    const annotation={...first,color:prefs.highlight};
    setCardSource({pdf:initial,annotation,ensureSaved:()=>annotations.ensureSaved(annotation,destination)});
    window.getSelection()?.removeAllRanges();return;
   }
   if(kind==='tutor'){
    if(!tutorEnabled)return;
    setTutor({page:first.page,text,excerpt:true,pages:Array.from(new Set(items.map(i=>i.page))).join(', ')});setListOpen(false);setTutorOpen(true);
   }else if(kind==='note'){
    const r=first.rects[0];
    setEditing({kind:'text',id:crypto.randomUUID(),page:first.page,color:prefs.text,text:'',font_size:prefs.font,rect:{x:Math.min(.63,r.x),y:Math.min(.86,r.y+r.height),width:.36,height:.13}});
   }else if(kind==='line'){
    const lines=items.map(item=>{const paths=item.rects.map(r=>[r.x,Math.min(1,r.x+r.width)].map(x=>({x,y:Math.min(1,r.y+r.height)})));return {id:crypto.randomUUID(),kind:'ink' as const,page:item.page,color:prefs.line,width:prefs.lineWidth,points:paths[0],paths}});
    if(!annotations.apply(lines))return;
   }else{
    if(!annotations.apply(items.map(item=>({...item,color:prefs.highlight})),[],true,book||destination))return;
    if(book){
     window.getSelection()?.removeAllRanges();
     if(await annotations.wait())notify('Grifo adicionado ao caderno.');
    }
   }
   window.getSelection()?.removeAllRanges();
  }
  const panelToggle=useRef<HTMLButtonElement>(null);
  const panelOpen=listOpen||tutorOpen;
  const pageMarks=useMemo(()=>orderedAnnotations.filter(a=>a.page===page&&a.kind==='highlight'),[orderedAnnotations,page]);
  const weakLinks=useMemo(()=>new Set(documentCards.filter(c=>c.source_page===page&&weak(c.memory)).map(c=>c.origin_annotation_id)),[documentCards,page]);
  const difficult=pageMarks.find(a=>weak(state.learning?.marks[a.id])||weakLinks.has(a.id));
  const cue=useInvitation(initial.id,page,plainText,pageMarks.length>0||weakLinks.size>0,
   !panelOpen&&!gesturing&&!optionsOpen&&!searchOpen&&!selection&&!immersive&&renderedPage===page&&tutor?.page!==page);
  const [quick,setQuick]=useState(false);
  useEffect(()=>{
   if(!annotating||folded||optionsOpen||selection||immersive||tool!=='select')return;
   const stage=shell.current?.querySelector('.pdf-stage');if(!stage)return;
   let start=stage.scrollTop;
   function compact(){if(stage&&Math.abs(stage.scrollTop-start)>150)fold(true)}
   stage.addEventListener('scroll',compact);
   return()=>stage.removeEventListener('scroll',compact);
  },[annotating,folded,optionsOpen,selection,immersive,tool,pdf]);
  const palette=usePdfPalette(userId,()=>setOptionsOpen(false));
  const [keepOptions,retainOptions]=useState(false);
  useEffect(()=>{
   if(optionsOpen){retainOptions(true);return}
   if(!keepOptions)return;
   const delay=motionTime(shell.current,'--menu-out');
   if(!delay){retainOptions(false);return}
   const timer=window.setTimeout(()=>retainOptions(false),delay);
   return ()=>clearTimeout(timer);
  },[optionsOpen,keepOptions]);
  function closePalette(){
   setOptionsOpen(false);
   const trigger=quick?shell.current?.querySelector<HTMLButtonElement>('.pdf-tool-button[data-tool][aria-pressed=true]'):optionsToggle.current;
   trigger?.focus({preventScroll:true});
  }
  const menuTool=penEraser?'erase':tool;
  useEffect(()=>{
   if(quick&&menuTool==='select'&&optionsOpen)setOptionsOpen(false);
  },[quick,menuTool,optionsOpen]);
  const quickTitle=menuTool==='erase'?'Borracha':menuTool==='text'?'Caixa de texto':menuTool==='ink'?(inkMode==='line'?'Sublinhado':'Caneta'):'Marca-texto';
  function toggleQuick(){setQuick(true);setOptionsOpen(!optionsOpen||!quick)}
  useEffect(()=>{
   if(!immersive)return;
   const exit=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!e.defaultPrevented&&!document.querySelector('dialog[open]')){e.stopImmediatePropagation();exitFocus()}};
   window.addEventListener('keydown',exit);return()=>window.removeEventListener('keydown',exit)
  },[immersive,exitFocus]);
  function go(next:number){if(!pdf)return;const target=Math.max(1,Math.min(pdf.numPages,Math.trunc(next)));setPage(target);viewport.current?.go(target);}
  function zoomBy(amount:number){const current=zoom==='fit'?100:Number(zoom);setZoom(String(Math.max(50,Math.min(200,current+amount))));}

  const failed=!!saveError||!!annotations.loadError||Object.values(annotations.operations).some(op=>op.error);
  const syncing=Object.keys(annotations.operations).length>0||saveState==='Salvando posição…';
  const positionSaved=annotations.loaded&&saveState==='Posição salva na conta';
  const syncLabel=failed?'Não salvo':syncing?'Salvando…':positionSaved?'Salvo':'Carregando…';
  return <div ref={shell} data-immersive={immersive} data-double={immersive&&side} data-reverse={side&&reverse} data-mini={side&&mini} className={'pdf-reader pdf-reader-native pdf-reader-refined pdf-reader-clean '+(expanded?'pdf-reader-expanded':'')} data-annotating={annotating} data-active-tool={menuTool} role={expanded?'dialog':undefined} aria-modal={expanded||undefined} aria-label={expanded?'Leitor de PDF em modo de foco':undefined} tabIndex={-1}>
    {immersive&&<button className="exit-immersion" aria-label="Sair do modo imersivo" onClick={exitFocus}><Minimize2 size={18}/></button>}
    {syncFailed&&<small role="status">Preferências salvas apenas neste dispositivo.</small>}
    <header className="pdf-native-heading">
      <button className="icon-button" onClick={()=>void leave()} aria-label="Voltar aos meus PDFs" title="Meus PDFs"><ArrowLeft size={20}/></button>
      <BrandMark size={26}/><h1 title={initial.title}>{initial.title}</h1>
      <span className="pdf-save-indicator" role="status" title={saveError||annotations.loadError||syncLabel} data-error={failed} data-saved={syncLabel==='Salvo'} aria-atomic="true">
       {failed?<AlertCircle size={16}/>:syncLabel==='Salvo'?<CheckCircle2 size={16}/>:<RefreshCw className="spin" size={16}/> }<span>{syncLabel}</span>
      </span>
      <PdfReadingTimer key={initial.id} pdf={initial} ready={!!pdf&&!error} shell={shell}/>
      <div className="pdf-native-actions">
        <button ref={searchToggle} className="icon-button" disabled={!pdf} aria-label="Buscar no PDF" title="Buscar no PDF (Ctrl/⌘ + F)" aria-expanded={searchOpen} aria-controls="pdf-search-panel" onClick={()=>{setSearchOpen(value=>!value);setSearchFocus(null);}}><Search size={20}/></button>
        <button className="icon-button" disabled={gesturing} aria-label={annotating?'Ativar modo leitura':'Mostrar ferramentas de anotação'} title={annotating?'Modo leitura':'Anotar'} aria-pressed={annotating} onClick={()=>{fold(false);setAnnotating(value=>!value);setTool('select');setOptionsOpen(false);if(annotating&&!side)setListOpen(false);}}><PenLine size={20}/></button>
        <button className="icon-button" ref={panelToggle} data-tutor-ready={annotating&&!!cue} title={annotating&&cue?'Painel de estudo · Tutor disponível':'Painel de estudo'} aria-label={annotating&&cue?'Painel de estudo · Tutor disponível':'Painel de estudo'} aria-expanded={panelOpen&&!mini} onClick={()=>{if(mini){minimize(false);return}setListOpen(!panelOpen);setTutorOpen(false)}}><List size={20}/></button>
        <details className="pdf-more-menu" ref={escapeRef(menu=>{if(!menu.open)return false;closeMore()},moreMenu)}>
          <summary className="icon-button" aria-label="Mais opções do documento" title="Mais opções"><MoreVertical size={20}/></summary>
          <div className="pdf-more-body"><Button variant="outline" disabled={!pdf||gesturing} onClick={()=>{closeMore();if(side&&!mini){doubleFocus()}else{setExpanded(true);setTool('select');setAnnotating(false);setSearchOpen(false);setListOpen(false);setTutorOpen(false);immerse(true)}}}><Maximize2 size={17}/>Modo imersivo</Button>
          <Button variant="outline" disabled={!pdf} onClick={()=>{closeMore();setRotation(value=>(value+90)%360)}}><RotateCw size={17}/>Girar página</Button>
          <details className="pdf-page-text"><summary>Texto da página {renderedPage||page}</summary><p>{plainText.trim()||'Esta página não contém texto extraível.'}</p></details>
          <Button variant="outline" onClick={()=>{closeMore();minimize(false);setNotesTab('book');setTutorOpen(false);setListOpen(true)}}><BookOpen size={17}/>Caderno ao lado</Button>
          <Button variant="outline" onClick={()=>{closeMore();void study()}}><BookOpen size={17}/>Abrir cadernos</Button>
          <a onClick={closeMore} className="text-action" href={`/api/pdfs/${initial.id}/content?download=1`}><Download size={18}/>Baixar PDF original</a>
          <Button variant="outline" onClick={()=>{closeMore();setExpanded(!expanded)}}>{expanded?'Restaurar leitor':'Expandir leitor'}</Button></div>
        </details>
      </div>
    </header>
    {searchOpen&&pdf&&<PdfSearch pdf={pdf} onFocus={setSearchFocus} onGo={go} onClose={()=>{setSearchOpen(false);setSearchFocus(null);searchToggle.current?.focus();}}/>}
    {saveError&&<div className="sync-warning" role="alert"><AlertCircle size={18}/><span>{saveError}</span>{saveConflict&&pdf&&<>
      <Button variant="outline" size="sm" onClick={()=>{
        const d=pendingPosition(userId,initial.id);if(d)discardPosition(userId,initial.id,d);
        const target=saved.current.current_page;
        latest.current={page:target,total:pdf.numPages};conflict.current=false;setSaveConflict(false);setSaveError('');go(target);
      }}>Usar posição da conta</Button>
      <Button variant="outline" size="sm" onClick={()=>{conflict.current=false;setSaveConflict(false);void persist({page,total:pdf.numPages})}}>Salvar página atual</Button>
    </>}{!saveConflict&&<Button variant="outline" size="sm" onClick={()=>{if(latest.current)void persist(latest.current);}}>Tentar salvar</Button>}</div>}
    {passwordPrompt&&<form className="pdf-password" onSubmit={event=>{event.preventDefault();submitPassword(password);setPassword('');}}><Field label={passwordPrompt.incorrect?'Senha incorreta. Tente novamente.':'Este PDF está protegido. Informe a senha.'}><input type="password" autoComplete="off" value={password} onChange={event=>setPassword(event.target.value)} required/></Field><Button type="submit">Abrir PDF</Button><p>A senha é usada apenas nesta abertura e não é salva na conta.</p></form>}
    {error&&<div className="pdf-render-error" role="alert"><AlertCircle size={24}/><p>{error}</p><Button variant="outline" onClick={()=>void leave()}>Voltar aos meus PDFs</Button></div>}
    {(toolError||annotations.loadError||annotations.notice)&&<div className="sync-warning" role="alert"><AlertCircle size={18}/><span>{toolError||annotations.loadError||annotations.notice}</span>{annotations.loadError?<Button variant="outline" size="sm" onClick={()=>void annotations.reload()}>Carregar anotações</Button>:toolError?<button className="text-action" onClick={()=>setToolError('')}>Fechar aviso</button>:<button className="text-action" onClick={annotations.clearNotice}>Fechar aviso</button>}</div>}
    {Object.entries(annotations.operations).filter(([,operation])=>operation.error).map(([id,operation])=><div className="sync-warning" key={id} role="alert"><AlertCircle size={18}/><span>Anotação não salva: {operation.error}</span><Button variant="outline" size="sm" onClick={()=>void annotations.retry(id)}>Tentar salvar</Button><button className="text-action" onClick={()=>annotations.discard(id)}>Descartar alteração</button></div>)}
    <div className={'pdf-reader-workspace '+(listOpen?'with-notes':'')+(tutorOpen&&!listOpen?' with-tutor':'')}><div className="pdf-reading-main">
    <div {...palette.handlers} className="pdf-tools-region" data-vertical={palette.vertical} data-folded={folded}>
     {folded&&<button className="palette-expand" aria-label="Expandir ferramentas" onClick={()=>fold(false)}><PenLine size={20}/></button>}
     <div className="pdf-annotation-tools" role="group" aria-label="Ferramentas. Arraste para encaixar ou use Alt e as setas.">
      {([{id:'select',label:'Ler e selecionar',icon:MousePointer2},{id:'highlight',label:'Marca-texto',icon:Highlighter},{id:'line',label:'Sublinhar',icon:Underline},{id:'ink',label:'Caneta',icon:PenLine},{id:'erase',label:'Borracha',icon:Eraser},{id:'text',label:'Caixa de texto',icon:Type}] as const).map(item=>{
       const active=item.id===(menuTool==='ink'&&inkMode==='line'?'line':menuTool);
       return <button key={item.id} data-tool={item.id} className="pdf-tool-button" aria-label={item.label} title={item.label} aria-pressed={active} aria-expanded={item.id==='select'?undefined:active&&optionsOpen&&quick} disabled={gesturing||!pdf||item.id!=='select'&&!annotations.loaded} onClick={()=>{
        if(active){if(menuTool==='select')setOptionsOpen(false);else toggleQuick();return}
        setOptionsOpen(false);setToolError('');
        setTool(item.id==='line'?'ink':item.id);
        if(item.id==='ink'||item.id==='line')setInkMode(item.id==='line'?'line':'free');
       }}><item.icon size={20}/>{active&&item.id!=='select'&&item.id!=='erase'&&<span className="tool-swatch" aria-hidden="true" style={{background:pdfColorStyle(color).fill}}/>}</button>
      })}
      <div className="pdf-history-controls" role="group" aria-label="Histórico de alterações desta abertura"><button className="pdf-tool-button" disabled={!annotations.canUndo||gesturing} onClick={annotations.undo} aria-label="Desfazer" title="Desfazer (Ctrl/⌘ + Z)" aria-keyshortcuts="Control+z Meta+z"><Undo2 size={20}/></button><button className="pdf-tool-button" disabled={!annotations.canRedo||gesturing} onClick={annotations.redo} aria-label="Refazer" title="Refazer (Ctrl/⌘ + Shift + Z)" aria-keyshortcuts="Control+Shift+z Meta+Shift+z Control+y"><Redo2 size={20}/></button></div>
      <button ref={optionsToggle} className="pdf-tool-button" aria-label="Opções da barra" title="Opções da barra" aria-expanded={optionsOpen&&!quick} aria-controls="pdf-context-tools" onClick={()=>{setQuick(false);setOptionsOpen(quick||!optionsOpen)}}><MoreVertical size={20}/></button>
    </div>
    </div>
    {(optionsOpen||keepOptions)&&(!quick||menuTool!=='select')&&annotating&&<div className="palette-popup" inert={!optionsOpen} ref={escapeRef(closePalette,palette.popup)}>
      {quick?<div className="palette-quick" data-tool={menuTool} role="group" aria-label={quickTitle}>
      <div className="pdf-options-heading"><h2>{quickTitle}</h2><button type="button" className="icon-button" aria-label="Fechar opções da ferramenta" onClick={closePalette}><X size={18}/></button></div>
      {menuTool!=='erase'&&<PdfColorPicker favorites={preferences.favorites} onFavoritesChange={favorites=>updatePreferences({...preferences,favorites})} value={color} disabled={gesturing} onChange={setColor}/>}
      {menuTool==='text'&&<SizeControl font value={prefs.font} change={font=>patch({font})}/>}
      {menuTool==='ink'&&<SizeControl value={inkWidth} change={setInkWidth}/>}
      {menuTool==='erase'&&<><label className="pdf-brush-width">Apagar <select aria-label="Modo da borracha" value={eraserMode} disabled={gesturing} onChange={event=>setEraserMode(event.target.value as EraserMode)}><option value="stroke">Traço inteiro</option><option value="area">Apenas a área</option></select></label><fieldset className="eraser-sizes"><legend>Tamanho da borracha</legend>{[12,24,40,64].map(size=><button key={size} aria-pressed={size===eraserSize} disabled={gesturing} onClick={()=>setEraserSize(size)}><span aria-hidden="true" style={{width:size*.625,height:size*.625}}/>{({12:'Pequena',24:'Média',40:'Grande',64:'Extra'})[size]}</button>)}</fieldset></>}
      {menuTool==='ink'&&inkMode==='free'&&<label className="pdf-brush-width">Entrada <select aria-label="Entrada de anotação" value={inputMode} disabled={gesturing} onChange={event=>setInputMode(event.target.value as PdfInputMode)}><option value="pen">Caneta · dedo navega</option><option value="all">Caneta e dedo anotam</option></select></label>}
     </div>:<section id="pdf-context-tools" className="pdf-context-tools" aria-label="Opções da barra"><div className="pdf-options-heading"><h2>Opções da barra</h2><button className="icon-button" aria-label="Fechar opções da ferramenta" onClick={closePalette}><X size={20}/></button></div>
      <div className="palette-settings">
       <Button variant="outline" onClick={()=>{fold(true);setOptionsOpen(false)}}>Recolher</Button>
       <Button variant="outline" onClick={palette.rotate}>{palette.vertical?'Horizontal':'Vertical'}</Button>
       <Button variant="outline" onClick={palette.reset}>Centralizar no topo</Button>
      </div>
      <label className="pdf-brush-width">Entrada <select aria-label="Entrada de anotação" value={inputMode} disabled={gesturing} onChange={event=>setInputMode(event.target.value as PdfInputMode)}><option value="pen">Caneta · dedo navega</option><option value="all">Caneta e dedo anotam</option></select></label>
    </section>}</div>}

    {pdf&&engine?<PdfContinuous positionKey={key+':position'} resume={initialPage===undefined&&initialY===undefined} initialY={initialY} searchFocus={searchFocus} ref={viewport} inputMode={inputMode} pdf={pdf} engine={engine} initialPage={Math.min(openingPage,pdf.numPages)} zoom={zoom} rotation={rotation} tool={tool} color={color} inkWidth={inkWidth} inkMode={inkMode} eraserMode={eraserMode} eraserSize={eraserSize} onApply={applyMarks} spotlight={spot?.id} onGesture={setGesturing} onPenEraser={setPenEraser} annotations={annotations.items} pending={annotations.operations} enabled={annotations.loaded} onPage={displayed} onSelection={setSelection} onCreate={saveMark} onEdit={item=>setEditing(item.kind==='text'&&!item.text?{...item,font_size:prefs.font}:item)} onError={setToolError}/>:error?null:<div className="pdf-stage">{passwordPrompt?<p role="status">Aguardando senha</p>:<Loading area="page" progress={progress}/>}</div>}
    {selection&&!immersive&&annotations.loaded&&<QuickActions subject={initial.subject_id} read={()=>viewport.current?.read().filter((a):a is Highlight=>a.kind==='highlight')??[]} act={action}/>}
    {tutorEnabled&&pdf&&engine&&!panelOpen&&!selection&&!optionsOpen&&!searchOpen&&(!annotating||tool==='select')&&renderedPage===page&&!!plainText.trim()&&
     <QuickTutor pdf={initial.id} key={JSON.stringify([initial.id,page,plainText])} page={page} text={plainText} cue={cue} expand={warmup=>{
       if(immersive)exitFocus();
       setTutor({page,text:plainText,warmup});setTutorOpen(true);
     }}/>}
    {message&&<div role="status" className="pdf-toast">{message}</div>}
    <div className="pdf-reader-status" data-visible={!preferences.controlsHidden||minimalControlsVisible||jump}>
      <div className="pdf-minimal-pages"><button className="icon-button" disabled={!pdf||page<=1} onClick={()=>go(page-1)} aria-label="Página anterior"><ArrowLeft size={18}/></button><button className="pdf-position-chip" disabled={!pdf} onClick={()=>setJump(true)} aria-label={`Página ${page} de ${pdf?.numPages}. Ir para página`} aria-haspopup="dialog"><span style={{width:String(pdf?.numPages??1).length+'ch'}}>{page}</span><span aria-hidden="true">/</span><span>{pdf?.numPages??'—'}</span></button><button className="icon-button" disabled={!pdf||page>=pdf.numPages} onClick={()=>go(page+1)} aria-label="Próxima página"><ArrowRight size={18}/></button></div>
      <button className="icon-button step-zoom" aria-label="Diminuir zoom" onClick={()=>zoomBy(-25)}>−</button><select className="pdf-minimal-zoom" aria-label="Zoom de leitura" value={zoom} disabled={!pdf} onChange={event=>setZoom(event.target.value)}><option value="fit">Ajustar</option>{[50,75,100,125,150,175,200].map(value=><option key={value} value={value}>{value}%</option>)}</select><button className="icon-button step-zoom" aria-label="Aumentar zoom" onClick={()=>zoomBy(25)}>+</button>
    </div>

    </div>
    {side&&mini&&<button className="sb-restore" title="Restaurar caderno" aria-label="Restaurar caderno" onClick={()=>minimize(false)}><NotebookPen size={21}/></button>}
    <aside className="study-dock" data-book={side} hidden={!panelOpen||side&&mini}>
    <DockDivider onRatio={onRatio} userId={side?key:userId} book={side} reverse={side&&reverse}/>
    <div className="dock-tabs">{(['outline','annotations','book','cards','tutor'] as const).filter(k=>k!=='tutor'||tutorEnabled).map((key,i)=><button key={key} aria-pressed={key==='tutor'?tutorOpen&&!listOpen:listOpen&&notesTab===key} disabled={key==='tutor'&&(renderedPage!==page||!plainText.trim())} onClick={()=>{if(key==='tutor'){if(!tutorOpen||listOpen)openPageTutor();}else{setNotesTab(key);setTutorOpen(false);setListOpen(true)}}}>{['Sumário','Grifos','Cadernos','Flashcards','Tutor'][i]}</button>)}</div>
    {tutor&&tutorOpen&&!listOpen&&tutor.page!==page&&<div className="tutor-switch" role="status">Sessão da página {tutor.page}.<Button disabled={renderedPage!==page||!plainText.trim()} onClick={openPageTutor}>Estudar página {page}</Button><Button variant="outline" onClick={()=>go(tutor.page)}>Voltar à página {tutor.page}</Button><Button variant="outline" onClick={()=>setTutorOpen(false)}>Fechar</Button></div>}
    {tutorEnabled&&tutor&&<PdfTutor warmup={tutor.warmup} resume={(p,text,excerpt,pages)=>{go(p);setTutor({page:p,text,excerpt,pages})}} locate={quote=>{
      const link=pageMarks.find(m=>m.kind==='highlight'&&m.quote.includes(quote));
      if(link)locate(link.id);else{go(tutor.page);setSearchFocus({page:tutor.page,query:quote,occurrence:0})}
      if(window.matchMedia('(max-width:759px)').matches)setTutorOpen(false);
    }} pages={tutor.pages} pdfId={initial.id} focus={tutor.page===page&&!tutor.excerpt&&difficult?.kind==='highlight'?difficult.quote:undefined} key={JSON.stringify(tutor)} title={initial.title} page={tutor.page} text={tutor.text} excerpt={tutor.excerpt} open={tutorOpen&&!listOpen&&tutor.page===page} onClose={()=>setTutorOpen(false)} onReset={()=>{setTutor(null);setTutorOpen(false);}}/>}
    {side&&<PdfNotebook minimize={()=>minimize(true)} reverse={reverse} flip={()=>flip(x=>!x)} focus={doubleFocus}
      documents={documents} origin={consult?.origin} consult={(id,target)=>void consultPdf(id,target)} storage={key+':panel'} target={target} follow={follow} sync={setFollow} pdf={initial} page={page} ordered={orderedAnnotations} annotations={annotations}
      book={book} choose={chooseBook} colors={preferences.favorites} open={locate} card={createCard}
      full={()=>void study()} close={()=>{setListOpen(false);panelToggle.current?.focus()}}/>}
    {listOpen&&notesTab!=='book'&&<section data-tab={notesTab} id="pdf-annotation-list" className="pdf-annotation-list" tabIndex={-1} ref={escapeRef(()=>{setListOpen(false);panelToggle.current?.focus()})} aria-label="Anotações e flashcards deste PDF"><div className="pdf-annotation-list-heading"><h2>{notesTab==='outline'?'Sumário':notesTab==='cards'?'Flashcards deste PDF':'Grifos e notas'}</h2><button className="icon-button" aria-label="Fechar painel de anotações e flashcards" onClick={()=>{setListOpen(false);panelToggle.current?.focus();}}><X size={18}/></button></div>{notesTab==='cards'&&<button className="text-action" onClick={()=>void showCards()}><Layers size={15}/>Abrir coleção completa</button>}
    {notesTab==='annotations'&&<button className="text-action" disabled={!annotations.loaded||!!Object.keys(annotations.operations).length} onClick={()=>void annotations.reload()} title="Atualizar mantendo as ações compatíveis"><RefreshCw size={15}/>Atualizar grifos</button>}
    {notesTab==='outline'?(pdf&&<PdfOutline pdf={pdf} onGo={go}/>):notesTab==='annotations'?<>{!annotations.loaded?(annotations.loadError?<p role="alert">{annotations.loadError}</p>:<Loading area="panel" label="Carregando anotações"/>):!annotations.items.length?<p>Suas marcações, caixas de texto e sublinhados aparecerão aqui.</p>:<ul>{orderedAnnotations.slice(0,listLimit).map(item=><li key={item.id}><span className="pdf-annotation-swatch" style={{background:pdfColorStyle(item.color).fill}}/><button className="pdf-annotation-link" onClick={()=>go(item.page)}><strong>{annotationLabel(item)} · página {item.page}</strong><span>{item.kind==='highlight'?item.quote:item.kind==='text'?item.text:pdfColorStyle(item.color).label+' · '+(item.paths?'traço recortado':item.points.length===2?'linha reta':'traço à mão livre')}</span></button><div className="pdf-annotation-card-actions">{item.kind==='highlight'&&item.quote.trim()&&<button className="text-action" onClick={()=>{setTutor({page:item.page,text:item.quote,excerpt:true});setListOpen(false);setTutorOpen(true);}}>Praticar este trecho</button>}<button className="text-action" disabled={!!annotations.operations[item.id]} onClick={()=>setEditing(annotations.annotationPayload(item))}>Editar</button><button data-function="practice" className="text-action" disabled={!!annotations.operations[item.id]} onClick={()=>createCard(item.id)}><Layers size={15}/>Criar flashcard</button>{state.flashcards.some(card=>card.origin_annotation_id===item.id)&&<span className="pdf-pending-label">{state.flashcards.filter(card=>card.origin_annotation_id===item.id).length} cartão(ões)</span>}</div>{annotations.operations[item.id]&&<span className="pdf-pending-label">{annotations.operations[item.id].error?'Não salva':'Salvando…'}</span>}</li>)}</ul>}{annotations.items.length>listLimit&&<Button variant="outline" size="sm" onClick={()=>setListLimit(n=>n+100)}>Mostrar mais anotações</Button>}</>:<div data-function="practice" className="pdf-side-cards">{documentCards.length?documentCards.slice(0,cardLimit).map(card=><article key={card.id}><span className="flashcard-side-label">PERGUNTA</span><h3>{card.front}</h3><details><summary>Ver resposta</summary><p>{card.back}</p></details><button className="text-action" onClick={()=>go(card.source_page)}>Ver página {card.source_page}</button></article>):<p>Este PDF ainda não tem flashcards. Escolha uma anotação para criar o primeiro.</p>}{documentCards.length>cardLimit&&<Button variant="outline" onClick={()=>setCardLimit(n=>n+30)}>Mostrar mais cartões</Button>}<Button variant="outline" onClick={()=>setNotesTab('annotations')}><Plus size={16}/>Criar a partir de uma anotação</Button></div>}</section>}
    </aside></div>
    {jump&&pdf&&<Modal title="Ir para página" onClose={()=>setJump(false)}>
      <form className="reader-jump" onSubmit={event=>{
        event.preventDefault();
        const target=Number(new FormData(event.currentTarget).get('page'));
        if(Number.isInteger(target)&&target>=1&&target<=pdf.numPages){go(target);setJump(false)}
      }}>
        <input aria-label="Página" data-dialog-focus onFocus={e=>e.currentTarget.select()} required name="page" type="number" inputMode="numeric" min={1} max={pdf.numPages} defaultValue={page}/>
        <span>de {pdf.numPages}</span><Button type="submit">Ir</Button>
      </form>
    </Modal>}
    {cardSource&&<FlashcardEditor source={cardSource} onClose={()=>setCardSource(null)}/>}
    {preferenceError&&<p role="status" className="form-warning">{preferenceError}</p>}
    {editing&&<ReaderEditor rotation={rotation} favorites={preferences.favorites} onFavoritesChange={favorites=>updatePreferences({...preferences,favorites})} key={editing.id} input={editing} existing={annotations.items.some(item=>item.id===editing.id)} onCreateFlashcard={annotations.items.some(item=>item.id===editing.id)&&!annotations.operations[editing.id]?()=>createCard(editing.id):undefined} onClose={()=>setEditing(null)} onSave={annotations.save} onDelete={()=>annotations.remove(editing.id)}/>}
  </div>;
}
