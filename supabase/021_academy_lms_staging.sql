-- Proposed additive staging schema for Academy LMS. Apply only after QA and backup.
-- The preview does NOT use these tables. No existing production tables/policies are changed.
BEGIN;
create table public.academy_lms_programs (
 id uuid primary key default gen_random_uuid(), team_id uuid not null references public.teams(id) on delete cascade,
 name text not null check (char_length(btrim(name)) between 3 and 100), description text not null default '' check(char_length(description)<=1000),
 sequential boolean not null default true, created_at timestamptz not null default now(), unique(id,team_id),unique(team_id,name)
);
create table public.academy_lms_modules (
 id uuid primary key default gen_random_uuid(), program_id uuid not null, team_id uuid not null,
 position integer not null check(position>0), title text not null check(char_length(btrim(title)) between 1 and 160),
 content jsonb not null default '{}' check(jsonb_typeof(content)='object' and octet_length(content::text)<=100000),
 published boolean not null default false, version integer not null default 1 check(version>0),
 unique(id,program_id,team_id),unique(program_id,position),foreign key(program_id,team_id) references public.academy_lms_programs(id,team_id) on delete cascade
);
create table public.academy_lms_cohorts (
 id uuid primary key default gen_random_uuid(), team_id uuid not null, program_id uuid not null,
 name text not null check(char_length(btrim(name)) between 1 and 100), unique(id,program_id,team_id),unique(program_id,name),
 foreign key(program_id,team_id) references public.academy_lms_programs(id,team_id) on delete cascade
);
create table public.academy_lms_enrollments (
 id uuid primary key default gen_random_uuid(), team_id uuid not null, program_id uuid not null, cohort_id uuid not null,
 user_id uuid not null references auth.users(id) on delete cascade, active boolean not null default true,
 unique(id,program_id,team_id),unique(cohort_id,user_id),foreign key(cohort_id,program_id,team_id) references public.academy_lms_cohorts(id,program_id,team_id) on delete cascade
);
create table public.academy_lms_resources (
 id uuid primary key default gen_random_uuid(), team_id uuid not null, program_id uuid not null, module_id uuid not null,
 kind text not null check(kind in ('youtube','drive','classroom','reference')),
 title text not null check(char_length(btrim(title)) between 2 and 120), url text not null check(char_length(url)<=1200 and url ~ '^https://'),
 foreign key(module_id,program_id,team_id) references public.academy_lms_modules(id,program_id,team_id) on delete cascade,
 unique(module_id,url)
);
create table public.academy_lms_attempts (
 id uuid primary key default gen_random_uuid(), team_id uuid not null, program_id uuid not null, module_id uuid not null,
 enrollment_id uuid not null, version integer not null check(version>0), module_version integer not null check(module_version>0),
 note text not null check(char_length(btrim(note)) between 1 and 1000),
 -- Private object paths only; server will validate uploads and content, no direct student writes.
 evidence jsonb not null check(jsonb_typeof(evidence)='array' and jsonb_array_length(evidence) between 3 and 20),
 created_at timestamptz not null default now(), unique(id,team_id),unique(enrollment_id,module_id,version),
 foreign key(enrollment_id,program_id,team_id) references public.academy_lms_enrollments(id,program_id,team_id),
 foreign key(module_id,program_id,team_id) references public.academy_lms_modules(id,program_id,team_id)
);
create table public.academy_lms_reviews (
 attempt_id uuid primary key, team_id uuid not null, reviewer uuid references auth.users(id) on delete set null,
 decision text not null check(decision in ('lulus','revisi')), score numeric not null check(score between 0 and 100),
 rubric jsonb not null check(jsonb_typeof(rubric)='object'), feedback text not null check(char_length(btrim(feedback)) between 1 and 1000),
 created_at timestamptz not null default now(),foreign key(attempt_id,team_id) references public.academy_lms_attempts(id,team_id)
);
create index academy_lms_enrollment_user on public.academy_lms_enrollments(user_id,program_id,team_id) where active;
create index academy_lms_module_program on public.academy_lms_modules(program_id,team_id,position);
-- Explicit grants: RLS + owner-only management; attempt/review writes gated until validated RPCs exist.
do $$
declare relation text;
begin
 foreach relation in array array['programs','modules','cohorts','enrollments','resources','attempts','reviews'] loop
  execute format('alter table public.academy_lms_%I enable row level security',relation);
  execute format('revoke all on public.academy_lms_%I from public, anon, authenticated',relation);
  execute format('grant select on public.academy_lms_%I to authenticated',relation);
  execute format('create policy owner_read on public.academy_lms_%I for select to authenticated using (public.is_team_owner(team_id))',relation);
 end loop;
 foreach relation in array array['programs','modules','cohorts','enrollments','resources'] loop
  execute format('grant insert, update on public.academy_lms_%I to authenticated',relation);
  execute format('create policy owner_insert on public.academy_lms_%I for insert to authenticated with check (public.is_team_owner(team_id))',relation);
  execute format('create policy owner_update on public.academy_lms_%I for update to authenticated using (public.is_team_owner(team_id)) with check (public.is_team_owner(team_id))',relation);
 end loop;
end $$;
create policy own_enrollment on public.academy_lms_enrollments for select to authenticated using (user_id=auth.uid() and active);
create policy enrolled_program on public.academy_lms_programs for select to authenticated using (
 exists(select 1 from public.academy_lms_enrollments e where e.program_id=academy_lms_programs.id and e.team_id=academy_lms_programs.team_id and e.user_id=auth.uid() and e.active));
create policy enrolled_cohort on public.academy_lms_cohorts for select to authenticated using (
 exists(select 1 from public.academy_lms_enrollments e where e.cohort_id=academy_lms_cohorts.id and e.team_id=academy_lms_cohorts.team_id and e.user_id=auth.uid() and e.active));
create policy enrolled_published_module on public.academy_lms_modules for select to authenticated using (
 published and exists(select 1 from public.academy_lms_enrollments e where e.program_id=academy_lms_modules.program_id and e.team_id=academy_lms_modules.team_id and e.user_id=auth.uid() and e.active));
create policy enrolled_resource on public.academy_lms_resources for select to authenticated using (
 exists(select 1 from public.academy_lms_modules m join public.academy_lms_enrollments e on e.program_id=m.program_id and e.team_id=m.team_id
 where m.id=academy_lms_resources.module_id and m.team_id=academy_lms_resources.team_id and m.published and e.user_id=auth.uid() and e.active));
create policy own_attempt on public.academy_lms_attempts for select to authenticated using (
 exists(select 1 from public.academy_lms_enrollments e where e.id=academy_lms_attempts.enrollment_id and e.team_id=academy_lms_attempts.team_id and e.user_id=auth.uid() and e.active));
create policy own_review on public.academy_lms_reviews for select to authenticated using (
 exists(select 1 from public.academy_lms_attempts a join public.academy_lms_enrollments e on e.id=a.enrollment_id and e.team_id=a.team_id where a.id=academy_lms_reviews.attempt_id and a.team_id=academy_lms_reviews.team_id and e.user_id=auth.uid() and e.active));
COMMIT;
