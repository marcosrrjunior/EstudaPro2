import {learningState} from './learning-state';
import type { Preferences,ReaderState,State } from './types';
export interface DB { prepare(sql:string):Statement; batch(statements:Statement[]):Promise<DBResult[]> }
export interface Statement {bind(...values:unknown[]):Statement;all<T=Record<string,unknown>>():Promise<{results:T[]}>;first<T=Record<string,unknown>>():Promise<T|null>;run():Promise<DBResult>}
export interface DBResult {results?:Record<string,unknown>[];meta:{changes:number}}
export class AppError extends Error{constructor(message:string,public status=400){super(message)}}
export const tables={flashcards:'flashcards',studyTargets:'study_targets',targetEntries:'study_target_entries',exams:'exams',subjects:'subjects',examSubjects:'exam_subjects',topics:'topics',examTopics:'exam_topics',sessions:'study_sessions',questions:'question_sessions',reviews:'review_schedules',reviewEvents:'review_events',plans:'study_plans',planItems:'study_plan_items',mocks:'mock_exams',mockResults:'mock_exam_results',goals:'study_goals',auditLogs:'audit_logs'} as const;
export type TableKey=keyof typeof tables;
export async function initializeUser(db:DB,user:string){const now=new Date().toISOString();await db.batch([db.prepare('INSERT INTO users (id,created_at) VALUES (?,?) ON CONFLICT(id) DO NOTHING').bind(user,now),db.prepare('INSERT INTO user_preferences (user_id,updated_at) VALUES (?,?) ON CONFLICT(user_id) DO NOTHING').bind(user,now)]);}
export async function getPreferences(db:DB,user:string):Promise<Preferences>{const row=await db.prepare('SELECT * FROM user_preferences WHERE user_id=?').bind(user).first<Record<string,unknown>>();if(!row)throw new AppError('Configuração indisponível.',503);return {...row,study_days:JSON.parse(String(row.study_days)),intervals:JSON.parse(String(row.intervals)),priority_weights:JSON.parse(String(row.priority_weights))} as unknown as Preferences}
// The reader shares these collections across PDFs, notebooks and review.
// Keep the full getState for exports and older clients.
export async function getReaderState(db:DB,user:string):Promise<ReaderState>{
 const keys=['flashcards','subjects'] as const;
 const rows=await db.batch(keys.map(key=>db.prepare(
  `SELECT * FROM ${tables[key]} WHERE user_id=?`
 ).bind(user)));
 const data=Object.fromEntries(keys.map((key,i)=>[key,rows[i].results??[]]));
 const [learning,preferences]=await Promise.all([
  learningState(db,user,data.flashcards),getPreferences(db,user)
 ]);
 return {...data,learning,preferences,serverTime:Date.now()} as ReaderState;
}

export async function getState(db:DB,user:string):Promise<State>{const entries=Object.entries(tables);const batch=await db.batch(entries.map(([k,t])=>db.prepare(`SELECT * FROM ${t} WHERE user_id=?${k==='auditLogs'?' ORDER BY created_at DESC LIMIT 200':''}`).bind(user)));const data=Object.fromEntries(entries.map(([k],i)=>[k,batch[i].results??[]]));return {...data,learning:await learningState(db,user,data.flashcards),preferences:await getPreferences(db,user),serverTime:Date.now()} as State}
export async function owned(db:DB,user:string,key:TableKey,id:string){const row=await db.prepare(`SELECT * FROM ${tables[key]} WHERE id=? AND user_id=?`).bind(id,user).first();if(!row)throw new AppError('Registro não encontrado ou acesso negado.',404);return row}
export async function checkRefs(db:DB,user:string,data:Record<string,unknown>){
 const refs:Record<string,TableKey>={exam_id:'exams',subject_id:'subjects',topic_id:'topics',parent_id:'topics',plan_item_id:'planItems',plan_id:'plans'};
 const found:Record<string,Record<string,unknown>>={};for(const [field,key] of Object.entries(refs))if(data[field])found[field]=await owned(db,user,key,String(data[field]));
 if(found.topic_id&&data.subject_id&&found.topic_id.subject_id!==data.subject_id)throw new AppError('O assunto não pertence à disciplina selecionada.');
 if(found.parent_id&&found.parent_id.subject_id!==data.subject_id)throw new AppError('O assunto pai deve pertencer à mesma disciplina.');
 if(data.exam_id&&data.subject_id){const link=await db.prepare('SELECT id FROM exam_subjects WHERE user_id=? AND exam_id=? AND subject_id=?').bind(user,data.exam_id,data.subject_id).first();if(!link)throw new AppError('Vincule a disciplina ao concurso antes de registrar atividades.');}
 if(data.exam_id&&data.topic_id){const link=await db.prepare('SELECT id FROM exam_topics WHERE user_id=? AND exam_id=? AND topic_id=?').bind(user,data.exam_id,data.topic_id).first();if(!link)throw new AppError('O assunto não está vinculado ao edital selecionado.');}
 if(found.plan_item_id&&(found.plan_item_id.subject_id!==data.subject_id||found.plan_item_id.topic_id&&found.plan_item_id.topic_id!==data.topic_id))throw new AppError('A atividade não corresponde ao planejamento.');
 if(found.plan_item_id){const plan=await owned(db,user,'plans',String(found.plan_item_id.plan_id));if(plan.exam_id!==data.exam_id)throw new AppError('O planejamento pertence a outro concurso.');}
}
export function insert(db:DB,table:string,data:Record<string,unknown>){const cols=Object.keys(data);return db.prepare(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(()=>'?').join(',')})`).bind(...cols.map(k=>data[k]));}
export function update(db:DB,table:string,data:Record<string,unknown>,id:string,user:string){const cols=Object.keys(data);return db.prepare(`UPDATE ${table} SET ${cols.map(c=>c+'=?').join(',')} WHERE id=? AND user_id=?`).bind(...cols.map(k=>data[k]),id,user)}
export function audit(db:DB,user:string,entity:string,id:string,action:string,before:unknown,after:unknown){return insert(db,'audit_logs',{id:crypto.randomUUID(),user_id:user,entity,entity_id:id,action,before_data:before?JSON.stringify(before):null,after_data:after?JSON.stringify(after):null,created_at:new Date().toISOString()})}
