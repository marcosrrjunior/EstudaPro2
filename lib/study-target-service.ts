import {z} from 'zod';
import {targetSchema,targetProgressSchema} from './study-targets';
import {AppError,owned,checkRefs,insert,audit,getPreferences,type DB} from './repository';
import {dayKey} from './domain';

export async function performTarget(db:DB,user:string,body:{action:string;id?:string;data?:unknown}){
 const {action,id}=body;if(!id)throw new AppError('ID da meta obrigatório.');
 const now=new Date().toISOString();
 if(action==='createTarget'){
  const d=targetSchema.parse(body.data);await checkRefs(db,user,d);
  const existing=await db.prepare('SELECT * FROM study_targets WHERE id=? AND user_id=?').bind(id,user).first();
  if(existing){if(Object.entries(d).every(([k,v])=>existing[k]===v))return {ok:true,id};throw new AppError('Este identificador já foi utilizado por outra meta.',409);}
  const count=await db.prepare('SELECT count(*) n FROM study_targets WHERE user_id=?').bind(user).first<{n:number}>();
  if((count?.n??0)>=1000)throw new AppError('Limite de 1.000 metas. Exporte e remova metas antigas para continuar.');
  await db.batch([insert(db,'study_targets',{id,user_id:user,...d,created_at:now,updated_at:now}),audit(db,user,'studyTargets',id,'create',null,d)]);return {ok:true,id};
 }
 const before=await owned(db,user,'studyTargets',id);
 if(action==='deleteTarget'){
  const {revision}=z.object({revision:z.number().int().min(0)}).parse(body.data);
  if(before.revision!==revision)throw new AppError('A meta mudou. Confira a versão atual antes de excluir.',409);
  const result=await db.batch([
   db.prepare("INSERT INTO audit_logs (id,user_id,entity,entity_id,action,before_data,after_data,created_at) SELECT ?,?,'studyTargets',?,'delete',?,NULL,? WHERE EXISTS (SELECT 1 FROM study_targets WHERE id=? AND user_id=? AND revision=?)").bind(crypto.randomUUID(),user,id,JSON.stringify(before),now,id,user,revision),
   db.prepare('DELETE FROM study_targets WHERE id=? AND user_id=? AND revision=?').bind(id,user,revision),
  ]);if(!result[1].meta.changes)throw new AppError('A meta mudou em outra aba.',409);return {ok:true};
 }
 if(action==='updateTarget'){
  const d=targetSchema.parse(body.data),{revision}=z.object({revision:z.number().int().min(0)}).parse(body.data);
  await checkRefs(db,user,d);
  if(['exam_id','subject_id','topic_id','unit'].some(k=>before[k]!==d[k as keyof typeof d]))throw new AppError('Preserve concurso, disciplina, assunto e unidade. Crie outra meta para mudar o escopo.');
  const first=await db.prepare('SELECT MIN(date) date FROM study_target_entries WHERE target_id=? AND user_id=?').bind(id,user).first<{date:string|null}>();
  if(first?.date&&d.start_date>first.date)throw new AppError('O início não pode ser posterior ao progresso já registrado.');
  const completed_at=Number(before.progress)>=d.target?before.completed_at??dayKey(Date.now(),(await getPreferences(db,user)).timezone):null;
  const values={...d,completed_at,updated_at:now,revision:revision+1};const cols=Object.keys(values);
  const result=await db.batch([
   db.prepare(`UPDATE study_targets SET ${cols.map(k=>k+'=?').join(',')} WHERE id=? AND user_id=? AND revision=?`).bind(...cols.map(k=>values[k as keyof typeof values]),id,user,revision),
   db.prepare("INSERT INTO audit_logs (id,user_id,entity,entity_id,action,before_data,after_data,created_at) SELECT ?,?,'studyTargets',?,'update',?,?,? WHERE changes()=1").bind(crypto.randomUUID(),user,id,JSON.stringify(before),JSON.stringify(values),now),
  ]);if(!result[0].meta.changes)throw new AppError('A meta mudou. Confira a versão atual antes de salvar.',409);return {ok:true};
 }
 if(action==='targetProgress'){
  const d=targetProgressSchema.parse(body.data);
  const existing=await db.prepare('SELECT * FROM study_target_entries WHERE id=? AND user_id=?').bind(d.operation_id,user).first();
  if(existing){if(existing.target_id===id&&existing.value===d.value&&existing.date===d.date&&existing.notes===d.notes)return {ok:true};throw new AppError('Este registro já foi utilizado. Atualize antes de continuar.',409);}
  if(before.revision!==d.revision)throw new AppError('O progresso mudou em outra aba. Confira o total atual.',409);
  const today=dayKey(Date.now(),(await getPreferences(db,user)).timezone);
  if(d.date>today||d.date<String(before.start_date))throw new AppError('Use uma data entre o início da meta e hoje.');
  const last=await db.prepare('SELECT MAX(date) date FROM study_target_entries WHERE target_id=? AND user_id=?').bind(id,user).first<{date:string|null}>();
  if(last?.date&&d.date<last.date)throw new AppError('Use a data do último registro ou uma data posterior para manter o histórico em ordem.');
  if(d.value===before.progress)throw new AppError('Informe um total diferente do progresso atual.');
  const completed_at=d.value>=Number(before.target)?before.completed_at??d.date:null;
  const guard='changes()=1';
  const result=await db.batch([
   db.prepare('UPDATE study_targets SET progress=?,completed_at=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=? AND revision=?').bind(d.value,completed_at,now,id,user,d.revision),
   db.prepare(`INSERT INTO study_target_entries (id,user_id,target_id,date,previous_value,value,notes,created_at) SELECT ?,?,?,?,?,?,?,? WHERE ${guard}`).bind(d.operation_id,user,id,d.date,before.progress,d.value,d.notes,now),
   db.prepare(`INSERT INTO audit_logs (id,user_id,entity,entity_id,action,before_data,after_data,created_at) SELECT ?,?,'studyTargets',?,'progress',?,?,? WHERE ${guard}`).bind(crypto.randomUUID(),user,id,JSON.stringify({progress:before.progress}),JSON.stringify(d),now),
  ]);if(!result[0].meta.changes)throw new AppError('O progresso mudou em outra aba. Confira o total atual.',409);return {ok:true};
 }
 throw new AppError('Operação de meta inválida.');
}
