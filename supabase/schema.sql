-- Apply to a dedicated CT003 project. All student records and files are private.
create table if not exists public.learning_states (
 user_id uuid primary key references auth.users(id) on delete cascade,
 payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=1048576),
 revision bigint not null default 1 check(revision>0),
 updated_at timestamptz not null default now()
);
alter table public.learning_states enable row level security;
revoke all on public.learning_states from anon;
revoke all on public.learning_states from authenticated;
grant select,insert,update,delete on public.learning_states to authenticated;
create policy "read own learning state" on public.learning_states for select to authenticated using ((select auth.uid())=user_id);
create policy "insert own learning state" on public.learning_states for insert to authenticated with check ((select auth.uid())=user_id);
create policy "update own learning state" on public.learning_states for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "delete own learning state" on public.learning_states for delete to authenticated using ((select auth.uid())=user_id);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('assignments','assignments',false,5242880,array['application/pdf','text/plain','image/png','image/jpeg']) on conflict(id) do nothing;
create policy "read own assignments" on storage.objects for select to authenticated using (bucket_id='assignments' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "upload own assignments" on storage.objects for insert to authenticated with check (bucket_id='assignments' and (storage.foldername(name))[1]=(select auth.uid())::text);
-- Run once if not already published; Realtime only notifies each authenticated owner under RLS.
alter publication supabase_realtime add table public.learning_states;
