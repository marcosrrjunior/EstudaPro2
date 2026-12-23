type Excerpt={comment?:string;section:string|null;pdf_id:string;title:string;page:number;quote:string};

function escapeHtml(value:string){
 return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\n','<br>');
}

export function notebookSummary(rows:Excerpt[],subject:string,book?:string){
 const groups=new Map<string,Map<string,Excerpt[]>>();
 for(const row of rows){
  const section=row.section?.trim()||'';
  const sources=groups.get(section)??new Map<string,Excerpt[]>();
  const excerpts=sources.get(row.pdf_id)??[];
  excerpts.push(row);
  sources.set(row.pdf_id,excerpts);
  groups.set(section,sources);
 }
 const title=book||subject||'Resumo de grifos';
 const plain=[title],rich=['<h1>'+escapeHtml(title)+'</h1>'];
 if(book&&subject&&subject!==book){
  plain.push(subject);
  rich.push('<p>'+escapeHtml(subject)+'</p>');
 }
 for(const [section,sources] of groups){
  const label=section||(groups.size>1?'Sem seção':'');
  if(label){
   plain.push('','§ '+label);
   rich.push('<h2>'+escapeHtml(label)+'</h2>');
  }
  for(const excerpts of sources.values()){
   const source=excerpts[0].title;
   plain.push('',source);
   rich.push('<h3>'+escapeHtml(source)+'</h3>','<ul>');
   for(const item of excerpts.sort((a,b)=>a.page-b.page)){
    const quote=item.quote.trim().replace(/\r\n?/g,'\n');
    const page='(p. '+item.page+')';
    plain.push('• '+quote.replaceAll('\n','\n  ')+' '+page);
    if(item.comment)plain.push('  Minha nota: '+item.comment);
    rich.push('<li>'+escapeHtml(quote)+' <em>'+page+'</em>'+(item.comment?'<blockquote>Minha nota: '+escapeHtml(item.comment)+'</blockquote>':'')+'</li>');
   }
   rich.push('</ul>');
  }
 }
 return {text:plain.join('\n'),html:rich.join('')};
}

export const links=['parágrafo','seguir','Além disso','Contudo','Por exemplo','Em outras palavras','Por sua vez','Assim'] as const;
export type Link=typeof links[number];
export function parseLinks(value:unknown,count:number):Link[]{
 if(!Array.isArray(value)||value.length!==count||!value.every(x=>links.includes(x)))throw Error('Plano de leitura inválido.');
 return value;
}
type Source=Excerpt & {id:string;order?:number};
type Part={connector:string;text:string};
export type Passage={sources:Source[];parts:Part[]};
const clean=(s:string)=>s.replace(/\s+/g,' ').replace(/ +([,;:.!?])/g,'$1').trim();
const complete=/[.!?][”’"]?$/u;
const start=/^(?:O|A|Os|As|Um|Uma|Esse|Essa|Este|Esta|Isso|Ele|Ela|Não|É|São|Cabe|Pode|Deve|Há)\s/u;
const existing=/^(?:Porém|Entretanto|Mas|Assim|Todavia|Portanto|Logo|Contudo|Além disso|Ou seja|Por exemplo|Em regra|Salvo|Exceto|Ressalvad[oa]s?|Por sua vez|Ainda|Também|Já|E|Ou)\b/i;

// Only the transition labels come from the model. Never accept replacement text.
export function composePassages(rows:Source[],plan?:Link[]){
 const result:Passage[]=[];
 let last:Source|undefined,previous='',run:Passage|undefined;
 for(const [i,row] of rows.entries()){
  const text=clean(row.quote);
  if(!text)continue;
  const near=last&&(last.order===undefined||row.order===last.order+1)&&last.pdf_id===row.pdf_id&&last.section===row.section&&
   row.page>=last.page&&row.page<=last.page+1;
  if(near&&run&&row.page===last?.page&&previous===text){run.sources.push(row);last=row;continue}
  const fragment=near&&!complete.test(previous)&&/^\p{Ll}/u.test(text);
  const safe=near&&complete.test(previous)&&!/(?:art|inc|pág|nº|etc)\.$/i.test(previous);
  const local=safe&&start.test(text)&&!/^A exceção/i.test(text)&&run?.parts.length===1?'Além disso':'seguir';
  const link=plan?.[i]??local;
  if(!run||!near||(!fragment&&(!safe||link==='parágrafo'||(!plan&&run.parts.length>=3)))){
   run={sources:[],parts:[]};result.push(run);
  }
  const connector=run.parts.length&&safe&&link!=='seguir'&&link!=='parágrafo'&&!existing.test(text)&&start.test(text)?link+', ':'';
  run.parts.push({connector,text:connector?text[0].toLocaleLowerCase('pt-BR')+text.slice(1):text});
  run.sources.push(row);last=row;previous=text;
 }
 return result;
}
export function passageText(p:Passage){return p.parts.map(x=>x.connector+x.text).join(' ')}
export function passageHeading(p:Passage){
 const first=p.sources[0];
 return [first.section,first.title].filter(Boolean).join(' · ');
}
export function passagePages(p:Passage){return [...new Set(p.sources.map(s=>s.page))]}
export function exportPassages(passages:Passage[],subject:string,title:string,justify=false){
 const heading=[title,subject!==title?subject:''].filter(Boolean).join(' · ');
 const plain=[heading],html=['<h1>'+escapeHtml(heading)+'</h1>'];
 let last='';
 for(const p of passages){
  const name=passageHeading(p);
  if(last!==name){plain.push('',name);html.push('<h2>'+escapeHtml(name)+'</h2>');last=name}
  const page='(p. '+passagePages(p).join(', ')+')',text=passageText(p);
  plain.push('',text+' '+page);
  html.push((justify?'<p style="text-align:justify">':'<p>')+escapeHtml(text)+' <em>'+page+'</em></p>');
  for(const source of p.sources)if(source.comment){
   const note='Minha nota (p. '+source.page+'): '+source.comment;
   plain.push(note);html.push('<blockquote>'+escapeHtml(note)+'</blockquote>');
  }
 }
 return {text:plain.join('\n'),html:html.join(''),markdown:'# '+plain.map(s=>escapeHtml(s).replace(/([\\*_\[\]\x60#])/g,'\\$1')).join('\n')};
}

export function markdownNotes(row:Excerpt){
 if(!row.comment)return '';
 return '\n\n> **Minha nota:** '+escapeHtml(row.comment).replace(/([\\*_\[\]\x60#])/g,'\\$1').replaceAll('<br>','\n> ');
}
