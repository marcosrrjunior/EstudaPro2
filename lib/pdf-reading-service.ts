import {z} from 'zod';
import {sessionSchema} from './validation';
import {getOwnedPdf} from './pdf-files';
import {AppError,checkRefs,insert,audit,type DB} from './repository';

const readingSchema=sessionSchema.omit({minutes:true,started_at:true,plan_item_id:true}).extend({
  pdf_id:z.string().uuid(),started_at:z.string().datetime(),ended_at:z.string().datetime(),
  elapsed_ms:z.number().int().min(1000).max(43200000)
});
export async function recordPdfStudy(db:DB,user:string,body:{id?:string;data?:unknown}) {
  const id=z.string().uuid().parse(body.id),d=readingSchema.parse(body.data);
  const start=Date.parse(d.started_at),end=Date.parse(d.ended_at);
  if(end<=start||d.elapsed_ms>end-start)throw new AppError('O tempo líquido deve caber no intervalo de leitura.');
  if(end>Date.now()+1000)throw new AppError('A leitura não pode terminar no futuro.');
  const {pdf_id,...values}=d;
  const data={...values,source:'pdf:'+pdf_id,status:'completed',active_since:null,plan_item_id:null};
  const existing=()=>db.prepare('SELECT * FROM study_sessions WHERE id=? AND user_id=?').bind(id,user).first();
  const same=(row:Record<string,unknown>)=>Object.entries(data).every(([key,value])=>row[key]===value);
  const before=await existing();
  if(before){if(same(before))return {ok:true,id};throw new AppError('Esta leitura já foi registrada com outros dados.',409);}
  await getOwnedPdf(db,user,pdf_id);
  await checkRefs(db,user,values);
  const now=new Date().toISOString();
  try {
    await db.batch([insert(db,'study_sessions',{...data,id,user_id:user,created_at:now,updated_at:now}),audit(db,user,'sessions',id,'recordPdfStudy',null,data)]);
  } catch(error) {
    const row=await existing();if(row&&same(row))return {ok:true,id};
    throw error;
  }
  return {ok:true,id};
}
