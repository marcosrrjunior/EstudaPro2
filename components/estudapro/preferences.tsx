import {useState} from 'react';
import {Moon,BookOpen,Brain,MessagesSquare,ChevronRight,FolderOpen} from './study-icons';
import {useApp} from './context';
import {useTutorProfile} from './tutor-profile';
import {usePdfReaderPreferences} from './use-pdf-reader-preferences';
import {levels,type Level} from '@/lib/socratic';
import {defaults} from '@/lib/practice';
import {NvidiaTest,help} from './nvidia-test';
import './preferences.css';

type Props={dark:boolean;reduce:boolean;change:(key:'dark'|'reduce',value:boolean)=>void;manage:()=>void};
function Toggle({label,value,set}:{label:string;value:boolean;set:(v:boolean)=>void}){
 return <label>{label}<input type="checkbox" role="switch" checked={value} onChange={e=>set(e.target.checked)}/></label>
}
export default function Preferences({dark,reduce,change,manage}:Props){
 const {userId,state,busy,mutate}=useApp();
 const {preferences,updatePreferences,preferenceError}=usePdfReaderPreferences(userId);
 const tutor=useTutorProfile('',0);
 const [error,fail]=useState(false);
 const opt={...defaults,...state.learning?.options};
 return <section className="ep-prefs">
 <div className="paper-heading"><h1>Configurações</h1></div>
 <section><h2><Moon/>Aparência</h2>
 <Toggle label="Modo escuro" value={dark} set={v=>change('dark',v)}/>
 <Toggle label="Reduzir transparências" value={reduce} set={v=>change('reduce',v)}/>
 </section>
 <section><h2><BookOpen/>Biblioteca e leitura</h2>
 <button onClick={manage}><FolderOpen size={18}/>Organizar disciplinas<ChevronRight size={18}/></button>
 <Toggle label="Ocultar navegação após 2 segundos" value={preferences.controlsHidden} set={controlsHidden=>updatePreferences({...preferences,controlsHidden})}/>
 {preferenceError&&<p role="alert">{preferenceError}</p>}</section>
 <section><h2><Brain/>Revisões</h2>
 <label>Retenção de cartões e grifos<select disabled={busy} value={opt.retention} onChange={e=>void mutate({action:'learningOptions',data:{...opt,retention:Number(e.target.value)}},'Meta de retenção salva.')}>
 <option value="85">85% · Econômica</option><option value="90">90% · Equilibrada</option><option value="95">95% · Intensiva</option></select></label>
 <p>Uma meta maior antecipa as revisões em todos os dispositivos da conta.</p></section>
 <section><h2><MessagesSquare/>Recursos experimentais</h2>
 <Toggle label="Tutor experimental" value={tutor.enabled} set={v=>fail(!tutor.enable(v))}/>
 <p>Perguntas e pistas no leitor e nos Cadernos. Preferência desta conta neste navegador.</p>
 {tutor.enabled&&<>
 <label>Intervenção<select value={tutor.level} onChange={e=>fail(!tutor.change(e.target.value as Level))}>{Object.entries(levels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
 <p>{help[tutor.level]}</p>
 <NvidiaTest/>
 </>}
 <p>Quando ativado, o Tutor envia até 9.000 caracteres da página à IA após 6 segundos de leitura. No modo Silencioso, só ao abrir o Tutor.</p>
 {error&&<p role="alert">Não foi possível salvar neste navegador.</p>}
 </section>
 <section><h2><FolderOpen/>Estudar offline</h2>
 <p>Em um dispositivo pessoal, salve PDFs, grifos e cartões com uma senha local. Abra o modo offline para sincronizar ao reconectar.</p>
 <a className="text-action" href="/offline.html">Preparar ou abrir cópia offline →</a></section>
 <LegacyCleanup key={userId} user={userId}/>
 </section>
}

function LegacyCleanup({user}:{user:string}){
 const [message,msg]=useState(''),[busy,setBusy]=useState(false),[backup,setBackup]=useState(''),[verified,verify]=useState(false);
 async function run(apply=false){
  setBusy(true);verify(false);msg('');
  try{
   const res=await fetch('/api/actions',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(apply?{action:'retireLegacy',data:{confirmation:'LIMPAR',snapshot:JSON.parse(backup)}}:{action:'previewLegacy'})});
   const result=await res.json() as {error:string;count:number;snapshot:unknown};
   if(!res.ok){msg(result.error);return}
   if(apply){
    try{
     for(const row of JSON.parse(backup).records.study_sessions)
      localStorage.removeItem('estudapro:focus-duration:'+encodeURIComponent(user)+':'+encodeURIComponent(row.id));
     localStorage.removeItem('estudapro:focus:'+encodeURIComponent(user));
    }catch{}
    setBackup('');msg(result.count+' registros antigos removidos.');return
   }
   setBackup('');
   if(!result.count){msg('Não há registros antigos para limpar.');return}
   const text=JSON.stringify(result.snapshot),a=document.createElement('a');
   a.download='EstudaPro-planejamento-antigo.json';
   a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   setBackup(text);msg(result.count+' registros encontrados. Confirme a cópia selecionando o arquivo baixado.');
  }catch{msg('Não foi possível confirmar o resultado. Consulte os registros novamente.')}
  finally{setBusy(false)}
 }
 return <section><details><summary>Planejamento antigo</summary>
 <p>Remova editais, vínculos com disciplinas, planos, metas e sessões pausadas do antigo cronômetro. As disciplinas e os materiais permanecem. A exclusão é permanente.</p>
 <button disabled={busy} onClick={()=>run()}>Consultar e baixar cópia</button>
 <p role="status">{message}</p>
 {backup&&<><label>Verificar cópia JSON<input key={backup.length} disabled={busy} type="file" accept=".json" onChange={async e=>{
  verify(false);const file=e.target.files?.[0];
  const ok=file&&file.size<150000&&await file.text().catch(()=>'')===backup;
  verify(!!ok);msg(ok?'Cópia verificada.':'Selecione a cópia correspondente.');
 }}/></label>
 <button disabled={busy||!verified} onClick={()=>run(true)}>Excluir registros antigos</button></>}
 </details></section>
}
