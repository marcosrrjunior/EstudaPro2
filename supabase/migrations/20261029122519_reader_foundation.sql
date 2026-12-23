-- Foundation only: client writes remain disabled until the validated API is ready.
create table public.reader_members (
 user_id uuid primary key references auth.users(id) on delete cascade,
 enabled boolean not null default false,
 legacy_site_user_id text unique,
 created_at timestamptz not null default now()
);
create table public.reader_subjects (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 name text not null check (char_length(btrim(name)) between 1 and 180),
 color text not null default '#2d65e8' check (color ~ '^#[0-9A-Fa-f]{6}$'),
 created_at timestamptz not null default now(),
 unique(user_id,id)
);
create table public.reader_documents (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 1 and 180),
 original_name text not null check(char_length(original_name) between 1 and 255),
 storage_key text not null unique,
 sha256 text not null check(sha256 ~ '^[0-9a-f]{64}$'),
 bytes integer not null check(bytes > 0 and bytes <= 20971520),
 subject_id uuid,
 current_page integer not null default 1,
 total_pages integer not null default 0,
 revision integer not null default 0 check(revision >= 0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(user_id,id),
 foreign key(user_id,subject_id) references public.reader_subjects(user_id,id) on delete set null (subject_id),
 check(current_page >= 1 and total_pages between 0 and 100000 and (total_pages=0 or current_page<=total_pages)),
 check(storage_key = user_id::text || '/' || id::text || '.pdf')
);
create table public.reader_annotations (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 pdf_id uuid not null,
 page integer not null check(page between 1 and 100000),
 kind text not null check(kind in ('highlight','text','ink')),
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<=1048576),
 revision integer not null default 0 check(revision>=0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(user_id,id),
 unique(user_id,pdf_id,id),
 foreign key(user_id,pdf_id) references public.reader_documents(user_id,id) on delete cascade
);
create table public.reader_flashcards (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 pdf_id uuid,
 annotation_id uuid,
 origin_pdf_id uuid not null,
 origin_annotation_id uuid not null,
 source_revision integer not null check(source_revision>=0),
 source_title text not null check(char_length(source_title) between 1 and 180),
 source_page integer not null check(source_page between 1 and 100000),
 source_kind text not null check(source_kind in ('highlight','text','ink')),
 source_text text not null,
 subject_id uuid,
 front text not null check(char_length(btrim(front)) between 1 and 1000),
 back text not null check(char_length(btrim(back)) between 1 and 6000),
 revision integer not null default 0 check(revision>=0),
 review_count integer not null default 0 check(review_count>=0),
 last_reviewed_at timestamptz,
 last_result text check(last_result in ('remembered','forgot')),
 operation_id uuid not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(user_id,id),
 unique(user_id,operation_id),
 foreign key(user_id,pdf_id) references public.reader_documents(user_id,id) on delete set null (pdf_id),
 foreign key(user_id,annotation_id) references public.reader_annotations(user_id,id) on delete set null (annotation_id),
 foreign key(user_id,pdf_id,annotation_id) references public.reader_annotations(user_id,pdf_id,id) on delete set null (annotation_id),
 foreign key(user_id,subject_id) references public.reader_subjects(user_id,id) on delete set null (subject_id),
 check(pdf_id is null or pdf_id=origin_pdf_id),
 check(annotation_id is null or annotation_id=origin_annotation_id)
);
create table public.reader_sessions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 pdf_id uuid,
 origin_pdf_id uuid not null,
 subject_id uuid,
 started_at timestamptz not null,
 ended_at timestamptz not null,
 elapsed_ms bigint not null check(elapsed_ms between 1 and 43200000),
 notes text not null default '',
 legacy_context jsonb not null default '{}'::jsonb check(jsonb_typeof(legacy_context)='object'),
 operation_id uuid not null,
 created_at timestamptz not null default now(),
 unique(user_id,operation_id),
 foreign key(user_id,pdf_id) references public.reader_documents(user_id,id) on delete set null (pdf_id),
 foreign key(user_id,subject_id) references public.reader_subjects(user_id,id) on delete set null (subject_id),
 check(ended_at>=started_at and elapsed_ms<=extract(epoch from ended_at-started_at)*1000),
 check(pdf_id is null or pdf_id=origin_pdf_id)
);
create index reader_documents_owner_updated on public.reader_documents(user_id,updated_at desc);
create index reader_documents_subject on public.reader_documents(user_id,subject_id);
create index reader_annotations_document on public.reader_annotations(user_id,pdf_id,page,id);
create index reader_flashcards_document on public.reader_flashcards(user_id,pdf_id,annotation_id);
create index reader_flashcards_annotation on public.reader_flashcards(user_id,annotation_id);
create index reader_flashcards_subject on public.reader_flashcards(user_id,subject_id);
create index reader_sessions_document on public.reader_sessions(user_id,pdf_id);
create index reader_sessions_subject on public.reader_sessions(user_id,subject_id);
create index reader_sessions_started on public.reader_sessions(user_id,started_at desc);

alter table public.reader_members enable row level security;
revoke all on public.reader_members from public,anon,authenticated;
grant select on public.reader_members to authenticated;
grant select,insert,update,delete on public.reader_members to service_role;
create policy reader_member_self on public.reader_members for select to authenticated using(user_id=(select auth.uid()));

do $$
declare relation text;
begin
 foreach relation in array array['reader_subjects','reader_documents','reader_annotations','reader_flashcards','reader_sessions'] loop
  execute format('alter table public.%I enable row level security',relation);
  execute format('revoke all on public.%I from public,anon,authenticated',relation);
  execute format('grant select on public.%I to authenticated',relation);
  execute format('grant select,insert,update,delete on public.%I to service_role',relation);
  execute format('create policy reader_owner_select on public.%I for select to authenticated using (user_id=(select auth.uid()) and exists(select 1 from public.reader_members m where m.user_id=(select auth.uid()) and m.enabled))',relation);
 end loop;
end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('reader-pdfs','reader-pdfs',false,20971520,array['application/pdf']);
create policy reader_pdf_owner_select on storage.objects for select to authenticated
using(bucket_id='reader-pdfs'
 and (storage.foldername(name))[1]=(select auth.uid())::text
 and exists(select 1 from public.reader_members m where m.user_id=(select auth.uid()) and m.enabled)
 and exists(select 1 from public.reader_documents d where d.user_id=(select auth.uid()) and d.storage_key=name));

comment on table public.reader_members is 'Private reader enrollment. Only trusted administration may link Sites identities or enable members. No client enrollment.';
comment on table public.reader_documents is 'Reader foundation. Client writes are intentionally disabled until authenticated validated operations are implemented.';
comment on table public.reader_sessions is 'Confirmed PDF reading only. Legacy context preserves original exam/topic/activity fields during a later audited migration.';
