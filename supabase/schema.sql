-- SystemForge — Supabase schema
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to re-run.

-- ---------------------------------------------------------------- projects
create table if not exists public.projects (
  id          text primary key,                       -- client-generated nanoid
  user_id     uuid not null default auth.uid()
              references auth.users (id) on delete cascade,
  name        text not null,
  idea        text not null,
  data        jsonb not null,                         -- the full Project object
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists projects_user_updated_idx
  on public.projects (user_id, updated_at desc);

-- Row Level Security: every user can only ever see / change their own rows.
alter table public.projects enable row level security;

drop policy if exists "own projects: select" on public.projects;
drop policy if exists "own projects: insert" on public.projects;
drop policy if exists "own projects: update" on public.projects;
drop policy if exists "own projects: delete" on public.projects;

create policy "own projects: select" on public.projects
  for select to authenticated using (user_id = auth.uid());
create policy "own projects: insert" on public.projects
  for insert to authenticated with check (user_id = auth.uid());
create policy "own projects: update" on public.projects
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own projects: delete" on public.projects
  for delete to authenticated using (user_id = auth.uid());

-- ------------------------------------------------- report storage (PDFs)
-- Private bucket; files live under "<user id>/<project id>.pdf".
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reports', 'reports', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

drop policy if exists "own reports: select" on storage.objects;
drop policy if exists "own reports: insert" on storage.objects;
drop policy if exists "own reports: update" on storage.objects;
drop policy if exists "own reports: delete" on storage.objects;

create policy "own reports: select" on storage.objects
  for select to authenticated
  using (bucket_id = 'reports' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own reports: insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'reports' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own reports: update" on storage.objects
  for update to authenticated
  using (bucket_id = 'reports' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own reports: delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'reports' and (storage.foldername(name))[1] = auth.uid()::text);
