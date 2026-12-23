-- Jobsly: pengaman absensi di server untuk Portal PKL (absensi-pkl.tsx).
-- - Absen masuk hanya diterima jam 09.00 – 10.30 WIB (jam server, bukan jam HP).
-- - Di luar jam itu hanya bisa kirim izin atau sakit.
-- - Jam masuk dan pulang diisi server dan tidak bisa diubah lagi dari HP.
-- Jalankan setelah 009 (kalau ada). Aman dijalankan ulang.

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  date date not null,
  status text not null default 'hadir',
  check_in timestamptz,
  check_out timestamptz,
  logbook text,
  created_at timestamptz not null default now()
);

-- Status yang boleh dipakai
alter table public.attendance drop constraint if exists attendance_status_check;
alter table public.attendance
  add constraint attendance_status_check check (status in ('hadir', 'terlambat', 'izin', 'sakit'));

-- Portal tidak mengirim team_id, jadi kolom itu (dari 009) boleh kosong
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'attendance' and column_name = 'team_id'
  ) then
    alter table public.attendance alter column team_id drop not null;
  end if;
end;
$$;

-- Satu catatan per orang per hari (dilewati kalau data lama sudah ada yang dobel)
do $$
begin
  if not exists (select 1 from public.attendance group by user_id, date having count(*) > 1) then
    create unique index if not exists attendance_user_date_idx on public.attendance (user_id, date);
  end if;
end;
$$;

create or replace function public.jaga_absen()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  jam time := (now() at time zone 'Asia/Jakarta')::time;
begin
  -- Perubahan dari SQL Editor / server (tanpa login) tidak dibatasi, untuk koreksi owner
  if auth.uid() is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.date := (now() at time zone 'Asia/Jakarta')::date;
    new.check_out := null;
    if new.check_in is not null then
      if jam < time '09:00' or jam > time '10:30' then
        raise exception 'Absen masuk hanya bisa jam 09.00 – 10.30 WIB. Kalau berhalangan, kirim izin atau sakit.';
      end if;
      new.check_in := now();
      new.status := 'hadir';
    elsif new.status not in ('izin', 'sakit') then
      raise exception 'Tanpa absen masuk, pilih izin atau sakit.';
    elsif coalesce(trim(new.logbook), '') = '' then
      raise exception 'Alasan izin atau sakit wajib diisi.';
    end if;
    return new;
  end if;

  -- UPDATE: yang boleh berubah hanya jam pulang (sekali) dan logbook
  new.user_id := old.user_id;
  new.date := old.date;
  new.status := old.status;
  new.check_in := old.check_in;
  if old.check_out is null and new.check_out is not null then
    if old.check_in is null then
      raise exception 'Belum absen masuk.';
    end if;
    new.check_out := now();
  else
    new.check_out := old.check_out;
  end if;
  return new;
end;
$$;

drop trigger if exists jaga_absen on public.attendance;
create trigger jaga_absen
  before insert or update on public.attendance
  for each row execute function public.jaga_absen();

-- Akses: anak PKL mengisi dan melihat absennya sendiri,
-- pemilik tim melihat absen semua anggota timnya.
alter table public.attendance enable row level security;
drop policy if exists "absen sendiri lihat" on public.attendance;
create policy "absen sendiri lihat"
  on public.attendance for select to authenticated
  using (user_id = auth.uid());
drop policy if exists "absen sendiri isi" on public.attendance;
create policy "absen sendiri isi"
  on public.attendance for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists "absen sendiri ubah" on public.attendance;
create policy "absen sendiri ubah"
  on public.attendance for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
drop policy if exists "owner lihat absen tim" on public.attendance;
create policy "owner lihat absen tim"
  on public.attendance for select to authenticated
  using (
    exists (
      select 1 from public.team_members m
      join public.teams t on t.id = m.team_id
      where m.user_id = attendance.user_id and t.owner_id = auth.uid()
    )
  );
