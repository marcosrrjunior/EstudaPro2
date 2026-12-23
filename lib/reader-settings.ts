import {z} from 'zod';
import {AppError,type DB} from './repository';
const paper=z.object({
 font:z.enum(['Georgia','Times New Roman','Arial','system-ui']),size:z.number().min(16).max(30),line:z.number().min(1.3).max(2.2),
 width:z.number().min(660).max(1320),theme:z.enum(['white','sepia','night']),justify:z.boolean(),colors:z.boolean(),paged:z.boolean(),margin:z.boolean()
});
export const readerSettings=z.object({
 layout:z.object({side:z.boolean(),book:z.union([z.literal(''),z.string().uuid()]),follow:z.boolean(),mini:z.boolean(),reverse:z.boolean(),
 zoom:z.enum(['fit','50','75','100','125','150','175','200']),rotation:z.union([z.literal(0),z.literal(90),z.literal(180),z.literal(270)])}).optional(),
 width:z.number().min(0).max(.501).optional(),height:z.number().min(0).max(.651).optional(),
 paper:paper.optional(),mode:z.enum(['Grifos','Resumo']).optional()
}).strict();
export async function saveReaderSettings(db:DB,user:string,pdf:string,body:unknown){
 const patch=readerSettings.parse(body);
 if(patch.layout?.book&&!await db.prepare('SELECT b.id FROM notebooks b JOIN pdf_documents d ON d.user_id=b.user_id AND d.subject_id IS b.subject_id WHERE b.user_id=? AND b.id=? AND d.id=?').bind(user,patch.layout.book,pdf).first())throw new AppError('Caderno indisponível para este PDF.',409);
 const result=await db.prepare(`INSERT INTO reader_preferences(pdf_id,user_id,data) SELECT id,user_id,? FROM pdf_documents WHERE id=? AND user_id=?
 ON CONFLICT(pdf_id) DO UPDATE SET data=json_patch(reader_preferences.data,excluded.data) WHERE reader_preferences.user_id=excluded.user_id`).bind(JSON.stringify(patch),pdf,user).run();
 if(!result.meta.changes)throw new AppError('PDF não encontrado.',404);
}
