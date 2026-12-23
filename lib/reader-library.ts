import type {Filter} from './domain';
import type {ReaderView} from './reader-scope';

export type ModuleFilters=Partial<Record<ReaderView,Filter>>;
export function updateFilter(current:ModuleFilters,view:ReaderView,value:Filter):ModuleFilters{
 return {...current,[view]:value};
}

export function indexLibrary(documents:readonly {id:string}[],placements:readonly {pdf_id:string;folder_id:string}[]){
 const placement=new Map(placements.map(item=>[item.pdf_id,item.folder_id]));
 const counts=new Map<string,number>();
 let unfiled=0;
 for(const doc of documents){
  const folder=placement.get(doc.id);
  if(folder)counts.set(folder,(counts.get(folder)??0)+1);
  else unfiled++;
 }
 return {placement,counts,unfiled};
}
export type LibraryIndex=ReturnType<typeof indexLibrary>;

export function matchesDocument(doc:{id:string;title:string;subject_id?:string|null},scope:string,
 placement:ReadonlyMap<string,string>,favorites:ReadonlySet<string>,onlyFav:boolean,subject:string|undefined,term:string){
 if(scope==='none'?placement.has(doc.id):scope!=='all'&&scope!=='home'&&placement.get(doc.id)!==scope)return false;
 return (!onlyFav||favorites.has(doc.id))&&(!subject||doc.subject_id===subject)
  &&(!term||doc.title.toLocaleLowerCase('pt-BR').includes(term));
}
