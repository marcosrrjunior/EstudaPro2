import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {webcrypto as crypto} from 'node:crypto';
const source=readFileSync('public/offline.js','utf8').split('async function start()')[0].replace(/^import .*;$/m,'');
const writes=[],rows=new Map();
let owner='B',fail=true;
const node={append(){},replaceChildren(){}};
const context={TextEncoder,TextDecoder,crypto,GlobalWorkerOptions:{},document:{getElementById:()=>node,createElement:()=>({...node})},navigator:{onLine:true},AbortSignal,
 fetch:async(path,init)=>{
  if(path.includes('identity'))return Response.json({owner});
  assert.equal(init.headers['X-EstudaPro-Owner'],'A');
  if(path==='/api/pdfs')return Response.json({documents:[]});
  if(path.includes('reader'))return Response.json({flashcards:[]});
  if(fail)throw Error('interrupted');
  writes.push(JSON.parse(init.body));
  if(path.endsWith('/annotations'))return Response.json({annotation:JSON.parse(init.body)});
  if(init.method==='PATCH')return Response.json({error:'newer'},{status:409});
  return Response.json({ok:true});
 }
};
const api=runInNewContext(source+`
view='none';
store=async(mode,fn)=>fn({put:(v,k)=>rows.set(k,v),delete:k=>rows.delete(k)});
({sync,save,openBytes,init:(k,s)=>{key=k;salt=s},get:()=>state})`,{...context,rows});
const makeKey=()=>crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const key=await makeKey();
api.init(key,new Uint8Array(16));
await api.save({owner:'A',cards:[],docs:[],marks:{},queue:[{type:'page',id:'pdf',body:{current_page:4}},{type:'mark',id:'pdf',body:{id:'mark',quote:'private quote'}},{type:'grade',id:'c',body:{operation_id:'unique'}}]});
const stored=rows.get('index');
assert(!Buffer.from(stored.bytes).includes('private quote'));
api.init(await makeKey(),stored.salt);await assert.rejects(api.openBytes(stored));
api.init(key,stored.salt);
assert.equal(JSON.parse(new TextDecoder().decode(await api.openBytes(stored))).queue.length,3);
await assert.rejects(api.sync(),/conta/);assert.equal(writes.length,0);
owner='A';await assert.rejects(api.sync(),/interrupted/);assert.equal(api.get().queue.length,3);
fail=false;await api.sync();assert.equal(api.get().queue.length,1);
assert.equal(api.get().queue[0].conflict,'newer');assert.equal(writes.length,3);
await api.sync();assert.equal(writes.length,3);
console.log('OK: encrypted vault, wrong key, account mismatch, disconnect, queue, conflict, repeat sync');
