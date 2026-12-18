-- ResumeMatch AI: Row Level Security (RLS) for Supabase.
-- WHEN: run once in Supabase > SQL Editor, AFTER the backend has started once on Render (it creates the tables).
-- SAFE TO RE-RUN.
--
-- Why this matters: every table in the "public" schema is also reachable through Supabase's REST API using the
-- anon key, and that key is visible in the website's code. RLS makes the database itself refuse to hand out
-- anyone's rows except the owner's, even if someone calls that API directly.

alter table public.analyses        enable row level security;
alter table public.resume_versions enable row level security;
alter table public.applications    enable row level security;
alter table public.profile         enable row level security;

-- Visitors who are not logged in get nothing at all.
revoke all on table public.analyses, public.resume_versions, public.applications, public.profile from anon;

-- Logged-in users may touch only rows whose user_id is their own id.
drop policy if exists "own rows" on public.analyses;
create policy "own rows" on public.analyses for all to authenticated
  using (user_id = (select auth.uid())::text) with check (user_id = (select auth.uid())::text);

drop policy if exists "own rows" on public.resume_versions;
create policy "own rows" on public.resume_versions for all to authenticated
  using (user_id = (select auth.uid())::text) with check (user_id = (select auth.uid())::text);

drop policy if exists "own rows" on public.applications;
create policy "own rows" on public.applications for all to authenticated
  using (user_id = (select auth.uid())::text) with check (user_id = (select auth.uid())::text);

drop policy if exists "own rows" on public.profile;
create policy "own rows" on public.profile for all to authenticated
  using (user_id = (select auth.uid())::text) with check (user_id = (select auth.uid())::text);

-- Check: all four rows must show rowsecurity = true.
select tablename, rowsecurity from pg_tables
where schemaname = 'public' and tablename in ('analyses', 'resume_versions', 'applications', 'profile');
