import {decodeSamsungPage} from './samsung-page';
import {annotationInput,type AnnotationInput} from './pdf-annotations';
import {MAX_PDF_BYTES} from './pdf-types';

const unsupported='Formato do Samsung Notes não reconhecido. Exporte a nota com um único PDF original.';
function check(ok:unknown):asserts ok {if(!ok)throw Error(unsupported)}
// Read only the PDF and page records. Never extract archive paths to disk.
async function unpack(file:File){
 if(file.size>40*1024*1024)throw Error('O limite para arquivos .sdocx é 40 MB.');
 const data=await file.arrayBuffer(),v=new DataView(data);
 const u=(i:number)=>v.getUint32(i,true),short=(i:number)=>v.getUint16(i,true);
 let end=data.byteLength-22;
 while(end>=Math.max(0,data.byteLength-65557)&&u(end)!==0x06054b50)end--;
 check(end>=0&&u(end)===0x06054b50&&short(end+10)<=5000);
 let pos=u(end+16),budget=48*1024*1024,pdf:ArrayBuffer|undefined;
 const pages:DataView[]=[];
 let manifest:string|undefined;
 for(let i=0;i<short(end+10);i++){
  check(u(pos)===0x02014b50);
  const name=new TextDecoder().decode(new Uint8Array(data,pos+46,short(pos+28)));
  const off=u(pos+42),size=u(pos+24),compressed=u(pos+20),method=short(pos+10);
  pos+=46+short(pos+28)+short(pos+30)+short(pos+32);
  const isPdf=/\.pdf$/i.test(name);
  const prepared=name==='estudapro.json'&&/\.zip$/i.test(file.name);
  if(!isPdf&&!prepared&&!name.endsWith('.page'))continue;
  if(prepared)check(size<=4000000&&!manifest);
  check(u(off)===0x04034b50&&(method===0||method===8)&&!(short(off+6)&1));
  const start=off+30+short(off+26)+short(off+28);
  if(isPdf&&size>MAX_PDF_BYTES)throw Error('O PDF incorporado excede 20 MB.');
  budget-=size;check(budget>=0&&start+compressed<=end);
  const raw=new Uint8Array(size);
  if(method===0){check(compressed===size);raw.set(new Uint8Array(data,start,size))}
  else{
   const stream=file.slice(start,start+compressed).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
   let at=0;
   while(true){
    const part=await stream.read();if(part.done)break;
    if(at+part.value.length>size){await stream.cancel();throw Error(unsupported)}
    raw.set(part.value,at);at+=part.value.length;
   }
   check(at===size);
  }
  if(prepared)manifest=new TextDecoder().decode(raw);else if(isPdf){check(!pdf);pdf=raw.buffer}else pages.push(new DataView(raw.buffer));
 }
 check(pdf&&(pages.length||manifest));
 return {pdf,pages,manifest};
}
async function uuid(data:ArrayBuffer|string){
 const digest=await crypto.subtle.digest('SHA-256',typeof data==='string'?new TextEncoder().encode(data):data);
 const h=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
 return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-8'+h.slice(17,20)+'-'+h.slice(20,32);
}
export async function importSamsung(file:File,user:string,progress:(s:string)=>void){
 const {pdf,pages,manifest}=await unpack(file);
 const id=await uuid(user+':sdocx:'+await uuid(pdf));
 const original=new File([pdf],file.name.replace(/\.(sdocx|zip)$/i,'.pdf'),{type:'application/pdf'});
 if(manifest){
  const data=JSON.parse(manifest);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pdf)),v=>v.toString(16).padStart(2,'0')).join('');
  if(hash!==data.sha256)throw Error('O resumo de grifos não corresponde ao PDF.');
  const items=annotationInput.array().min(1).max(2000).parse(data.items);
  for(const item of items){
   check(item.kind==='highlight');
   item.id=await uuid(id+':'+item.page+':'+item.id);
  }
  check(new Set(items.map(i=>i.id)).size===items.length);
  return {id,original,items,skipped:0};
 }
 const engine=await import('pdfjs-dist/legacy/build/pdf.mjs');
 engine.GlobalWorkerOptions.workerSrc='/pdfjs/pdf.worker.min.mjs?compat=1&v='+engine.version;
 const task=engine.getDocument({data:new Uint8Array(pdf),standardFontDataUrl:'/pdfjs/standard_fonts/',cMapUrl:'/pdfjs/cmaps/',cMapPacked:true,enableXfa:false});
 const items:AnnotationInput[]=[];
 let skipped=0;
 try{
  const doc=await task.promise;
  const records=pages.map(decodeSamsungPage).filter(r=>!!r).sort((a,b)=>a.page-b.page);
  check(records.length===doc.numPages&&records.every((r,i)=>r.page===i+1));
  for(const {page,marks} of records){
   if(!marks.length)continue;
   progress('Analisando página '+page+' de '+doc.numPages+'…');
   const p=await doc.getPage(page),view=p.getViewport({scale:1});
   const indexed=await pdfWords(p,view);
   for(const {uid,color,...rect} of marks.sort((a,b)=>a.y-b.y||a.x-b.x)){
    const quote=indexed.filter(w=>w.x>=rect.x&&w.x<=rect.x+rect.width&&w.y>=rect.y&&w.y<=rect.y+rect.height).map((w,i,list)=>
      (i&&! (w.join&&list[i-1].index===w.index-1)?' ':'')+w.text
    ).join('').replace(/ +([,.;:!?])/g,'$1');
    if(!quote||quote.length>4000){skipped++;continue}
    items.push(annotationInput.parse({id:await uuid(id+':'+page+':'+uid),kind:'highlight',page,color,rects:[rect],quote}));
    if(items.length>2000)throw Error('O limite é de 2.000 grifos por PDF.');
   }
   p.cleanup();
  }
  if(!items.length){
   const reason=skipped?skipped+' traços encontrados, mas sem texto correspondente.':'Nenhum traço de marca-texto compatível nos registros desta nota.';
   throw Error(reason+' Nenhum PDF foi alterado. Diagnóstico SN4: '+doc.numPages+' páginas, '+pages.length+' registros, '+file.size+' bytes.');
  }
  return {id,original,items,skipped};
 }finally{await task.destroy()}
}

