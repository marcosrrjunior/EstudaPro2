import {optionsSchema} from './practice';
import {z} from 'zod';
import {AppError,type DB} from './repository';
const id=z.string().uuid();
const key=z.string().regex(/^[ch]:[a-f0-9-]{36}$/i);
const progress=z.object({at:key.optional(),list:z.array(key).max(15000).optional(),options:optionsSchema.optional(),seconds:z.number().int().nonnegative().optional(),seed:z.number().int().optional(),answers:z.record(key,z.enum(['again','hard','good','easy']))});
export const syncInput=z.discriminatedUnion('type',[
 z.object({type:z.literal('time'),pdf:id,device:id,epoch:id.nullable(),reset:id.optional(),ms:z.number().int().min(0).max(1e12)}),
 z.object({type:z.literal('stars'),kind:z.enum(['pdf','mark','card']),seed:z.array(id).max(1000),changes:z.record(id,z.boolean())}),
 z.object({type:z.literal('review'),scope:z.string().regex(/^[a-f0-9]{64}$/),revision:z.number().int().nonnegative().optional(),value:progress.nullable().optional()})
]);
type Clock={epoch:string|null;parts:Record<string,number>};
export async function synchronize(db:DB,u:string,v:z.infer<typeof syncInput>){
 const scope=v.type==='time'?'time:'+v.pdf:v.type==='stars'?'stars:'+v.kind:'review:'+v.scope;
 if(v.type==='time'&&!await db.prepare('SELECT id FROM pdf_documents WHERE user_id=? AND id=?').bind(u,v.pdf).first())throw new AppError('PDF indisponível.',404);
 for(let attempt=0;attempt<5;attempt++){
  const row=await db.prepare('SELECT data,revision FROM study_sync WHERE user_id=? AND scope=?').bind(u,scope).first<{data:string;revision:number}>();
  const current=row?JSON.parse(row.data):null,revision=row?.revision??0;
  let next,result;
  if(v.type==='review'){
   if(v.value===undefined)return {revision,value:current};
   if(v.revision!==revision)throw new AppError('Revisão alterada em outro dispositivo. Reabra para sincronizar.',409);
   next=v.value;result={revision:revision+1,value:next};
  }else if(v.type==='stars'){
   const values:Record<string,boolean>=current??{};
   const ids=[...new Set([...v.seed,...Object.keys(v.changes)])];
   if(ids.length){
    const table=v.kind==='pdf'?'pdf_documents':v.kind==='card'?'flashcards':'pdf_annotations';
    const valid=await db.prepare("SELECT id FROM "+table+" WHERE user_id=? AND id IN (SELECT value FROM json_each(?))"+(v.kind==='mark'?" AND kind='highlight'":"")).bind(u,JSON.stringify(ids)).all<{id:string}>();
    for(const {id} of valid.results)values[id]=v.changes[id]??values[id]??true;
   }
   next=values;result={ids:Object.keys(values).filter(id=>values[id]).sort()};
  }else{
   const clock:Clock=current??{epoch:null,parts:{}};
   if(v.reset&&v.epoch===clock.epoch&&clock.epoch!==v.reset){clock.epoch=v.reset;clock.parts={}}
   if((v.reset??v.epoch)===clock.epoch)clock.parts[v.device]=Math.max(clock.parts[v.device]??0,v.ms);
   next=clock;result={epoch:clock.epoch,local:clock.parts[v.device]??0,total:Object.values(clock.parts).reduce((n,x)=>n+x,0)};
  }
  const data=JSON.stringify(next);
  if(row?.data===data&&v.type!=='review')return result;
  const write=row?db.prepare('UPDATE study_sync SET data=?,revision=revision+1 WHERE user_id=? AND scope=? AND revision=?').bind(data,u,scope,revision):
   db.prepare('INSERT OR IGNORE INTO study_sync(user_id,scope,data) VALUES(?,?,?)').bind(u,scope,data);
  if((await write.run()).meta.changes)return result;
 }
 throw new AppError('Sincronização concorrente. Tente novamente.',409);
}
