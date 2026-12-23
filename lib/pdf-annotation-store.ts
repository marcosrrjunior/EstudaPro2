import {z} from 'zod';
import {AppError,type DB} from './repository';
import {getOwnedPdf,pdfId} from './pdf-files';
import {annotationInput,type AnnotationInput,type PdfAnnotation} from './pdf-annotations';

export interface AnnotationRow {id:string;user_id:string;pdf_id:string;page:number;kind:string;data:string;revision:number;created_at:string;updated_at:string}
export function publicAnnotation(row:AnnotationRow):PdfAnnotation {return {...JSON.parse(row.data) as AnnotationInput,revision:row.revision,created_at:row.created_at,updated_at:row.updated_at};}
export async function readAnnotationJson(request:Request):Promise<unknown> {
  if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')throw new AppError('Envie dados em JSON.',415);
  const reader=request.body?.getReader(),decoder=new TextDecoder();let text='',size=0;
  if(reader)while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>65536){await reader.cancel();throw new AppError('A anotação excede o limite. Selecione um trecho menor.',413);}text+=decoder.decode(value,{stream:true});}
  return JSON.parse(text+decoder.decode());
}
export async function annotationOwner(db:DB,user:string,pdf:string,input:AnnotationInput){
  const record=await getOwnedPdf(db,user,pdf);
  if(record.total_pages&&input.page>record.total_pages)throw new AppError('Página fora do documento.');
}
export async function getAnnotation(db:DB,user:string,pdf:string,id:string){
  pdfId.parse(id);
  return db.prepare('SELECT * FROM pdf_annotations WHERE id=? AND pdf_id=? AND user_id=?').bind(id,pdf,user).first<AnnotationRow>();
}
export const memberships=z.array(z.object({book:z.string().uuid(),section:z.string().max(100)}).strict());
export async function deleteWithLinks(db:DB,user:string,pdf:string,id:string,revision:number){
  const [,,snapshot,removed]=await db.batch([
    db.prepare("DELETE FROM highlight_undo WHERE user_id=? AND pdf_id=? AND created_at<datetime('now','-7 days')").bind(user,pdf),
    db.prepare(`INSERT OR REPLACE INTO highlight_undo(id,user_id,pdf_id,links,grades,created_at)
      SELECT a.id,a.user_id,a.pdf_id,
       (SELECT json_group_array(json_object('book',i.book_id,'section',i.section)) FROM notebook_items i JOIN notebooks b ON b.id=i.book_id WHERE i.annotation_id=a.id AND b.user_id=a.user_id),
       (SELECT json_group_array(json_object('id',g.id,'grade',g.grade,'time',g.created_at,'undone',g.undone,'memory',g.memory)) FROM highlight_grades g WHERE g.annotation_id=a.id AND g.user_id=a.user_id),
       datetime('now') FROM pdf_annotations a WHERE a.user_id=? AND a.pdf_id=? AND a.id=? AND a.revision=? AND a.kind='highlight'`)
      .bind(user,pdf,id,revision),
    db.prepare(`SELECT i.book_id AS book,i.section FROM notebook_items i JOIN notebooks b ON b.id=i.book_id
      JOIN pdf_annotations a ON a.id=i.annotation_id WHERE a.user_id=? AND b.user_id=? AND a.pdf_id=? AND a.id=? AND a.revision=?`)
      .bind(user,user,pdf,id,revision),
    db.prepare('DELETE FROM pdf_annotations WHERE id=? AND pdf_id=? AND user_id=? AND revision=?').bind(id,pdf,user,revision)
  ]);
  if(!removed.meta.changes)throw new AppError('A anotação mudou em outra aba. Atualize antes de excluir.',409);
  return snapshot.results??[];
}
export async function createAnnotation(db:DB,user:string,pdf:string,value:unknown,book?:string,restore?:z.infer<typeof memberships>){
  const input=annotationInput.parse(value);await annotationOwner(db,user,pdf,input);
  const serialized=JSON.stringify(input),now=new Date().toISOString();
  const eligible='SELECT b.id FROM notebooks b JOIN pdf_documents d ON d.user_id=b.user_id AND d.subject_id IS b.subject_id WHERE b.id=? AND b.user_id=? AND d.id=?';
  if(book){
    pdfId.parse(book);
    if(input.kind!=='highlight'||!await db.prepare(eligible).bind(book,user,pdf).first())throw new AppError('Caderno indisponível para este PDF.',409);
  }
  const insert=db.prepare(`INSERT INTO pdf_annotations (id,user_id,pdf_id,page,kind,data,created_at,updated_at)
    SELECT ?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM pdf_annotations WHERE pdf_id=? AND user_id=?)<2000
    ${book?'AND EXISTS ('+eligible+')':''}
    ON CONFLICT(id) DO NOTHING`).bind(input.id,user,pdf,input.page,input.kind,serialized,now,now,pdf,user,...(book?[book,user,pdf]:[]));
  if(restore?.length){
    if(input.kind!=='highlight'||book)throw new AppError('Restauração inválida.');
    const [created,,saved]=await db.batch([insert,db.prepare(`INSERT OR IGNORE INTO notebook_items(book_id,annotation_id,section)
      SELECT b.id,a.id,json_extract(j.value,'$.section') FROM json_each(?) j
      JOIN notebooks b ON b.id=json_extract(j.value,'$.book') AND b.user_id=?
      JOIN pdf_documents d ON d.id=? AND d.user_id=b.user_id AND d.subject_id IS b.subject_id
      JOIN pdf_annotations a ON a.pdf_id=d.id AND a.user_id=b.user_id AND a.id=? AND a.data=?`)
      .bind(JSON.stringify(restore),user,pdf,input.id,serialized),
      db.prepare('SELECT i.book_id AS book,i.section FROM notebook_items i JOIN notebooks b ON b.id=i.book_id JOIN pdf_annotations a ON a.id=i.annotation_id WHERE b.user_id=? AND a.user_id=? AND a.id=? AND a.pdf_id=?').bind(user,user,input.id,pdf)]);
    const row=await getAnnotation(db,user,pdf,input.id);
    if(!row||row.data!==serialized)throw new AppError('Não foi possível restaurar o grifo.',409);
    return {annotation:publicAnnotation(row),created:!!created.meta.changes,links:saved.results??[]};
  }
  const result=book?(await db.batch([insert,db.prepare(`INSERT OR IGNORE INTO notebook_items(book_id,annotation_id)
    SELECT ?,id FROM pdf_annotations WHERE id=? AND user_id=? AND pdf_id=? AND data=? AND EXISTS (${eligible})`)
    .bind(book,input.id,user,pdf,serialized,book,user,pdf)]))[0]:await insert.run();
  const row=await getAnnotation(db,user,pdf,input.id);
  if(!row)throw new AppError('Não foi possível adicionar. O limite é de 2.000 anotações por PDF.',409);
  if(row.data!==serialized)throw new AppError('Esta anotação já foi alterada. Atualize as anotações.',409);
  return {annotation:publicAnnotation(row),created:!!result.meta.changes};
}