import type {PDFPageProxy} from 'pdfjs-dist';
async function pdfWords(p:PDFPageProxy,view:ReturnType<PDFPageProxy['getViewport']>){
   const content=await p.getTextContent();
   let previous:{end:number;baseline:number;height:number}|undefined;
   const words=content.items.flatMap(item=>{
    if(!('str' in item))return [];
    if(!item.str.trim()){if(item.hasEOL||item.str.length)previous=undefined;return []}
    const [x,y]=view.convertToViewportPoint(item.transform[4],item.transform[5]);
    // PDF.js may split a single word across runs with different fonts.
    const join=!!previous&&!/^\s/.test(item.str)&&
      Math.abs(y-previous.baseline)<item.height*.25&&
      Math.abs(x-previous.end)<Math.min(item.height,previous.height)*.12;
    previous=item.hasEOL||/\s$/.test(item.str)?undefined:{end:x+item.width,baseline:y,height:item.height};
    return Array.from(item.str.matchAll(/\S+/g),m=>({
     join:join&&m.index===0,text:m[0],x:(x+item.width*(m.index!+m[0].length/2)/item.str.length)/view.width,
     y:(y-item.height*.35)/view.height
    }));
   });
   return words.map((word,index)=>({...word,index}));

}

// Only standard Highlight annotations with text and valid quadrilaterals are converted.
export async function importNative(file:File,user:string,progress:(s:string)=>void){
 const bytes=await file.arrayBuffer();
 const id=await uuid(user+':native:'+await uuid(bytes));
 const engine=await import('pdfjs-dist/legacy/build/pdf.mjs');
 engine.GlobalWorkerOptions.workerSrc='/pdfjs/pdf.worker.min.mjs?compat=1&v='+engine.version;
 const task=engine.getDocument({data:new Uint8Array(bytes),standardFontDataUrl:'/pdfjs/standard_fonts/',cMapUrl:'/pdfjs/cmaps/',cMapPacked:true,enableXfa:false});
 const items:AnnotationInput[]=[],native:Record<string,string>={};
 let skipped=0;
 try{
  const doc=await task.promise;
  for(let page=1;page<=doc.numPages;page++){
   progress('Procurando grifos · '+page+' de '+doc.numPages);
   const p=await doc.getPage(page);
   try{
    const annotations=(await p.getAnnotations({intent:'display'})).filter(a=>a.subtype==='Highlight'&&!(a.annotationFlags&34));
    if(!annotations.length)continue;
    const view=p.getViewport({scale:1}),words=await pdfWords(p,view);
    for(const mark of annotations){
     const pts=mark.quadPoints as Float32Array;
     if(!pts?.length||pts.length%8||pts.length>1600||!mark.id){skipped++;continue}
     const rects:import('./pdf-annotations').PdfRect[]=[];
     for(let i=0;i<pts.length;i+=8){
      const [a,b]=view.convertToViewportPoint(pts[i],pts[i+1]);
      const [c,d]=view.convertToViewportPoint(pts[i+6],pts[i+7]);
      const x=Math.max(0,Math.min(a,c)/view.width),y=Math.max(0,Math.min(b,d)/view.height);
      rects.push({x,y,width:Math.min(1,Math.max(a,c)/view.width)-x,height:Math.min(1,Math.max(b,d)/view.height)-y});
     }
     const quote=words.filter(w=>rects.some(r=>w.x>=r.x&&w.x<=r.x+r.width&&w.y>=r.y&&w.y<=r.y+r.height))
       .map((w,i,list)=>(i&&!(w.join&&list[i-1].index===w.index-1)?' ':'')+w.text).join('');
     const color=mark.color?.length===3?'#'+Array.from(mark.color as Uint8Array,v=>v.toString(16).padStart(2,'0')).join(''):'yellow';
     const uid=await uuid(id+':'+page+':'+mark.id);
     const parsed=annotationInput.safeParse({id:uid,kind:'highlight',page,color,rects,quote});
     if(!parsed.success){skipped++;continue}
     native[uid]=mark.id;items.push(parsed.data);
     if(items.length>2000)throw Error('O PDF ultrapassa o limite de 2.000 grifos. Importe sem converter as marcações.');
    }
   }finally{p.cleanup()}
  }
  return {id,original:file,items,skipped,native};
 }finally{await task.destroy()}
}
