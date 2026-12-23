import {timeline,recurringCards} from '@/lib/learning-state';
import {difficult} from '@/lib/notebook-grades';
import {colorChange,colorUpdateSql} from '@/lib/notebook-color';
import {env} from '@/server/local-env';
import {getChatGPTUser} from '../../chatgpt-auth';
import {AppError,type DB} from '@/lib/repository';
import {privateJson} from '@/lib/http';
import {checkMutationOrigin,pdfFailure} from '@/lib/pdf-files';
import {readAnnotationJson} from '@/lib/pdf-annotation-store';
import {z} from 'zod';
export const dynamic='force-dynamic';
async function context(){const user=await getChatGPTUser();if(!user)throw new AppError('Entre para acessar seus cadernos.',401);if(!env.DB)throw new AppError('Banco indisponível.',503);return {db:env.DB as unknown as DB,u:user.userId}}
function fail(err:unknown){const e=pdfFailure(err);return privateJson({error:e.message},{status:e.status})}
const join=" FROM pdf_annotations a JOIN pdf_documents d ON d.id=a.pdf_id AND d.user_id=a.user_id ";
export async function GET(req:Request){try{
 const {db,u}=await context(),p=new URL(req.url).searchParams;
 if(p.has('recurring'))return privateJson(await recurringCards(db,u));
 if(p.has('history'))return privateJson(await timeline(db,u,z.coerce.number().int().nonnegative().parse(p.get('history'))));
 if(p.has('dock')){
  const pdf=z.string().uuid().parse(p.get('dock')),book=z.string().uuid().parse(p.get('book'));
  const links=await db.prepare(`SELECT i.annotation_id AS id,i.section FROM notebook_items i
    JOIN notebooks b ON b.id=i.book_id JOIN pdf_annotations a ON a.id=i.annotation_id AND a.user_id=b.user_id
    JOIN pdf_documents d ON d.id=a.pdf_id AND d.user_id=b.user_id AND d.subject_id IS b.subject_id
    WHERE b.user_id=? AND b.id=? AND a.pdf_id=? AND a.kind='highlight'`).bind(u,book,pdf).all();
  return privateJson({links:links.results});
 }
 if(p.has('practice')){
  const ids=z.array(z.string().uuid()).min(1).max(30).parse(p.get('practice')!.split(','));
  const rows=await db.prepare(`SELECT a.id,a.pdf_id,a.page,a.revision,d.title,NULL AS section,json_extract(a.data,'$.comment') AS comment,json_extract(a.data,'$.quote') AS quote,json_extract(a.data,'$.color') AS color
   ${join} WHERE a.user_id=? AND a.kind='highlight' AND a.id IN (SELECT value FROM json_each(?))`).bind(u,JSON.stringify(ids)).all();
  return privateJson({rows:rows.results});
 }
 if(p.has('sections')){const book=z.string().uuid().parse(p.get('sections'));const rows=await db.prepare("SELECT DISTINCT i.section FROM notebook_items i JOIN notebooks b ON b.id=i.book_id WHERE b.id=? AND b.user_id=? AND i.section<>'' ORDER BY i.section COLLATE NOCASE").bind(book,u).all();return privateJson({sections:rows.results})}
 if(p.has('notes')){const book=z.string().uuid().parse(p.get('notes'));const row=await db.prepare('SELECT notes,revision FROM notebooks WHERE id=? AND user_id=?').bind(book,u).first();if(!row)throw new AppError('Caderno não encontrado.',404);return privateJson(row)}
 if(!p.has('subject')){
 const [counts,books]=await db.batch([db.prepare("SELECT d.subject_id,COUNT(*) AS n"+join+"WHERE a.user_id=? AND a.kind='highlight' GROUP BY d.subject_id").bind(u),db.prepare('SELECT id,name,subject_id,(SELECT count(*) FROM notebook_items WHERE book_id=notebooks.id) AS n FROM notebooks WHERE user_id=? ORDER BY name COLLATE NOCASE').bind(u)]);
 return privateJson({counts:counts.results,books:books.results})}
 const subject=p.get('subject')||null,book=p.get('book')||null,q=(p.get('q')||'').slice(0,200),offset=z.coerce.number().int().min(0).parse(p.get('offset')||0);
 const filter=p.get('filter'),color=p.get('color')||'';
 const extra=filter==='free'?' AND NOT EXISTS(SELECT 1 FROM notebook_items ni JOIN notebooks nb ON nb.id=ni.book_id WHERE ni.annotation_id=a.id AND nb.user_id=a.user_id)':
 filter==='hard'?difficult:
 filter==='stars'&&p.get('ids')==='account'?" AND a.id IN (SELECT j.key FROM study_sync ss,json_each(ss.data) j WHERE ss.user_id=a.user_id AND ss.scope='stars:mark' AND j.value=1)":
 filter==='stars'?' AND a.id IN (SELECT value FROM json_each(?))':'';
 // Group slight pen drift on a single line before applying pagination.
 const queue=p.has('queue');
 const rows=await db.prepare(`WITH excerpts AS (
 SELECT a.created_at,a.id,a.pdf_id,a.page,a.revision,d.title,
 json_extract(a.data,'$.rects[0].x') AS x,json_extract(a.data,'$.rects[0].y') AS y,
 json_extract(a.data,'$.rects[0].height') AS h,
 json_extract(a.data,'$.quote') AS quote,json_extract(a.data,'$.color') AS color,json_extract(a.data,'$.comment') AS comment,(SELECT i.section FROM notebook_items i WHERE i.book_id=? AND i.annotation_id=a.id) AS section ${join} WHERE a.user_id=? AND a.kind='highlight' AND ((? IS NULL AND d.subject_id IS ?) OR EXISTS(SELECT 1 FROM notebook_items i JOIN notebooks b ON b.id=i.book_id WHERE b.id=? AND b.user_id=a.user_id AND b.subject_id IS ? AND i.annotation_id=a.id)) AND (instr(lower(json_extract(a.data,'$.quote')),lower(?)) OR instr(lower(d.title),lower(?))
 OR instr(lower(json_extract(a.data,'$.comment')),lower(?))
 OR EXISTS(SELECT 1 FROM notebook_items ix JOIN notebooks nx ON nx.id=ix.book_id WHERE nx.user_id=a.user_id AND ix.annotation_id=a.id AND (? IS NULL OR ix.book_id=?) AND instr(lower(ix.section),lower(?)))) AND (? = '' OR EXISTS(SELECT 1 FROM notebook_items si WHERE si.book_id=? AND si.annotation_id=a.id AND si.section=?))
 AND a.pdf_id<>? AND (?='' OR json_extract(a.data,'$.color')=?) ${extra}
 ), boundaries AS (
 SELECT *,CASE WHEN y-lag(y) OVER line < min(h,lag(h) OVER line)*0.45 THEN 0 ELSE 1 END AS new_line
 FROM excerpts WINDOW line AS (PARTITION BY pdf_id,page ORDER BY y,x,id)
 ), ordered AS (
 SELECT *,sum(new_line) OVER (PARTITION BY pdf_id,page ORDER BY y,x,id ROWS UNBOUNDED PRECEDING) AS line_no
 FROM boundaries)
 SELECT ${queue?'id':'id,pdf_id,page,revision,title,quote,color,section,comment'} FROM ordered
 ORDER BY ${filter==='recent'?'created_at DESC,':''} section COLLATE NOCASE,title,pdf_id,page,line_no,x,y,id LIMIT ${queue?-1:31} OFFSET ?`).bind(book,u,book,subject,book,subject,q,q,q,book,book,q,p.get('section')||'',book,p.get('section')||'',p.get('exclude')||'',color,color,...(filter==='stars'&&p.get('ids')!=='account'?[JSON.stringify((p.get('ids')||'').split(','))]:[]),offset).all();
 if(queue)return privateJson({ids:rows.results.map(r=>r.id)});
 return privateJson({rows:rows.results.slice(0,30),more:rows.results.length>30})
 }catch(e){return fail(e)}}
