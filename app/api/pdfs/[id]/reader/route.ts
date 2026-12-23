import {env} from '@/server/local-env';
import {getChatGPTUser} from '../../../../chatgpt-auth';
import {AppError,type DB} from '@/lib/repository';
import {privateJson} from '@/lib/http';
import {checkMutationOrigin,pdfFailure,pdfId} from '@/lib/pdf-files';
import {readAnnotationJson} from '@/lib/pdf-annotation-store';
import {saveReaderSettings} from '@/lib/reader-settings';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};
async function handle(request:Request,context:Context){
 try{
  const user=await getChatGPTUser();if(!user)throw new AppError('Entre para acessar o leitor.',401);
  if(!env.DB)throw new AppError('Banco indisponível.',503);
  const db=env.DB as unknown as DB,id=pdfId.parse((await context.params).id);
  if(request.method==='PATCH'){
   checkMutationOrigin(request);
   await saveReaderSettings(db,user.userId,id,await readAnnotationJson(request));
   return privateJson({ok:true});
  }
  const row=await db.prepare('SELECT data FROM reader_preferences WHERE pdf_id=? AND user_id=?').bind(id,user.userId).first<{data:string}>();
  const refs=await db.prepare('SELECT data FROM study_sync WHERE user_id=? AND scope=?').bind(user.userId,'native:'+id).first<{data:string}>();
  return privateJson({...row?JSON.parse(row.data):{},native:refs?Object.keys(JSON.parse(refs.data)):[]});
 }catch(error){const e=pdfFailure(error);return privateJson({error:e.message},{status:e.status})}
}
export const GET=handle;
export const PATCH=handle;
