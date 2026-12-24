-- Additive migration: owner-managed public booking. No existing records rewritten.
BEGIN;
create table public.booking_settings (
  team_id uuid primary key references public.teams(id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  enabled boolean not null default false,
  display_name text not null check (char_length(display_name) between 1 and 100),
  package_ids uuid[] not null default '{}',
  dp_percent integer not null default 30 check (dp_percent between 0 and 100),
  blocked_dates date[] not null default '{}',
  terms text not null default '' check (char_length(terms) <= 2000),
  question text not null default '' check (char_length(question) <= 200),
  updated_at timestamptz not null default now()
);
create table public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  receipt uuid not null unique default gen_random_uuid(),
  submission_id uuid not null,
  client_name text not null, phone text not null, email text not null default '',
  job_type text not null, kind text not null check (kind in ('video','foto','editing','lainnya')),
  package_id uuid references public.packages(id) on delete set null,
  package_name text, package_price bigint, dp_amount bigint not null default 0,
  shoot_date date not null, shoot_until date not null,
  shoot_time time not null, shoot_end time not null,
  location text not null, notes text not null default '', answer text not null default '', reference_url text not null default '',
  terms_snapshot text not null default '', question_snapshot text not null default '',
  status text not null default 'pending' check (status in ('pending','awaiting_dp','confirmed','rejected','cancelled')),
  project_id uuid references public.projects(id) on delete set null,
  invoice_id uuid references public.invoices(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(team_id,submission_id), check (shoot_until >= shoot_date), check (dp_amount >= 0)
);
create index booking_requests_team_status on public.booking_requests(team_id,status,created_at desc);
create index booking_requests_team_phone on public.booking_requests(team_id,phone,created_at desc);
alter table public.booking_settings enable row level security;
alter table public.booking_requests enable row level security;
revoke all on public.booking_settings,public.booking_requests from public,anon,authenticated;
grant select on public.booking_settings,public.booking_requests to authenticated;
create policy booking_settings_owner on public.booking_settings for select to authenticated using (public.is_team_owner(team_id));
create policy booking_requests_owner on public.booking_requests for select to authenticated using (public.is_team_owner(team_id));

create function public.save_booking_settings(p_team uuid,p_enabled boolean,p_name text,p_packages uuid[],p_dp integer,p_blocked date[],p_terms text,p_question text)
returns public.booking_settings language plpgsql security definer set search_path='' as $$
declare result public.booking_settings;
begin
  if auth.uid() is null or not public.is_team_owner(p_team) then raise exception 'Akses ditolak' using errcode='42501'; end if;
  if p_enabled is null or p_name is null or char_length(btrim(p_name)) not between 1 and 100 or p_dp is null or p_dp not between 0 and 100
     or p_packages is null or cardinality(p_packages)>50 or p_blocked is null or cardinality(p_blocked)>366
     or p_terms is null or char_length(p_terms)>2000 or p_question is null or char_length(p_question)>200 then raise exception 'Pengaturan booking tidak valid'; end if;
  if exists (select 1 from unnest(p_packages) x where x is null or not exists (select 1 from public.packages k where k.id=x and k.owner_id=auth.uid() and k.price between 0 and 1000000000000))
    or exists (select 1 from unnest(p_blocked) d where d is null) then raise exception 'Paket atau tanggal tidak valid'; end if;
  insert into public.booking_settings(team_id,enabled,display_name,package_ids,dp_percent,blocked_dates,terms,question)
    values(p_team,p_enabled,btrim(p_name),p_packages,p_dp,p_blocked,p_terms,p_question)
    on conflict(team_id) do update set enabled=excluded.enabled,display_name=excluded.display_name,package_ids=excluded.package_ids,dp_percent=excluded.dp_percent,
      blocked_dates=excluded.blocked_dates,terms=excluded.terms,question=excluded.question,updated_at=now() returning * into result;
  return result;
end $$;

-- Only explicitly published fields and own selected packages are visible publicly.
create function public.booking_context(p_token uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('display_name',s.display_name,'dp_percent',s.dp_percent,'terms',s.terms,'question',s.question,'version',s.updated_at::text,
    'packages',coalesce((select jsonb_agg(jsonb_build_object('id',k.id,'name',k.name,'job_type',k.job_type,'price',k.price,'description',k.description) order by k.job_type,k.price)
      from public.packages k where k.id=any(s.package_ids) and k.owner_id=t.owner_id and k.price between 0 and 1000000000000),'[]'::jsonb))
  from public.booking_settings s join public.teams t on t.id=s.team_id where s.token=p_token and s.enabled;
$$;

-- Match STUDIO 8's existing multi-day and overnight schedule handling. Only a boolean leaves the server.
create function public.booking_slot_free(p_team uuid,p_day date,p_last date,p_start time,p_end time)
returns boolean language sql stable security definer set search_path='' as $$
  select p_day is not null and p_last is not null and p_start is not null and p_end is not null
    and p_day >= (now() at time zone 'Asia/Jakarta')::date and p_day <= (now() at time zone 'Asia/Jakarta')::date+366
    and p_last between p_day and p_day+13 and (p_last>p_day or p_end>p_start)
    and (p_day+p_start) > (now() at time zone 'Asia/Jakarta')
    and not exists(select 1 from public.booking_settings s, unnest(s.blocked_dates) d where s.team_id=p_team and d between p_day and p_last)
    and not exists(select 1 from public.projects p where p.team_id=p_team and p.shoot_date is not null
      and (p.shoot_date+coalesce(p.shoot_time,'00:00'::time)) < p_last+p_end
      and (case when p.shoot_time is null then (greatest(p.shoot_date,coalesce(p.shoot_until,p.shoot_date))+1)::timestamp
         when p.shoot_end is null then greatest(p.shoot_date,coalesce(p.shoot_until,p.shoot_date))+p.shoot_time+interval '2 hours'
         when coalesce(p.shoot_until,p.shoot_date)<=p.shoot_date and p.shoot_end<=p.shoot_time then p.shoot_date+p.shoot_end+interval '1 day'
         else greatest(p.shoot_date,coalesce(p.shoot_until,p.shoot_date))+p.shoot_end end) > p_day+p_start);
$$;
create function public.booking_check(p_token uuid,p_day date,p_last date,p_start time,p_end time)
returns boolean language sql stable security definer set search_path='' as $$
  select coalesce((select public.booking_slot_free(s.team_id,p_day,p_last,p_start,p_end) from public.booking_settings s where s.token=p_token and s.enabled),false);
$$;

create function public.booking_submit(p_token uuid,p_submission uuid,p_details jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.booking_settings; b public.booking_requests; k public.packages; owner uuid;
  nm text; ph text; em text; jt text; kd text; loc text; nt text; ans text; ref text; d date; lastd date; st time; en time; pkg uuid;
begin
  if p_submission is null or p_details is null or jsonb_typeof(p_details)<>'object' or octet_length(p_details::text)>18000 then raise exception 'Isian booking tidak valid'; end if;
  select * into s from public.booking_settings where token=p_token and enabled for update;
  if not found then raise exception 'Form booking tidak tersedia'; end if;
  -- Idempotent retry: same random submission id returns the original private receipt.
  select * into b from public.booking_requests where team_id=s.team_id and submission_id=p_submission;
  if found then return jsonb_build_object('receipt',b.receipt,'status',b.status); end if;
  if p_details->>'version' is distinct from s.updated_at::text then raise exception 'Form telah diperbarui. Muat ulang sebelum mengirim.'; end if;
  if coalesce(p_details->>'website','')<>'' or p_details->>'consent' is distinct from 'true' then raise exception 'Persetujuan diperlukan'; end if;
  nm:=btrim(coalesce(p_details->>'name','')); ph:=regexp_replace(coalesce(p_details->>'phone',''),'[^0-9]','','g');
  if ph like '0%' then ph:='62'||substr(ph,2); end if;
  em:=btrim(coalesce(p_details->>'email','')); jt:=btrim(coalesce(p_details->>'job_type','')); kd:=coalesce(p_details->>'kind','');
  loc:=btrim(coalesce(p_details->>'location','')); nt:=btrim(coalesce(p_details->>'notes','')); ans:=btrim(coalesce(p_details->>'answer','')); ref:=btrim(coalesce(p_details->>'reference_url',''));
  if char_length(nm) not between 2 and 100 or char_length(ph) not between 9 and 15 or ph !~ '^[1-9][0-9]+$'
     or char_length(em)>160 or (em<>'' and em !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
     or char_length(jt) not between 1 and 80 or kd not in ('video','foto','editing','lainnya') or char_length(loc) not between 2 and 250
     or char_length(nt)>1500 or char_length(ans)>500 or (s.question<>'' and ans='') or char_length(ref)>500
     or (ref<>'' and ref !~ '^https://[^[:space:]]+$') then raise exception 'Periksa nama, kontak, layanan, lokasi dan catatan'; end if;
  d:=(p_details->>'shoot_date')::date; lastd:=(p_details->>'shoot_until')::date;
  st:=(p_details->>'shoot_time')::time; en:=(p_details->>'shoot_end')::time; pkg:=nullif(p_details->>'package_id','')::uuid;
  if not coalesce(public.booking_slot_free(s.team_id,d,lastd,st,en),false) then raise exception 'Jadwal tidak tersedia. Pilih waktu lain.'; end if;
  if (select count(*) from public.booking_requests where team_id=s.team_id and created_at>now()-interval '1 hour')>=60
      or (select count(*) from public.booking_requests where team_id=s.team_id and phone=ph and created_at>now()-interval '24 hours')>=3 then
    raise exception 'Batas permintaan tercapai. Coba lagi nanti atau hubungi studio.'; end if;
  select owner_id into owner from public.teams where id=s.team_id;
  if pkg is not null then
    select * into k from public.packages where id=pkg and owner_id=owner and id=any(s.package_ids) and price between 0 and 1000000000000;
    if not found then raise exception 'Paket tidak tersedia. Muat ulang form.'; end if;
    if p_details->>'package_price' is distinct from k.price::text or p_details->>'package_name' is distinct from k.name then raise exception 'Paket telah diperbarui. Muat ulang form.'; end if;
    if nullif(btrim(k.job_type),'') is not null and lower(btrim(k.job_type))<>lower(jt) then raise exception 'Layanan tidak sesuai paket'; end if;
  end if;
  insert into public.booking_requests(team_id,submission_id,client_name,phone,email,job_type,kind,package_id,package_name,package_price,dp_amount,
    shoot_date,shoot_until,shoot_time,shoot_end,location,notes,answer,reference_url,terms_snapshot,question_snapshot)
    values(s.team_id,p_submission,nm,ph,em,jt,kd,pkg,k.name,k.price,coalesce(ceil(k.price*s.dp_percent/100.0)::bigint,0),d,lastd,st,en,loc,nt,ans,ref,s.terms,s.question) returning * into b;
  return jsonb_build_object('receipt',b.receipt,'status',b.status);
end $$;

-- Only an opaque receipt grants access to status; never returns the contact or internal job data.
create function public.booking_status(p_token uuid,p_receipt uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('status',b.status,'dp_amount',b.dp_amount,'portal_token',case when b.status='confirmed' then p.portal_token else null end)
  from public.booking_requests b join public.booking_settings s on s.team_id=b.team_id left join public.projects p on p.id=b.project_id and p.team_id=b.team_id
  where s.token=p_token and b.receipt=p_receipt;
$$;

-- Owner-only atomic approval. A pending request never creates a project, invoice or payment.
-- The settings-row lock serializes approvals and prevents duplicate conversion.
create function public.review_booking(p_id uuid,p_action text) returns public.booking_requests language plpgsql security definer set search_path='' as $$
declare b public.booking_requests; s public.booking_settings; pid uuid; iid uuid; inv public.invoices; uid uuid:=auth.uid();
begin
  select * into b from public.booking_requests where id=p_id;
  if not found or uid is null or not public.is_team_owner(b.team_id) then raise exception 'Akses ditolak' using errcode='42501'; end if;
  select * into s from public.booking_settings where team_id=b.team_id for update;
  select * into b from public.booking_requests where id=p_id for update;
  if p_action='approve' then
    if b.status in ('awaiting_dp','confirmed') then return b; end if;
    if b.status<>'pending' then raise exception 'Booking sudah diproses'; end if;
    if not coalesce(public.booking_slot_free(b.team_id,b.shoot_date,b.shoot_until,b.shoot_time,b.shoot_end),false) then raise exception 'Jadwal bentrok atau telah lewat. Hubungi klien sebelum menolak booking.'; end if;
    insert into public.projects(team_id,created_by,title,client,client_phone,kind,job_type,status,shoot_date,shoot_until,shoot_time,shoot_end,location,notes)
      values(b.team_id,uid,b.job_type||' · '||b.client_name,b.client_name,b.phone,b.kind,b.job_type,'brief',b.shoot_date,
        case when b.shoot_until>b.shoot_date then b.shoot_until else null end,b.shoot_time,b.shoot_end,b.location,
        concat_ws(E'\n',nullif(b.notes,''),case when b.email<>'' then 'Email: '||b.email end,case when b.question_snapshot<>'' then b.question_snapshot||': '||b.answer end,case when b.reference_url<>'' then 'Referensi: '||b.reference_url end)) returning id into pid;
    if b.package_price is not null then
      insert into public.invoices(owner_id,number,client,project_id,items,discount,paid_amount,issue_date,notes,terms,status)
        values(uid,'INV-BK-'||replace(b.id::text,'-',''),b.client_name,pid,jsonb_build_array(jsonb_build_object('desc',b.package_name,'qty',1,'price',b.package_price)),0,0,(now() at time zone 'Asia/Jakarta')::date,
          'Booking · target DP Rp '||b.dp_amount,b.terms_snapshot,'draft') returning id into iid;
    end if;
    update public.booking_requests set project_id=pid,invoice_id=iid,status=case when b.dp_amount>0 then 'awaiting_dp' else 'confirmed' end,updated_at=now() where id=b.id returning * into b;
    if b.status='confirmed' then update public.projects set portal_token=gen_random_uuid() where id=pid; end if;
  elsif p_action='confirm_dp' then
    if b.status='confirmed' then return b; end if;
    if b.status<>'awaiting_dp' or b.project_id is null or b.invoice_id is null then raise exception 'Booking belum memiliki invoice aktif'; end if;
    select * into inv from public.invoices where id=b.invoice_id and owner_id=uid and project_id=b.project_id for update;
    if not found or (inv.status<>'lunas' and inv.paid_amount<b.dp_amount) then raise exception 'Catat DP pada invoice terlebih dahulu'; end if;
    update public.projects set portal_token=coalesce(portal_token,gen_random_uuid()) where id=b.project_id and team_id=b.team_id;
    if not found then raise exception 'Job tidak ditemukan'; end if;
    update public.booking_requests set status='confirmed',updated_at=now() where id=b.id returning * into b;
  elsif p_action='reject' then
    if b.status='rejected' then return b; end if;
    if b.status<>'pending' then raise exception 'Hanya booking baru yang dapat ditolak'; end if;
    update public.booking_requests set status='rejected',updated_at=now() where id=b.id returning * into b;
  elsif p_action='cancel' then
    if b.status='cancelled' then return b; end if;
    if b.status not in ('awaiting_dp','confirmed') then raise exception 'Booking tidak dapat dibatalkan'; end if;
    -- Never delete jobs, invoices, or financial records implicitly. Revoke portal; owner handles reconciliation.
    update public.projects set portal_token=null where id=b.project_id and team_id=b.team_id;
    update public.booking_requests set status='cancelled',updated_at=now() where id=b.id returning * into b;
  else raise exception 'Tindakan tidak valid'; end if;
  return b;
end $$;

revoke all on function public.save_booking_settings(uuid,boolean,text,uuid[],integer,date[],text,text), public.review_booking(uuid,text) from public,anon,authenticated;
grant execute on function public.save_booking_settings(uuid,boolean,text,uuid[],integer,date[],text,text), public.review_booking(uuid,text) to authenticated;
revoke all on function public.booking_slot_free(uuid,date,date,time,time) from public,anon,authenticated;
revoke all on function public.booking_context(uuid),public.booking_check(uuid,date,date,time,time),public.booking_submit(uuid,uuid,jsonb),public.booking_status(uuid,uuid) from public,anon,authenticated;
grant execute on function public.booking_context(uuid),public.booking_check(uuid,date,date,time,time),public.booking_submit(uuid,uuid,jsonb),public.booking_status(uuid,uuid) to anon,authenticated;

-- Keep current daily reminders untouched and append a generic pending-booking reminder.
alter function public.due_reminders() rename to due_reminders_pre_booking;
create function public.due_reminders() returns table(user_id uuid,title text,body text,url text)
language sql stable security definer set search_path='' as $$
  select * from public.due_reminders_pre_booking()
  union all
  select distinct t.owner_id,'Booking perlu ditinjau'::text,'Buka STUDIO 8 untuk melihat permintaan.'::text,'/booking-admin'::text
  from public.booking_requests b join public.teams t on t.id=b.team_id where b.status='pending'
    and exists(select 1 from public.push_subscriptions sub where sub.user_id=t.owner_id);
$$;
revoke all on function public.due_reminders(),public.due_reminders_pre_booking() from public,anon,authenticated;
grant execute on function public.due_reminders() to service_role;
COMMIT;
