import {z} from 'zod';
import {AppError,type DB} from './repository';
export type PdfFolder={id:string;name:string;revision:number};
export type PdfFolders={folders:PdfFolder[];placements:{pdf_id:string;folder_id:string}[]};
const id=z.string().uuid(),name=z.string().trim().min(1).max(100),revision=z.number().int().min(0);
export const folderCommand=z.discriminatedUnion('op',[
 z.object({op:z.literal('create'),id,name}).strict(),
 z.object({op:z.literal('rename'),id,name,revision}).strict(),
 z.object({op:z.literal('delete'),id,revision}).strict(),
 z.object({op:z.literal('move'),pdf_id:id,folder_id:id.nullable()}).strict()
]);
export async function listPdfFolders(db:DB,user:string):Promise<PdfFolders>{
 const folders=await db.prepare('SELECT id,name,revision FROM pdf_folders WHERE user_id=? ORDER BY name COLLATE NOCASE').bind(user).all<PdfFolder>();
 const placements=await db.prepare('SELECT i.pdf_id,i.folder_id FROM pdf_folder_items i JOIN pdf_folders f ON f.id=i.folder_id JOIN pdf_documents d ON d.id=i.pdf_id WHERE f.user_id=? AND d.user_id=?').bind(user,user).all<{pdf_id:string;folder_id:string}>();
 return {folders:folders.results,placements:placements.results};
}
export async function changePdfFolder(db:DB,user:string,raw:unknown){
 const v=folderCommand.parse(raw);
 if(v.op==='move'){
  if(!await db.prepare('SELECT id FROM pdf_documents WHERE id=? AND user_id=?').bind(v.pdf_id,user).first())throw new AppError('PDF não encontrado.',404);
  if(v.folder_id===null){await db.prepare('DELETE FROM pdf_folder_items WHERE pdf_id IN (SELECT id FROM pdf_documents WHERE id=? AND user_id=?)').bind(v.pdf_id,user).run();return;}
  const result=await db.prepare('INSERT INTO pdf_folder_items(pdf_id,folder_id) SELECT d.id,f.id FROM pdf_documents d JOIN pdf_folders f ON f.user_id=d.user_id WHERE d.id=? AND f.id=? AND d.user_id=? ON CONFLICT(pdf_id) DO UPDATE SET folder_id=excluded.folder_id').bind(v.pdf_id,v.folder_id,user).run();
  if(!result.meta.changes)throw new AppError('Pasta ou documento não encontrado. Atualize a biblioteca.',404);
  return;
 }
 if(v.op==='create'){
  const existing=await db.prepare('SELECT name FROM pdf_folders WHERE id=? AND user_id=?').bind(v.id,user).first<{name:string}>();
  if(existing?.name===v.name)return;
 }
 if(v.op!=='delete'&&await db.prepare('SELECT id FROM pdf_folders WHERE user_id=? AND name=? COLLATE NOCASE AND id<>?').bind(user,v.name,v.id).first())throw new AppError('Já existe uma pasta com esse nome.',409);
 if(v.op==='create'){await db.prepare('INSERT INTO pdf_folders(id,user_id,name) VALUES (?,?,?)').bind(v.id,user,v.name).run();return;}
 const result=v.op==='rename'
  ?await db.prepare('UPDATE pdf_folders SET name=?,revision=revision+1 WHERE id=? AND user_id=? AND revision=?').bind(v.name,v.id,user,v.revision).run()
  :await db.prepare('DELETE FROM pdf_folders WHERE id=? AND user_id=? AND revision=?').bind(v.id,user,v.revision).run();
 if(!result.meta.changes)throw new AppError('A pasta foi alterada ou removida. Atualize a biblioteca e tente novamente.',409);
}
