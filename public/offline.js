import {getDocument,GlobalWorkerOptions,TextLayer} from '/pdfjs/pdf.min.mjs';
GlobalWorkerOptions.workerSrc='/pdfjs/pdf.worker.min.mjs';
const $=id=>document.getElementById(id),show=text=>$('status').textContent=text;
const panel=$('panel'),encoder=new TextEncoder(),random=n=>crypto.getRandomValues(new Uint8Array(n));
let flushTimer,db,key,salt,state,pdf,busy=false,view='lib',cardIndex=0;
function store(mode,fn){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('vault',mode),req=fn(tx.objectStore('vault'));
  tx.oncomplete=()=>resolve(req.result);
  tx.onabort=()=>reject(Error('Não foi possível gravar neste dispositivo. Verifique o espaço livre.'));
 });
}
const get=id=>store('readonly',s=>s.get(id));
async function seal(bytes){
 const iv=random(12);
 return {iv,salt,bytes:await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes)};
}
const openBytes=row=>crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv},key,row.bytes);
async function save(next,file){
 const data=await seal(encoder.encode(JSON.stringify(next)));
 await store('readwrite',s=>{if(file)s.put(file.bytes,file.id);return s.put(data,'index')});
 state=next;
}
async function api(path,options={},binary=false){
 const response=await fetch('/api/'+path,{...options,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(binary?90000:15000),
  headers:{...(state?{'X-EstudaPro-Owner':encodeURIComponent(state.owner)}:{}),...(options.body?{'Content-Type':'application/json'}:{})}});
 if(response.status===401||response.status===403)throw Error('Entre na conta original no site e tente sincronizar novamente.');
 if(binary&&response.ok&&response.status===200&&response.headers.get('content-type')?.includes('application/pdf'))return response.arrayBuffer();
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Confira sua conexão e entre novamente no site.');
 const result=await response.json();
 if(!response.ok){
  if(response.status===409&&options.method==='PATCH'&&result.document?.current_page===JSON.parse(options.body).current_page)return result;
  throw Object.assign(Error(result.error||'A alteração local foi mantida.'),{status:response.status});
 }
 return result;
}
const pending=()=>state.queue.length+' alteração(ões) pendente(s).';
async function run(fn){
 if(busy){show('Aguarde a operação atual terminar.');return;}
 busy=true;
 try{await fn()}catch(e){show((e instanceof TypeError?'Sem conexão ou serviço indisponível.':e.message)+' '+(state?pending():''))}
 finally{busy=false}
}
function el(tag,text,parent=panel,cls=''){
 const node=document.createElement(tag);node.className=cls;node.textContent=text;parent.append(node);return node;
}
function button(label,fn,parent=panel,cls=''){
 const b=el('button',label,parent,cls);b.onclick=()=>run(fn);return b;
}
function reset(name,title){
 view=name;panel.replaceChildren();el('h2',title);
 if(pdf&&name!=='reader'){void pdf.destroy();pdf=null}
}
function library(){
 reset('lib','Neste computador');
 el('p','Abra os materiais salvos ou escolha um PDF para baixar. Os flashcards são baixados ao sincronizar.');
 for(const doc of state.docs){
  const row=el('div','',panel,'row');
  el('strong',doc.title,row);
  if(state.marks[doc.id])button('Abrir · p. '+(doc.current_page||1),()=>read(doc.id),row);
  else button('Baixar · '+(doc.bytes/1048576).toFixed(1)+' MB',()=>download(doc),row);
 }
}
async function marksFor(id){
 const rows=[];let after;
 do{
  const part=await api('pdfs/'+id+'/annotations'+(after?'?after='+encodeURIComponent(after):''));
  rows.push(...part.annotations);after=part.next;
 }while(after);
 return rows;
}
async function download(doc){
 show('Salvando '+doc.title+'…');
 const raw=await api('pdfs/'+doc.id+'/content',{},true);
 if(raw.byteLength!==doc.bytes)throw Error('Download incompleto.');
 const marks=await marksFor(doc.id);
 await save({...state,marks:{...state.marks,[doc.id]:marks}},{id:doc.id,bytes:await seal(raw)});
 library();show('PDF disponível offline. '+pending());
}
function notes(){
 reset('notes','Grifos dos PDFs salvos');
 for(const doc of state.docs){
  const marks=(state.marks[doc.id]||[]).filter(m=>m.kind==='highlight').sort((a,b)=>a.page-b.page||a.rects[0].y-b.rects[0].y||a.rects[0].x-b.rects[0].x);
  if(marks.length)el('h3',doc.title);
  for(const m of marks){const row=el('div','',panel,'row');button('Pág. '+m.page,()=>read(doc.id,m.page),row);el('div',m.quote,row)}
 }
}
async function enqueue(next,op){
 await save({...next,queue:[...next.queue,op]});
 show('Salvo localmente. '+pending());
 clearTimeout(flushTimer);
 if(navigator.onLine)flushTimer=setTimeout(()=>run(()=>sync(false)),1200);
}
function cards(){
 reset('cards','Flashcards');
 const graded=new Set(state.queue.filter(o=>o.type==='grade').map(o=>o.id));
 const list=state.cards.filter(c=>!graded.has(c.id));
 if(!list.length){el('p','Nenhum cartão disponível. Sincronize para atualizar.');return}
 cardIndex%=list.length;
 const c=list[cardIndex];
 el('p',(cardIndex+1)+' de '+list.length+' · '+(c.source_title||'Revisão'));
 el('article',c.front);
 const reveal=button('Ver resposta',()=>{
  reveal.remove();el('article',c.back);
  const row=el('div','',panel,'row');
  for(const [grade,label] of Object.entries({again:'Não lembrei',hard:'Difícil',good:'Bom',easy:'Fácil'})){
   button(label,async()=>{
    if(!state.cards.some(row=>row.id===c.id&&row.revision===c.revision)){cards();throw Error('Cartão atualizado. Confira a pergunta novamente.')}
    await enqueue(state,{type:'grade',id:c.id,body:{action:'reviewFlashcard',id:c.id,data:{revision:c.revision,operation_id:crypto.randomUUID(),result:grade==='again'?'forgot':'remembered',grade}}});
    cards();
   },row);
  }
 },panel,'primary');
 button('Pular',()=>{cardIndex++;cards()});
}
async function sync(refresh=true){
 if(!navigator.onLine){show('Sem conexão. '+pending());return}
 show('Sincronizando…');
 const who=await api('state?scope=identity');
 if(who.owner!==state.owner)throw Error('A conta aberta não corresponde à cópia.');
 let conflicts=0;
 for(const op of [...state.queue]){
  if(op.conflict){conflicts++;continue}
  const position=op.type==='page';
  const path=op.type==='grade'?'actions':'pdfs/'+op.id+(position?'':'/annotations');
  let result;
  try{result=await api(path,{method:position?'PATCH':'POST',body:JSON.stringify(op.body)})}
  catch(e){
   if(![400,404,409,413].includes(e.status))throw e;
   await save({...state,queue:state.queue.map(o=>o===op?{...o,conflict:e.message}:o)});
   conflicts++;continue;
  }
  if(position?result.document?.id!==op.id:op.type==='mark'?result.annotation?.id!==op.body.id:!result.ok)throw Error('Resposta não confirmada.');
  const next={...state,queue:state.queue.filter(o=>o!==op)};
  if(position)next.docs=state.docs.map(d=>d.id===op.id?{...d,revision:result.document.revision}:d);
  if(op.type==='grade')next.cards=state.cards.filter(c=>c.id!==op.id);
  await save(next);
 }
 if(conflicts){
  show('Há alterações em conflito. Sua cópia foi mantida.');
  reset('conflicts','Conferir alterações');
  for(const op of state.queue){
   const card=state.cards.find(c=>c.id===op.id),doc=state.docs.find(d=>d.id===op.id);
   const description=op.type==='grade'?card?.front+' · '+op.body.data.grade:doc?.title+' · pág. '+(op.body.page||op.body.current_page)+' '+(op.body.quote||'');
   el('article',description);el('p',op.conflict);
   button('Tentar novamente',async()=>{
    await save({...state,queue:state.queue.map(o=>o===op?{...o,conflict:null}:o)});await sync();
   });
   button('Usar versão da conta',async()=>{
    if(!confirm('Descartar esta alteração local e usar a cópia da conta?'))return;
    await save({...state,queue:state.queue.filter(o=>o!==op)});await sync();
   });
  }
  return;
 }
 if(!refresh){show('Alterações enviadas.');return}
 if(view==='conflicts')library();
 const {documents}=await api('pdfs'),{flashcards}=await api('state?scope=reader');
 const marks={};
 for(const d of documents)if(state.marks[d.id])marks[d.id]=await marksFor(d.id);
 const removed=Object.keys(state.marks).filter(id=>!marks[id]);
 await save({...state,docs:documents,cards:flashcards,marks});
 for(const id of removed)await store('readwrite',s=>s.delete(id));
 if(view==='lib')library();else if(view==='notes')notes();else if(view==='cards'&&!panel.querySelector('article'))cards();
 show('Sincronizado às '+new Date().toLocaleTimeString('pt-BR')+'.');
}
async function read(id,requested){
 const doc=state.docs.find(d=>d.id===id);
 if(!doc)throw Error('Documento não disponível.');
 const number=requested||doc.current_page||1;
 if(!pdf||view!=='reader'||pdf.epId!==id){
  if(pdf)await pdf.destroy();
  const data=await openBytes(await get(id));
  pdf=await getDocument({data,standardFontDataUrl:'/pdfjs/standard_fonts/',useWorkerFetch:false}).promise;pdf.epId=id;
 }
 if(!Number.isInteger(number)||number<1||number>pdf.numPages)throw Error('Página inválida.');
 const page=await pdf.getPage(number);
 reset('reader',doc.title);
 const tools=el('div','',panel,'row tools');
 button('Anterior',()=>read(id,number-1),tools).disabled=number===1;
 const field=el('input','',tools);field.type='number';field.min=1;field.max=pdf.numPages;field.value=number;field.style.width='96px';field.setAttribute('aria-label','Página');
 el('span','de '+pdf.numPages,tools);
 field.onchange=()=>run(()=>read(id,Number(field.value)));
 button('Próxima',()=>read(id,number+1),tools).disabled=number===pdf.numPages;
 const sheet=el('div','',panel,'sheet');
 const scale=Math.min(sheet.clientWidth/page.getViewport({scale:1}).width,2);
 const vp=page.getViewport({scale});
 sheet.style.width=vp.width+'px';sheet.style.height=vp.height+'px';
 sheet.style.setProperty('--total-scale-factor',String(scale*page.userUnit));
 sheet.style.setProperty('--scale-factor',String(scale));
 const canvas=el('canvas','',sheet),ratio=Math.min(2,Math.sqrt(5000000/(vp.width*vp.height)));
 canvas.width=vp.width*ratio;canvas.height=vp.height*ratio;
 await page.render({canvas,viewport:vp,transform:[ratio,0,0,ratio,0,0]}).promise;
 const layer=el('div','',sheet,'textLayer'),overlay=el('div','',sheet,'overlay');
 await new TextLayer({container:layer,viewport:vp,textContentSource:page.streamTextContent()}).render();
 function draw(mark){
  for(const r of mark.rects){
   const i=el('i','',overlay);
   Object.assign(i.style,{left:r.x*100+'%',top:r.y*100+'%',width:r.width*100+'%',height:r.height*100+'%',background:({yellow:'#facc15',blue:'#60a5fa',pink:'#f472b6',green:'#4ade80',purple:'#c084fc'})[mark.color]||mark.color});
  }
 }
 for(const m of state.marks[id]||[])if(m.page===number&&m.kind==='highlight')draw(m);
 const high=button('Grifar seleção',async()=>{
  const selection=getSelection(),quote=selection.toString().trim();
  if(!state.marks[id])throw Error('O documento não está mais na conta.');
  if(!quote||quote.length>4000||!layer.contains(selection.anchorNode)||!layer.contains(selection.focusNode))throw Error('Selecione até 4.000 caracteres na página.');
  const b=sheet.getBoundingClientRect();
  const rects=[...selection.getRangeAt(0).getClientRects()].map(r=>{
   const x=Math.max(0,(r.left-b.left)/b.width),y=Math.max(0,(r.top-b.top)/b.height);
   return {x,y,width:Math.min(1-x,r.width/b.width),height:Math.min(1-y,r.height/b.height)};
  }).filter(r=>r.width>0&&r.height>0);
  if(!rects.length||rects.length>200)throw Error('Selecione um trecho menor.');
  const mark={kind:'highlight',id:crypto.randomUUID(),color:'yellow',page:number,quote,rects};
  await enqueue({...state,marks:{...state.marks,[id]:[...state.marks[id],mark]}},{type:'mark',id,body:mark});
  draw(mark);selection.removeAllRanges();
 },tools,'primary');
 high.onmousedown=e=>e.preventDefault();
 window.scrollTo(0,0);
 if(doc.current_page!==number||!doc.total_pages){
  const body={current_page:number,total_pages:pdf.numPages,revision:doc.revision};
  const queue=state.queue.filter(o=>o.type!=='page'||o.id!==id);
  await enqueue({...state,queue,docs:state.docs.map(d=>d.id===id?{...d,current_page:number,total_pages:pdf.numPages}:d)},{type:'page',id,body});
 }
}
async function start(){
 if(!navigator.serviceWorker||!navigator.locks||!crypto.subtle)throw Error('Use o Microsoft Edge em uma conexão segura.');
 if(!navigator.serviceWorker.controller?.scriptURL.endsWith('/ep-sw.js')){
  const reg=await navigator.serviceWorker.register('/ep-sw.js');
  if(reg.installing)reg.installing.onstatechange=e=>{if(e.target.state==='redundant')show('Não foi possível preparar o modo offline. Reabra com conexão.')};
  await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Não foi possível instalar o modo offline. Verifique a conexão e recarregue.')),30000))]);
 }else if(navigator.onLine)navigator.serviceWorker.register('/ep-sw.js').catch(()=>{});
 db=await new Promise((resolve,reject)=>{
  const req=indexedDB.open('estudapro-desktop-1',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('vault');
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
 const old=await get('index');
 $('gate').hidden=false;show('');
 if(!old){const repeat=document.querySelector('input').cloneNode();repeat.placeholder='Confirmar senha local';repeat.setAttribute('aria-label',repeat.placeholder);document.querySelector('input').after(repeat)}
 if(old){
  $('title').textContent='Desbloquear cópia offline';
  $('hint').textContent='Digite a senha local deste dispositivo. A sincronização exige a mesma conta do site.';
 }
 document.querySelector('form').onsubmit=e=>{
  e.preventDefault();
  run(async()=>{
   const input=e.target.querySelector('input');
   if(!old&&input.value!==input.nextElementSibling.value)throw Error('As senhas não coincidem.');
   salt=old?.salt||random(16);
   const base=await crypto.subtle.importKey('raw',encoder.encode(input.value),'PBKDF2',false,['deriveKey']);
   key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
   for(const field of document.querySelectorAll('input'))field.value='';
   if(old){
    try{state=JSON.parse(new TextDecoder().decode(await openBytes(old)))}catch{throw Error('Senha incorreta ou cópia ilegível.')}
   }else{
    const {owner}=await api('state?scope=identity');
    if(!owner)throw Error('Entre no site antes de preparar a cópia.');
    await save({owner,docs:[],marks:{},cards:[],queue:[]});
    navigator.storage.persist?.().catch(()=>{});
   }
   $('gate').hidden=true;$('desk').hidden=false;library();await sync();
  });
 };
 for(const [id,fn] of Object.entries({lib:library,cards,notes,sync,lock:()=>location.reload(),clear:async()=>{
  if(state.queue.length)throw Error('Sincronize antes de remover a cópia.');
  if(confirm('Remover PDFs e cartões deste computador? Os originais permanecem na conta.')){
   await store('readwrite',s=>s.clear());location.reload();
  }
 }}))$(id).onclick=()=>run(fn);
 addEventListener('online',()=>{if(state)run(sync)});
 addEventListener('offline',()=>{if(state)show('Sem conexão. '+pending())});
 setInterval(()=>{if(state?.queue.some(o=>!o.conflict)&&navigator.onLine&&document.visibilityState==='visible')run(sync)},60000);
}
if(navigator.locks)navigator.locks.request('estudapro-offline-v1',{ifAvailable:true},async lock=>{
 if(!lock)return show('Feche a outra janela offline e recarregue.');
 await start();await new Promise(()=>{});
}).catch(e=>show(e.message));
else show('Modo offline indisponível neste navegador.');
