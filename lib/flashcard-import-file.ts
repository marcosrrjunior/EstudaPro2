import {FLASHCARD_FILE_LIMIT} from './flashcard-import-limits';
function parseRows(text:string,separator:string){
 const rows:string[][]=[];
 let row:string[]=[],value='',quoted=false,closed=false;
 function field(){row.push(value.trim());value='';closed=false;}
 function line(){field();if(row.some(Boolean))rows.push(row);row=[];}
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){
   if(c==='"'){if(text[i+1]==='"'){value+='"';i++;}else{quoted=false;closed=true;}}
   else value+=c;
  }else if(c===separator)field();
  else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;line();}
  else if(!closed&&c==='"'&&!value.trim()){value='';quoted=true;}
  else if(closed){if(!/\s/.test(c))throw new Error('Campo entre aspas inválido.');}
  else value+=c;
 }
 if(quoted)throw new Error('Campo com aspas abertas.');
 line();
 return rows;
}
export function parseFlashcardFile(text:string,tsv:boolean){
 const clean=text.replace(/^\uFEFF/,'');
 for(const separator of tsv?['\t']:[',',';']){
  let rows;
  try{rows=parseRows(clean,separator);}catch{continue;}
  if(!rows.length)continue;
  const header=rows[0].map(x=>x.toLowerCase());
  const front=header.findIndex(x=>x==='pergunta'||x==='front');
  const back=header.findIndex(x=>x==='resposta'||x==='back');
  const hasHeader=front>=0&&back>=0;
  if(!hasHeader&&!rows.every(row=>row.length===2))continue;
  const cards=(hasHeader?rows.slice(1):rows).map(row=>({front:row[hasHeader?front:0],back:row[hasHeader?back:1]}));
  if(!cards.length||cards.length>FLASHCARD_FILE_LIMIT)throw new Error('O arquivo precisa ter de 1 a '+FLASHCARD_FILE_LIMIT+' cartões.');
  if(cards.some(c=>!c.front||!c.back||c.front.length>1000||c.back.length>6000))throw new Error('Confira as perguntas e respostas: não podem estar vazias nem exceder 1.000 e 6.000 caracteres, respectivamente.');
  return cards;
 }
 throw new Error('Use duas colunas, ou indique Pergunta e Resposta no cabeçalho.');
}
