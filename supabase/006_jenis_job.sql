-- Jenis job (Wedding, Wisuda, Travel, dll, bisa ditulis sendiri) dan shooting beberapa hari.
-- Aman dijalankan ulang.
alter table public.projects
  add column if not exists job_type text,
  add column if not exists shoot_until date;

-- Tanggal selesai shooting tidak boleh sebelum tanggal mulai
alter table public.projects drop constraint if exists projects_shoot_until_check;
alter table public.projects
  add constraint projects_shoot_until_check check (shoot_until is null or shoot_date is null or shoot_until >= shoot_date);
