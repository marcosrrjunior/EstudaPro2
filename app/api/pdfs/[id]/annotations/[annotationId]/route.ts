import {env} from '@/server/local-env';
import {getChatGPTUser} from '../../../../../chatgpt-auth';
import {AppError,type DB} from '@/lib/repository';
import {privateJson} from '@/lib/http';
import {checkMutationOrigin,getOwnedPdf,pdfFailure} from '@/lib/pdf-files';
import {annotationUpdate,annotationDelete} from '@/lib/pdf-annotations';
import {deleteWithLinks,annotationOwner,getAnnotation,publicAnnotation,readAnnotationJson} from '@/lib/pdf-annotation-store';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string;annotationId:string}>};
export async function PATCH(request:Request,context:Context){
  try{
    const user=await getChatGPTUser();if(!user)throw new AppError('Entre para editar suas anotações.',401);
    checkMutationOrigin(request);if(!env.DB)throw new AppError('Banco indisponível.',503);
    const {id,annotationId}=await context.params,db=env.DB as unknown as DB;
    const {annotation,revision}=annotationUpdate.parse(await readAnnotationJson(request));
    if(annotation.id!==annotationId)throw new AppError('Anotação inválida.');
    await annotationOwner(db,user.userId,id,annotation);
    const row=await getAnnotation(db,user.userId,id,annotationId);if(!row)throw new AppError('Anotação não encontrada.',404);
    const serialized=JSON.stringify(annotation);
    if(row.data===serialized)return privateJson({annotation:publicAnnotation(row)});
    if(row.revision!==revision)throw new AppError('A anotação mudou em outra aba. Descarte esta alteração e atualize as anotações.',409);
    const result=await db.prepare('UPDATE pdf_annotations SET page=?,kind=?,data=?,revision=revision+1,updated_at=? WHERE id=? AND pdf_id=? AND user_id=? AND revision=?').bind(annotation.page,annotation.kind,serialized,new Date().toISOString(),annotationId,id,user.userId,revision).run();
    if(!result.meta.changes)throw new AppError('A anotação mudou em outra aba. Atualize as anotações.',409);
    return privateJson({annotation:publicAnnotation((await getAnnotation(db,user.userId,id,annotationId))!)});
  }catch(error){const e=pdfFailure(error);return privateJson({error:e.message},{status:e.status});}
}
export async function DELETE(request:Request,context:Context){
  try{
    const user=await getChatGPTUser();if(!user)throw new AppError('Entre para excluir suas anotações.',401);
    checkMutationOrigin(request);if(!env.DB)throw new AppError('Banco indisponível.',503);
    const {id,annotationId}=await context.params,db=env.DB as unknown as DB;
    await getOwnedPdf(db,user.userId,id);
    const {revision}=annotationDelete.parse(await readAnnotationJson(request));
    const row=await getAnnotation(db,user.userId,id,annotationId);if(!row)return privateJson({ok:true});
    if(row.revision!==revision)throw new AppError('A anotação mudou em outra aba. Atualize antes de excluir.',409);
    const links=await deleteWithLinks(db,user.userId,id,annotationId,revision);
    return privateJson({ok:true,links});
  }catch(error){const e=pdfFailure(error);return privateJson({error:e.message},{status:e.status});}
}
