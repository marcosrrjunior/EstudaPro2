-- Transaction-only fixtures. No files uploaded; no users or records retained.
begin;
insert into auth.users(id) values('c52f4f01-6977-49ac-8c84-160d78c9a301'),('c52f4f01-6977-49ac-8c84-160d78c9a302'),('c52f4f01-6977-49ac-8c84-160d78c9a303');
insert into public.reader_members(user_id,enabled) values('c52f4f01-6977-49ac-8c84-160d78c9a301',true),('c52f4f01-6977-49ac-8c84-160d78c9a302',true);
insert into public.reader_subjects(id,user_id,name) values('a52f4f01-6977-49ac-8c84-160d78c9a301','c52f4f01-6977-49ac-8c84-160d78c9a301','RLS A'),('a52f4f01-6977-49ac-8c84-160d78c9a302','c52f4f01-6977-49ac-8c84-160d78c9a302','RLS B');
insert into public.reader_documents(id,user_id,title,original_name,storage_key,sha256,bytes,subject_id)
values('d52f4f01-6977-49ac-8c84-160d78c9a301','c52f4f01-6977-49ac-8c84-160d78c9a301','RLS A','a.pdf','c52f4f01-6977-49ac-8c84-160d78c9a301/d52f4f01-6977-49ac-8c84-160d78c9a301.pdf',repeat('a',64),100,'a52f4f01-6977-49ac-8c84-160d78c9a301'),
('d52f4f01-6977-49ac-8c84-160d78c9a302','c52f4f01-6977-49ac-8c84-160d78c9a302','RLS B','b.pdf','c52f4f01-6977-49ac-8c84-160d78c9a302/d52f4f01-6977-49ac-8c84-160d78c9a302.pdf',repeat('b',64),100,'a52f4f01-6977-49ac-8c84-160d78c9a302');
insert into public.reader_annotations(id,user_id,pdf_id,page,kind,data)
values('b52f4f01-6977-49ac-8c84-160d78c9a301','c52f4f01-6977-49ac-8c84-160d78c9a301','d52f4f01-6977-49ac-8c84-160d78c9a301',1,'ink','{}'),('b52f4f01-6977-49ac-8c84-160d78c9a302','c52f4f01-6977-49ac-8c84-160d78c9a302','d52f4f01-6977-49ac-8c84-160d78c9a302',1,'ink','{}');
insert into public.reader_flashcards(user_id,pdf_id,annotation_id,origin_pdf_id,origin_annotation_id,source_revision,source_title,source_page,source_kind,source_text,subject_id,front,back,operation_id)
values('c52f4f01-6977-49ac-8c84-160d78c9a301','d52f4f01-6977-49ac-8c84-160d78c9a301','b52f4f01-6977-49ac-8c84-160d78c9a301','d52f4f01-6977-49ac-8c84-160d78c9a301','b52f4f01-6977-49ac-8c84-160d78c9a301',0,'RLS A',1,'ink','', 'a52f4f01-6977-49ac-8c84-160d78c9a301','Q','A',gen_random_uuid()),
('c52f4f01-6977-49ac-8c84-160d78c9a302','d52f4f01-6977-49ac-8c84-160d78c9a302','b52f4f01-6977-49ac-8c84-160d78c9a302','d52f4f01-6977-49ac-8c84-160d78c9a302','b52f4f01-6977-49ac-8c84-160d78c9a302',0,'RLS B',1,'ink','', 'a52f4f01-6977-49ac-8c84-160d78c9a302','Q','A',gen_random_uuid());
insert into public.reader_sessions(user_id,pdf_id,origin_pdf_id,subject_id,started_at,ended_at,elapsed_ms,operation_id)
values('c52f4f01-6977-49ac-8c84-160d78c9a301','d52f4f01-6977-49ac-8c84-160d78c9a301','d52f4f01-6977-49ac-8c84-160d78c9a301','a52f4f01-6977-49ac-8c84-160d78c9a301','2026-01-01T00:00:00Z','2026-01-01T00:01:00Z',60000,gen_random_uuid()),
('c52f4f01-6977-49ac-8c84-160d78c9a302','d52f4f01-6977-49ac-8c84-160d78c9a302','d52f4f01-6977-49ac-8c84-160d78c9a302','a52f4f01-6977-49ac-8c84-160d78c9a302','2026-01-01T00:00:00Z','2026-01-01T00:01:00Z',60000,gen_random_uuid());
insert into storage.objects(bucket_id,name) values('reader-pdfs','c52f4f01-6977-49ac-8c84-160d78c9a301/d52f4f01-6977-49ac-8c84-160d78c9a301.pdf'),('reader-pdfs','c52f4f01-6977-49ac-8c84-160d78c9a302/d52f4f01-6977-49ac-8c84-160d78c9a302.pdf');
set local role authenticated;
select set_config('request.jwt.claim.sub','c52f4f01-6977-49ac-8c84-160d78c9a301',true);
do $$
declare relation text; n bigint;
begin
 foreach relation in array array['reader_members','reader_subjects','reader_documents','reader_annotations','reader_flashcards','reader_sessions'] loop
  execute format('select count(*) from public.%I',relation) into n;
  if n<>1 then raise exception 'owner visibility failed: % count %',relation,n; end if;
  execute format('select count(*) from public.%I where user_id=%L',relation,'c52f4f01-6977-49ac-8c84-160d78c9a302') into n;
  if n<>0 then raise exception 'cross-account visibility: %',relation; end if;
 end loop;
 if (select count(*) from storage.objects where bucket_id='reader-pdfs')<>1 then raise exception 'storage isolation failed'; end if;
 begin
  insert into public.reader_members(user_id,enabled) values('c52f4f01-6977-49ac-8c84-160d78c9a303',true);
  raise exception 'client self-enrollment unexpectedly allowed';
 exception when insufficient_privilege then null; end;
 begin
  update public.reader_documents set title='Changed';
  raise exception 'direct client writes unexpectedly allowed';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','c52f4f01-6977-49ac-8c84-160d78c9a302',true);
