'use client';
import {syncStudy} from './study-sync';


import {useEffect,useRef,useState,type RefObject} from 'react';
import {Timer,Pause,Play} from './study-icons';
import {inspectClock,newReadingClock,tickReading,pauseReading,resumeReading,readingActivity,readingKey,readingSnapshot,readDocumentTime,readingTime,type ReadingClock} from '@/lib/pdf-reading-timer';
import type {PdfDocument} from '@/lib/pdf-types';
import {useApp} from './context';
import {Button,Field,Modal} from './primitives';

const labels={running:'Contando leitura',idle:'Pausado por inatividade',background:'Pausado fora do PDF',manual:'Pausado',blocked:'Outra sessão de estudo está ativa',limit:'Limite de 12 horas nesta sessão. Reabra o PDF para continuar.'};
type Controls={inspect:()=>void;dismiss:()=>void;pause:()=>void;resume:()=>void;configure:(minutes:number)=>void;reset:()=>void};
export function PdfReadingTimer({pdf,ready,shell}:{pdf:PdfDocument;ready:boolean;shell:RefObject<HTMLDivElement|null>}) {
  const app=useApp();
  const [clock,setClock]=useState<ReadingClock>(()=>newReadingClock(''));
  const [minutes,setMinutes]=useState(5),[owner,setOwner]=useState(false),[warning,setWarning]=useState('');
  const [open,setOpen]=useState(false),[discard,setDiscard]=useState(false);
  const controls=useRef<Controls|null>(null);

  useEffect(()=>{
    setOwner(false);
    const storageKey=readingKey(app.userId,pdf.id);
    try{
      const saved=readDocumentTime(localStorage.getItem(storageKey));
      setClock({...newReadingClock(''),elapsed:saved.total+(JSON.parse(localStorage.getItem(storageKey)||'{}')?.remote??0)});
    }catch{setClock(newReadingClock(''))}
    if(!ready)return;
    const element=shell.current;if(!element)return;
    let disposed=false,held=false,requesting=false,release:(()=>void)|undefined;
    let c=newReadingClock(crypto.randomUUID()),idleMs=300000,lastWrite=0;
    const epoch=Date.now()+(Number.isFinite(app.serverOffset)?app.serverOffset:0),mono=performance.now();
    const now=()=>Math.floor(epoch+performance.now()-mono);
    const key=storageKey;
    let previous=0,remote=0,lastSync=0;
    let device=crypto.randomUUID() as string,epochId:string|null=null,resetId:string|undefined;
    let version=0;
    async function sync(){
      lastSync=now();
      const ticket=++version;
      try{
        const result=await syncStudy<{total:number;local:number;epoch:string|null}>(app.userId,{
          type:'time',pdf:pdf.id,device,epoch:epochId,reset:resetId,ms:previous+c.elapsed
        });
        if(disposed||ticket!==version)return;
        if(result.epoch!==(resetId??epochId)){
          previous=result.local;c={...c,elapsed:0};
        }else previous=Math.max(previous,result.local-c.elapsed);
        epochId=result.epoch;resetId=undefined;remote=result.total-result.local;
        setWarning(old=>old.startsWith('Tempo salvo')?'':old);
        publish(false,true);
      }catch{if(!disposed&&ticket===version)setWarning('Tempo salvo localmente. Tentando sincronizar novamente.')}
    }
    const preference=`estudapro:pdf-reading-idle:${app.userId}`;
    function publish(force=false,saveOnly=false){
      if(!held||disposed)return;
      setClock({...c,elapsed:remote+previous+c.elapsed});
      if(saveOnly||force||now()-lastWrite>=5000){
        try{localStorage.setItem(key,JSON.stringify({...readingSnapshot(previous,c),device,epochId,resetId,remote}));lastWrite=now();}
        catch{setWarning('Não foi possível guardar o rascunho neste navegador. O tempo pode ser perdido ao fechar o leitor.');}
      }
      if(!saveOnly&&(force||now()-lastSync>=15000))void sync();
    }
    function pause(){if(!held)return;c=pauseReading(c,now(),idleMs,'manual');publish(true);}
    function resume(){
      if(!held||document.visibilityState!=='visible')return;
      c=resumeReading(c,now());publish(true);
    }
    function reset(){if(!held)return;previous=remote=0;resetId=crypto.randomUUID();c=newReadingClock(crypto.randomUUID());publish(true);}
    controls.current={pause,resume,reset,inspect(){
      if(!held)return;
      c=inspectClock(c,now(),idleMs);
      publish(true);
    },dismiss(){
      if(c.status==='background')resume();
    },configure(value){
      if(!held||![0,2,5,10].includes(value))return;
      c=tickReading(c,now(),idleMs);idleMs=value*60000;setMinutes(value);
      try{localStorage.setItem(preference,String(value));}catch{setWarning('A preferência não pôde ser salva neste navegador.');}
      publish(true);
    }};
    async function acquire(){
      if(disposed||held||requesting)return;
      if(!navigator.locks){setWarning('Este navegador não oferece a proteção entre abas necessária ao cronômetro. Atualize o navegador para usar a contagem.');return;}
      requesting=true;
      try{await navigator.locks.request(`estudapro:pdf-reading-owner:${app.userId}`,{ifAvailable:true},async lock=>{
        if(!lock||disposed)return;
        held=true;setOwner(true);setWarning('');
        let manual=false;
        try{
          const saved=readDocumentTime(localStorage.getItem(key));
          previous=saved.total;manual=saved.manual;
          const meta=JSON.parse(localStorage.getItem(key)||'{}');
          device=meta.device??device;epochId=meta.epochId??null;resetId=meta.resetId;remote=meta.remote??0;
          const value=localStorage.getItem(preference);
          const setting=value===null?5:Number(value);idleMs=([0,2,5,10].includes(setting)?setting:5)*60000;setMinutes(idleMs/60000);
        }catch{setWarning('O rascunho ficará apenas nesta aba. O tempo pode ser perdido ao sair.');}
        c=newReadingClock(crypto.randomUUID());

        if(!manual)c={...c,status:'background'};
        if(!manual&&document.visibilityState==='visible'&&!document.querySelector('dialog[open]'))c=resumeReading(c,now());
        publish(true);
        await new Promise<void>(resolve=>{release=resolve;if(disposed)resolve();});
        held=false;
      });}catch{if(!disposed)setWarning('Não foi possível proteger a contagem entre abas. Reabra o leitor para tentar novamente.');}
      finally{requesting=false;}
    }
    const activity=(event:Event)=>{
      if(!held||document.visibilityState!=='visible'||document.querySelector('dialog[open]'))return;
      const target=event.target;
      if(!(target instanceof Element)||!target.closest('.pdf-continuous,.pdf-controls'))return;
      if(event instanceof PointerEvent&&event.type==='pointermove'&&event.buttons===0)return;
      if(event instanceof KeyboardEvent&&(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End',' '].includes(event.key)||target.closest('input,select,textarea')))return;
      c=readingActivity(c,now(),idleMs);
      // The heartbeat updates the UI once per second, never once per pen sample.
    };
    const hide=()=>{
      if(!held)return;
      if(c.status==='running')c=pauseReading(c,now(),idleMs,'background');
      publish(true);
    };
    const visibility=()=>{
      if(document.visibilityState!=='visible')hide();
      else if(held&&c.status==='background'&&!document.querySelector('dialog[open]'))resume();
    };
    const events=['scroll','pointerdown','pointermove','keydown','change'] as const;
    for(const name of events)element.addEventListener(name,activity,{capture:true,passive:true});
    document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',hide);window.addEventListener('pageshow',visibility);
    void acquire();
    const heartbeat=window.setInterval(()=>{
      if(!held){void acquire();return;}

      if(c.status==='blocked')c={...c,status:'manual'};
      else c=tickReading(c,now(),idleMs);
      publish();
    },1000);
    return()=>{
      hide();disposed=true;controls.current=null;release?.();
      clearInterval(heartbeat);
      for(const name of events)element.removeEventListener(name,activity,true);
      document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',hide);window.removeEventListener('pageshow',visibility);
    };
  },[ready,app.userId,pdf.id,shell]);

  const close=()=>{controls.current?.dismiss();setOpen(false);setDiscard(false);};
  const inspect=()=>{controls.current?.inspect();setOpen(true);};
  const status=!ready?'Aguardando PDF':!owner?'Cronômetro indisponível nesta aba':labels[clock.status];
  const shortStatus=!ready?'Carregando':!owner?'Indisponível':({running:'Em leitura',idle:'Inativo',background:'Em espera',manual:'Pausado',blocked:'Outra sessão',limit:'Limite atingido'} as const)[clock.status];
  const running=ready&&owner&&clock.status==='running';
  const canPause=owner&&ready&&clock.status==='background';
  return <>
    <div className="pdf-reading-timer" data-state={!ready||!owner?'unavailable':clock.status} data-running={running}>
      <button type="button" className="pdf-reading-clock" aria-haspopup="dialog" onClick={inspect} aria-label={`Tempo de leitura ${readingTime(clock.elapsed)}. ${status}. Abrir cronômetro`} title={status+' · Configurar cronômetro'}>{running||!ready||!owner?<Timer size={17} aria-hidden="true"/>:<Pause size={17} aria-hidden="true"/>}<span><strong>{readingTime(clock.elapsed)}</strong><small>{shortStatus}</small></span></button>
      <button type="button" className="icon-button" disabled={!owner||!ready||clock.status==='limit'} aria-label={clock.status==='running'?'Pausar leitura':'Retomar leitura'} title={clock.status==='running'?'Pausar leitura':'Retomar leitura'} onClick={()=>clock.status==='running'?controls.current?.pause():controls.current?.resume()}>{clock.status==='running'?<Pause size={17}/>:<Play size={17}/>}</button>
    </div>
    {open&&<Modal tone="study" title="Tempo de leitura" description={pdf.title} onClose={close}>
      <div className="pdf-reading-summary" data-state={clock.status}><strong>{readingTime(clock.elapsed)}</strong><span role="status">{canPause?'Pausa durante a configuração':status}</span></div>
      {warning&&<p className="form-warning" role="alert">{warning}</p>}
      {!owner&&ready&&!warning&&<p className="form-note">Há um leitor aberto em outra aba. Feche-o para liberar este cronômetro. A leitura do PDF continua disponível.</p>}
        <Field label="Pausa por inatividade"><select value={minutes} disabled={!owner} onChange={event=>controls.current?.configure(Number(event.target.value))}><option value={2}>2 minutos</option><option value={5}>5 minutos (padrão)</option><option value={10}>10 minutos</option><option value={0}>Não pausar</option></select></Field>
        {owner&&<p className="form-note">{canPause?'Ao fechar, a contagem será retomada.':clock.status==='manual'?'Use Retomar leitura para voltar a contar.':clock.status==='idle'?'Interaja com o PDF para retomar a contagem.':null}</p>}
        <details className="pdf-reading-help"><summary>Como a contagem funciona</summary>
          <p className="form-note">Rolagem, troca de página, zoom e anotações renovam o prazo. Uma interação retoma a pausa automática; a pausa manual exige Retomar.</p>
          <p className="form-note">O prazo de inatividade também é contado. A aba oculta pausa o relógio. Este tempo é uma estimativa de leitura.</p>
          <p className="form-note">O tempo é acumulado por PDF e sincronizado com a sua conta a cada 15 segundos e ao sair. Ao reabrir, a contagem continua, salvo se você pausou manualmente.</p>
        </details>
        {discard?<div className="form-warning pdf-reading-discard"><p>Zerar o tempo de leitura deste PDF em todos os dispositivos?</p><div className="button-row"><Button variant="outline" onClick={()=>setDiscard(false)}>Manter</Button><Button variant="destructive" onClick={()=>{controls.current?.reset();setDiscard(false);}}>Descartar tempo</Button></div></div>:clock.elapsed>0&&<button className="text-action destructive-action" disabled={!owner} onClick={()=>setDiscard(true)}>Zerar tempo deste PDF</button>}
        <div className="form-footer">
          {canPause&&<Button variant="outline" onClick={()=>{controls.current?.pause();close()}}>Pausar leitura</Button>}
          <Button disabled={!ready||!owner||clock.status==='limit'} onClick={()=>{controls.current?.resume();close();}}>Retomar leitura</Button></div>
    </Modal>}
  </>;
}
