import {AlignmentType,Document,Packer,Paragraph,TextRun,HeadingLevel} from 'docx';
import {passageHeading,passagePages,type Passage} from './notebook-summary';
import {cue,type defaults} from './editorial';
export async function word(passages:Passage[],title:string,subject:string,p:typeof defaults){
 const children=[new Paragraph({children:[new TextRun({text:subject.toUpperCase(),color:'2456AD',bold:true})]}),new Paragraph({text:title,heading:HeadingLevel.TITLE})];
 let prev='';
 for(const a of passages){
  const heading=passageHeading(a);
  if(heading!==prev)children.push(new Paragraph({text:heading,heading:HeadingLevel.HEADING_2,keepNext:true}));
  prev=heading;
  children.push(new Paragraph({alignment:p.justify?AlignmentType.JUSTIFIED:undefined,spacing:{line:Math.round(p.line*240),after:90},children:a.parts.flatMap(({connector,text},i)=>{
   const key=p.colors?cue(text).key:'',at=text.indexOf(key);
   return [new TextRun({text:(i?' ':'')+connector,italics:true}),new TextRun(text.slice(0,at)),new TextRun({text:key,highlight:'yellow'}),new TextRun(text.slice(at+key.length))];
  })}),new Paragraph({spacing:{after:240},children:[new TextRun({text:a.sources[0].title+' · p. '+passagePages(a).join(', '),color:'2456AD',size:20})]}));
  for(const source of a.sources)if(source.comment)children.push(new Paragraph({indent:{left:300},spacing:{after:180},children:[
   new TextRun({text:'Minha nota (p. '+source.page+'): ',bold:true,color:'126355'}),
   ...source.comment.split('\n').map((text,i)=>new TextRun({text,break:i?1:0}))
  ]}));
 }
 const points=passages.flatMap(a=>a.sources).filter(r=>cue(r.quote).key);
 if(p.margin&&points.length)children.push(new Paragraph({text:'Para lembrar',heading:HeadingLevel.HEADING_2}),...points.map(r=>new Paragraph({text:cue(r.quote).key+' — '+r.title+' · p. '+r.page})));
 return Packer.toBlob(new Document({styles:{default:{document:{run:{font:p.font==='system-ui'?'Arial':p.font,size:Math.round(p.size*1.5)}}}},sections:[{children}]}));
}
