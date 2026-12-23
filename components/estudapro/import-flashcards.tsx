'use client';
import {FLASHCARD_IMPORT_LIMIT,FLASHCARD_FILE_LIMIT,FLASHCARD_FILE_BYTES} from '@/lib/flashcard-import-limits';
import {parseFlashcardFile} from '@/lib/flashcard-import-file';
import AnkiWorker from '../../lib/anki.worker?worker';
import type {AnkiResult} from '@/lib/anki';
import {useState,useEffect,useRef} from 'react';
import {useApp} from './context';
import {Button,Field,FilePicker,Modal} from './primitives';

export function ImportFlashcards({onClose}:{onClose:()=>void}){
 const {state,refresh,busy:appBusy}=useApp();
 const [raw,setRaw]=useState(''),[subject,setSubject]=useState(''),[preview,setPreview]=useState<{front:string;back:string}[]|null>(null),[error,setError]=useState('');
 const [saving,setSaving]=useState(false),[progress,setProgress]=useState(0),[report,setReport]=useState('');
 const busy=appBusy||saving;
 const [reading,setReading]=useState(false),[filename,setFilename]=useState('');
 const worker=useRef<Worker|null>(null);
 useEffect(()=>()=>worker.current?.terminate(),[]);
 function loadPackage(file:File){
  return new Promise<AnkiResult>((resolve,reject)=>{
   const reader=new AnkiWorker();
   worker.current=reader;
   const timer=setTimeout(()=>reject(new Error('A leitura demorou demais. Exporte um baralho menor.')),45000);
   reader.onmessage=({data})=>{
    clearTimeout(timer);
    if(data.error)reject(new Error(data.error));else resolve(data);
   };
   reader.onerror=()=>{clearTimeout(timer);reject(new Error('Não foi possível iniciar o leitor Anki. Atualize a página e tente novamente.'));};
   reader.postMessage(file);
  }).finally(()=>{worker.current?.terminate();worker.current=null;});
 }
 async function readFile(file:File){
  setError('');setPreview(null);setFilename('');setReading(true);setReport('');setRaw('');
  try{
   if(/\.apkg$/i.test(file.name)){
    if(file.size>100_000_000)throw new Error('O pacote Anki excede 100 MB. Exporte sem mídia ou divida o baralho.');
    const {cards,skipped}=await loadPackage(file);
    setPreview(cards);setFilename(file.name);
    setReport('Anki · Apenas texto dos dois primeiros campos. Confira os lados dos cartões na prévia. Mídia, modelos e histórico de revisão não serão importados.'+(skipped?' Cartões ignorados por formato ou tamanho: '+skipped+'.':''));
    return;
   }
   if(!/\.(csv|tsv)$/i.test(file.name)||file.size>FLASHCARD_FILE_BYTES)throw new Error('Use Anki (.apkg) até 100 MB ou CSV/TSV até 10 MB.');
   const content=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
   setPreview(parseFlashcardFile(content,/\.tsv$/i.test(file.name)));setFilename(file.name);
  }catch(e){setError(e instanceof TypeError?'Salve o arquivo em UTF-8 e tente novamente.':e instanceof Error?e.message:'Não foi possível ler o arquivo.');}
  finally{setReading(false);}
 }
 function inspect(){
  setError('');setPreview(null);
  const lines=raw.replace(/^\uFEFF/,'').split(/\r?\n/).map((line,i)=>({line,n:i+1})).filter(x=>x.line.trim());
  if(lines.length<1||lines.length>FLASHCARD_IMPORT_LIMIT){setError('Cole de 1 a '+FLASHCARD_IMPORT_LIMIT+' linhas por lote.');return;}
  const cards=[];
  for(const {line,n} of lines){
   const columns=line.split('\t').map(x=>x.trim());
   if(columns.length!==2||!columns[0]||!columns[1]||columns[0].length>1000||columns[1].length>6000){setError('Linha '+n+': use duas colunas separadas por tabulação, com até 1.000 caracteres na pergunta e 6.000 na resposta.');return;}
   cards.push({front:columns[0],back:columns[1]});
  }
  if(new TextEncoder().encode(JSON.stringify(cards)).byteLength>140000){setError('O lote está muito grande. Divida em partes menores.');return;}
  setPreview(cards);
 }
 async function save(){
  if(!preview||busy)return;
  setSaving(true);setError('');setReport('');setProgress(0);
  let scanned=0,inserted=0;
  const encoder=new TextEncoder();
  try{
   while(scanned<preview.length){
    let end=Math.min(scanned+FLASHCARD_IMPORT_LIMIT,preview.length);
    let body='';
    while(true){
     body=JSON.stringify({action:'importFlashcards',id:crypto.randomUUID(),data:{subject_id:subject||null,cards:preview.slice(scanned,end)}});
     if(encoder.encode(body).byteLength<145000)break;
     end=scanned+Math.floor((end-scanned)/2);
    }
    const response=await fetch('/api/actions',{method:'POST',headers:{'Content-Type':'application/json'},body});
    const result=await response.json() as {imported?:number;error?:string};
    if(!response.ok||typeof result.imported!=='number')throw new Error(result.error??'O servidor não confirmou este lote.');
    inserted+=result.imported;scanned=end;setProgress(scanned);
   }
   setReport(`${inserted} adicionados · ${scanned-inserted} ignorados (duplicados ou limite da biblioteca).`);
   setPreview(null);
  }catch(e){
   setError(`Importação interrompida após ${scanned} cartões confirmados (${inserted} adicionados). ${e instanceof Error?e.message:''} Você pode reenviar; duplicados são ignorados.`);
  }finally{
   try{await refresh();}catch{setError(message=>message+' Atualize a página para consultar os cartões já salvos.');}
   setSaving(false);
  }
 }
 return <Modal wide title="Importar flashcards" onClose={()=>{if(!busy)onClose();}}>

  <Field label="Disciplina"><select value={subject} disabled={busy} onChange={e=>setSubject(e.target.value)}><option value="">Sem disciplina</option>{state.subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
  <Field label="Arquivo Anki (.apkg), CSV ou TSV" hint={`Até ${FLASHCARD_FILE_LIMIT.toLocaleString('pt-BR')} cartões · Anki até 100 MB · CSV/TSV em UTF-8 até 10 MB`}><FilePicker name={filename}><input type="file" accept=".apkg,.csv,.tsv,text/csv,text/tab-separated-values" disabled={busy||reading} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void readFile(file);}}/></FilePicker></Field>
  {reading&&<p role="status">Lendo arquivo…</p>}

  {!filename&&<Field label="Ou cole perguntas e respostas" hint={`Até ${FLASHCARD_IMPORT_LIMIT} cartões por vez. Copie duas colunas da planilha, sem cabeçalho: pergunta e resposta.`}><textarea rows={6} value={raw} maxLength={145000} disabled={busy||reading} onChange={e=>{setFilename('');setReport('');setRaw(e.target.value);setPreview(null);setError('');}}/></Field>}
  {saving&&preview&&<p role="status">Processados: {progress} de {preview.length}. Mantenha esta janela aberta.</p>}
  {report&&<p role="status">{report}</p>}
  {error&&<p className="form-warning" role="alert">{error}</p>}
  {preview&&<section aria-label="Prévia"><h3>Prévia · {preview.length} {preview.length===1?'cartão':'cartões'}</h3><ol>{preview.slice(0,10).map((card,i)=><li key={i} style={{overflowWrap:'anywhere'}}><strong>{card.front}</strong><p>{card.back}</p></li>)}</ol>{preview.length>10&&<p>Primeiros 10 cartões da prévia.</p>}<p className="form-note">Duplicados na mesma disciplina são ignorados. A biblioteca aceita até 20.000 cartões.</p></section>}
  <div className="form-footer"><Button variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button>{preview?<Button disabled={busy} onClick={()=>void save()}>Confirmar importação</Button>:<Button disabled={!raw.trim()||busy||reading} onClick={inspect}>Ver prévia</Button>}</div>
 </Modal>;
}
