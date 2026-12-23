import {useEffect,useState} from 'react';
import {pdfColorSchema,type PdfColor} from '@/lib/pdf-annotations';

type Settings={highlight:PdfColor;line:PdfColor;ink:PdfColor;text:PdfColor;lineWidth:number;inkWidth:number;font:number;eraser:number};
const defaults:Settings={highlight:'yellow',line:'purple',ink:'blue',text:'yellow',lineWidth:2,inkWidth:2,font:16,eraser:24};
export function useToolDefaults(user:string){
 const key='estudapro:tools:v1:'+user;
 const [values,set]=useState<Settings>(()=>{
  const initial={...defaults};
  try{
   const raw=JSON.parse(localStorage.getItem(key)||'{}');
   for(const k of ['highlight','line','ink','text'] as const){
    const color=pdfColorSchema.safeParse(raw[k]);if(color.success)initial[k]=color.data;
   }
   for(const k of ['inkWidth','lineWidth'] as const)if(Number.isInteger(raw[k])&&raw[k]>=1&&raw[k]<=8)initial[k]=raw[k];
   if(Number.isInteger(raw.font)&&raw.font>=10&&raw.font<=32)initial.font=raw.font;
   if([12,24,40,64].includes(raw.eraser))initial.eraser=raw.eraser;
  }catch{}
  return initial;
 });
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(values))}catch{}},[values,key]);
 return {values,patch:(delta:Partial<Settings>)=>set(current=>({...current,...delta}))};
}
