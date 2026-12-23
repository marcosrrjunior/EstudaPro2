import {favoriteIds} from './study-selection';

export type StarKind='pdf'|'mark'|'card';
type Change={value:boolean;token:string};
type Payload={type:'stars';kind:StarKind;seed:string[];changes:Record<string,boolean>};
const valid=(id:string)=>/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id);

// Store independent edits separately. A delayed acknowledgement must never
// erase a more recent toggle, even if its boolean value is the same.
export class FavoriteQueue{
 readonly prefix:string;
 readonly cache:string;
 private seed:string[]=[];
 private edits=new Map<string,Change>();
 private base:string[]=[];
 private volatile=new Set<string>();
 constructor(private storage:Storage|null,owner:string,private kind:StarKind){
  this.cache='ep:stars:'+encodeURIComponent(owner)+':'+kind;
  this.prefix=this.cache+':pending:';
  if(!storage)return;
  const legacy=kind==='pdf'?'paper:pdfs:'+owner:'estudapro:editorial:'+owner;
  try{
   const saved=storage.getItem(this.cache);
   const previous=saved!==null?JSON.parse(saved):kind==='card'?[...favoriteIds(storage,owner)]:
    kind==='pdf'?JSON.parse(storage.getItem(legacy)||'[]'):JSON.parse(storage.getItem(legacy)||'{}').stars;
   if(Array.isArray(previous))this.base=previous.filter(valid);
   if(saved===null)this.seed=this.base.slice();
  }catch{}
  this.readPending();
  if(kind!=='card')try{
   const pending=legacy+':changes';
   const raw=storage.getItem(pending);
   if(raw){
    for(const [id,value] of Object.entries(JSON.parse(raw))){
     if(valid(id)&&typeof value==='boolean'&&!this.edits.has(id))this.set(id,value);
    }
    if(!this.volatile.size)storage.removeItem(pending);
   }
  }catch{}
 }
 get pending(){return this.edits.size>0}
 get durable(){return this.volatile.size===0}
 ids(){
  const ids=new Set(this.base);
  for(const [id,edit] of this.edits)if(edit.value)ids.add(id);else ids.delete(id);
  return [...ids].sort();
 }
 set(id:string,value:boolean){
  const edit={value,token:crypto.randomUUID()};
  this.edits.set(id,edit);
  try{
   if(!this.storage)throw Error();
   this.storage.setItem(this.prefix+id,JSON.stringify(edit));
   this.volatile.delete(id);
  }catch{this.volatile.add(id)}
 }
 restore(old:string,id:string){
  const pending=this.edits.get(old);
  if(pending)this.set(id,pending.value);
  this.seed=this.seed.map(key=>key===old?id:key);
  this.base=this.base.map(key=>key===old?id:key);
 }
 readPending(){
  const store=this.storage;
  if(!store)return;
  try{
   const next=new Map<string,Change>();
   for(const k of Object.keys(store)){
    if(!k.startsWith(this.prefix))continue;
    const id=k.slice(this.prefix.length);
    if(!valid(id))continue;
    try{
     const edit=JSON.parse(store.getItem(k)||'null');
     if(typeof edit?.value==='boolean'&&typeof edit.token==='string')next.set(id,edit);
    }catch{}
   }
   for(const id of this.volatile)next.set(id,this.edits.get(id)!);
   this.edits=next;
   const cached=store.getItem(this.cache);
   if(cached!==null){
    const ids=JSON.parse(cached);
    if(Array.isArray(ids)){this.base=ids.filter(valid);this.seed=[]}
   }
  }catch{}
 }
 async flush(send:(body:Payload)=>Promise<{ids:string[]}>){
  this.readPending();
  const batch=[...this.edits].slice(0,400);
  const changes=Object.fromEntries(batch.map(([id,edit])=>[id,edit.value]));
  // Never replay an edit for every chunk of a large legacy import.
  do{
   const last=this.seed.length<=800;
   const response=await send({type:'stars',kind:this.kind,seed:this.seed.slice(0,800),changes:last?changes:{}});
   this.base=response.ids;
   this.seed=this.seed.slice(800);
  }while(this.seed.length);
  try{this.storage?.setItem(this.cache,JSON.stringify(this.base))}catch{}
  for(const [id,edit] of batch){
   if(this.edits.get(id)?.token!==edit.token)continue;
   try{
    const key=this.prefix+id;
    const stored=JSON.parse(this.storage?.getItem(key)||'null');
    if(stored?.token===edit.token)this.storage?.removeItem(key);
    else if(stored&&!this.volatile.has(id)){this.edits.set(id,stored);continue}
   }catch{}
   this.edits.delete(id);this.volatile.delete(id);
  }
 }
}
