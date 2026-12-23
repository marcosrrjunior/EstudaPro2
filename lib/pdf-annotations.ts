import {colorName} from './pdf-color-names';
import {z} from 'zod';

export const PDF_COLORS = {
  yellow: {label:'Amarelo', fill:'#facc15', ink:'#a16207', paper:'#fef9c3'},
  green: {label:'Verde', fill:'#4ade80', ink:'#15803d', paper:'#dcfce7'},
  blue: {label:'Azul', fill:'#60a5fa', ink:'#1d4ed8', paper:'#dbeafe'},
  pink: {label:'Rosa', fill:'#f472b6', ink:'#be185d', paper:'#fce7f3'},
  purple: {label:'Roxo', fill:'#c084fc', ink:'#7e22ce', paper:'#f3e8ff'},
} as const;
export const pdfColorSchema=z.union([z.enum(['yellow','green','blue','pink','purple']),z.string().regex(/^#[0-9a-fA-F]{6}$/).transform(value=>value.toLowerCase() as `#${string}`)]);
export type PdfColor = z.infer<typeof pdfColorSchema>;
export const DEFAULT_PDF_FAVORITES:PdfColor[]=['yellow','green','blue','pink','purple'];
export function pdfColorStyle(color:PdfColor){
  if(color in PDF_COLORS)return PDF_COLORS[color as keyof typeof PDF_COLORS];
  const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  const light=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.179;
  return {label:colorName(color),fill:color,ink:color,paper:light?'#111827':'#ffffff'};
}
export const pdfReaderPreferencesKey=(userId:string)=>'estudapro:pdf-reader:'+encodeURIComponent(userId);
export function parsePdfReaderPreferences(raw:string|null):{favorites:PdfColor[];controlsHidden:boolean}{
  const fallback={favorites:[...DEFAULT_PDF_FAVORITES],controlsHidden:true};
  try {const data=JSON.parse(raw??'null');const parsed=z.object({favorites:z.array(pdfColorSchema).length(5),controlsHidden:z.boolean()}).safeParse(data);return parsed.success?parsed.data:fallback;}catch{return fallback;}
}
export type Point = {x:number;y:number};
export type PdfRect = Point & {width:number;height:number};
const unit = z.number().finite().min(0).max(1);
const point = z.object({x:unit,y:unit}).strict();
const rect = z.object({x:unit,y:unit,width:unit.gt(0),height:unit.gt(0)}).strict()
  .refine(r=>r.x+r.width<=1.000001&&r.y+r.height<=1.000001,'A anotação deve ficar dentro da página.');
const common = {id:z.string().uuid(),page:z.number().int().min(1).max(100000),color:pdfColorSchema};
const inkPaths=z.array(z.array(point).min(2).max(800)).min(1).max(128).refine(paths=>paths.reduce((n,path)=>n+path.length,0)<=1200,'O traço ficou muito fragmentado. Apague o traço inteiro ou desfaça o último recorte.');
export const annotationInput = z.discriminatedUnion('kind',[
  z.object({...common,kind:z.literal('highlight'),comment:z.string().trim().max(2500).optional(),rects:z.array(rect).min(1).max(200),quote:z.string().trim().min(1).max(4000)}).strict(),
  z.object({...common,kind:z.literal('text'),rect,text:z.string().trim().min(1).max(2000),font_size:z.number().int().min(10).max(32)}).strict(),
  z.object({...common,kind:z.literal('ink'),points:z.array(point).min(2).max(800),paths:inkPaths.optional(),width:z.number().min(1).max(8)}).strict(),
]);
export type AnnotationInput = z.infer<typeof annotationInput>;
export type InkAnnotation = Extract<AnnotationInput,{kind:'ink'}>;
export function inkPathsOf(ink:InkAnnotation):Point[][] {return ink.paths??[ink.points];}
export type PdfAnnotation = AnnotationInput & {revision:number;created_at:string;updated_at:string};
export const annotationUpdate = z.object({annotation:annotationInput,revision:z.number().int().min(0)}).strict();
export const annotationDelete = z.object({revision:z.number().int().min(0)}).strict();
export function annotationPayload(value:PdfAnnotation):AnnotationInput {
  const {revision,created_at,updated_at,...input}=value;void revision;void created_at;void updated_at;return input;
}

// Coordinates are normalized against the page's original display orientation.
// UI rotation and zoom never change the saved geometry.
export function rotatePoint(p:Point,rotation:number):Point {
  switch((rotation%360+360)%360){case 90:return {x:1-p.y,y:p.x};case 180:return {x:1-p.x,y:1-p.y};case 270:return {x:p.y,y:1-p.x};default:return {...p};}
}
export function rotateRect(r:PdfRect,rotation:number):PdfRect {
  const corners=[clampPoint(rotatePoint(r,rotation)),clampPoint(rotatePoint({x:r.x+r.width,y:r.y+r.height},rotation))];
  return {x:Math.min(corners[0].x,corners[1].x),y:Math.min(corners[0].y,corners[1].y),width:Math.abs(corners[1].x-corners[0].x),height:Math.abs(corners[1].y-corners[0].y)};
}
export function clampPoint(p:Point):Point {return {x:Math.max(0,Math.min(1,p.x)),y:Math.max(0,Math.min(1,p.y))};}
export function fitRect(r:PdfRect):PdfRect {
  const width=Math.max(.01,Math.min(1,r.width)),height=Math.max(.01,Math.min(1,r.height));
  return {width,height,x:Math.max(0,Math.min(1-width,r.x)),y:Math.max(0,Math.min(1-height,r.y))};
}
// Merge only touching fragments on the same text line; never paint across columns.
export function mergeTextRects(rects:PdfRect[],pageAspect=1):PdfRect[] {
  const result:PdfRect[]=[];
  for(const rect of [...rects].sort((a,b)=>a.y-b.y||a.x-b.x)){
    const line=result.find(r=>Math.abs(r.y-rect.y)<Math.min(r.height,rect.height)*.25&&Math.abs(r.height-rect.height)<Math.max(r.height,rect.height)*.35&&Math.max(rect.x-r.x-r.width,r.x-rect.x-rect.width)<=Math.min(r.height,rect.height)*.65*pageAspect);
    if(line){const right=Math.max(line.x+line.width,rect.x+rect.width),bottom=Math.max(line.y+line.height,rect.y+rect.height);line.x=Math.min(line.x,rect.x);line.y=Math.min(line.y,rect.y);line.width=right-line.x;line.height=bottom-line.y;}
    else result.push({...rect});
  }
  return result;
}

export type PageSize={width:number;height:number};
export type PageLayout=PageSize & {top:number;scale:number};
export function pdfLayout(total:number,sizes:Record<number,PageSize>,fallback:PageSize,width:number,zoom:string,rotation:number) {
  const pages:PageLayout[]=[];let top=0,maxWidth=width;
  for(let i=1;i<=total;i++){
    const original=sizes[i]??fallback,base=rotation%180?{width:original.height,height:original.width}:original;
    const scale=Math.max(.1,Math.min(5,zoom==='fit'?width/base.width:Number(zoom)/100*96/72));
    const size={width:base.width*scale,height:base.height*scale,scale,top};pages.push(size);top+=size.height+20;maxWidth=Math.max(maxWidth,size.width);
  }
  return {pages,height:Math.max(0,top-20),width:maxWidth};
}
export function pageAtOffset(pages:PageLayout[],offset:number) {
  let low=0,high=pages.length-1;
  while(low<high){const mid=Math.ceil((low+high)/2);if(pages[mid].top<=offset)low=mid;else high=mid-1;}
  return low;
}

// Match the notebook's line grouping, independently of import order.
export function annotationsInReadingOrder<T extends AnnotationInput>(items:readonly T[]):T[]{
 const entries=items.map(item=>{
  const anchor=item.kind==='highlight'?item.rects[0]:item.kind==='text'?item.rect:(item.paths?.[0]?.[0]??item.points[0]);
  return {item,x:anchor.x,y:anchor.y,line:anchor.y};
 });
 const tie=(a:typeof entries[number],b:typeof entries[number])=>a.item.id.localeCompare(b.item.id);
 entries.sort((a,b)=>a.item.page-b.item.page||a.y-b.y||a.x-b.x||tie(a,b));
 let previous:typeof entries[number]|undefined;
 for(const entry of entries){
  if(entry.item.kind!=='highlight')continue;
  if(previous?.item.kind==='highlight'&&previous.item.page===entry.item.page&&
    entry.y-previous.y<Math.min(entry.item.rects[0].height,previous.item.rects[0].height)*.45){
   entry.line=previous.line;
  }
  previous=entry;
 }
 return entries.sort((a,b)=>a.item.page-b.item.page||a.line-b.line||a.x-b.x||a.y-b.y||tie(a,b)).map(e=>e.item);
}
