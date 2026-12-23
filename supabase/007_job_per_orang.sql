-- Job per orang: anggota tim hanya melihat job yang melibatkan dirinya.
-- Pemilik tim tetap melihat semua job. Anggota melihat job yang:
--   - dia buat sendiri, atau
--   - dia masuk sebagai kru job, atau
--   - ada tugas di job itu yang ditugaskan ke dia.
-- Aman dijalankan ulang.

create table if not exists public.project_crew (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create index if not exists project_crew_user_idx on public.project_crew (user_id);
create index if not exists tasks_assignee_idx on public.tasks (assignee);

-- Boleh melihat job ini? (security definer supaya tidak memicu aturan akses berulang)
create or replace function public.can_see_project(pid uuid)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.projects p
    where p.id = pid
      and (
        public.is_team_owner(p.team_id)
        or (
          public.is_team_member(p.team_id)
          and (
            p.created_by = auth.uid()
            or exists (select 1 from public.project_crew c where c.project_id = p.id and c.user_id = auth.uid())
            or exists (select 1 from public.tasks t where t.project_id = p.id and t.assignee = auth.uid())
          )
        )
      )
  );
$$;

-- Boleh mengatur kru dan menghapus job: pemilik tim atau pembuat job
create or replace function public.can_manage_project(pid uuid)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.projects p
    where p.id = pid and (public.is_team_owner(p.team_id) or p.created_by = auth.uid())
  );
$$;

-- Proyek: aturan lama "semua anggota lihat semua" diganti
drop policy if exists "proyek tim" on public.projects;
drop policy if exists "lihat job sendiri" on public.projects;
-- Syarat pembuat dan pemilik ditulis langsung supaya job yang baru dibuat langsung terlihat
create policy "lihat job sendiri"
  on public.projects for select to authenticated
  using (created_by = auth.uid() or public.is_team_owner(team_id) or public.can_see_project(id));
drop policy if exists "buat job di tim" on public.projects;
create policy "buat job di tim"
  on public.projects for insert to authenticated
  with check (public.is_team_member(team_id) and created_by = auth.uid());
drop policy if exists "ubah job sendiri" on public.projects;
create policy "ubah job sendiri"
  on public.projects for update to authenticated
  using (created_by = auth.uid() or public.is_team_owner(team_id) or public.can_see_project(id))
  with check (public.is_team_member(team_id));
drop policy if exists "hapus job sendiri" on public.projects;
create policy "hapus job sendiri"
  on public.projects for delete to authenticated
  using (created_by = auth.uid() or public.is_team_owner(team_id));

-- Tugas mengikuti job-nya
drop policy if exists "tugas tim" on public.tasks;
drop policy if exists "tugas job sendiri" on public.tasks;
create policy "tugas job sendiri"
  on public.tasks for all to authenticated
  using (public.can_see_project(project_id))
  with check (public.can_see_project(project_id));

-- Kru job
alter table public.project_crew enable row level security;
drop policy if exists "lihat kru" on public.project_crew;
create policy "lihat kru"
  on public.project_crew for select to authenticated
  using (public.can_see_project(project_id));
drop policy if exists "atur kru" on public.project_crew;
create policy "atur kru"
  on public.project_crew for insert to authenticated
  with check (
    public.can_manage_project(project_id)
    and exists (
      select 1 from public.projects p
      join public.team_members m on m.team_id = p.team_id
      where p.id = project_id and m.user_id = project_crew.user_id
    )
  );
drop policy if exists "hapus kru" on public.project_crew;
create policy "hapus kru"
  on public.project_crew for delete to authenticated
  using (public.can_manage_project(project_id));