const uuid=z.string().uuid(),input=z.discriminatedUnion('op',[colorChange,z.object({op:z.literal('comment'),id:uuid,revision:z.number().int().nonnegative(),comment:z.string().trim().max(2500)}),z.object({op:z.literal('rename'),book:uuid,name:z.string().trim().min(1).max(100)}),z.object({op:z.literal('section'),book:uuid,section:z.string().trim().max(100),ids:z.array(uuid).min(1).max(30)}),z.object({op:z.literal('notes'),book:uuid,notes:z.string().max(12000),revision:z.number().int().min(0)}),z.object({op:z.literal('create'),subject:uuid.nullable(),name:z.string().trim().min(1).max(100)}),z.object({op:z.literal('add'),book:uuid,ids:z.array(uuid).min(1).max(30)}),z.object({op:z.literal('remove'),book:uuid,ids:z.array(uuid).min(1).max(30)})]);
export async function POST(req:Request){try{const {db,u}=await context();checkMutationOrigin(req);const v=input.parse(await readAnnotationJson(req));
 if(v.op==='comment'){
  const change=await db.prepare(`UPDATE pdf_annotations SET data=CASE WHEN ?='' THEN json_remove(data,'$.comment') ELSE json_set(data,'$.comment',?) END,revision=revision+1,updated_at=? WHERE user_id=? AND id=? AND kind='highlight' AND revision=?`).bind(v.comment,v.comment,new Date().toISOString(),u,v.id,v.revision).run();
  if(!change.meta.changes)throw new AppError('Este grifo mudou. Copie a nota e atualize antes de salvar.',409);
  return privateJson({ok:true});
 }
 if(v.op==='color'){
  const result=await db.prepare(colorUpdateSql).bind(JSON.stringify(v.items),u,v.color,new Date().toISOString(),v.items.length).run();
  if(result.meta.changes!==v.items.length)throw new AppError('Um grifo mudou ou não está mais disponível. Atualize os grifos antes de tentar novamente.',409);
  return privateJson({ok:true});
 }
 if(v.op==='create'){const id=crypto.randomUUID();const r=await db.prepare('INSERT INTO notebooks(id,user_id,subject_id,name) SELECT ?,?,?,? WHERE ? IS NULL OR EXISTS(SELECT 1 FROM subjects WHERE user_id=? AND id=?)').bind(id,u,v.subject,v.name,v.subject,u,v.subject).run();if(!r.meta.changes)throw new AppError('Disciplina não encontrada.',404);return privateJson({id})}
 if(!await db.prepare('SELECT id FROM notebooks WHERE id=? AND user_id=?').bind(v.book,u).first())throw new AppError('Caderno não encontrado.',404);
 if(v.op==='rename'){await db.prepare('UPDATE notebooks SET name=? WHERE id=? AND user_id=?').bind(v.name,v.book,u).run();return privateJson({ok:true})}
 if(v.op==='section'){await db.prepare('UPDATE notebook_items SET section=? WHERE book_id IN (SELECT id FROM notebooks WHERE id=? AND user_id=?) AND annotation_id IN (SELECT value FROM json_each(?))').bind(v.section,v.book,u,JSON.stringify(v.ids)).run();return privateJson({ok:true})}
 if(v.op==='notes'){const r=await db.prepare('UPDATE notebooks SET notes=?,revision=revision+1 WHERE id=? AND user_id=? AND revision=?').bind(v.notes,v.book,u,v.revision).run();if(!r.meta.changes)throw new AppError('Este caderno foi alterado em outra aba. Copie seu texto e reabra as notas antes de salvar.',409);return privateJson({revision:v.revision+1})}
 const ids=JSON.stringify(v.ids);
 if(v.op==='add'){await db.prepare("INSERT OR IGNORE INTO notebook_items(book_id,annotation_id) SELECT b.id,a.id FROM notebooks b JOIN pdf_documents d ON d.user_id=b.user_id AND d.subject_id IS b.subject_id JOIN pdf_annotations a ON a.pdf_id=d.id AND a.user_id=b.user_id WHERE b.id=? AND b.user_id=? AND a.kind='highlight' AND a.id IN (SELECT value FROM json_each(?))").bind(v.book,u,ids).run()}
 else await db.prepare('DELETE FROM notebook_items WHERE book_id IN (SELECT id FROM notebooks WHERE id=? AND user_id=?) AND annotation_id IN (SELECT value FROM json_each(?))').bind(v.book,u,ids).run();
 return privateJson({ok:true})}catch(e){return fail(e)}}