// Rebuild relationships from the server snapshot, never from grades supplied by a client.
export async function restoreHighlight(db:DB,user:string,pdf:string,previous:string,value:unknown){
 const mark=annotationInput.parse(value);
 pdfId.parse(previous);
 if(mark.kind!=='highlight'||mark.id===previous)throw new AppError('Restauração inválida.');
 await annotationOwner(db,user,pdf,mark);
 const now=new Date().toISOString(),data=JSON.stringify(mark);
 const source=`FROM highlight_undo h JOIN pdf_annotations a ON a.id=? AND a.pdf_id=h.pdf_id AND a.user_id=h.user_id AND a.data=?
   WHERE h.id=? AND h.user_id=? AND h.pdf_id=?`;
 const args=[mark.id,data,previous,user,pdf];
 const [created,changed,,,,,links]=await db.batch([
  db.prepare(`INSERT INTO pdf_annotations(id,user_id,pdf_id,page,kind,data,created_at,updated_at)
   SELECT ?,user_id,pdf_id,?,'highlight',?,?,? FROM highlight_undo WHERE id=? AND user_id=? AND pdf_id=?
   AND (SELECT count(*) FROM pdf_annotations WHERE user_id=? AND pdf_id=?)<2000
   ON CONFLICT(id) DO NOTHING`).bind(mark.id,mark.page,data,now,now,previous,user,pdf,user,pdf),
  db.prepare(`UPDATE flashcards SET annotation_id=?,origin_annotation_id=?,source_revision=0 WHERE user_id=? AND pdf_id=? AND origin_pdf_id=?
   AND origin_annotation_id=? AND annotation_id IS NULL AND EXISTS (SELECT 1 ${source})`).bind(mark.id,mark.id,user,pdf,pdf,previous,...args),
  db.prepare(`INSERT INTO highlight_grades(id,user_id,annotation_id,grade,created_at,undone,memory)
   SELECT json_extract(j.value,'$.id'),?, ?,json_extract(j.value,'$.grade'),json_extract(j.value,'$.time'),json_extract(j.value,'$.undone'),json_extract(j.value,'$.memory')
   FROM json_each((SELECT h.grades ${source})) j ORDER BY j.key`).bind(user,mark.id,...args),
  db.prepare(`INSERT OR IGNORE INTO notebook_items(book_id,annotation_id,section)
   SELECT b.id,?,json_extract(j.value,'$.section') FROM json_each((SELECT h.links ${source})) j
   JOIN notebooks b ON b.id=json_extract(j.value,'$.book') AND b.user_id=?
   JOIN pdf_documents d ON d.user_id=b.user_id AND d.id=? AND d.subject_id IS b.subject_id`).bind(mark.id,...args,user,pdf),
  db.prepare(`UPDATE study_sync SET data=replace(data,?,?),revision=revision+1 WHERE user_id=?
   AND (scope='stars:mark' OR scope LIKE 'review:%') AND instr(data,?) AND EXISTS(SELECT 1 ${source})`).bind(previous,mark.id,user,previous,...args),
  db.prepare(`DELETE FROM highlight_undo WHERE id=? AND user_id=? AND pdf_id=? AND EXISTS(SELECT 1 ${source})`).bind(previous,user,pdf,...args),
  db.prepare(`SELECT i.book_id AS book,i.section FROM notebook_items i JOIN notebooks b ON b.id=i.book_id WHERE b.user_id=? AND i.annotation_id=?`).bind(user,mark.id)
 ]);
 const row=await getAnnotation(db,user,pdf,mark.id);
 if(!row||row.data!==data)throw new AppError('Não foi possível restaurar este grifo. Confira o limite de anotações.',409);
 return {annotation:publicAnnotation(row),created:!!created.meta.changes,links:links.results??[],refresh:!!changed.meta.changes||!created.meta.changes};
}
