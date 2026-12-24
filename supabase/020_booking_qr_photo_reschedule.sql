-- Additive: keep booking, job and invoice identities; private reference photos.
BEGIN;
alter table public.booking_requests
  add column reschedule_day date,
  add column reschedule_until date,
  add column reschedule_start time,
  add column reschedule_end time,
  add column reschedule_requested_at timestamptz,
  add column reschedule_result text check (reschedule_result in ('pending','approved','rejected')),
  add constraint booking_reschedule_complete check (
    (reschedule_day is null and reschedule_until is null and reschedule_start is null and reschedule_end is null)
    or (reschedule_day is not null and reschedule_until is not null and reschedule_start is not null and reschedule_end is not null));
create index booking_reschedule_queue on public.booking_requests(team_id,reschedule_requested_at desc)
  where reschedule_result='pending' and status in ('pending','awaiting_dp','confirmed');

create function public.booking_slot_free_excluding(p_team uuid,p_day date,p_last date,p_start time,p_end time,p_exclude uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select p_day is not null and p_last is not null and p_start is not null and p_end is not null
    and p_day >= (now() at time zone 'Asia/Jakarta')::date and p_day <= (now() at time zone 'Asia/Jakarta')::date+366
    and p_last between p_day and p_day+13 and (p_last>p_day or p_end>p_start)
    and (p_day+p_start) > (now() at time zone 'Asia/Jakarta')
    and not exists(select 1 from public.booking_settings s, unnest(s.blocked_dates) d where s.team_id=p_team and d between p_day and p_last)
    and not exists(select 1 from public.projects p where p.team_id=p_team and p.id is distinct from p_exclude and p.shoot_date is not null
      and (p.shoot_date+coalesce(p.shoot_time,'00:00'::time)) < p_last+p_end
      and (case when p.shoot_time is null then (greatest(p.shoot_date,coalesce(p.shoot_until,p.shoot_date))+1)::timestamp
         when p.shoot_end is null then greatest(p.shoot_date,coalesce(p.shoot_until,p.shoot_date))+p.shoot_time+interval '2 hours'
         when coalesce(p.shoot_until,p.shoot_date)<=p.shoot_date and p.shoot_end<=p.shoot_time then p.shoot_date+p.shoot_end+interval '1 day'
         else greatest(p.shoot_date,coalesce(p.shoot_until,p.shoot_date))+p.shoot_end end) > p_day+p_start);
$$;
create or replace function public.booking_slot_free(p_team uuid,p_day date,p_last date,p_start time,p_end time)
returns boolean language sql stable security definer set search_path='' as $$
  select public.booking_slot_free_excluding(p_team,p_day,p_last,p_start,p_end,null);
$$;

-- A secret receipt may request one change at a time; original schedule stays reserved.
create function public.request_booking_reschedule(p_token uuid,p_receipt uuid,p_day date,p_last date,p_start time,p_end time)
returns void language plpgsql security definer set search_path='' as $$
declare s public.booking_settings; b public.booking_requests;
begin
  select * into s from public.booking_settings where token=p_token for update;
  if not found then raise exception 'Booking tidak tersedia'; end if;
  select * into b from public.booking_requests where team_id=s.team_id and receipt=p_receipt for update;
  if not found or b.status not in ('pending','awaiting_dp','confirmed') then raise exception 'Booking tidak tersedia'; end if;
  if b.reschedule_result='pending' then
    if (b.reschedule_day,b.reschedule_until,b.reschedule_start,b.reschedule_end)=(p_day,p_last,p_start,p_end) then return; end if;
    raise exception 'Permintaan reschedule sebelumnya masih menunggu';
  end if;
  if b.reschedule_requested_at>now()-interval '10 minutes' then raise exception 'Tunggu 10 menit sebelum mengajukan lagi'; end if;
  if (b.shoot_date,b.shoot_until,b.shoot_time,b.shoot_end)=(p_day,p_last,p_start,p_end) then raise exception 'Pilih jadwal yang berbeda'; end if;
  if not coalesce(public.booking_slot_free_excluding(b.team_id,p_day,p_last,p_start,p_end,b.project_id),false) then raise exception 'Jadwal tidak tersedia. Pilih waktu lain.'; end if;
  update public.booking_requests set reschedule_day=p_day,reschedule_until=p_last,reschedule_start=p_start,reschedule_end=p_end,
    reschedule_requested_at=now(),reschedule_result='pending',updated_at=now() where id=b.id;
end $$;

create function public.review_booking_reschedule(p_id uuid,p_action text,p_expected timestamptz)
returns public.booking_requests language plpgsql security definer set search_path='' as $$
declare b public.booking_requests; p public.projects; s public.booking_settings;
begin
  select * into b from public.booking_requests where id=p_id;
  if not found or auth.uid() is null or not public.is_team_owner(b.team_id) then raise exception 'Akses ditolak' using errcode='42501'; end if;
  select * into s from public.booking_settings where team_id=b.team_id for update;
  select * into b from public.booking_requests where id=p_id for update;
  if not found or b.status not in ('pending','awaiting_dp','confirmed') then raise exception 'Booking tidak aktif'; end if;
  if p_expected is null or b.reschedule_requested_at is distinct from p_expected then raise exception 'Permintaan telah diperbarui. Muat ulang antrean.'; end if;
  if p_action not in ('approve','reject') or p_action is null then raise exception 'Tindakan tidak valid'; end if;
  if (p_action='approve' and b.reschedule_result='approved') or (p_action='reject' and b.reschedule_result='rejected') then return b; end if;
  if b.reschedule_result is distinct from 'pending' then raise exception 'Tidak ada permintaan reschedule'; end if;
  if p_action='approve' then
    if b.status in ('awaiting_dp','confirmed') then
      select * into p from public.projects where id=b.project_id and team_id=b.team_id for update;
      if not found then raise exception 'Job tidak ditemukan'; end if;
      -- Do not overwrite manual edits made outside booking.
      if (p.shoot_date,coalesce(p.shoot_until,p.shoot_date),p.shoot_time,p.shoot_end) is distinct from (b.shoot_date,b.shoot_until,b.shoot_time,b.shoot_end)
        then raise exception 'Jadwal job telah diubah secara manual. Tinjau job sebelum reschedule.'; end if;
    elsif b.project_id is not null then raise exception 'Job booking tidak valid'; end if;
    if not coalesce(public.booking_slot_free_excluding(b.team_id,b.reschedule_day,b.reschedule_until,b.reschedule_start,b.reschedule_end,b.project_id),false)
      then raise exception 'Jadwal bentrok atau telah lewat. Tolak permintaan dan hubungi klien.'; end if;
    if b.project_id is not null then
      update public.projects set shoot_date=b.reschedule_day,shoot_until=case when b.reschedule_until>b.reschedule_day then b.reschedule_until else null end,
        shoot_time=b.reschedule_start,shoot_end=b.reschedule_end where id=b.project_id and team_id=b.team_id;
      if not found then raise exception 'Job tidak ditemukan'; end if;
    end if;
    update public.booking_requests set shoot_date=b.reschedule_day,shoot_until=b.reschedule_until,shoot_time=b.reschedule_start,shoot_end=b.reschedule_end,
      reschedule_result='approved',updated_at=now() where id=b.id returning * into b;
  else
    update public.booking_requests set reschedule_result='rejected',updated_at=now() where id=b.id returning * into b;
  end if;
  return b;
end $$;

-- New bucket only. No public URL; strict size and image MIME allowlist.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('booking-references','booking-references',false,4194304,array['image/jpeg','image/png','image/webp']);
create function public.booking_reference_upload_allowed(p_name text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.booking_requests b where b.receipt=case when p_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/reference$' then split_part(p_name,'/',1)::uuid end
    and b.status='pending' and b.created_at>now()-interval '7 days');
$$;
create function public.booking_reference_owner(p_name text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.booking_requests b where b.receipt=case when p_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/reference$' then split_part(p_name,'/',1)::uuid end
    and auth.uid() is not null and public.is_team_owner(b.team_id));
$$;
-- Restrictive policies protect this bucket even if an older permissive policy is broad.
create policy booking_ref_insert on storage.objects for insert to anon,authenticated
  with check(bucket_id='booking-references' and public.booking_reference_upload_allowed(name));
create policy booking_ref_insert_guard on storage.objects as restrictive for insert to anon,authenticated
  with check(bucket_id<>'booking-references' or public.booking_reference_upload_allowed(name));
create policy booking_ref_select on storage.objects for select to authenticated
  using(bucket_id='booking-references' and public.booking_reference_owner(name));
create policy booking_ref_select_guard on storage.objects as restrictive for select to anon,authenticated
  using(bucket_id<>'booking-references' or public.booking_reference_owner(name));
create policy booking_ref_update_guard on storage.objects as restrictive for update to anon,authenticated
  using(bucket_id<>'booking-references') with check(bucket_id<>'booking-references');
create policy booking_ref_delete_guard on storage.objects as restrictive for delete to anon,authenticated
  using(bucket_id<>'booking-references');

create or replace function public.booking_status(p_token uuid,p_receipt uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('status',b.status,'dp_amount',b.dp_amount,'portal_token',case when b.status='confirmed' then p.portal_token else null end,
    'shoot_date',b.shoot_date,'shoot_until',b.shoot_until,'shoot_time',b.shoot_time,'shoot_end',b.shoot_end,
    'reschedule_day',b.reschedule_day,'reschedule_until',b.reschedule_until,'reschedule_start',b.reschedule_start,'reschedule_end',b.reschedule_end,
    'reschedule_requested_at',b.reschedule_requested_at,
    'reschedule_result',case when b.status in ('pending','awaiting_dp','confirmed') then b.reschedule_result else null end,
    'reference_uploaded',exists(select 1 from storage.objects o where o.bucket_id='booking-references' and o.name=b.receipt::text||'/reference'),
    'reference_allowed',b.status='pending' and b.created_at>now()-interval '7 days')
  from public.booking_requests b join public.booking_settings s on s.team_id=b.team_id left join public.projects p on p.id=b.project_id and p.team_id=b.team_id
  where s.token=p_token and b.receipt=p_receipt;
$$;

revoke all on function public.booking_slot_free_excluding(uuid,date,date,time,time,uuid),public.request_booking_reschedule(uuid,uuid,date,date,time,time),
  public.review_booking_reschedule(uuid,text,timestamptz),public.booking_reference_upload_allowed(text),public.booking_reference_owner(text) from public,anon,authenticated;
grant execute on function public.request_booking_reschedule(uuid,uuid,date,date,time,time),public.booking_reference_upload_allowed(text),public.booking_reference_owner(text) to anon,authenticated;
grant execute on function public.review_booking_reschedule(uuid,text,timestamptz) to authenticated;
-- Existing booking reminder now also covers active reschedule requests, not client PII.
create or replace function public.due_reminders() returns table(user_id uuid,title text,body text,url text)
language sql stable security definer set search_path='' as $$
  select * from public.due_reminders_pre_booking()
  union all
  select distinct t.owner_id,'Booking perlu ditinjau'::text,'Buka STUDIO 8 untuk melihat permintaan.'::text,'/booking-admin'::text
  from public.booking_requests b join public.teams t on t.id=b.team_id
  where (b.status='pending' or (b.status in ('awaiting_dp','confirmed') and b.reschedule_result='pending'))
    and exists(select 1 from public.push_subscriptions sub where sub.user_id=t.owner_id);
$$;
COMMIT;