do $$ begin
 if (select count(*) from public.reader_documents where id='d52f4f01-6977-49ac-8c84-160d78c9a302')<>1 or (select count(*) from public.reader_documents where id='d52f4f01-6977-49ac-8c84-160d78c9a301')<>0 then raise exception 'second user isolation failed'; end if;
end $$;
select set_config('request.jwt.claim.sub','c52f4f01-6977-49ac-8c84-160d78c9a303',true);
do $$ begin
 if exists(select 1 from public.reader_documents) or exists(select 1 from storage.objects where bucket_id='reader-pdfs') then raise exception 'unenrolled account accessed data'; end if;
end $$;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$ begin
 begin perform 1 from public.reader_documents; raise exception 'anonymous table access allowed'; exception when insufficient_privilege then null; end;
 if exists(select 1 from storage.objects where bucket_id='reader-pdfs') then raise exception 'anonymous storage access allowed'; end if;
end $$;
reset role;
do $$ begin
 begin
  update public.reader_documents set subject_id='a52f4f01-6977-49ac-8c84-160d78c9a302' where id='d52f4f01-6977-49ac-8c84-160d78c9a301';
  raise exception 'cross-owner subject accepted';
 exception when foreign_key_violation then null; end;
 begin
  update public.reader_annotations set pdf_id='d52f4f01-6977-49ac-8c84-160d78c9a302' where id='b52f4f01-6977-49ac-8c84-160d78c9a301';
  raise exception 'cross-owner annotation accepted';
 exception when foreign_key_violation then null; end;
 begin
  update public.reader_documents set bytes=20971521 where id='d52f4f01-6977-49ac-8c84-160d78c9a301';
  raise exception 'oversize PDF accepted';
 exception when check_violation then null; end;
end $$;
update public.reader_members set enabled=false where user_id='c52f4f01-6977-49ac-8c84-160d78c9a301';
set local role authenticated;
select set_config('request.jwt.claim.sub','c52f4f01-6977-49ac-8c84-160d78c9a301',true);
do $$ begin
 if exists(select 1 from public.reader_documents) or exists(select 1 from storage.objects where bucket_id='reader-pdfs') then raise exception 'revocation failed'; end if;
end $$;
reset role;
delete from public.reader_documents where id='d52f4f01-6977-49ac-8c84-160d78c9a301';
do $$ begin
 if (select count(*) from public.reader_flashcards where user_id='c52f4f01-6977-49ac-8c84-160d78c9a301' and pdf_id is null and annotation_id is null and source_title='RLS A')<>1 then raise exception 'flashcard snapshot not preserved'; end if;
 if (select count(*) from public.reader_sessions where user_id='c52f4f01-6977-49ac-8c84-160d78c9a301' and pdf_id is null)<>1 then raise exception 'reading history not preserved'; end if;
end $$;
rollback;
select 'PASS: ownership, enrollment, revocation, anonymous denial, blocked writes, private storage, foreign keys, size and preserved snapshots; fixtures rolled back' as result;
