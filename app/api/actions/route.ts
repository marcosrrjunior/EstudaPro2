import {cleanup} from '@/lib/legacy-cleanup';
import {reviewChange} from '@/lib/learning-state';
import {privateJson} from '@/lib/http';
import {env} from '@/server/local-env';
import {getChatGPTUser} from '../../chatgpt-auth';
import {AppError,initializeUser,type DB} from '@/lib/repository';
import {envelope} from '@/lib/validation';
import {perform} from '@/lib/service';
import {ZodError} from 'zod';
export const dynamic='force-dynamic';
export async function POST(request:Request){try{
 const user=await getChatGPTUser();if(!user)return privateJson({error:'Sua sessão expirou. Entre novamente.'},{status:401});
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return privateJson({error:'Origem não autorizada.'},{status:403});
 if(!request.headers.get('content-type')?.includes('application/json'))return privateJson({error:'Use JSON para esta operação.'},{status:415});
 const declared=Number(request.headers.get('content-length')??0);if(declared>150000)return privateJson({error:'A operação excede o limite permitido.'},{status:413});const reader=request.body?.getReader();let text='',bytes=0;const decoder=new TextDecoder();if(reader){while(true){const chunk=await reader.read();if(chunk.done)break;bytes+=chunk.value.byteLength;if(bytes>150000){await reader.cancel();return privateJson({error:'A operação excede o limite permitido.'},{status:413})}text+=decoder.decode(chunk.value,{stream:true})}text+=decoder.decode()}
 if(!env.DB)throw new AppError('O banco de dados está indisponível.',503);const db=env.DB as unknown as DB;await initializeUser(db,user.userId);
 const command=envelope.parse(JSON.parse(text));
 if(command.action==='previewLegacy'||command.action==='retireLegacy')
  return privateJson(await cleanup(db,user.userId,command.action==='retireLegacy',command.data));
 // The retired planner is read-only. Historical exports remain available.
 const current=['learningOptions','preferences','subject','recordPdfStudy','tutorCard','createFlashcard','importFlashcards','editFlashcard','reviewFlashcard','deleteFlashcard','gradeHighlight','undoHighlight','undoCardGrade','erase'];
 if(!current.includes(command.action)&&!(command.entity==='subjects'&&['create','update','delete'].includes(command.action)))
  return privateJson({error:'Este módulo foi descontinuado.'},{status:410});
 if(command.action==='erase'&&command.data&&typeof command.data==='object'&&'confirmation' in command.data&&command.data.confirmation==='EXCLUIR'){
  const files=await db.prepare('SELECT storage_key FROM pdf_documents WHERE user_id=?').bind(user.userId).all<{storage_key:string}>();
  if(files.results.length){if(!env.BUCKET)throw new AppError('Não foi possível excluir seus PDFs. Tente novamente quando o armazenamento estiver disponível.',503);await env.BUCKET.delete(files.results.map(file=>file.storage_key));}
 }
 const result=await perform(db,user.userId,command);
 if(command.id&&['reviewFlashcard','undoCardGrade','gradeHighlight','undoHighlight'].includes(command.action)){
  // A failed read after a committed write must not prompt a duplicate submission.
  const change=await reviewChange(db,user.userId,command.action,command.id).catch(()=>null);
  return privateJson({...result,change},{headers:{'Cache-Control':'no-store'}});
 }
 return privateJson(result,{headers:{'Cache-Control':'no-store'}});
 }catch(e){if(e instanceof SyntaxError)return privateJson({error:'JSON inválido. Confira os dados e tente novamente.'},{status:400});if(e instanceof ZodError)return privateJson({error:e.issues.map(i=>i.message).join(' ')},{status:400});if(e instanceof AppError)return privateJson({error:e.message},{status:e.status});const msg=String(e);if(msg.includes('overlap'))return privateJson({error:'A sessão se sobrepõe a outro registro. Ajuste o horário.'},{status:409});if(msg.includes('one_active_session')||msg.includes('UNIQUE constraint failed: study_sessions.user_id'))return privateJson({error:'Você já tem uma sessão em andamento. Retome ou encerre antes de iniciar outra.'},{status:409});if(msg.includes('FOREIGN KEY'))return privateJson({error:'Este cadastro tem registros vinculados. Remova os vínculos ou preserve-o para manter o histórico.'},{status:409});if(msg.includes('UNIQUE'))return privateJson({error:'Este registro já existe. Atualize a página e confira os dados.'},{status:409});console.error('action_failed',e instanceof Error?e.name:'Error');return privateJson({error:'Não foi possível salvar. Seus dados não foram descartados. Tente novamente.'},{status:500})}}
