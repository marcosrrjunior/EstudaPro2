import {env} from '@/server/local-env';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {AppError,owned,type DB} from '@/lib/repository';
import {privateJson} from '@/lib/http';
import {checkMutationOrigin,getOwnedPdf,pdfMetadataUpdate,pdfProgress,pdfFailure,publicPdf} from '@/lib/pdf-files';

export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};

export async function PATCH(request: Request,context: Context) {
  try {
    const user=await getChatGPTUser();if(!user)throw new AppError('Entre para salvar sua leitura.',401);
    checkMutationOrigin(request);
    if(!env.DB)throw new AppError('Banco indisponível.',503);
    if(!request.headers.get('content-type')?.includes('application/json'))throw new AppError('Envie dados em JSON.',415);
    // Bound the JSON body independently of Content-Length.
    const reader=request.body?.getReader();const decoder=new TextDecoder();let text='',size=0;
    if(reader)while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();throw new AppError('Dados de leitura excedem o limite.',413);}text+=decoder.decode(value,{stream:true});}
    text+=decoder.decode();
    const input=JSON.parse(text);
    const data=input?.action==='metadata'?pdfMetadataUpdate.parse(input):pdfProgress.parse(input);
    const {id}=await context.params,db=env.DB as unknown as DB;
    const row=await getOwnedPdf(db,user.userId,id);
    if('action' in data){
      if(data.subject_id)await owned(db,user.userId,'subjects',data.subject_id);
      if(row.revision!==data.revision)return privateJson({error:'Este PDF foi atualizado em outra aba. Carregue a versão atual antes de editar.',document:publicPdf(row)},{status:409});
      const result=await db.prepare('UPDATE pdf_documents SET title=?,subject_id=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=? AND revision=?').bind(data.title,data.subject_id,new Date().toISOString(),id,user.userId,data.revision).run();
      if(!result.meta.changes)return privateJson({error:'Este PDF foi atualizado em outra aba. Carregue a versão atual antes de editar.',document:publicPdf(await getOwnedPdf(db,user.userId,id))},{status:409});
      return privateJson({document:publicPdf(await getOwnedPdf(db,user.userId,id))});
    }
    if(row.total_pages!==0&&row.total_pages!==data.total_pages)throw new AppError('O total de páginas não corresponde ao documento aberto.',409);
    if(row.revision!==data.revision)return privateJson({error:'A posição foi alterada em outra aba. Reabra o PDF para retomar a posição salva.',document:publicPdf(row)},{status:409});
    const result=await db.prepare('UPDATE pdf_documents SET current_page=?,total_pages=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=? AND revision=?').bind(data.current_page,data.total_pages,new Date().toISOString(),id,user.userId,data.revision).run();
    if(!result.meta.changes)throw new AppError('A posição foi alterada em outra aba. Reabra o PDF.',409);
    return privateJson({document:publicPdf(await getOwnedPdf(db,user.userId,id))});
  } catch(error) {const e=pdfFailure(error);return privateJson({error:e.message},{status:e.status});}
}

export async function DELETE(request:Request,context:Context) {
  try {
    const user=await getChatGPTUser();if(!user)throw new AppError('Entre para excluir um PDF.',401);
    checkMutationOrigin(request);
    if(!env.DB||!env.BUCKET)throw new AppError('Armazenamento indisponível.',503);
    const {id}=await context.params,db=env.DB as unknown as DB;
    const row=await getOwnedPdf(db,user.userId,id);
    await env.BUCKET.delete(row.storage_key);
    await db.prepare('DELETE FROM pdf_documents WHERE id=? AND user_id=?').bind(id,user.userId).run();
    return privateJson({ok:true});
  } catch(error) {const e=pdfFailure(error);return privateJson({error:e.message},{status:e.status});}
}
