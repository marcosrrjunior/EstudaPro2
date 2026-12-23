import type {PdfColor} from './pdf-annotations';
export type Highlight={comment?:string;section:string|null;id:string;pdf_id:string;page:number;title:string;quote:string;color:PdfColor;revision:number};
export const defaults={font:'Georgia',size:20,line:1.7,width:1080,theme:'sepia',justify:false,colors:true,paged:false,margin:true};
export const categories:Record<string,string>={yellow:'Conceito',green:'Jurisprudência',blue:'Legislação',pink:'Exceção',purple:'Doutrina','#f97316':'Prazo'};
export function cue(text:string){
 const deadline=text.match(/\b(?:\d+(?:[.,]\d+)?|(?:um|uma|dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|quinze|vinte|trinta|quarenta|sessenta|noventa)(?: e (?:um|dois|três|quatro|cinco|seis|sete|oito|nove))?)\s*(?:%|dias?\b|meses\b|mês\b|anos?\b|horas?\b|minutos?\b)/iu);
 const rule=text.match(/\b(?:salvo|exceto|ressalvad[oa]s?|vedad[oa]s?|não se aplica|requisitos?|cumulativamente|em regra|considera-se|entende-se por|diferentemente|não se confunde|é obrigatóri[oa])\b/iu);
 const label=rule?(/salvo|exceto|ressalv|não se aplica/i.test(rule[0])?'Exceção':/cumulativ|requisit/i.test(rule[0])?'Requisitos':/confunde|diferente/i.test(rule[0])?'Distinção':/considera|entende/i.test(rule[0])?'Conceito':'Regra'):null;
 return {key:deadline?.[0]||rule?.[0]||'',label:label||(deadline?(deadline[0].includes('%')?'Percentual':'Prazo'):'')};
}
export function uniqueRows<T extends Highlight>(rows:T[]){
 const seen=new Set<string>();
 return rows.filter(r=>{
  const k=JSON.stringify([r.pdf_id,r.section,r.page,r.comment||'',r.quote.replace(/\s+/g,' ').trim()]);
  if(seen.has(k))return false;
  seen.add(k);return true;
 });
}
