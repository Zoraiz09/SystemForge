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

-- ------------------------------------------------ API rate limiting
--
-- Serverless functions keep no shared memory between instances, so the
-- counter lives in Postgres: every instance sees the same per-user count.

create table if not exists public.api_usage (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  endpoint    text not null,
  created_at  timestamptz not null default now()
);

create index if not exists api_usage_user_time_idx
  on public.api_usage (user_id, created_at desc);

-- RLS on with no policies: clients can't read or write this table directly;
-- only the function below (security definer) touches it.
alter table public.api_usage enable row level security;

-- Records one request for the calling user and returns false when they have
-- already made p_limit requests within the last p_window_seconds.
create or replace function public.consume_rate_limit(
  p_endpoint text,
  p_limit int,
  p_window_seconds int
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  recent int;
begin
  if uid is null then
    return false;
  end if;

  -- Serialise concurrent requests from the same user.
  perform pg_advisory_xact_lock(hashtext(uid::text));

  select count(*) into recent
  from public.api_usage
  where user_id = uid
    and created_at > now() - make_interval(secs => p_window_seconds);

  if recent >= p_limit then
    return false;
  end if;

  insert into public.api_usage (user_id, endpoint) values (uid, p_endpoint);

  -- Housekeeping: keep only the last day of this user's history.
  delete from public.api_usage
  where user_id = uid and created_at < now() - interval '1 day';

  return true;
end;
$$;

revoke all on function public.consume_rate_limit(text, int, int) from public, anon;
grant execute on function public.consume_rate_limit(text, int, int) to authenticated;
