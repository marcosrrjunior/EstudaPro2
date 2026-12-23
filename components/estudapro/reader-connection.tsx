'use client';

import {useEffect,useRef,useState,type FormEvent} from 'react';
import {createClient} from '@supabase/supabase-js';
import {ArrowLeft,ShieldCheck,Link2} from './study-icons';
import {readerSupabaseConfig} from '@/lib/reader-supabase-config';
import {Button,Field} from './primitives';

export function ReaderConnection({nativePreparation=false}:{nativePreparation?:boolean}){
  const [client]=useState(()=>createClient(readerSupabaseConfig.url,readerSupabaseConfig.publishableKey,{auth:{persistSession:false,autoRefreshToken:nativePreparation,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,signal:init?.signal??AbortSignal.timeout(20000)})}}));
  const [email,setEmail]=useState(''),[password,setPassword]=useState('');
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [account,setAccount]=useState<{id:string;email:string;enabled:boolean}|null>(null);
  const lock=useRef(false),alive=useRef(true);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;client.auth.stopAutoRefresh();};},[client]);
  useEffect(()=>{
    if(!nativePreparation)return;
    const {data}=client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'&&alive.current)setAccount(null)});
    const visible=()=>{if(document.visibilityState==='hidden')client.auth.stopAutoRefresh();else client.auth.startAutoRefresh();};
    document.addEventListener('visibilitychange',visible);visible();
    return()=>{data.subscription.unsubscribe();document.removeEventListener('visibilitychange',visible);client.auth.stopAutoRefresh();};
  },[client,nativePreparation]);
  async function connect(event:FormEvent){
    event.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setError('');
    try{
      const signed=await client.auth.signInWithPassword({email:email.trim(),password});
      if(signed.error)throw new Error(signed.error.code==='email_not_confirmed'?'Confirme o e-mail da conta do leitor antes de entrar.':'Não foi possível entrar. Confira o e-mail, a senha e se o usuário foi criado em Authentication no projeto EstudaPro.');
      const verified=await client.auth.getUser();
      if(verified.error||!verified.data.user)throw new Error('Não foi possível validar a sessão. Tente entrar novamente.');
      const user=verified.data.user;
      const member=await client.from('reader_members').select('user_id,enabled').eq('user_id',user.id).maybeSingle();
      if(member.error)throw new Error('Login validado, mas não foi possível consultar a autorização do leitor. Tente novamente.');
      if(alive.current)setAccount({id:user.id,email:user.email??'',enabled:member.data?.enabled===true});
    }catch(cause){
      await client.auth.signOut({scope:'local'}).catch(()=>{});
      if(alive.current)setError(cause instanceof Error?cause.message:'Falha de conexão. Tente novamente.');
    }finally{lock.current=false;if(alive.current){setPassword('');setBusy(false);}}
  }
  async function disconnect(){
    if(lock.current)return;lock.current=true;setBusy(true);setError('');
    try{const result=await client.auth.signOut({scope:'local'});if(result.error)throw result.error;setAccount(null);}
    catch{setError('Não foi possível encerrar a sessão no servidor. Tente novamente.');}
    finally{lock.current=false;if(alive.current)setBusy(false);}
  }
  return <main className="sign-in-page">
    {!nativePreparation&&<a className="text-action" href="/leitor"><ArrowLeft size={18}/>Voltar ao leitor</a>}
    <section className="sign-in-card" aria-labelledby="reader-connect-title">
      <span className="sign-in-icon"><Link2 size={30}/></span>
      <p className="eyebrow">PREPARAÇÃO DO APLICATIVO ANDROID</p>
      <h1 id="reader-connect-title">{nativePreparation?'EstudaPro Leitor':'Conectar conta do leitor'}</h1>{nativePreparation&&<p role="status">Versão de preparação. A leitura e o salvamento de PDFs ainda não estão disponíveis neste aplicativo.</p>}
      <p>Valide o acesso ao novo serviço do EstudaPro Leitor. Seus PDFs continuam no site atual; esta etapa não transfere arquivos nem vincula contas automaticamente.</p>
      {account?<div role="status">
        <h2>Login validado</h2><p>{account.email}</p>
        <Field label="Identificador da conta do leitor"><input value={account.id} readOnly aria-label="Identificador da conta do leitor" onFocus={event=>event.currentTarget.select()}/></Field>
        <p>{account.enabled?'Sua conta está autorizada no novo serviço. A integração das operações do leitor e a migração dos arquivos ainda estão em preparação.':'Sua conta aguarda autorização para o leitor privado. O identificador acima permite conferir o vínculo antes da migração.'}</p>
        <Button variant="outline" disabled={busy} onClick={()=>void disconnect()}>{busy?'Encerrando…':'Desconectar esta sessão'}</Button>
      </div>:<form onSubmit={event=>void connect(event)}>
        <Field label="E-mail da conta do leitor"><input type="email" autoComplete="username" maxLength={254} required value={email} onChange={event=>setEmail(event.target.value)} disabled={busy}/></Field>
        <Field label="Senha da conta do leitor"><input type="password" autoComplete="current-password" required value={password} onChange={event=>setPassword(event.target.value)} disabled={busy}/></Field>
        <Button type="submit" disabled={busy}>{busy?'Validando acesso…':'Validar conexão'}</Button>
        <p className="form-note">Use um usuário criado em Authentication → Users no projeto EstudaPro. A conta administrativa do painel Supabase não é a conta do leitor. Não use a senha do banco de dados.</p>
      </form>}
      {error&&<p className="form-warning" role="alert">{error}</p>}
      <p className="sign-in-privacy"><ShieldCheck size={16}/>A sessão desta verificação fica somente na memória desta página. Nenhuma senha é salva pelo EstudaPro.</p>
    </section>
  </main>;
}
