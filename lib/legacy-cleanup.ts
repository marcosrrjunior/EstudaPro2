import {AppError,type DB} from './repository';

// Child first. Never include subjects, review history, PDFs or account preferences.
const tables=['study_session_pauses','study_sessions','study_plan_items','study_plans','study_targets','exam_subjects','exams'];
const protectedTables=['study_target_entries','mock_exams','question_sessions','study_goals','review_schedules','exam_topics'];
export async function cleanup(db:DB,user:string,apply:boolean,data:unknown){
 const checks=protectedTables.map(t=>'NOT EXISTS (SELECT 1 FROM '+t+' WHERE user_id=?)').join(' AND ');
 const result=await db.batch([...tables.map(t=>db.prepare('SELECT * FROM '+t+' WHERE user_id=? ORDER BY id LIMIT 101').bind(user)),
  db.prepare('SELECT '+checks+' AS safe').bind(...protectedTables.map(()=>user))]);
 const groups=tables.map((_,i)=>result[i].results??[]);
 const count=groups.reduce((n,g)=>n+g.length,0);
 if(!result[tables.length].results?.[0]?.safe||count>100||
    groups[1].some(row=>row.status!=='paused'||row.source!=='timer'||row.ended_at!=null))
  throw new AppError('Há histórico ou vínculos que precisam ser preservados. Limpeza bloqueada.',409);
 const snapshot={version:1,owner:user,records:Object.fromEntries(tables.map((t,i)=>[t,groups[i]]))};
 if(!apply)return {snapshot,count};
 if(!count||JSON.stringify(data)!==JSON.stringify({confirmation:'LIMPAR',snapshot}))
  throw new AppError('A cópia não corresponde aos dados atuais. Baixe outra antes de continuar.',409);
 // Abort the entire D1 transaction on concurrent changes, including new dependents.
 const guard=(condition:string,n=1)=>db.prepare("SELECT CASE WHEN "+condition+" THEN 1 ELSE json('stale snapshot') END").bind(...Array(n).fill(user));
 const statements=[guard(checks,protectedTables.length)];
 tables.forEach((t,i)=>{
  const rows=groups[i];
  statements.push(guard('(SELECT count(*) FROM '+t+' WHERE user_id=?)='+rows.length));
  for(const row of rows){
   const keys=Object.keys(row);
   statements.push(db.prepare('DELETE FROM '+t+' WHERE '+keys.map(k=>'"'+k+'" IS ?').join(' AND ')).bind(...Object.values(row)));
   statements.push(db.prepare("SELECT CASE WHEN changes()=1 THEN 1 ELSE json('stale snapshot') END"));
  }
 });
 try{await db.batch(statements)}catch{throw new AppError('Limpeza cancelada. Verifique os vínculos e baixe uma nova cópia.',409)}
 return {count};
}
