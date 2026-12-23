import type {DB} from './repository';
import {step,type Memory,type Grade,type Retention} from './fsrs';
import type {Flashcard} from './types';
type EventRow={id:string;at:string;grade:Grade;memory:string|null};
function replay(rows:EventRow[]){
 const map:Record<string,Memory>={};
 for(const row of rows)map[row.id]=row.memory?JSON.parse(row.memory):step(map[row.id],row.grade,Date.parse(row.at));
 return map;
}
export async function legacyCards(db:DB,u:string,id?:string){
 // Only replay pre-upgrade cards without a snapshot. Exclude undone answers.
 const rows=await db.prepare(`WITH undone AS (
 SELECT entity_id,json_extract(after_data,'$.operation_id') AS op FROM audit_logs WHERE user_id=? AND action='undoCardGrade')
 SELECT a.entity_id AS id,a.created_at AS at,NULL AS memory,
 COALESCE(json_extract(a.after_data,'$.grade'),CASE json_extract(a.after_data,'$.last_result') WHEN 'forgot' THEN 'again' ELSE 'good' END) AS grade
 FROM audit_logs a JOIN flashcards f ON f.id=a.entity_id AND f.user_id=a.user_id
 LEFT JOIN undone x ON x.entity_id=a.entity_id AND x.op=json_extract(a.after_data,'$.operation_id')
 WHERE a.user_id=? AND a.action='reviewFlashcard' AND f.memory IS NULL AND f.review_count>0 AND x.op IS NULL
 AND (? IS NULL OR a.entity_id=?) ORDER BY a.created_at,a.rowid`).bind(u,u,id??null,id??null).all<EventRow>();
 return replay(rows.results);
}
export function fallbackCard(row:Pick<Flashcard,'last_reviewed_at'|'grade'|'last_result'|'review_count'>){
 if(row.last_reviewed_at&&row.review_count)return {...step(undefined,row.grade??(row.last_result==='forgot'?'again':'good'),Date.parse(row.last_reviewed_at)),count:row.review_count};
}
export async function highlightMemory(db:DB,u:string,id?:string){
 const rows=await db.prepare(`WITH active AS (
 SELECT annotation_id AS id,created_at AS at,grade,memory,rowid AS seq,
 row_number() OVER(PARTITION BY annotation_id ORDER BY created_at DESC,rowid DESC) AS n
 FROM highlight_grades WHERE user_id=? AND undone=0 AND (? IS NULL OR annotation_id=?))
 SELECT id,at,grade,memory FROM active WHERE n=1 OR id IN (SELECT id FROM active WHERE n=1 AND memory IS NULL) ORDER BY at,seq`).bind(u,id??null,id??null).all<EventRow>();
 return replay(rows.results);
}
export async function learningState(db:DB,u:string,cards:Record<string,unknown>[]){
 const settings=await db.prepare("SELECT data FROM study_sync WHERE user_id=? AND scope='learning'").bind(u).first<{data:string}>();
 const options=settings?JSON.parse(settings.data):{};
 const retention:Retention=options.retention??90;
 const legacy=cards.some(c=>c.review_count&&!c.memory)?await legacyCards(db,u):{};
 for(const c of cards){
  c.memory=c.memory?JSON.parse(String(c.memory)):legacy[String(c.id)]??fallbackCard(c as unknown as Flashcard);
  c.retention=retention;
 }
 return {retention,options,marks:await highlightMemory(db,u)};
}

// A single timeline backed by the original, owner-scoped review records.
export async function timeline(db:DB,u:string,offset:number){
 const rows=await db.prepare(`WITH undone AS (
 SELECT entity_id,json_extract(after_data,'$.operation_id') AS op FROM audit_logs WHERE user_id=? AND action='undoCardGrade'
 ), events AS (
 SELECT a.id,'c:'||f.id AS item,a.created_at AS at,substr(f.front,1,150) AS title,
 coalesce(json_extract(a.after_data,'$.grade'),CASE json_extract(a.after_data,'$.last_result') WHEN 'forgot' THEN 'again' ELSE 'good' END) AS grade
 FROM audit_logs a JOIN flashcards f ON f.user_id=a.user_id AND f.id=a.entity_id
 LEFT JOIN undone x ON x.entity_id=a.entity_id AND x.op=json_extract(a.after_data,'$.operation_id')
 WHERE a.user_id=? AND a.action='reviewFlashcard' AND x.op IS NULL
 UNION ALL
 SELECT g.id,'h:'||a.id,g.created_at,substr(json_extract(a.data,'$.quote'),1,150),g.grade
 FROM highlight_grades g JOIN pdf_annotations a ON a.user_id=g.user_id AND a.id=g.annotation_id
 WHERE g.user_id=? AND g.undone=0)
 SELECT * FROM events ORDER BY at DESC,id DESC LIMIT 21 OFFSET ?`).bind(u,u,u,offset).all();
 return {items:rows.results.slice(0,20),more:rows.results.length>20};
}

export async function recurringCards(db:DB,user:string){
 const rows=await db.prepare(`WITH undone AS (
  SELECT entity_id,json_extract(after_data,'$.operation_id') op FROM audit_logs WHERE user_id=? AND action='undoCardGrade'
 ), recent AS (
  SELECT f.id, json_extract(a.after_data,'$.last_result') result,
   row_number() OVER(PARTITION BY f.id ORDER BY a.created_at DESC,a.rowid DESC) pos
  FROM flashcards f JOIN audit_logs a ON a.entity_id=f.id AND a.user_id=f.user_id
  LEFT JOIN undone x ON x.entity_id=f.id AND x.op=json_extract(a.after_data,'$.operation_id')
  WHERE a.user_id=? AND f.review_count>=5 AND a.action='reviewFlashcard' AND x.op IS NULL
 )
 SELECT id,sum(result='forgot') errors FROM recent WHERE pos<=5 GROUP BY id
 HAVING count(*)=5 AND sum(result='forgot')>=4`).bind(user,user).all<{id:string;errors:number}>();
 return Object.fromEntries(rows.results.map(r=>[r.id,r.errors]));
}

// Use the same memory reconstruction as getState, limited to the graded item.
export async function reviewChange(db:DB,user:string,action:string,id:string){
 if(action==='gradeHighlight'||action==='undoHighlight'){
  return {id,kind:'mark',memory:(await highlightMemory(db,user,id))[id]??null};
 }
 const row=await db.prepare('SELECT revision,review_count,last_reviewed_at,last_result,grade,updated_at,memory FROM flashcards WHERE user_id=? AND id=?')
  .bind(user,id).first<Pick<Flashcard,'revision'|'review_count'|'last_reviewed_at'|'last_result'|'grade'|'updated_at'>&{memory:string|null}>();
 if(!row)return null;
 const memory=row.memory?JSON.parse(row.memory):row.review_count?(await legacyCards(db,user,id))[id]??fallbackCard(row):null;
 return {kind:'card',id,fields:{...row,memory:memory??null}};
}
