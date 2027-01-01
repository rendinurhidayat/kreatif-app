-- STUDIO 8 Academy (new tables only). Apply on staging first, after current schema checks.
-- Progress is self-reported practice, NOT an attendance record or mentor grade.
begin;

create table if not exists public.academy_enrollments (
  team_id uuid not null references public.teams(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  edition text not null check (edition ~ '^[0-9]{4}[.][0-9]{1,3}$'),
  track text not null check (track in ('dkv', 'multimedia', 'fotografi', 'videografi')),
  created_at timestamptz not null default now(),
  primary key (team_id, student_id, edition)
);

create table if not exists public.academy_progress (
  team_id uuid not null,
  student_id uuid not null,
  edition text not null,
  track text not null check (track in ('dkv', 'multimedia', 'fotografi', 'videografi')),
  slot smallint not null check (slot between 1 and 18),
  completed_at timestamptz not null default now(),
  primary key (team_id, student_id, edition, track, slot),
  foreign key (team_id, student_id, edition)
    references public.academy_enrollments(team_id, student_id, edition) on delete cascade
);

-- Keep security-definer helpers outside the exposed public schema.
create schema if not exists academy_private;
revoke all on schema academy_private from public, anon, authenticated;
grant usage on schema academy_private to authenticated;

-- Scoped helpers: current PKL may see own rows; owners retain historical team records.
-- Removing membership or changing its role revokes student access without deleting the archive.
create or replace function academy_private.academy_can_learn(t uuid, s uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and s = auth.uid() and exists (
    select 1 from public.team_members m where m.team_id = t and m.user_id = s and m.role = 'pkl'
  )
$$;

create or replace function academy_private.academy_can_read(t uuid, s uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (
    exists (select 1 from public.teams tm where tm.id = t and tm.owner_id = auth.uid())
    or (s = auth.uid() and exists (
      select 1 from public.team_members m
      where m.team_id = t and m.user_id = s and m.role = 'pkl'
    ))
  )
$$;

create or replace function academy_private.academy_can_manage(t uuid, s uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from public.team_members m
    join public.teams tm on tm.id = m.team_id
    where m.team_id = t and m.user_id = s and m.role = 'pkl'
      and tm.owner_id = auth.uid()
  )
$$;

revoke all on function academy_private.academy_can_learn(uuid, uuid) from public, anon, authenticated;
revoke all on function academy_private.academy_can_read(uuid, uuid) from public, anon, authenticated;
revoke all on function academy_private.academy_can_manage(uuid, uuid) from public, anon, authenticated;
grant execute on function academy_private.academy_can_learn(uuid, uuid) to authenticated;
grant execute on function academy_private.academy_can_read(uuid, uuid) to authenticated;
grant execute on function academy_private.academy_can_manage(uuid, uuid) to authenticated;

alter table public.academy_enrollments enable row level security;
alter table public.academy_progress enable row level security;

-- Remove implicit defaults before granting only supported actions and mutable columns.
revoke all on public.academy_enrollments, public.academy_progress from public, anon, authenticated;
grant select on public.academy_enrollments, public.academy_progress to authenticated;
grant insert (team_id, student_id, edition, track) on public.academy_enrollments to authenticated;
grant update (track) on public.academy_enrollments to authenticated;
grant insert (team_id, student_id, edition, track, slot) on public.academy_progress to authenticated;
grant delete on public.academy_progress to authenticated;

drop policy if exists academy_enrollment_read on public.academy_enrollments;
create policy academy_enrollment_read on public.academy_enrollments for select to authenticated
  using (academy_private.academy_can_read(team_id, student_id));

drop policy if exists academy_enrollment_assign on public.academy_enrollments;
create policy academy_enrollment_assign on public.academy_enrollments for insert to authenticated
  with check (academy_private.academy_can_manage(team_id, student_id));

drop policy if exists academy_enrollment_change_track on public.academy_enrollments;
create policy academy_enrollment_change_track on public.academy_enrollments for update to authenticated
  using (academy_private.academy_can_manage(team_id, student_id))
  with check (academy_private.academy_can_manage(team_id, student_id));

drop policy if exists academy_progress_read on public.academy_progress;
create policy academy_progress_read on public.academy_progress for select to authenticated
  using (academy_private.academy_can_read(team_id, student_id));

drop policy if exists academy_progress_mark on public.academy_progress;
create policy academy_progress_mark on public.academy_progress for insert to authenticated
  with check (
    academy_private.academy_can_learn(team_id, student_id)
    and exists (
      select 1 from public.academy_enrollments e
      where e.team_id = academy_progress.team_id and e.student_id = academy_progress.student_id
        and e.edition = academy_progress.edition and e.track = academy_progress.track
    )
  );

drop policy if exists academy_progress_undo on public.academy_progress;
create policy academy_progress_undo on public.academy_progress for delete to authenticated
  using (
    academy_private.academy_can_learn(team_id, student_id)
    and exists (
      select 1 from public.academy_enrollments e
      where e.team_id = academy_progress.team_id and e.student_id = academy_progress.student_id
        and e.edition = academy_progress.edition and e.track = academy_progress.track
    )
  );

commit;
