'use client';
import {useEffect,useState} from 'react';
import {Button,Field,Modal} from './primitives';

type Exercise={id:string;prompt:string;source:string;reference:string};
type Result={id:string;date:string;rule:boolean;basis:boolean;facts:boolean};
const law='https://www.planalto.gov.br/ccivil_03/leis/l9784.htm';
const examples:Exercise[]=[
 {id:'a',prompt:'Um órgão federal autorizou, há duas semanas, o uso temporário de uma sala. Ao rever o processo, constatou que a autorização violava uma proibição legal. Considere o vício insanável. Qual medida cabe? Qual fato decide o caso e por que a medida alternativa não se aplica?',source:law,reference:'Lei nº 9.784/1999, art. 53. Cabe anulação: o fato decisivo é a ilegalidade insanável do ato. Revogação pressupõe um ato válido que deixou de ser conveniente ou oportuno.'},
 {id:'b',prompt:'Um órgão federal autorizou validamente o uso temporário de uma sala. Antes do início do uso, surgiu uma necessidade de serviço incompatível com a autorização. Admita que ela é revogável e que não há direito adquirido afetado. Qual medida cabe? Qual fato decide o caso e por que a medida alternativa não se aplica?',source:law,reference:'Lei nº 9.784/1999, art. 53. Cabe revogação por conveniência ou oportunidade, respeitados os direitos adquiridos. O ato era válido; o que mudou foi a necessidade administrativa. Sem vício de legalidade, não cabe anulação pelo motivo descrito.'},
];
const fields=[['rule','Identifiquei a medida adequada'],['basis','Justifiquei a regra aplicável'],['facts','Apliquei a regra ao fato decisivo']] as const;
export function CasePractice({userId,onClose}:{userId:string;onClose:()=>void}){
 const key='estudapro:cases:'+encodeURIComponent(userId);
 const [history,setHistory]=useState<Result[]>([]),[exercise,setExercise]=useState<Exercise|null>(null),[custom,setCustom]=useState(false),[answer,setAnswer]=useState(''),[revealed,setRevealed]=useState(false),[saved,setSaved]=useState(false),[error,setError]=useState(''),[score,setScore]=useState({rule:false,basis:false,facts:false});
 useEffect(()=>{try{const rows=JSON.parse(localStorage.getItem(key)??'[]');if(Array.isArray(rows))setHistory(rows.filter(r=>r&&typeof r.id==='string'&&typeof r.date==='string'&&fields.every(([f])=>typeof r[f]==='boolean')));}catch{}},[key]);
 function start(next:Exercise){setExercise(next);setAnswer('');setRevealed(false);setSaved(false);setError('');setScore({rule:false,basis:false,facts:false});}
 function save(){
  if(!exercise||saved)return;
  const next=[...history,{id:exercise.id,date:new Date().toISOString(),...score}].slice(-100);
  try{localStorage.setItem(key,JSON.stringify(next));setHistory(next);setSaved(true);}catch{setError('Não foi possível gravar o resultado neste navegador.');}
 }
 const next=examples.find(item=>!history.some(row=>row.id===item.id));
 return <Modal wide title="Treinar um caso" onClose={onClose}>
 {!exercise&&!custom&&<><p className="form-note">Direito Administrativo · casos simulados. Registros neste navegador, separados dos flashcards.</p>
 {history.length>0&&<p>Nas últimas {history.length} tentativas: medida {history.filter(r=>r.rule).length}/{history.length}, fundamento {history.filter(r=>r.basis).length}/{history.length}, aplicação aos fatos {history.filter(r=>r.facts).length}/{history.length}.</p>}
 <div className="form-footer"><Button variant="outline" onClick={()=>setCustom(true)}>Usar caso próprio</Button><Button onClick={()=>start(next??examples[0])}>{next?'Iniciar caso':'Repraticar caso'}</Button></div></>}
 {!exercise&&custom&&<form onSubmit={event=>{event.preventDefault();const data=new FormData(event.currentTarget);const prompt=String(data.get('prompt')).trim(),reference=String(data.get('reference')).trim(),source=String(data.get('source')).trim();if(prompt&&reference&&source)start({id:crypto.randomUUID(),prompt,reference,source});}}>
 <Field label="Enunciado"><textarea name="prompt" required maxLength={5000} rows={4}/></Field><Field label="Espelho de correção"><textarea name="reference" required maxLength={5000} rows={4}/></Field><Field label="Fonte (link ou referência)"><input name="source" required maxLength={300}/></Field><Button type="submit">Iniciar prática</Button></form>}
 {exercise&&<><h3>Enunciado</h3><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{exercise.prompt}</p>
 <Field label="Sua resposta"><textarea rows={5} value={answer} maxLength={6000} readOnly={revealed} onChange={e=>setAnswer(e.target.value)}/></Field>
 {!revealed?<div className="form-footer"><Button onClick={()=>setRevealed(true)}>{answer.trim()?'Conferir espelho':'Não consegui — conferir espelho'}</Button></div>:<>
 <h3>Espelho de correção</h3><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{exercise.reference}</p>
 <p>{exercise.source===law?<a href={law} target="_blank" rel="noreferrer">Fonte oficial: Lei nº 9.784/1999, art. 53</a>:'Fonte: '+exercise.source}</p>
 <fieldset disabled={saved}><legend>Marque o que você demonstrou na resposta</legend>{fields.map(([id,label])=><label key={id} style={{display:'block',paddingBlock:6}}><input type="checkbox" checked={score[id]} onChange={e=>setScore({...score,[id]:e.target.checked})}/> {label}</label>)}</fieldset>
 {error&&<p role="alert">{error}</p>}{saved&&<p role="status">Autoavaliação registrada. {exercise.id==='a'?'Compare com um caso que muda o fato decisivo.':''}</p>}
 <div className="form-footer">{!saved?<Button onClick={save}>Registrar autoavaliação</Button>:exercise.id==='a'?<Button onClick={()=>start(examples[1])}>Treinar caso de contraste</Button>:<Button onClick={()=>{setExercise(null);setCustom(false);}}>Voltar aos casos</Button>}</div></>}
 </>}
 </Modal>;
}
