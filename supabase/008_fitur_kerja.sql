-- Jobsly: checklist alat, paket harga, portal klien, fee kru, notifikasi push.
-- Jalankan setelah 007_job_per_orang.sql. Aman dijalankan ulang.

-- 1. Checklist alat per job. Terlihat oleh siapa pun yang bisa melihat job-nya.
create table if not exists public.project_gear (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists project_gear_project_idx on public.project_gear (project_id);

alter table public.project_gear enable row level security;
drop policy if exists "alat job" on public.project_gear;
create policy "alat job"
  on public.project_gear for all to authenticated
  using (public.can_see_project(project_id))
  with check (public.can_see_project(project_id));

-- 2. Paket harga milik pemilik akun (seperti invoice)
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  job_type text,
  price bigint not null default 0,
  description text,
  created_at timestamptz not null default now()
);

alter table public.packages enable row level security;
drop policy if exists "paket sendiri" on public.packages;
create policy "paket sendiri"
  on public.packages for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- 3. Fee kru per job. Hanya pemilik tim dan pembuat job yang melihat,
--    anggota bisa melihat fee miliknya sendiri.
create table if not exists public.crew_fees (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  fee bigint not null default 0 check (fee >= 0),
  paid boolean not null default false,
  primary key (project_id, user_id)
);

alter table public.crew_fees enable row level security;
drop policy if exists "lihat fee" on public.crew_fees;
create policy "lihat fee"
  on public.crew_fees for select to authenticated
  using (public.can_manage_project(project_id) or user_id = auth.uid());
drop policy if exists "atur fee" on public.crew_fees;
create policy "atur fee"
  on public.crew_fees for all to authenticated
  using (public.can_manage_project(project_id))
  with check (public.can_manage_project(project_id));

-- 4. Portal klien: link rahasia per job, bisa dibuka tanpa login.
alter table public.projects add column if not exists portal_token uuid unique;

-- Aktifkan atau matikan link. Hanya pemilik tim atau pembuat job.
create or replace function public.set_portal(pid uuid, enabled boolean)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  token uuid;
begin
  if not public.can_manage_project(pid) then
    raise exception 'Hanya pemilik tim atau pembuat job yang bisa membuat link klien.';
  end if;
  update public.projects
    set portal_token = case when enabled then coalesce(portal_token, gen_random_uuid()) else null end
    where id = pid
    returning portal_token into token;
  return token;
end;
$$;

-- Data yang boleh dilihat klien: tanpa catatan internal, tanpa no HP, tanpa uang
create or replace function public.client_portal(token uuid)
returns json
language sql
stable
security definer set search_path = ''
as $$
  select json_build_object(
    'title', p.title,
    'client', p.client,
    'job_type', p.job_type,
    'status', p.status,
    'shoot_date', p.shoot_date,
    'shoot_until', p.shoot_until,
    'shoot_time', p.shoot_time,
    'deadline', p.deadline,
    'location', p.location,
    'links', p.links,
    'team', t.name
  )
  from public.projects p
  join public.teams t on t.id = p.team_id
  where token is not null and p.portal_token = token;
$$;

revoke all on function public.client_portal(uuid) from public;
grant execute on function public.client_portal(uuid) to anon, authenticated;
revoke all on function public.set_portal(uuid, boolean) from public;
grant execute on function public.set_portal(uuid, boolean) to authenticated;

-- 5. Notifikasi push di web: satu baris per HP/browser yang mengizinkan notifikasi
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;
drop policy if exists "langganan sendiri" on public.push_subscriptions;
create policy "langganan sendiri"
  on public.push_subscriptions for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Daftar notifikasi hari ini untuk setiap orang yang mengaktifkan notifikasi.
-- Dipanggil fungsi "notifikasi" (Edge Function) setiap pagi. Hanya bisa dipanggil server.
create or replace function public.due_reminders()
returns table (user_id uuid, title text, body text, url text)
language sql
stable
security definer set search_path = ''
as $$
  with users as (select distinct s.user_id from public.push_subscriptions s),
  today as (select (now() at time zone 'Asia/Jakarta')::date as d),
  visible as (
    -- Job yang bisa dilihat setiap orang (aturan sama dengan 007_job_per_orang.sql)
    select u.user_id, p.*
    from users u
    join public.team_members m on m.user_id = u.user_id
    join public.projects p on p.team_id = m.team_id
    join public.teams t on t.id = p.team_id
    where p.status <> 'lunas'
      and (
        t.owner_id = u.user_id
        or p.created_by = u.user_id
        or exists (select 1 from public.project_crew c where c.project_id = p.id and c.user_id = u.user_id)
        or exists (select 1 from public.tasks k where k.project_id = p.id and k.assignee = u.user_id)
      )
  )
  select v.user_id, 'Shooting besok', v.title, '/proyek/' || v.id
    from visible v, today where v.shoot_date = today.d + 1
  union all
  select v.user_id, 'Deadline besok', v.title, '/proyek/' || v.id
    from visible v, today where v.deadline = today.d + 1 and v.status <> 'selesai'
  union all
  select k.assignee, 'Tugas hari ini', k.title, '/proyek/' || k.project_id
    from public.tasks k join users u on u.user_id = k.assignee, today
    where not k.done and k.due_date = today.d
  union all
  select i.owner_id, 'Invoice jatuh tempo hari ini', i.number || ' · ' || i.client, '/invoice/form?id=' || i.id
    from public.invoices i join users u on u.user_id = i.owner_id, today
    where i.status <> 'lunas' and i.due_date = today.d
  union all
  select d.owner_id, case when d.direction = 'hutang' then 'Bayar hutang hari ini' else 'Tagih piutang hari ini' end,
         d.person, '/hutang'
    from public.debts d join users u on u.user_id = d.owner_id, today
    where not d.paid and d.due_date = today.d;
$$;

revoke all on function public.due_reminders() from public, anon, authenticated;
grant execute on function public.due_reminders() to service_role;
