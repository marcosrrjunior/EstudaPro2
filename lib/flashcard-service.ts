import {step} from './fsrs';
import {legacyCards,fallbackCard} from './learning-state';
import type {Flashcard} from './types';
import {FLASHCARD_IMPORT_LIMIT,FLASHCARD_LIBRARY_LIMIT} from './flashcard-import-limits';
import {z} from 'zod';
import {AppError,owned,insert,audit,type DB} from './repository';
import {getOwnedPdf} from './pdf-files';
import {getAnnotation,publicAnnotation} from './pdf-annotation-store';
import {flashcardContent,annotationText,createFlashcardSchema,editFlashcardSchema,reviewFlashcardSchema} from './flashcards';

export async function performFlashcard(db:DB,user:string,body:{action:string;id?:string;data?:unknown}){
 const {action,id}=body;if(!id)throw new AppError('ID do flashcard obrigatório.');const now=new Date().toISOString();
 if(action==='importFlashcards'){
  const data=z.object({subject_id:z.string().uuid().nullable(),cards:z.array(z.object({front:z.string().trim().min(1).max(1000),back:z.string().trim().min(1).max(6000)})).min(1).max(FLASHCARD_IMPORT_LIMIT)}).parse(body.data);
  if(data.subject_id)await owned(db,user,'subjects',data.subject_id);
  const results=await db.batch(data.cards.map(card=>{
   const cardId=crypto.randomUUID();
   return db.prepare(`INSERT INTO flashcards(id,user_id,origin_pdf_id,origin_annotation_id,source_revision,source_title,source_page,source_kind,source_text,subject_id,front,back,created_at,updated_at)
    SELECT ?,?, 'imported',?,0,'Importados',1,'import','',?,?,?,?,?
    WHERE (SELECT count(*) FROM flashcards WHERE user_id=?)< ${FLASHCARD_LIBRARY_LIMIT}
    AND NOT EXISTS (SELECT 1 FROM flashcards WHERE user_id=? AND subject_id IS ? AND front=? AND back=?)`)
    .bind(cardId,user,cardId,data.subject_id,card.front,card.back,now,now,user,user,data.subject_id,card.front,card.back);
  }));
  return {ok:true,imported:results.reduce((n,row)=>n+row.meta.changes,0)};
 }
 if(action==='tutorCard'){
  const d=flashcardContent.extend({pdf_id:z.string().uuid(),page:z.number().int().positive(),excerpt:z.string().trim().min(1).max(6000)}).parse(body.data);
  const pdf=await getOwnedPdf(db,user,d.pdf_id);
  if(pdf.total_pages&&d.page>pdf.total_pages)throw new AppError('Página inválida.');
  const existing=await db.prepare('SELECT * FROM flashcards WHERE id=? AND user_id=?').bind(id,user).first();
  if(existing){
   if(existing.origin_pdf_id===pdf.id&&existing.source_page===d.page&&existing.front===d.front&&existing.back===d.back&&existing.source_text===d.excerpt)return {ok:true,id};
   throw new AppError('O cartão mudou. Confira sua coleção.',409);
  }
  const count=await db.prepare('SELECT count(*) n FROM flashcards WHERE user_id=?').bind(user).first<{n:number}>();
  if((count?.n??0)>=FLASHCARD_LIBRARY_LIMIT)throw new AppError('Limite de cartões atingido.');
  const data={id,user_id:user,pdf_id:pdf.id,annotation_id:null,origin_pdf_id:pdf.id,origin_annotation_id:id,source_revision:0,source_title:pdf.title,source_page:d.page,source_kind:'text',source_text:d.excerpt,subject_id:pdf.subject_id,front:d.front,back:d.back,created_at:now,updated_at:now};
  await db.batch([insert(db,'flashcards',data),audit(db,user,'flashcards',id,'create',null,data)]);return {ok:true,id};
 }
 if(action==='createFlashcard'){
  const d=createFlashcardSchema.parse(body.data);
  const existing=await db.prepare('SELECT * FROM flashcards WHERE id=? AND user_id=?').bind(id,user).first();
  if(existing){if(existing.origin_pdf_id===d.pdf_id&&existing.origin_annotation_id===d.annotation_id&&existing.source_revision===d.source_revision&&existing.front===d.front&&existing.back===d.back)return {ok:true,id};throw new AppError('Este cartão já foi salvo com outro conteúdo. Confira seus flashcards.',409);}
  const pdf=await getOwnedPdf(db,user,d.pdf_id),row=await getAnnotation(db,user,d.pdf_id,d.annotation_id);
  if(!row)throw new AppError('A marcação não está mais disponível. Atualize as anotações.',404);
  if(row.revision!==d.source_revision)throw new AppError('A marcação mudou. Atualize as anotações e confira o trecho antes de criar o cartão.',409);
  const count=await db.prepare('SELECT count(*) n FROM flashcards WHERE user_id=?').bind(user).first<{n:number}>();if((count?.n??0)>=FLASHCARD_LIBRARY_LIMIT)throw new AppError('Limite de 20.000 flashcards. Exporte e remova cartões antigos para continuar.');
  const data={id,user_id:user,pdf_id:pdf.id,annotation_id:row.id,origin_pdf_id:pdf.id,origin_annotation_id:row.id,source_revision:row.revision,source_title:pdf.title,source_page:row.page,source_kind:row.kind,source_text:annotationText(publicAnnotation(row)),subject_id:pdf.subject_id,front:d.front,back:d.back,created_at:now,updated_at:now};
  await db.batch([insert(db,'flashcards',data),audit(db,user,'flashcards',id,'create',null,data)]);return {ok:true,id};
 }
 const before=await owned(db,user,'flashcards',id);
 if(action==='deleteFlashcard'){
  const {revision}=z.object({revision:z.number().int().min(0)}).parse(body.data);
  const result=await db.batch([
   db.prepare("INSERT INTO audit_logs(id,user_id,entity,entity_id,action,before_data,created_at) SELECT ?,?,'flashcards',?,'delete',?,? WHERE EXISTS(SELECT 1 FROM flashcards WHERE id=? AND user_id=? AND revision=?)").bind(crypto.randomUUID(),user,id,JSON.stringify(before),now,id,user,revision),
   db.prepare('DELETE FROM flashcards WHERE id=? AND user_id=? AND revision=?').bind(id,user,revision),
  ]);if(!result[1].meta.changes)throw new AppError('O cartão mudou em outra aba. Confira a versão atual antes de excluir.',409);return {ok:true};
 }
 let second:{front:string;back:string}|undefined;
 let values:Record<string,unknown>,revision:number;
 if(action==='editFlashcard'){
  const d=editFlashcardSchema.parse(body.data);revision=d.revision;values={front:d.front,back:d.back};
  second=d.second;
  if(second&&second.front===d.front&&second.back===d.back)throw new AppError('Os cartões devem ser diferentes.');
 }else if(action==='reviewFlashcard'){
  const d=reviewFlashcardSchema.parse(body.data);revision=d.revision;
  if(before.operation_id===d.operation_id){if(before.last_result===d.result&&(before.grade??null)===(d.grade??null))return {ok:true};throw new AppError('Esta revisão já foi registrada com outro resultado.',409);}
  if(before.revision!==revision)throw new AppError('O cartão mudou. Reabra a revisão para usar o conteúdo atual.',409);
  const memory=before.memory?JSON.parse(String(before.memory)):before.review_count?(await legacyCards(db,user,id))[id]??fallbackCard(before as unknown as Flashcard):undefined;
  const updated=step(memory,d.grade??(d.result==='forgot'?'again':'good'),Date.parse(now));
  values={memory:JSON.stringify(updated),review_count:Number(before.review_count)+1,last_reviewed_at:now,last_result:d.result,grade:d.grade??null,operation_id:d.operation_id};
 }else throw new AppError('Operação de flashcard inválida.');
 values={...values,revision:revision+1,updated_at:now};const cols=Object.keys(values);
 const split=[];
 if(second){
  const newId=crypto.randomUUID();
  split.push(db.prepare(`INSERT INTO flashcards(id,user_id,pdf_id,annotation_id,origin_pdf_id,origin_annotation_id,source_revision,source_title,source_page,source_kind,source_text,subject_id,front,back,created_at,updated_at)
   SELECT ?,user_id,pdf_id,annotation_id,origin_pdf_id,origin_annotation_id,source_revision,source_title,source_page,source_kind,source_text,subject_id,?,?,?,?
   FROM flashcards WHERE id=? AND user_id=? AND revision=? AND (SELECT count(*) FROM flashcards WHERE user_id=?)<?`)
   .bind(newId,second.front,second.back,now,now,id,user,revision,user,FLASHCARD_LIBRARY_LIMIT));
  split.push(db.prepare("INSERT INTO audit_logs(id,user_id,entity,entity_id,action,after_data,created_at) SELECT ?,?,'flashcards',?,'create',?,? WHERE changes()=1")
   .bind(crypto.randomUUID(),user,newId,JSON.stringify(second),now));
 }
 const result=await db.batch([...split,
  db.prepare(`UPDATE flashcards SET ${cols.map(k=>k+'=?').join(',')} WHERE id=? AND user_id=? AND revision=?${second?' AND changes()=1':''}`).bind(...cols.map(k=>values[k]),id,user,revision),
  db.prepare("INSERT INTO audit_logs(id,user_id,entity,entity_id,action,before_data,after_data,created_at) SELECT ?,?,'flashcards',?,?,?,?,? WHERE changes()=1").bind(crypto.randomUUID(),user,id,action,JSON.stringify(before),JSON.stringify(values),now),
 ]);if(!result[split.length].meta.changes)throw new AppError('O cartão mudou em outra aba. Confira a versão atual antes de continuar.',409);return {ok:true};
}
