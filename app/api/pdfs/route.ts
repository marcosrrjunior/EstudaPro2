import {env} from '@/server/local-env';
import {getChatGPTUser} from '../../chatgpt-auth';
import {privateJson} from '@/lib/http';
import {AppError,initializeUser,owned,type DB} from '@/lib/repository';
import {checkMutationOrigin,readPdfBody,pdfId,pdfMetadata,publicPdf,pdfFailure,type StoredPdf} from '@/lib/pdf-files';

export const dynamic='force-dynamic';

export async function GET() {
  try {
    const user=await getChatGPTUser();if(!user)throw new AppError('Entre para acessar seus PDFs.',401);
    if(!env.DB)throw new AppError('O banco está indisponível.',503);
    const db=env.DB as unknown as DB;
    const {results}=await db.prepare('SELECT * FROM pdf_documents WHERE user_id=? ORDER BY updated_at DESC').bind(user.userId).all<StoredPdf>();
    return privateJson({documents:results.map(publicPdf)});
  } catch(error) {const e=pdfFailure(error);return privateJson({error:e.message},{status:e.status});}
}

export async function POST(request: Request) {
  try {
    const user=await getChatGPTUser();if(!user)throw new AppError('Entre para enviar um PDF.',401);
    checkMutationOrigin(request);
    if(!env.DB||!env.BUCKET)throw new AppError('O armazenamento de PDFs está indisponível.',503);
    const db=env.DB as unknown as DB;
    const id=pdfId.parse(new URL(request.url).searchParams.get('uploadId'));
    const filename=decodeURIComponent(request.headers.get('x-file-name')??'').replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,200);
    if(!/\.pdf$/i.test(filename))throw new AppError('Selecione um arquivo com extensão .pdf.');
    const metadata=pdfMetadata.parse({title:decodeURIComponent(request.headers.get('x-pdf-title')??'')||filename.replace(/\.pdf$/i,''),subject_id:request.headers.get('x-subject-id')||null});
    await initializeUser(db,user.userId);
    if(metadata.subject_id)await owned(db,user.userId,'subjects',metadata.subject_id);
    const bytes=await readPdfBody(request);
    const digest=await crypto.subtle.digest('SHA-256',bytes as Uint8Array<ArrayBuffer>);
    const sha256=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    const existing=await db.prepare('SELECT * FROM pdf_documents WHERE id=?').bind(id).first<StoredPdf>();
    if(existing){
      if(existing.user_id!==user.userId||existing.sha256!==sha256||existing.title!==metadata.title||existing.subject_id!==metadata.subject_id)throw new AppError('Este envio já foi utilizado. Selecione novamente o arquivo.',409);
      return privateJson({document:publicPdf(existing)});
    }
    const count=await db.prepare('SELECT count(*) AS total FROM pdf_documents WHERE user_id=?').bind(user.userId).first<{total:number}>();
    if((count?.total??0)>=200)throw new AppError('Você atingiu o limite de 200 PDFs. Exclua arquivos que não utiliza antes de enviar outro.',409);
    const key=`pdfs/${encodeURIComponent(user.userId)}/${id}/${crypto.randomUUID()}.pdf`,now=new Date().toISOString();
    await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:'application/pdf'}});
    try {
      await db.prepare('INSERT INTO pdf_documents (id,user_id,title,original_name,storage_key,sha256,bytes,subject_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(id,user.userId,metadata.title,filename,key,sha256,bytes.byteLength,metadata.subject_id,now,now).run();
    } catch(error) {
      // Each attempt has its own object, so concurrent requests cannot overwrite a PDF.
      const committed=await db.prepare('SELECT * FROM pdf_documents WHERE id=? AND user_id=?').bind(id,user.userId).first<StoredPdf>();
      if(committed?.storage_key!==key)await env.BUCKET.delete(key);
      if(committed&&committed.sha256===sha256&&committed.title===metadata.title&&committed.subject_id===metadata.subject_id)return privateJson({document:publicPdf(committed)});
      throw error;
    }
    const document=await db.prepare('SELECT * FROM pdf_documents WHERE id=? AND user_id=?').bind(id,user.userId).first<StoredPdf>();
    return privateJson({document:publicPdf(document!)},{status:201});
  } catch(error) {const e=pdfFailure(error);return privateJson({error:e.message},{status:e.status});}
}
