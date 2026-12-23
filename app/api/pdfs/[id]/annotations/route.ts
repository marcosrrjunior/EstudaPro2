import {z} from 'zod';
import {annotationInput} from '@/lib/pdf-annotations';
import {env} from '@/server/local-env';
import {getChatGPTUser} from '../../../../chatgpt-auth';
import {AppError,type DB} from '@/lib/repository';
import {privateJson} from '@/lib/http';
import {checkMutationOrigin,getOwnedPdf,pdfFailure,pdfId} from '@/lib/pdf-files';
import {restoreHighlight,memberships,createAnnotation,publicAnnotation,readAnnotationJson,type AnnotationRow} from '@/lib/pdf-annotation-store';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};
export async function GET(request:Request,context:Context){
  try{
    const user=await getChatGPTUser();if(!user)throw new AppError('Entre para acessar suas anotações.',401);
    if(!env.DB)throw new AppError('Banco indisponível.',503);
    const {id}=await context.params,db=env.DB as unknown as DB;
    await getOwnedPdf(db,user.userId,id);
    const after=new URL(request.url).searchParams.get('after');if(after)pdfId.parse(after);
    const result=await db.prepare('SELECT * FROM pdf_annotations WHERE user_id=? AND pdf_id=? AND id>? ORDER BY id LIMIT 101').bind(user.userId,id,after??'').all<AnnotationRow>();
    const rows=result.results??[],page=rows.slice(0,100);
    return privateJson({annotations:page.map(publicAnnotation),next:rows.length>100?page[99].id:null});
  }catch(error){const e=pdfFailure(error);return privateJson({error:e.message},{status:e.status});}
}
export async function POST(request:Request,context:Context){
  try{
    const user=await getChatGPTUser();if(!user)throw new AppError('Entre para salvar suas anotações.',401);
    checkMutationOrigin(request);if(!env.DB)throw new AppError('Banco indisponível.',503);
    const {id}=await context.params;
    const payload=await readAnnotationJson(request);
    const native=new URL(request.url).searchParams.has('import')&&payload&&typeof payload==='object'&&'refs' in payload?
      z.object({items:z.array(annotationInput).min(1).max(40),refs:z.array(z.string().min(1).max(80)).max(40)}).parse(payload):null;
    const body=native?.items??payload;
    if(new URL(request.url).searchParams.get('import')==='samsung'){
      const db=env.DB as unknown as DB,owner=user.userId;
      const pdf=await getOwnedPdf(db,owner,id);
      const rows=annotationInput.array().min(1).max(40).parse(body);
      if(rows.some(r=>r.kind!=='highlight'||(pdf.total_pages&&r.page>pdf.total_pages)))throw new AppError('Grifo inválido.');
      const now=new Date().toISOString();
      const ids=JSON.stringify(rows.map(r=>r.id));
      // One atomic insert per chunk. Never replace an existing (possibly edited) annotation.
      const result=await db.prepare(`INSERT INTO pdf_annotations(id,user_id,pdf_id,page,kind,data,created_at,updated_at)
        SELECT json_extract(value,'$.id'),?,?,json_extract(value,'$.page'),'highlight',value,?,?
        FROM json_each(?) WHERE json_extract(value,'$.id') NOT IN (SELECT id FROM pdf_annotations WHERE pdf_id=? AND user_id=?)
        LIMIT max(0,2000-(SELECT count(*) FROM pdf_annotations WHERE pdf_id=? AND user_id=?))
        ON CONFLICT(id) DO NOTHING`).bind(owner,id,now,now,JSON.stringify(rows),id,owner,id,owner).run();
      // Repair spacing only on untouched highlights. Keep the original ID, geometry and notebook links.
      await db.prepare(`UPDATE pdf_annotations AS a SET
        data=json_set(a.data,'$.quote',json_extract(j.value,'$.quote')),revision=revision+1,updated_at=?
        FROM json_each(?) AS j
        WHERE a.user_id=? AND a.pdf_id=? AND a.kind='highlight' AND a.revision=0
        AND a.id=json_extract(j.value,'$.id')
        AND json_extract(a.data,'$.quote')<>json_extract(j.value,'$.quote')
        AND replace(json_extract(a.data,'$.quote'),' ','')=replace(json_extract(j.value,'$.quote'),' ','')
        AND length(json_extract(j.value,'$.quote'))<length(json_extract(a.data,'$.quote'))`)
        .bind(now,JSON.stringify(rows),owner,id).run();
      const saved=await db.prepare('SELECT count(*) AS n FROM pdf_annotations WHERE user_id=? AND pdf_id=? AND id IN (SELECT value FROM json_each(?))').bind(owner,id,ids).first<{n:number}>();
      if(saved?.n!==rows.length)throw new AppError('Importação incompleta. Verifique o limite de 2.000 anotações por PDF.',409);
      if(native&&native.refs.length===rows.length){
       await db.prepare(`INSERT INTO study_sync(user_id,scope,data) VALUES(?,?,?)
        ON CONFLICT(user_id,scope) DO UPDATE SET data=json_patch(study_sync.data,excluded.data)`)
        .bind(owner,'native:'+id,JSON.stringify(Object.fromEntries(native.refs.map(ref=>[ref,true])))).run();
      }
      return privateJson({added:result.meta.changes});
    }
    const previous=new URL(request.url).searchParams.get('undo');
    if(previous)return privateJson(await restoreHighlight(env.DB as unknown as DB,user.userId,id,previous,body));
    if(new URL(request.url).searchParams.has('restore')){
      const payload=body as {annotation:unknown;links:unknown};
      const result=await createAnnotation(env.DB as unknown as DB,user.userId,id,payload.annotation,undefined,memberships.parse(payload.links));
      return privateJson(result,{status:result.created?201:200});
    }
    const result=await createAnnotation(env.DB as unknown as DB,user.userId,id,body,new URL(request.url).searchParams.get('book')||undefined);
    return privateJson({annotation:result.annotation},{status:result.created?201:200});
  }catch(error){const e=pdfFailure(error);return privateJson({error:e.message},{status:e.status});}
}
