-- Jobsly: bukti absen untuk Portal PKL.
-- - Selfie saat absen masuk disimpan di folder privat 'absen' (bukan publik).
-- - Titik GPS dan jarak ke studio ikut dicatat.
-- - Yang bisa melihat foto: anak PKL itu sendiri dan pemilik timnya.
-- Jalankan setelah 010. Aman dijalankan ulang.

alter table public.attendance add column if not exists photo_path text;
alter table public.attendance add column if not exists lat double precision;
alter table public.attendance add column if not exists lng double precision;
alter table public.attendance add column if not exists distance_m integer;

-- Folder foto absen (privat)
insert into storage.buckets (id, name, public)
values ('absen', 'absen', false)
on conflict (id) do update set public = false;

-- Unggah hanya ke folder milik sendiri (nama folder = id akun)
drop policy if exists "unggah selfie absen sendiri" on storage.objects;
create policy "unggah selfie absen sendiri"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'absen' and (storage.foldername(name))[1] = auth.uid()::text);

-- Lihat: foto sendiri, atau foto anggota tim yang kamu miliki
drop policy if exists "lihat selfie absen" on storage.objects;
create policy "lihat selfie absen"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'absen'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.team_members m
        join public.teams t on t.id = m.team_id
        where m.user_id::text = (storage.foldername(name))[1] and t.owner_id = auth.uid()
      )
    )
  );
