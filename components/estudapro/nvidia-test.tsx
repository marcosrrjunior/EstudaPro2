import {useRef,useEffect,useState} from 'react';
import {CheckCircle2,LoaderCircle} from './study-icons';
export const help={quiet:'Somente quando solicitado.',subtle:'Sinal discreto para praticar.',active:'Convite após 30 segundos.',guided:'Prática guiada após 8 segundos.'};
export function NvidiaTest(){
 const [checking,wait]=useState(false),[message,status]=useState(''),[ok,success]=useState(false);
 const request=useRef<AbortController|null>(null);
 useEffect(()=>()=>request.current?.abort(),[]);
 async function test(){
  if(request.current)return;
  const ctl=new AbortController();request.current=ctl;
  wait(true);status('');success(false);
  try{
   const r=await fetch('/api/pdf-tutor',{method:'POST',headers:{'Content-Type':'application/json'},signal:ctl.signal,body:JSON.stringify({mode:'probe'})});
   const d=await r.json() as {ok?:boolean;error?:string};
   if(!ctl.signal.aborted){success(!!d.ok&&r.ok);status(d.ok&&r.ok?'A IA respondeu ao teste.':d.error||'Sem resposta. Tente novamente.')}
  }catch{if(!ctl.signal.aborted)status('Falha de conexão. Verifique a rede e tente novamente.')}
  finally{request.current=null;wait(false)}
 }
 return <div className="tc-test">
 <button disabled={checking} onClick={()=>void test()}>{checking?<LoaderCircle/>:ok?<CheckCircle2/>:null}{checking?'Testando…':'Testar conexão com a IA'}</button>
 <small role="status">{message||'Usa uma consulta curta, sem enviar o PDF.'}</small></div>
}
