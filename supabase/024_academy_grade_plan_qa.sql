-- QA proposal only. Requires 021 + 022; independent of 023 Kanae.
-- Existing enrollments with historical attempts are deliberately NOT backfilled.
-- Do not apply to hosted staging/production until existing cohort & policy are reviewed.
begin;
create schema if not exists academy_private;
revoke all on schema academy_private from public,anon,authenticated;
alter table public.academy_lms_enrollments add column grade_plan jsonb
 check (grade_plan is null or (jsonb_typeof(grade_plan)='object' and grade_plan->>'version'='1'));

create function academy_private.build_grade_plan(p_team uuid,p_program uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.academy_lms_programs; modules jsonb; total integer; is_dkv boolean;
begin
 -- Same program lock as save_module serializes against course edits.
 select * into p from public.academy_lms_programs where id=p_program and team_id=p_team for update;
 if not found then raise exception 'Program tidak tersedia'; end if;
 is_dkv:=p.template_key is not distinct from 'dkv';
 select count(*),jsonb_agg(jsonb_build_object('id',m.id,'position',m.position,'version',m.version) order by m.position)
 into total,modules from public.academy_lms_modules m where m.team_id=p_team and m.program_id=p_program and m.published
 and (not is_dkv or m.position between 1 and 18);
 if total=0 or (is_dkv and total<>18) then raise exception 'Publikasikan modul wajib lengkap sebelum mendaftarkan siswa'; end if;
 return jsonb_build_object('version',1,'policy',case when is_dkv then 'dkv-50-30-10-10' else 'equal' end,'modules',modules);
end $$;

-- A cohort shares one frozen plan even if mentoring adds enrichment later.
create function academy_private.resolve_cohort_plan(p_team uuid,p_program uuid,p_cohort uuid,p_exclude uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare plan jsonb; n integer;
begin
 perform 1 from public.academy_lms_programs where id=p_program and team_id=p_team for update;
 if not found then raise exception 'Program tidak tersedia'; end if;
 if exists(select 1 from public.academy_lms_enrollments e join public.academy_lms_attempts a on a.enrollment_id=e.id and a.team_id=e.team_id
 where e.team_id=p_team and e.program_id=p_program and e.cohort_id=p_cohort and e.id is distinct from p_exclude and e.grade_plan is null)
 then raise exception 'Riwayat peserta cohort belum memiliki rencana nilai; perlu review migrasi mentor'; end if;
 select count(distinct e.grade_plan) into n from public.academy_lms_enrollments e where e.team_id=p_team and e.program_id=p_program and e.cohort_id=p_cohort and e.id is distinct from p_exclude and e.grade_plan is not null;
 if n>1 then raise exception 'Versi penilaian cohort tidak konsisten'; end if;
 select e.grade_plan into plan from public.academy_lms_enrollments e where e.team_id=p_team and e.program_id=p_program and e.cohort_id=p_cohort and e.id is distinct from p_exclude and e.grade_plan is not null order by e.id limit 1;
 return coalesce(plan,academy_private.build_grade_plan(p_team,p_program));
end $$;

create function academy_private.freeze_enrollment_plan() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then
  new.grade_plan:=academy_private.resolve_cohort_plan(new.team_id,new.program_id,new.cohort_id,new.id);
 elsif old.grade_plan is not null and new.grade_plan is distinct from old.grade_plan then
  raise exception 'Rencana nilai yang sudah dikunci tidak dapat diubah';
 end if;
 return new;
end $$;
create trigger academy_grade_plan_insert before insert on public.academy_lms_enrollments for each row execute function academy_private.freeze_enrollment_plan();
create trigger academy_grade_plan_immutable before update of grade_plan on public.academy_lms_enrollments for each row execute function academy_private.freeze_enrollment_plan();

create function academy_private.guard_planned_module() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if (new.content,new.published,new.version,new.title,new.position,new.program_id,new.team_id) is distinct from (old.content,old.published,old.version,old.title,old.position,old.program_id,old.team_id)
 and exists(select 1 from public.academy_lms_enrollments e cross join lateral jsonb_array_elements(e.grade_plan->'modules') a
 where e.team_id=old.team_id and e.program_id=old.program_id and a->>'id'=old.id::text)
 then raise exception 'Modul terkunci pada rencana nilai peserta; gunakan versi/program baru'; end if;
 return new;
end $$;
create trigger academy_planned_module_guard before update of content,published,version,title,position,program_id,team_id on public.academy_lms_modules
 for each row execute function academy_private.guard_planned_module();

-- Existing enrollment can be configured explicitly only before any submissions.
-- Historical attempts remain ungraded in new summary pending separate reviewed migration.
create function public.academy_lms_lock_grade_plan(p_team uuid,p_enrollment uuid) returns void
language plpgsql security definer set search_path='' as $$
declare e public.academy_lms_enrollments;
begin
 if not public.academy_lms_owner(p_team,auth.uid()) then raise exception 'Akses mentor ditolak' using errcode='42501'; end if;
 -- Serialize program before enrollment lock to match new enrollment / save_module order.
 select * into e from public.academy_lms_enrollments where id=p_enrollment and team_id=p_team;
 if not found then raise exception 'Peserta tidak tersedia'; end if;
 perform 1 from public.academy_lms_programs where id=e.program_id and team_id=p_team for update;
 select * into e from public.academy_lms_enrollments where id=p_enrollment and team_id=p_team for update;
 if not found then raise exception 'Peserta tidak tersedia'; end if;
 if e.grade_plan is not null then return; end if;
 if exists(select 1 from public.academy_lms_attempts a where a.enrollment_id=e.id and a.team_id=e.team_id) then raise exception 'Riwayat nilai lama perlu review migrasi mentor; tidak dikunci otomatis'; end if;
 update public.academy_lms_enrollments set grade_plan=academy_private.resolve_cohort_plan(e.team_id,e.program_id,e.cohort_id,e.id) where id=e.id;
end $$;
revoke all on function public.academy_lms_lock_grade_plan(uuid,uuid) from public,anon,authenticated;
grant execute on function public.academy_lms_lock_grade_plan(uuid,uuid) to authenticated;

create function academy_private.grade_summary(p_enrollment uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 with e as (select id,team_id,grade_plan from public.academy_lms_enrollments where id=p_enrollment),
 required as (
 select e.id,e.team_id,e.grade_plan->>'policy' policy,(m->>'id')::uuid module_id,(m->>'position')::int position,(m->>'version')::int module_version
 from e cross join lateral jsonb_array_elements(e.grade_plan->'modules') m
 ), grades as (
 select q.position,q.policy,case when latest.decision='lulus' then latest.score else null end score
 from required q left join lateral (
   select r.decision,r.score from public.academy_lms_attempts a
   left join public.academy_lms_reviews r on r.attempt_id=a.id and r.team_id=a.team_id
   where a.enrollment_id=q.id and a.team_id=q.team_id and a.module_id=q.module_id and a.module_version=q.module_version
   order by a.version desc limit 1
 ) latest on true
 )
 select case when not exists(select 1 from e where grade_plan is not null) then null else jsonb_build_object(
 'total',count(*),'completed',count(score),'score',case when count(*)=0 or count(*)<>count(score) then null
 when max(policy)='dkv-50-30-10-10' then case when count(*)=18 then round((avg(score) filter (where position between 1 and 15))*0.5+(max(score) filter(where position=16))*0.3+(max(score) filter(where position=17))*0.1+(max(score) filter(where position=18))*0.1,2) else null end
 else round(avg(score),2) end) end from grades
$$;

revoke all on all functions in schema academy_private from public,anon,authenticated;
-- The existing snapshot is already scoped by actual owner or own PKL enrollment.
-- Only it can expose private computed summary; no direct table read grants added.
create or replace function public.academy_lms_snapshot(p_team uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); mentor boolean:=public.academy_lms_owner(p_team,actor); result jsonb;
begin
 if not mentor and not public.academy_lms_pkl(p_team,actor) then raise exception 'Akses Academy ditolak' using errcode='42501'; end if;
 with enrolled as (
  select e.*, c.name cohort, coalesce(pr.full_name,'Peserta PKL') label, academy_private.grade_summary(e.id) grade_summary from public.academy_lms_enrollments e
  join public.academy_lms_cohorts c on c.id=e.cohort_id and c.team_id=e.team_id
  left join public.profiles pr on pr.id=e.user_id where e.team_id=p_team and (mentor or (e.active and e.user_id=actor))
 ), programs as (
  select p.* from public.academy_lms_programs p where p.team_id=p_team and (mentor or exists(select 1 from enrolled e where e.program_id=p.id))
 ), modules as (
  select m.id,m.team_id,m.program_id,m.position,m.title,m.version,m.published,
   case when mentor or exists(select 1 from enrolled e where public.academy_lms_can_study(p_team,e.id,m.id,actor))
   then m.content else null end content
  from public.academy_lms_modules m join programs p on p.id=m.program_id and p.team_id=m.team_id where mentor or m.published
 ), attempts as (
  select a.*,r.decision,r.score,r.rubric,r.feedback from public.academy_lms_attempts a
  join enrolled e on e.id=a.enrollment_id and e.team_id=a.team_id
  left join public.academy_lms_reviews r on r.attempt_id=a.id and r.team_id=a.team_id
 ), activities as (
  select a.* from public.academy_lms_activity a join enrolled e on e.id=a.enrollment_id and e.team_id=a.team_id
 )
 select jsonb_build_object('mentor',mentor,
 'programs',coalesce((select jsonb_agg(to_jsonb(p) order by case p.template_key when 'dkv' then 1 when 'multimedia' then 2 when 'pplg' then 3 when 'bisnis' then 4 else 5 end,p.created_at,p.id) from programs p),'[]'::jsonb),
 'modules',coalesce((select jsonb_agg(to_jsonb(m) order by m.position) from modules m),'[]'::jsonb),
 'enrollments',coalesce((select jsonb_agg(to_jsonb(e) order by e.label) from enrolled e),'[]'::jsonb),
 'attempts',coalesce((select jsonb_agg(to_jsonb(a) order by a.version) from attempts a),'[]'::jsonb),
 'activities',coalesce((select jsonb_agg(to_jsonb(a)) from activities a),'[]'::jsonb),
 'members',case when mentor then coalesce((select jsonb_agg(jsonb_build_object('id',m.user_id,'label',coalesce(pr.full_name,'Peserta PKL')) order by pr.full_name)
 from public.team_members m left join public.profiles pr on pr.id=m.user_id where m.team_id=p_team and m.role='pkl'),'[]'::jsonb) else '[]'::jsonb end) into result;
 return result;
end $$;
revoke all on function public.academy_lms_snapshot(uuid) from public,anon,authenticated;
grant execute on function public.academy_lms_snapshot(uuid) to authenticated;
create or replace function public.academy_lms_check_submission(p_team uuid,p_enrollment uuid,p_module uuid,p_version integer) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.academy_lms_enrollments e where e.id=p_enrollment and e.team_id=p_team and e.grade_plan is not null) and public.academy_lms_can_study(p_team,p_enrollment,p_module,auth.uid()) and exists(select 1 from public.academy_lms_modules where id=p_module and team_id=p_team and version=p_version)
 and coalesce((select coalesce(r.decision,'menunggu') from public.academy_lms_attempts a left join public.academy_lms_reviews r on r.attempt_id=a.id where a.enrollment_id=p_enrollment and a.module_id=p_module order by a.version desc limit 1),'revisi')='revisi'
$$;
create or replace function public.academy_lms_commit_submission(p_actor uuid,p_team uuid,p_enrollment uuid,p_module uuid,p_version integer,p_note text,p_evidence jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare m public.academy_lms_modules; n integer; prev text; ev jsonb; result uuid; total bigint:=0; prefix text:=p_team::text||'/'||p_actor::text||'/'||p_enrollment::text||'/';
begin
 perform 1 from public.academy_lms_enrollments where id=p_enrollment and team_id=p_team and grade_plan is not null for update;
 if not found then raise exception 'Rencana nilai cohort belum dikunci'; end if;
 select * into m from public.academy_lms_modules where id=p_module and team_id=p_team for update;
 if not found or not public.academy_lms_can_study(p_team,p_enrollment,p_module,p_actor) or m.version is distinct from p_version then raise exception 'Akses/modul berubah' using errcode='42501'; end if;
 select a.version,coalesce(r.decision,'menunggu') into n,prev from public.academy_lms_attempts a left join public.academy_lms_reviews r on r.attempt_id=a.id where a.enrollment_id=p_enrollment and a.module_id=p_module order by a.version desc limit 1;
 if prev is not null and prev<>'revisi' then raise exception 'Tugas sudah dikirim atau kompeten'; end if;
 if p_note is null or char_length(btrim(p_note)) not between 1 and 1000 or jsonb_typeof(p_evidence) is distinct from 'array' or jsonb_array_length(p_evidence) not between 3 and 20 then raise exception 'Bukti tidak valid'; end if;
 for ev in select value from jsonb_array_elements(p_evidence) loop
  if coalesce(ev->>'category','') !~ '^[012]$' or char_length(coalesce(ev->>'name','')) not between 1 and 160 or coalesce(ev->>'name','') ~ '[/\\]' or coalesce(ev->>'sha256','') !~ '^[a-f0-9]{64}$' or coalesce(ev->>'size','') !~ '^[0-9]{1,8}$' or (ev->>'size')::bigint not between 1 and 10485760 or coalesce(ev->>'mime','') not in ('image/jpeg','image/png','application/pdf') or left(coalesce(ev->>'path',''),length(prefix))<>prefix or substring(ev->>'path' from length(prefix)+1) !~ '^[a-z0-9-]{8,80}\.(jpg|png|pdf)$' then raise exception 'Metadata bukti tidak valid'; end if;
  if exists(select 1 from public.academy_lms_attempts a cross join lateral jsonb_array_elements(a.evidence) x where x->>'path'=ev->>'path') then raise exception 'Bukti sudah digunakan'; end if;
  total:=total+(ev->>'size')::bigint;
 end loop;
 if total>52428800 or (select count(distinct value->>'category') from jsonb_array_elements(p_evidence))<>3 or (select count(distinct value->>'sha256') from jsonb_array_elements(p_evidence))<>jsonb_array_length(p_evidence) or (select count(distinct value->>'path') from jsonb_array_elements(p_evidence))<>jsonb_array_length(p_evidence) then raise exception 'Bukti harus berbeda dan lengkap'; end if;
 insert into public.academy_lms_attempts(team_id,program_id,module_id,enrollment_id,version,module_version,note,evidence) values(p_team,m.program_id,p_module,p_enrollment,coalesce(n,0)+1,m.version,btrim(p_note),p_evidence) returning id into result;
 return result;
end $$;
create or replace function public.academy_lms_review(p_team uuid,p_enrollment uuid,p_module uuid,p_version integer,p_levels jsonb,p_safety text,p_feedback text,p_decision text) returns void language plpgsql security definer set search_path='' as $$
declare a public.academy_lms_attempts; score numeric; k text; actor uuid:=auth.uid();
begin
 if not public.academy_lms_owner(p_team,actor) then raise exception 'Akses mentor ditolak' using errcode='42501'; end if;
 perform 1 from public.academy_lms_enrollments where id=p_enrollment and team_id=p_team and grade_plan is not null for update;
 if not found then raise exception 'Rencana nilai cohort belum dikunci'; end if;
 select * into a from public.academy_lms_attempts where enrollment_id=p_enrollment and module_id=p_module and team_id=p_team order by version desc limit 1 for update;
 if not found or a.version is distinct from p_version or exists(select 1 from public.academy_lms_reviews where attempt_id=a.id) then raise exception 'Pengumpulan berubah atau sudah dinilai'; end if;
 if jsonb_typeof(p_levels) is distinct from 'object' or p_safety is null or p_safety not in ('pass','fail','unknown') or p_decision is null or p_decision not in ('lulus','revisi') or p_feedback is null or char_length(btrim(p_feedback)) not between 1 and 1000 then raise exception 'Penilaian tidak valid'; end if;
 foreach k in array array['technique','brief','process','professional'] loop if coalesce(p_levels->>k,'') !~ '^[0-4]$' then raise exception 'Rubrik tidak valid'; end if; end loop;
 score:=((p_levels->>'technique')::int*35+(p_levels->>'brief')::int*30+(p_levels->>'process')::int*20+(p_levels->>'professional')::int*15)/4.0;
 if p_decision='lulus' and (score<75 or (p_levels->>'technique')::int<3 or (p_levels->>'brief')::int<3 or (p_levels->>'process')::int<2 or (p_levels->>'professional')::int<2 or p_safety<>'pass') then raise exception 'Kompetensi/SOP belum terpenuhi'; end if;
 insert into public.academy_lms_reviews(attempt_id,team_id,reviewer,decision,score,rubric,feedback) values(a.id,p_team,actor,p_decision,score,jsonb_build_object('levels',p_levels,'safety',p_safety),btrim(p_feedback));
end $$;
commit;
