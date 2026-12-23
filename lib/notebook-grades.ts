import {step} from './fsrs';
import {highlightMemory} from './learning-state';
import {z} from 'zod';
import {AppError,type DB} from './repository';

const ref=z.object({operation_id:z.string().uuid(),revision:z.number().int().nonnegative()});
const rating=ref.extend({grade:z.enum(['again','hard','good','easy'])});
export const difficult=` AND (EXISTS(SELECT 1 FROM flashcards f WHERE f.user_id=a.user_id AND f.origin_annotation_id=a.id AND (f.last_result='forgot' OR f.grade='hard'))
 OR (NOT EXISTS(SELECT 1 FROM flashcards f WHERE f.user_id=a.user_id AND f.origin_annotation_id=a.id)
 AND (SELECT grade FROM highlight_grades g WHERE g.user_id=a.user_id AND g.annotation_id=a.id AND g.undone=0 ORDER BY g.created_at DESC,g.rowid DESC LIMIT 1) IN ('again','hard')))`;

export async function notebookGrade(db:DB,user:string,action:string,id:string,data:unknown){
 const {operation_id:op,revision}=ref.parse(data);
 const conflict=()=>new AppError('O conteúdo mudou. Reabra a revisão para atualizar as perguntas.',409);
 if(action==='gradeHighlight'){
  const {grade}=rating.parse(data);
  const before=(await highlightMemory(db,user,id))[id];
  const now=new Date().toISOString(),memory=JSON.stringify(step(before,grade,Date.parse(now)));
  const result=await db.prepare(`INSERT OR IGNORE INTO highlight_grades(id,user_id,annotation_id,grade,created_at,memory)
   SELECT ?,user_id,id,?,?,? FROM pdf_annotations a WHERE a.id=? AND a.user_id=? AND a.kind='highlight' AND a.revision=?
   AND (SELECT count(*) FROM highlight_grades WHERE user_id=a.user_id AND annotation_id=a.id AND undone=0)=?
   AND NOT EXISTS(SELECT 1 FROM flashcards WHERE user_id=a.user_id AND origin_annotation_id=a.id)`)
   .bind(op,grade,now,memory,id,user,revision,before?.count??0).run();
  if(!result.meta.changes&&!await db.prepare('SELECT 1 FROM highlight_grades WHERE id=? AND user_id=? AND annotation_id=? AND grade=? AND undone=0').bind(op,user,id,grade).first())throw conflict();
 }else if(action==='undoHighlight'){
  const result=await db.prepare(`UPDATE highlight_grades SET undone=1 WHERE id=? AND user_id=? AND annotation_id=? AND undone=0
    AND id=(SELECT id FROM highlight_grades WHERE user_id=? AND annotation_id=? AND undone=0 ORDER BY created_at DESC,rowid DESC LIMIT 1)`).bind(op,user,id,user,id).run();
  if(!result.meta.changes)throw conflict();
 }else{
  const log=await db.prepare(`SELECT before_data FROM audit_logs WHERE user_id=? AND entity='flashcards' AND entity_id=? AND action='reviewFlashcard'
   AND json_extract(after_data,'$.operation_id')=? AND json_extract(after_data,'$.revision')=? LIMIT 1`).bind(user,id,op,revision).first<{before_data:string}>();
  if(!log)throw conflict();
  const old=JSON.parse(log.before_data),now=new Date().toISOString();
  const results=await db.batch([
   db.prepare(`UPDATE flashcards SET memory=?,review_count=?,last_reviewed_at=?,last_result=?,grade=?,operation_id='',revision=revision+1,updated_at=?
    WHERE user_id=? AND id=? AND revision=? AND operation_id=?`).bind(old.memory??null,old.review_count,old.last_reviewed_at,old.last_result,old.grade??null,now,user,id,revision,op),
   db.prepare("INSERT INTO audit_logs(id,user_id,entity,entity_id,action,after_data,created_at) SELECT ?,?,'flashcards',?,'undoCardGrade',?,? WHERE changes()=1").bind(crypto.randomUUID(),user,id,JSON.stringify({operation_id:op}),now)
  ]);
  if(!results[0].meta.changes)throw conflict();
 }
 return {ok:true};
}
