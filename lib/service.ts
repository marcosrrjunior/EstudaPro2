import {optionsSchema} from './practice';
import {notebookGrade} from './notebook-grades';
import {performFlashcard} from './flashcard-service';
import {recordPdfStudy} from './pdf-reading-service';
import {schemas,preferencesSchema} from './validation';
import {AppError,getPreferences,owned,insert,update,audit,type DB} from './repository';
import {z} from 'zod';
export async function perform(db:DB,user:string,body:{action:string;entity?:string;id?:string;data?:unknown}) {
 const {action,entity,id}=body;const now=new Date().toISOString();
 if(id&&['gradeHighlight','undoHighlight','undoCardGrade'].includes(action))return notebookGrade(db,user,action,id,body.data);
 if(action==='learningOptions'){
  const options=optionsSchema.parse(body.data);
  await db.prepare("INSERT INTO study_sync(user_id,scope,data) VALUES(?,'learning',?) ON CONFLICT(user_id,scope) DO UPDATE SET data=excluded.data,revision=revision+1").bind(user,JSON.stringify(options)).run();
  return {ok:true};
 }
 if(action==='recordPdfStudy')return recordPdfStudy(db,user,body);
 if(['tutorCard','createFlashcard','importFlashcards','editFlashcard','reviewFlashcard','deleteFlashcard'].includes(action))return performFlashcard(db,user,body);
 if(action==='preferences') {const d=preferencesSchema.parse(body.data);const values={...d,study_days:JSON.stringify(d.study_days),intervals:JSON.stringify(d.intervals),priority_weights:JSON.stringify(d.priority_weights),updated_at:now};const cols=Object.keys(values);await db.batch([db.prepare(`UPDATE user_preferences SET ${cols.map(k=>k+'=?').join(',')} WHERE user_id=?`).bind(...cols.map(k=>values[k as keyof typeof values]),user),audit(db,user,'preferences',user,'update',await getPreferences(db,user),d)]);return {ok:true};}
 if(action==='subject'||entity==='subjects'){
  const sid=id??crypto.randomUUID();
  if(action==='delete'&&id){
   const before=await owned(db,user,'subjects',id);
   await db.batch([db.prepare('DELETE FROM subjects WHERE id=? AND user_id=?').bind(id,user),audit(db,user,'subjects',id,'delete',before,null)]);
   return {ok:true};
  }
  const data=action==='subject'?z.object({subject:schemas.subjects,exam_id:z.null().optional()}).parse(body.data).subject:schemas.subjects.parse(body.data);
  const before=action==='update'?await owned(db,user,'subjects',sid):null;
  await db.batch([before?update(db,'subjects',data,sid,user):insert(db,'subjects',{id:sid,user_id:user,...data,created_at:now}),audit(db,user,'subjects',sid,before?'update':'create',before,data)]);
  return {ok:true,id:sid};
 }
 if(action==='erase') {if(!(body.data&&typeof body.data==='object'&&'confirmation' in body.data&&body.data.confirmation==='EXCLUIR'))throw new AppError('Digite EXCLUIR para confirmar.');const ordered=['flashcards','study_target_entries','study_targets','audit_logs','recommendations','performance_snapshots','study_session_pauses','study_sessions','review_events','review_schedules','question_attempts','question_sessions','mock_exam_results','mock_exams','study_plan_items','study_plans','study_goals','exam_topics','exam_subjects','subtopics','topics','subjects','exams','user_preferences'];await db.batch([...ordered.map(t=>db.prepare(`DELETE FROM ${t} WHERE user_id=?`).bind(user)),db.prepare('DELETE FROM users WHERE id=?').bind(user)]);return {ok:true};}
 throw new AppError('Operação não reconhecida.');
}
