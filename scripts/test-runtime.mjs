import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync,readdirSync,realpathSync} from 'node:fs';
import assert from 'node:assert/strict';
import {samplePdf} from '../tests/pdf-fixture.mjs';
const require=createRequire(realpathSync('node_modules/wrangler/package.json'));
const {Miniflare}=require('miniflare');
const root=resolve('dist/server');
const files=readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.js')||f.endsWith('.mjs'));
const modules=['index.js',...files.filter(f=>f!=='index.js')].map(f=>({type:'ESModule',path:resolve(root,f)}));
const mf=new Miniflare({modules,modulesRoot:root,compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:{DB:'unit-estudapro'},r2Buckets:{BUCKET:'unit-pdfs'},log:undefined});
try{
 const db=await mf.getD1Database('DB');
 for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()){
  const statements=readFileSync('drizzle/'+file,'utf8').split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean);
  await db.batch(statements.map(s=>db.prepare(s)));
 }
 const origin='http://estudapro.test',identity={'oai-authenticated-user-id':'runtime-A','oai-authenticated-user-email':'runtime-a@unit.test'};
 const get=async(path,headers={})=>mf.dispatchFetch(origin+path,{headers});
 const action=async(body,headers=identity)=>mf.dispatchFetch(origin+'/api/actions',{method:'POST',headers:{...headers,origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const offlineIdentity='/api/state?scope=identity';
 assert.equal((await get(offlineIdentity)).status,401);
 assert.deepEqual(await (await get(offlineIdentity,identity)).json(),{owner:'runtime-A'});
 const mismatch={...identity,'x-estudapro-owner':'runtime-B'};
 assert.equal((await get('/api/pdfs',mismatch)).status,401);
 assert.equal((await action({action:'learningOptions'},mismatch)).status,401);
 // Seed historical states locally; the deployed handler must refuse these commands.
 const bundle=require('esbuild').buildSync({entryPoints:['tests/legacy-fixture.ts'],platform:'node',format:'cjs',bundle:true,write:false});
 const local={exports:{}};
 Function('module','require',bundle.outputFiles[0].text)(local,createRequire(import.meta.url));
 const fixture=async(body,headers=identity)=>{
  try{await local.exports.perform(db,headers['oai-authenticated-user-id'],body);return new Response('{}')}
  catch(e){return new Response(String(e),{status:e.status||400})}
 };
 assert.equal((await action({action:'plan'})).status,410);
 {
  const denied=await get('/api/state');assert.equal(denied.status,401);assert.match(denied.headers.get('cache-control'),/no-store/);
 }
 const unauthorized=await action({action:'create',entity:'exams',data:{name:'Não autorizado'}},{});assert.equal(unauthorized.status,401);
 let response=await get('/api/state',identity);assert.equal(response.status,200);let state=await response.json();assert.equal(state.exams.length,0);assert.equal(state.sessions.length,0);
 const exam=crypto.randomUUID(),subject=crypto.randomUUID(),topic=crypto.randomUUID();
 for(const payload of [{action:'create',entity:'exams',id:exam,data:{name:'Concurso real de teste'}},{action:'subject',id:subject,data:{subject:{name:'Administrativo'},exam_id:exam,weight:2}},{action:'create',entity:'topics',id:topic,data:{subject_id:subject,name:'Servidores públicos'}},{action:'manual',id:crypto.randomUUID(),data:{exam_id:exam,subject_id:subject,topic_id:topic,activity:'theory',started_at:'2026-09-01T12:00:00Z',minutes:60,content_completed:1}}]){
  response=await fixture(payload);assert.equal(response.status,200,await response.text());
 }
 response=await get('/api/state',identity);assert.match(response.headers.get('cache-control'),/private, no-store/);state=await response.json();assert.equal(state.sessions.length,1);assert.equal(state.sessions[0].elapsed_ms,3600000);
 {
  const path='/api/state?scope=reader';
  assert.equal((await get(path)).status,401);
  const compact=await get(path,identity);
  assert.equal(compact.status,200);
  assert.match(compact.headers.get('cache-control'),/private, no-store/);
  const reader=await compact.json();
  for(const key of ['subjects','flashcards','preferences','learning'])assert.deepEqual(reader[key],state[key]);
  for(const key of ['sessions','topics','auditLogs','plans','examSubjects'])assert.ok(!(key in reader));
 }
 // Complete the requested Phase 1 flow through the actual compiled HTTP routes.
 response=await action({action:'preferences',data:{...state.preferences,weekly_hours:10,onboarding_done:1}});assert.equal(response.status,200,await response.text());
 const plan=crypto.randomUUID(),planCommand={action:'plan',id:plan,data:{exam_id:exam,start_date:'2026-10-12',method:'weekly'}};
 response=await fixture(planCommand);assert.equal(response.status,200,await response.text());
 response=await fixture(planCommand);assert.equal(response.status,200,await response.text());
 state=await (await get('/api/state',identity)).json();assert.equal(state.plans.length,1);
 const item=state.planItems.find(row=>row.plan_id===plan);assert.ok(item);
 const sessionCommand={action:'manual',id:crypto.randomUUID(),data:{exam_id:exam,subject_id:subject,plan_item_id:item.id,activity:'theory',started_at:'2026-09-02T12:00:00Z',minutes:45}};
 response=await fixture(sessionCommand);assert.equal(response.status,200,await response.text());
 response=await fixture(sessionCommand);assert.equal(response.status,200,await response.text());
 state=await (await get('/api/state',identity)).json();assert.equal(state.sessions.length,2);assert.equal(state.sessions.reduce((n,row)=>n+row.elapsed_ms,0),105*60000);assert.equal(state.planItems.find(row=>row.id===item.id).status,'completed');
 response=await mf.dispatchFetch(origin+'/api/actions',{method:'POST',headers:{...identity,origin,'Content-Type':'application/json'},body:'{'});assert.equal(response.status,400);
 const other={'oai-authenticated-user-id':'runtime-B','oai-authenticated-user-email':'runtime-b@unit.test'};response=await get('/api/state',other);const otherState=await response.json();assert.equal(otherState.exams.length,0);assert.equal(otherState.sessions.length,0);
 response=await fixture({action:'update',entity:'exams',id:exam,data:{name:'Invasão'}},other);assert.equal(response.status,404);
 response=await fixture({action:'create',entity:'questions',data:{exam_id:exam,subject_id:subject,date:'2026-09-01',total:10,correct:8,wrong:4,blank:0}});assert.equal(response.status,400);
 response=await mf.dispatchFetch(origin+'/api/actions',{method:'POST',headers:{...identity,origin:'https://evil.invalid','Content-Type':'application/json'},body:JSON.stringify({action:'erase',data:{confirmation:'EXCLUIR'}})});assert.equal(response.status,403);
 for(const format of ['csv','xlsx','json']){response=await get('/api/export?type=sessions&format='+format,identity);assert.equal(response.status,200);assert.ok((await response.arrayBuffer()).byteLength>0)}
 response=await get('/api/export?type=all&format=json',identity);assert.equal(response.status,200);const backup=await response.json();assert.equal(backup.data.study_sessions.length,2);assert.equal(backup.data.users[0].id,'runtime-A');assert.ok(backup.data.users.every(u=>u.id!=='runtime-B'));
 response=await get('/',identity);assert.equal(response.status,200);const html=await response.text();assert.ok(html.includes('EstudaPro'));assert.ok(html.includes('lang="pt-BR"'));assert.ok(!html.includes('Starter Project'));
 // Reader-only authenticated entry: no full application navigation and no identity fallback.
 response=await mf.dispatchFetch(origin+'/leitor',{redirect:'manual'});assert.ok([302,303,307,308].includes(response.status));assert.match(response.headers.get('location'),/signin-with-chatgpt.*return_to=%2Fleitor/);
 response=await get('/leitor',identity);assert.equal(response.status,200);const readerHtml=await response.text();assert.ok(readerHtml.includes('Navegação do leitor'));assert.ok(readerHtml.includes('Meus PDFs'));assert.ok(!readerHtml.includes('Questões e simulados'));assert.ok(!readerHtml.includes('Visão geral'));assert.ok(readerHtml.includes('return_to=%2Fleitor'));
 // Connection preparation remains behind the existing Sites identity gate.
 response=await mf.dispatchFetch(origin+'/leitor/conectar',{redirect:'manual'});assert.ok([302,303,307,308].includes(response.status));assert.match(response.headers.get('location'),/return_to=%2Fleitor%2Fconectar/);
 response=await get('/leitor/conectar',identity);assert.equal(response.status,200);const connectionHtml=await response.text();assert.ok(connectionHtml.includes('Conectar conta do leitor'));assert.ok(connectionHtml.includes('Validar conexão'));assert.ok(!connectionHtml.includes('sb_secret_'));
 // Goal-based workflow through compiled routes and real D1 batches.
 const target=crypto.randomUUID(),today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Fortaleza'}).format(new Date());
 const targetData={title:'Ler material',exam_id:exam,subject_id:subject,topic_id:topic,unit:'pages',target:20,start_date:today,due_date:today};
 response=await fixture({action:'studyMode',data:{mode:'targets'}});assert.equal(response.status,200,await response.text());
 response=await fixture({action:'createTarget',id:target,data:targetData});assert.equal(response.status,200,await response.text());
 const progressCommand={action:'targetProgress',id:target,data:{revision:0,operation_id:crypto.randomUUID(),date:today,value:10,notes:'Primeira parte'}};
 response=await fixture(progressCommand);assert.equal(response.status,200,await response.text());
 response=await fixture(progressCommand);assert.equal(response.status,200,await response.text());
 response=await fixture({...progressCommand,data:{...progressCommand.data,operation_id:crypto.randomUUID(),value:11}});assert.equal(response.status,409);
 response=await fixture({...progressCommand,data:{...progressCommand.data,revision:1,operation_id:crypto.randomUUID(),value:20}},other);assert.equal(response.status,404);
 state=await (await get('/api/state',identity)).json();assert.equal(state.preferences.study_mode,'targets');assert.equal(state.studyTargets[0].progress,10);assert.equal(state.targetEntries.length,1);assert.equal(state.sessions.length,2);
 const complete={action:'targetProgress',id:target,data:{revision:1,operation_id:crypto.randomUUID(),date:today,value:20}};
 response=await fixture(complete);assert.equal(response.status,200,await response.text());
 state=await (await get('/api/state',identity)).json();assert.equal(state.studyTargets[0].completed_at,today);assert.equal(state.targetEntries.length,2);
 response=await fixture({action:'updateTarget',id:target,data:{...targetData,title:'Leitura concluída',revision:2}});assert.equal(response.status,200,await response.text());
 response=await get('/api/export?type=targets&format=json',identity);assert.equal(response.status,200);assert.equal((await response.json())[0].realizado,20);
 const targetBackup=await (await get('/api/export?type=all&format=json',identity)).json();assert.equal(targetBackup.data.study_targets.length,1);assert.equal(targetBackup.data.study_target_entries.length,2);
 assert.equal((await (await get('/api/state',other)).json()).studyTargets.length,0);
 const disposable=crypto.randomUUID();response=await fixture({action:'createTarget',id:disposable,data:targetData});assert.equal(response.status,200,await response.text());
 response=await fixture({action:'deleteTarget',id:disposable,data:{revision:0}});assert.equal(response.status,200,await response.text());
 assert.equal((await (await get('/api/state',identity)).json()).studyTargets.length,1);
 console.log('Metas: modo, criação, avanço, conclusão, idempotência, conflito, isolamento, exportação e exclusão aprovados no Worker.');
 // Private PDF workflow: persisted bytes, range requests, position, retries, deletion.
 const bytes=samplePdf(),pdf=crypto.randomUUID(),bucket=await mf.getR2Bucket('BUCKET');
 const upload=(id,who=identity,extra={},body=bytes)=>mf.dispatchFetch(origin+'/api/pdfs?uploadId='+id,{method:'POST',headers:{...who,origin,'Content-Type':'application/pdf','X-File-Name':encodeURIComponent('Constituição.pdf'),'X-Pdf-Title':encodeURIComponent('Direito Constitucional'),'X-Subject-Id':who===identity?subject:'',...extra},body});
 const patch=(id,data,who=identity)=>mf.dispatchFetch(origin+'/api/pdfs/'+id,{method:'PATCH',headers:{...who,origin,'Content-Type':'application/json'},body:JSON.stringify(data)});
 const remove=(id,who=identity)=>mf.dispatchFetch(origin+'/api/pdfs/'+id,{method:'DELETE',headers:{...who,origin}});
 assert.equal((await get('/api/pdfs')).status,401);
 assert.equal((await upload(crypto.randomUUID(),{}, {'X-Subject-Id':''})).status,401);
 assert.equal((await upload(crypto.randomUUID(),identity,{},new TextEncoder().encode('invalid'))).status,400);
 assert.equal((await upload(crypto.randomUUID(),identity,{},new Uint8Array(21*1024*1024))).status,413);
 assert.equal((await upload(crypto.randomUUID(),identity,{origin:'https://evil.invalid'})).status,403);
 assert.equal((await upload(crypto.randomUUID(),other,{'X-Subject-Id':subject})).status,404);
 response=await upload(pdf);assert.equal(response.status,201,await response.text());
 response=await upload(pdf);assert.equal(response.status,200,await response.text());
 let pdfs=await (await get('/api/pdfs',identity)).json();assert.equal(pdfs.documents.length,1);assert.ok(!('storage_key' in pdfs.documents[0]));assert.ok(!('user_id' in pdfs.documents[0]));
 const fileRecord=await db.prepare('SELECT * FROM pdf_documents WHERE id=?').bind(pdf).first();assert.ok(await bucket.head(fileRecord.storage_key));
 assert.equal((await (await get('/api/pdfs',other)).json()).documents.length,0);
 const contentPath='/api/pdfs/'+pdf+'/content';assert.equal((await get(contentPath,other)).status,404);assert.equal((await get(contentPath)).status,401);
 response=await get(contentPath,identity);assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'application/pdf');assert.match(response.headers.get('cache-control'),/private, no-store/);assert.deepEqual(new Uint8Array(await response.arrayBuffer()),bytes);
 response=await get(contentPath,{...identity,range:'bytes=0-7'});assert.equal(response.status,206);assert.equal(response.headers.get('content-range'),`bytes 0-7/${bytes.length}`);assert.equal(await response.text(),'%PDF-1.7');
 response=await get(contentPath,{...identity,range:'bytes=-6'});assert.equal(response.status,206);assert.equal(await response.text(),'%%EOF\n');
 assert.equal((await get(contentPath,{...identity,range:'bytes=999999-'})).status,416);
 response=await mf.dispatchFetch(origin+contentPath,{method:'HEAD',headers:identity});assert.equal(response.status,200);assert.equal(Number(response.headers.get('content-length')),bytes.length);assert.equal((await response.arrayBuffer()).byteLength,0);
 assert.match((await get(contentPath+'?download=1',identity)).headers.get('content-disposition'),/^attachment/);
 assert.equal((await patch(pdf,{current_page:2,total_pages:2,revision:0},other)).status,404);
 response=await patch(pdf,{current_page:2,total_pages:2,revision:0});assert.equal(response.status,200,await response.text());
 assert.equal((await patch(pdf,{current_page:1,total_pages:2,revision:0})).status,409);
 assert.equal((await patch(pdf,{current_page:3,total_pages:2,revision:1})).status,400);
 pdfs=await (await get('/api/pdfs',identity)).json();assert.equal(pdfs.documents[0].current_page,2);assert.equal(pdfs.documents[0].revision,1);
 // Reading timer: actual HTTP action, user isolation, idempotency and database overlap.
 const reading={action:'recordPdfStudy',id:crypto.randomUUID(),data:{pdf_id:pdf,exam_id:exam,subject_id:subject,topic_id:topic,activity:'theory',started_at:'2026-09-10T10:00:00.000Z',ended_at:'2026-09-10T11:00:00.000Z',elapsed_ms:1200000,notes:'Leitura com pausas'}};
 assert.equal((await action(reading,{})).status,401);
 assert.equal((await action(reading,other)).status,404);
 response=await action(reading);assert.equal(response.status,200,await response.text());
 response=await action(reading);assert.equal(response.status,200,await response.text());
 assert.equal((await action({...reading,id:crypto.randomUUID()})).status,409);
 assert.equal((await action({...reading,data:{...reading.data,elapsed_ms:3600001}})).status,400);
 const recorded=(await (await get('/api/state',identity)).json()).sessions.filter(row=>row.id===reading.id);
 assert.equal(recorded.length,1);assert.equal(recorded[0].elapsed_ms,1200000);assert.equal(recorded[0].ended_at,reading.data.ended_at);
 console.log('Cronômetro de leitura: registro líquido, intervalo real, reenvio, isolamento e sobreposição aprovados no Worker.');
 // Annotation HTTP workflow: all tool kinds, private ownership, retry semantics and CAS.
 const annotationPath='/api/pdfs/'+pdf+'/annotations';
 const annotate=(method,path,data,who=identity,extra={})=>mf.dispatchFetch(origin+path,{method,headers:{...who,origin,'Content-Type':'application/json',...extra},body:JSON.stringify(data)});
 const highlight={id:crypto.randomUUID(),kind:'highlight',page:1,color:'yellow',quote:'Estudo de texto',rects:[{x:.1,y:.2,width:.3,height:.025}]};
 assert.equal((await get(annotationPath)).status,401);
 assert.equal((await get(annotationPath,other)).status,404);
 assert.equal((await annotate('POST',annotationPath,highlight,{})).status,401);
 assert.equal((await annotate('POST',annotationPath,highlight,other)).status,404);
 assert.equal((await annotate('POST',annotationPath,highlight,identity,{origin:'https://evil.invalid'})).status,403);
 assert.equal((await annotate('POST',annotationPath,{...highlight,quote:'x'.repeat(70000)})).status,413);
 assert.equal((await annotate('POST',annotationPath,{...highlight,page:3})).status,400);
 assert.equal((await annotate('POST',annotationPath,{...highlight,rects:[{x:.9,y:0,width:.4,height:.2}]})).status,400);
 response=await annotate('POST',annotationPath,highlight);assert.equal(response.status,201,await response.text());
 const nb='/api/notebooks', nbList=nb+'?subject='+subject;
 const book=(await (await annotate('POST',nb,{op:'create',subject,name:'Revisão'})).json()).id;assert.ok(book);
 const members=nbList+'&book='+book;
 assert.equal((await (await get(nbList+'&q=estudo',identity)).json()).rows[0].id,highlight.id);
 for(let i=0;i<2;i++)assert.equal((await annotate('POST',nb,{op:'add',book,ids:[highlight.id]})).status,200);
 assert.equal((await (await get(members,identity)).json()).rows.length,1);
 assert.equal((await (await get(members,other)).json()).rows.length,0);
 const sectionCommand={op:'section',book,section:'Princípios',ids:[highlight.id]};
 assert.equal((await annotate('POST',nb,sectionCommand,other)).status,404);
 assert.equal((await annotate('POST',nb,sectionCommand,identity,{origin:'https://evil.invalid'})).status,403);
 assert.equal((await annotate('POST',nb,sectionCommand)).status,200);
 assert.equal((await (await get(members+'&section='+encodeURIComponent('Princípios'),identity)).json()).rows[0].section,'Princípios');
 assert.equal((await (await get(members+'&section=Outro',identity)).json()).rows.length,0);
 assert.deepEqual((await (await get(nb+'?sections='+book,other)).json()).sections,[]);
 assert.equal((await annotate('POST',nb,{op:'rename',book,name:'Novo nome'},other)).status,404);
 assert.equal((await annotate('POST',nb,{op:'rename',book,name:'Novo nome'})).status,200);
 assert.equal((await (await get(nb,identity)).json()).books.find(b=>b.id===book).name,'Novo nome');
 assert.equal((await annotate('POST',nb,{op:'rename',book,name:'  '})).status,400);

 assert.equal((await annotate('POST',nb,{op:'remove',book,ids:[highlight.id]},other)).status,404);
 assert.equal((await annotate('POST',nb,{op:'remove',book,ids:[highlight.id]})).status,200);
 assert.equal((await (await get(members,identity)).json()).rows.length,0);
 assert.equal((await (await get(nbList,identity)).json()).rows.length,1);
 assert.equal((await get(nb+'?notes='+book,other)).status,404);
 const noteCommand={op:'notes',book,notes:'Minha explicação: teste de persistência.',revision:0};
 assert.equal((await annotate('POST',nb,noteCommand,other)).status,404);
 assert.equal((await annotate('POST',nb,noteCommand,identity,{origin:'https://evil.invalid'})).status,403);
 assert.equal((await annotate('POST',nb,noteCommand)).status,200);
 assert.equal((await annotate('POST',nb,noteCommand)).status,409);
 assert.equal((await (await get(nb+'?notes='+book,identity)).json()).notes,noteCommand.notes);
 assert.equal((await annotate('POST',nb,{...noteCommand,revision:1,notes:'x'.repeat(12001)})).status,400);
 console.log('Cadernos: busca, inclusão, remoção sem apagar a fonte e isolamento aprovados.');
 response=await annotate('POST',annotationPath,highlight);assert.equal(response.status,200,await response.text());
 const note={id:crypto.randomUUID(),kind:'text',page:2,color:'#FF8800',rect:{x:.1,y:.1,width:.3,height:.15},text:'Nota privada <script>texto inerte</script>',font_size:16};
 const ink={id:crypto.randomUUID(),kind:'ink',page:1,color:'#0088cc',points:[{x:.1,y:.4},{x:.5,y:.4}],width:2};
 for(const annotation of [note,ink]){response=await annotate('POST',annotationPath,annotation);assert.equal(response.status,201,await response.text());}
 response=await get(annotationPath,identity);assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/private, no-store/);
 let annotationList=await response.json();assert.equal(annotationList.annotations.length,3);assert.equal(annotationList.next,null);assert.ok(annotationList.annotations.every(a=>!('user_id' in a)&&!('pdf_id' in a)));
 assert.equal(annotationList.annotations.find(a=>a.id===note.id).color,'#ff8800');
 assert.equal((await annotate('POST',annotationPath,{...highlight,id:crypto.randomUUID(),color:'url(x)'})).status,400);
 // Flashcards use saved annotations as their private, server-verified source.
 const card=crypto.randomUUID(),noteCard=crypto.randomUUID(),cardData={pdf_id:pdf,annotation_id:highlight.id,source_revision:0,front:'Qual o trecho?',back:highlight.quote};
 const createCard={action:'createFlashcard',id:card,data:cardData};
 assert.equal((await action(createCard,{})).status,401);
 assert.equal((await action(createCard,other)).status,404);
 assert.equal((await action({...createCard,id:crypto.randomUUID(),data:{...cardData,source_revision:1}})).status,409);
 assert.equal((await action({...createCard,id:crypto.randomUUID(),data:{...cardData,front:' '}})).status,400);
 response=await action(createCard);assert.equal(response.status,200,await response.text());
 assert.equal((await action(createCard)).status,200);
 response=await action({action:'createFlashcard',id:noteCard,data:{...cardData,annotation_id:note.id,front:'O que diz a nota?',back:note.text}});assert.equal(response.status,200,await response.text());
 let cards=(await (await get('/api/state',identity)).json()).flashcards;assert.equal(cards.length,2);assert.equal(cards.find(c=>c.id===card).source_text,highlight.quote);assert.equal(cards.find(c=>c.id===card).source_title,'Direito Constitucional');
 assert.equal((await (await get('/api/state',other)).json()).flashcards.length,0);
 {
  const sync=(payload,headers=identity)=>mf.dispatchFetch(origin+'/api/study-sync',{method:'POST',headers:{...headers,origin,'Content-Type':'application/json'},body:JSON.stringify({owner:'runtime-A',...payload})});
  for(const [kind,id] of [['card',card],['mark',highlight.id],['pdf',pdf]]){
   const stars={type:'stars',kind,seed:[],changes:{}};
   assert.equal((await sync(stars,other)).status,409);
   assert.deepEqual(await (await sync({...stars,changes:{[id]:true}})).json(),{ids:[id]});
   assert.deepEqual(await (await sync(stars)).json(),{ids:[id]});
   assert.deepEqual(await (await sync({...stars,changes:{[id]:false}})).json(),{ids:[]});
   assert.deepEqual(await (await sync({...stars,seed:[id]})).json(),{ids:[]});
  }
  const review={type:'review',scope:'d'.repeat(64),revision:0,value:{answers:{},seconds:42}};
  assert.equal((await sync(review)).status,200);
  assert.equal((await sync({...review,value:null})).status,409);
  assert.deepEqual((await (await sync({type:'review',scope:review.scope})).json()).value,review.value);
 }
 const cardEdit={action:'editFlashcard',id:card,data:{front:'Qual o texto selecionado?',back:highlight.quote,revision:0}};
 assert.equal((await action(cardEdit,other)).status,404);
 assert.equal((await action(cardEdit)).status,200);
 assert.equal((await action(cardEdit)).status,409);
 const cardReview={action:'reviewFlashcard',id:card,data:{revision:1,operation_id:crypto.randomUUID(),result:'remembered'}};
 assert.equal((await action(cardReview)).status,200);
 assert.equal((await action(cardReview)).status,200);
 assert.equal((await action({...cardReview,data:{...cardReview.data,operation_id:crypto.randomUUID()}})).status,409);
 cards=(await (await get('/api/state',identity)).json()).flashcards;assert.equal(cards.find(c=>c.id===card).review_count,1);assert.equal(cards.find(c=>c.id===card).revision,2);
 const cardsExport=await (await get('/api/export?type=flashcards&format=json',identity)).json();assert.equal(cardsExport.length,2);assert.ok(cardsExport.some(c=>c.pergunta==='Qual o texto selecionado?'));
 const edited={...note,text:'Nota editada',color:'#123456'};
 assert.equal((await annotate('PATCH',annotationPath+'/'+note.id,{annotation:edited,revision:0},other)).status,404);
 response=await annotate('PATCH',annotationPath+'/'+note.id,{annotation:edited,revision:0});assert.equal(response.status,200,await response.text());
 assert.equal((await annotate('PATCH',annotationPath+'/'+note.id,{annotation:edited,revision:0})).status,200); // Lost-response retry.
 assert.equal((await annotate('PATCH',annotationPath+'/'+note.id,{annotation:{...edited,text:'Versão desatualizada'},revision:0})).status,409);
 assert.equal((await annotate('DELETE',annotationPath+'/'+note.id,{revision:0})).status,409);
 // Partial erasing persists disconnected geometry; undo/redo use normal CAS writes.
 const pieces=[[{x:.1,y:.4},{x:.25,y:.4}],[{x:.35,y:.4},{x:.5,y:.4}]],splitInk={...ink,points:pieces[0],paths:pieces};
 response=await annotate('PATCH',annotationPath+'/'+ink.id,{annotation:splitInk,revision:0});assert.equal(response.status,200,await response.text());
 let storedInk=(await (await get(annotationPath,identity)).json()).annotations.find(a=>a.id===ink.id);assert.deepEqual(storedInk.paths,pieces);assert.equal(storedInk.revision,1);
 assert.equal((await annotate('PATCH',annotationPath+'/'+ink.id,{annotation:ink,revision:1})).status,200); // Undo partial erasing.
 assert.equal((await annotate('PATCH',annotationPath+'/'+ink.id,{annotation:splitInk,revision:2})).status,200); // Redo partial erasing.
 assert.equal((await annotate('PATCH',annotationPath+'/'+ink.id,{annotation:{...splitInk,paths:[]},revision:3})).status,400);
 assert.equal((await annotate('PATCH',annotationPath+'/'+ink.id,{annotation:ink,revision:1})).status,409);
 assert.equal((await annotate('DELETE',annotationPath+'/'+ink.id,{revision:0},other)).status,404);
 assert.equal((await annotate('DELETE',annotationPath+'/'+ink.id,{revision:3})).status,200);
 assert.equal((await annotate('DELETE',annotationPath+'/'+ink.id,{revision:3})).status,200);
 const revivedInk={...ink,id:crypto.randomUUID()};
 assert.equal((await annotate('POST',annotationPath,revivedInk)).status,201); // Undo whole-stroke erase creates a safe new identity.
 assert.equal((await annotate('PATCH',annotationPath+'/'+ink.id,{annotation:ink,revision:0})).status,404);
 assert.equal((await annotate('DELETE',annotationPath+'/'+revivedInk.id,{revision:0})).status,200); // Redo whole-stroke erase.
 // More than 100 notes exercise pagination without a large unbounded response.
 const now=new Date().toISOString();
 await db.batch(Array.from({length:103},()=>{const value={...highlight,id:crypto.randomUUID()};return db.prepare('INSERT INTO pdf_annotations(id,user_id,pdf_id,page,kind,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').bind(value.id,'runtime-A',pdf,1,'highlight',JSON.stringify(value),now,now)}));
 const first=await (await get(annotationPath,identity)).json();assert.equal(first.annotations.length,100);assert.ok(first.next);
 const second=await (await get(annotationPath+'?after='+first.next,identity)).json();assert.equal(second.annotations.length,5);assert.equal(second.next,null);assert.equal(new Set([...first.annotations,...second.annotations].map(a=>a.id)).size,105);
 assert.equal((await get(annotationPath+'?after=invalid',identity)).status,400);
 const annotatedBackup=await (await get('/api/export?type=all&format=json',identity)).json();assert.equal(annotatedBackup.data.pdf_annotations.length,105);assert.ok(annotatedBackup.data.pdf_annotations.every(a=>a.user_id==='runtime-A'));
 // Metadata edits preserve the immutable file, reading position and study sources.
 const beforeEdit=await db.prepare('SELECT * FROM pdf_documents WHERE id=?').bind(pdf).first();
 const cardsBeforeEdit=(await (await get('/api/state',identity)).json()).flashcards;
 {
  const account={...identity,'oai-authenticated-user-id':'cleanup-test'};
  await get('/api/state',account);
  const eid=crypto.randomUUID(),sid=crypto.randomUUID();
  assert.equal((await fixture({action:'create',entity:'exams',id:eid,data:{name:'Antigo edital'}},account)).status,200);
  assert.equal((await fixture({action:'subject',id:sid,data:{subject:{name:'Direito'},exam_id:eid,weight:1}},account)).status,200);
  const preview={action:'previewLegacy'};
  const {snapshot,count}=await (await action(preview,account)).json();
  assert.equal(count,2);
  const remove={action:'retireLegacy',data:{confirmation:'LIMPAR',snapshot}};
  assert.equal((await action(remove,other)).status,409);
  assert.equal((await action(preview,identity)).status,409);
  const tampered=structuredClone(remove);tampered.data.snapshot.records.exams=[];
  assert.equal((await action(tampered,account)).status,409);
  const cleaned=await action(remove,account);assert.equal(cleaned.status,200,await cleaned.text());
  assert.equal((await (await action(preview,account)).json()).count,0);
  assert.equal((await (await get('/api/state',account)).json()).subjects[0].id,sid);
  assert.equal((await action(remove,account)).status,409);
 }
 const alienSubject=crypto.randomUUID(),newSubject=crypto.randomUUID();
 await db.prepare('INSERT INTO subjects(id,user_id,name,created_at) VALUES(?,?,?,?)').bind(alienSubject,'runtime-B','Privada',now).run();
 await db.prepare('INSERT INTO subjects(id,user_id,name,created_at) VALUES(?,?,?,?)').bind(newSubject,'runtime-A','Nova disciplina',now).run();
 const metadata={action:'metadata',title:' Constituição revisada ',subject_id:newSubject,revision:beforeEdit.revision};
 assert.equal((await patch(pdf,metadata,{})).status,401);
 assert.equal((await patch(pdf,metadata,other)).status,404);
 assert.equal((await patch(pdf,{...metadata,subject_id:alienSubject})).status,404);
 assert.equal((await patch(pdf,{...metadata,title:'   '})).status,400);
 assert.equal((await patch(pdf,{...metadata,title:'x'.repeat(181)})).status,400);
 assert.equal((await patch(pdf,{...metadata,current_page:1})).status,400);
 assert.equal((await patch(pdf,{...metadata,user_id:'runtime-B'})).status,400);
 assert.equal((await mf.dispatchFetch(origin+'/api/pdfs/'+pdf,{method:'PATCH',headers:{...identity,origin:'https://evil.invalid','Content-Type':'application/json'},body:JSON.stringify(metadata)})).status,403);
 response=await patch(pdf,metadata);assert.equal(response.status,200);
 const editedPdf=(await response.json()).document;
 assert.equal(editedPdf.title,'Constituição revisada');assert.equal(editedPdf.subject_id,newSubject);
 assert.equal(editedPdf.revision,beforeEdit.revision+1);
 assert.equal((await patch(pdf,metadata)).status,409);
 assert.equal((await patch(pdf,{current_page:1,total_pages:2,revision:beforeEdit.revision})).status,409);
 const storedEdit=await db.prepare('SELECT * FROM pdf_documents WHERE id=?').bind(pdf).first();
 for(const key of ['storage_key','sha256','bytes','original_name','current_page','total_pages','created_at'])assert.equal(storedEdit[key],beforeEdit[key],key);
 assert.equal((await db.prepare('SELECT count(*) n FROM pdf_annotations WHERE pdf_id=?').bind(pdf).first()).n,105);
 assert.deepEqual((await (await get('/api/state',identity)).json()).flashcards,cardsBeforeEdit);
 assert.deepEqual(new Uint8Array(await (await get(contentPath,identity)).arrayBuffer()),bytes);
 response=await patch(pdf,{...metadata,title:editedPdf.title,subject_id:null,revision:editedPdf.revision});assert.equal(response.status,200);
 const reloadedPdf=(await (await get('/api/pdfs',identity)).json()).documents.find(d=>d.id===pdf);
 assert.equal(reloadedPdf.subject_id,null);assert.equal(reloadedPdf.title,'Constituição revisada');
 console.log('Metadados PDF: título, troca/remoção de disciplina, recarga, conflitos, isolamento e preservação de arquivo, posição, anotações e flashcards aprovados.');
 assert.equal((await remove(pdf,other)).status,404);assert.ok(await bucket.head(fileRecord.storage_key));
 const folder=crypto.randomUUID();
 const folderAction=(body,who=identity,requestOrigin=origin)=>mf.dispatchFetch(origin+'/api/pdf-folders',{method:'POST',headers:{...who,origin:requestOrigin,'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await get('/api/pdf-folders')).status,401);
 assert.equal((await folderAction({op:'create',id:folder,name:'Direito'},identity,'https://evil.invalid')).status,403);
 assert.equal((await folderAction({op:'create',id:folder,name:'Direito'})).status,200);
 assert.equal((await folderAction({op:'move',pdf_id:pdf,folder_id:folder},other)).status,404);
 assert.equal((await folderAction({op:'move',pdf_id:pdf,folder_id:folder})).status,200);
 let folderResponse=await get('/api/pdf-folders',identity);assert.match(folderResponse.headers.get('cache-control'),/private, no-store/);
 assert.equal((await folderResponse.json()).placements[0].pdf_id,pdf);
 assert.equal((await (await get('/api/pdf-folders',other)).json()).folders.length,0);
 assert.equal((await folderAction({op:'delete',id:folder,revision:0})).status,200);
 assert.equal((await (await get('/api/pdf-folders',identity)).json()).placements.length,0);
 assert.equal((await db.prepare('SELECT count(*) n FROM pdf_annotations WHERE pdf_id=?').bind(pdf).first()).n,105);
 assert.ok(await bucket.head(fileRecord.storage_key));
 assert.equal((await (await get('/api/state',identity)).json()).flashcards.length,2);
 console.log('Pastas: autenticação, origem, cache privado, movimentação e exclusão sem perda de PDF, marcações e flashcards aprovados no Worker.');
 const samsungPath=annotationPath+'?import=samsung';
 const group=[{...highlight,id:crypto.randomUUID(),color:'#ffff00'},{...highlight,id:crypto.randomUUID(),page:2}];
 assert.equal((await annotate('POST',samsungPath,group,other)).status,404);
 assert.equal((await annotate('POST',samsungPath,group)).status,200);
 assert.equal((await annotate('POST',samsungPath,group.map(g=>({...g,quote:'Não substituir'})))).status,200);
 assert.equal((await db.prepare('SELECT count(*) n FROM pdf_annotations WHERE pdf_id=?').bind(pdf).first()).n,107);
 assert.equal(JSON.parse((await db.prepare('SELECT data FROM pdf_annotations WHERE id=?').bind(group[0].id).first()).data).quote,highlight.quote);
 const splitWords=group.map(g=>({...g,quote:'Interdepend ência'}));
 for(const [index,g] of splitWords.entries()){
  await db.prepare('UPDATE pdf_annotations SET data=?, revision=? WHERE id=?').bind(JSON.stringify(g),index,g.id).run();
 }
 assert.equal((await annotate('POST',samsungPath,group.map(g=>({...g,quote:'Interdependência'})))).status,200);
 for(const [index,g] of splitWords.entries()){
  const row=await db.prepare('SELECT data FROM pdf_annotations WHERE id=?').bind(g.id).first();
  assert.equal(JSON.parse(row.data).quote,index?g.quote:'Interdependência');
 }
 assert.equal((await remove(pdf)).status,200);assert.equal((await db.prepare('SELECT count(*) n FROM pdf_annotations WHERE pdf_id=?').bind(pdf).first()).n,0);assert.equal(await bucket.head(fileRecord.storage_key),null);assert.equal((await get(contentPath,identity)).status,404);
 cards=(await (await get('/api/state',identity)).json()).flashcards;assert.equal(cards.length,2);assert.ok(cards.every(c=>c.pdf_id===null&&c.annotation_id===null));assert.equal(cards.find(c=>c.id===noteCard).source_text,note.text);
 assert.equal(annotatedBackup.data.flashcards.length,2);
 assert.equal((await action({action:'deleteFlashcard',id:card,data:{revision:2}},other)).status,404);
 assert.equal((await action({action:'deleteFlashcard',id:card,data:{revision:1}})).status,409);
 assert.equal((await action({action:'deleteFlashcard',id:card,data:{revision:2}})).status,200);
 assert.equal((await action({action:'reviewFlashcard',id:noteCard,data:{revision:0,operation_id:crypto.randomUUID(),result:'forgot'}})).status,200);
 const erased=crypto.randomUUID(),retained=crypto.randomUUID();assert.equal((await upload(erased)).status,201);assert.equal((await upload(retained,other)).status,201);
 const erasedKey=(await db.prepare('SELECT storage_key FROM pdf_documents WHERE id=?').bind(erased).first()).storage_key;
 const retainedKey=(await db.prepare('SELECT storage_key FROM pdf_documents WHERE id=?').bind(retained).first()).storage_key;
 assert.equal((await action({action:'erase',data:{confirmation:'wrong'}})).status,400);assert.ok(await bucket.head(erasedKey));
 assert.equal((await action({action:'erase',data:{confirmation:'EXCLUIR'}})).status,200);assert.equal((await db.prepare('SELECT count(*) n FROM study_targets WHERE user_id=?').bind('runtime-A').first()).n,0);assert.equal((await db.prepare('SELECT count(*) n FROM study_target_entries WHERE user_id=?').bind('runtime-A').first()).n,0);assert.equal(await bucket.head(erasedKey),null);assert.ok(await bucket.head(retainedKey));
 assert.equal((await (await get('/api/pdfs',identity)).json()).documents.length,0);assert.equal((await (await get('/api/pdfs',other)).json()).documents.length,1);
 assert.equal((await (await get('/api/state',identity)).json()).flashcards.length,0);
 console.log('Flashcards: conversão, revisão, edição, isolamento, conflitos, exportação e preservação após exclusão do PDF aprovados no Worker.');
 console.log('Anotações: marca-texto, caixa de texto e pincel persistidos; paginação, validação, autenticação, isolamento, idempotência, concorrência, exportação e exclusão em cascata aprovados.');
 console.log('PDF privado: upload validado, R2, isolamento, downloads parciais, retomada, conflito entre abas e exclusão de arquivos aprovados.');
 console.log('Integração Workers/D1 aprovada (Fase 1 completa, persistência após recarga, idempotência, autenticação, isolamento, validação, cache privado, origem, exportações e SSR).');
}finally{await mf.dispose()}
