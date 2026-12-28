-- Academy live candidate. Additive, no modification to existing studio/PKL data.
-- Apply 021 then this migration on an isolated staging database first.
begin;
alter table public.academy_lms_programs add column template_key text;
create unique index academy_lms_template_once on public.academy_lms_programs(team_id,template_key) where template_key is not null;
create unique index academy_lms_active_enrollment on public.academy_lms_enrollments(program_id,user_id) where active;
create table public.academy_lms_activity (
 enrollment_id uuid not null, module_id uuid not null, team_id uuid not null, program_id uuid not null,
 quiz integer check(quiz between 0 and 2), watched text[] not null default '{}',
 primary key(enrollment_id,module_id),
 foreign key(enrollment_id,program_id,team_id) references public.academy_lms_enrollments(id,program_id,team_id),
 foreign key(module_id,program_id,team_id) references public.academy_lms_modules(id,program_id,team_id)
);
create table public.academy_lms_tutor_limits (
 user_id uuid primary key references auth.users(id) on delete cascade, window_start timestamptz not null, requests integer not null
);
-- All live access via checked RPCs, no direct mutations or reads of locked module content.
do $$ declare rel text; begin
 foreach rel in array array['programs','modules','cohorts','enrollments','resources','attempts','reviews','activity','tutor_limits'] loop
  execute format('alter table public.academy_lms_%I enable row level security',rel);
  execute format('revoke all on public.academy_lms_%I from public,anon,authenticated',rel);
 end loop;
end $$;
create function public.academy_lms_owner(p_team uuid,p_actor uuid) returns boolean language sql stable security definer set search_path='' as $$
 select p_actor is not null and exists(select 1 from public.teams t where t.id=p_team and t.owner_id=p_actor)
$$;
create function public.academy_lms_pkl(p_team uuid,p_actor uuid) returns boolean language sql stable security definer set search_path='' as $$
 select p_actor is not null and exists(select 1 from public.team_members m where m.team_id=p_team and m.user_id=p_actor and m.role='pkl')
$$;
create function public.academy_lms_enrolled(p_team uuid,p_enrollment uuid,p_actor uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public.academy_lms_pkl(p_team,p_actor) and exists(select 1 from public.academy_lms_enrollments e where e.id=p_enrollment and e.team_id=p_team and e.user_id=p_actor and e.active)
$$;
create function public.academy_lms_can_study(p_team uuid,p_enrollment uuid,p_module uuid,p_actor uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public.academy_lms_enrolled(p_team,p_enrollment,p_actor) and exists(
  select 1 from public.academy_lms_enrollments e join public.academy_lms_modules m on m.program_id=e.program_id and m.team_id=e.team_id
  join public.academy_lms_programs p on p.id=m.program_id and p.team_id=m.team_id
  where e.id=p_enrollment and e.team_id=p_team and m.id=p_module and m.published
  and (not p.sequential or not exists (
   select 1 from public.academy_lms_modules previous where previous.program_id=m.program_id and previous.team_id=m.team_id and previous.published and previous.position<m.position
   and not exists(select 1 from public.academy_lms_attempts a join public.academy_lms_reviews r on r.attempt_id=a.id and r.team_id=a.team_id
    where a.enrollment_id=e.id and a.module_id=previous.id and r.decision='lulus')
  ))
 )
$$;
create function public.academy_lms_snapshot(p_team uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); mentor boolean:=public.academy_lms_owner(p_team,actor); result jsonb;
begin
 if not mentor and not public.academy_lms_pkl(p_team,actor) then raise exception 'Akses Academy ditolak' using errcode='42501'; end if;
 with enrolled as (
  select e.*, c.name cohort, coalesce(pr.full_name,'Peserta PKL') label from public.academy_lms_enrollments e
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
create function public.academy_lms_create_program(p_team uuid,p_name text,p_description text,p_sequential boolean) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if not public.academy_lms_owner(p_team,auth.uid()) then raise exception 'Akses mentor ditolak' using errcode='42501'; end if;
 if p_name is null or char_length(btrim(p_name)) not between 3 and 100 or p_description is null or char_length(btrim(p_description)) not between 1 and 1000 or p_sequential is null then raise exception 'Program tidak valid'; end if;
 if (select count(*) from public.academy_lms_programs where team_id=p_team)>=50 then raise exception 'Batas program tercapai'; end if;
 insert into public.academy_lms_programs(team_id,name,description,sequential) values(p_team,btrim(p_name),btrim(p_description),p_sequential) returning id into result;
 return result;
end $$;
create function public.academy_lms_valid_content(p_content jsonb,p_published boolean,p_seed boolean default false) returns boolean language plpgsql immutable set search_path='' as $$
declare lesson jsonb:=p_content->'lesson'; material jsonb:=p_content->'material'; q jsonb:=material->'quiz'; src jsonb; k text; item jsonb;
begin
 if p_content is null or jsonb_typeof(p_content) is distinct from 'object' or octet_length(p_content::text)>100000 or jsonb_typeof(lesson) is distinct from 'object' or jsonb_typeof(material) is distinct from 'object' or jsonb_typeof(p_content->'sources') is distinct from 'array' then return false; end if;
 if char_length(btrim(coalesce(lesson->>'title',''))) not between 1 and 160 or jsonb_array_length(p_content->'sources')>30 then return false; end if;
 foreach k in array array['title','dates','category','goal','assignment'] loop
  if jsonb_typeof(lesson->k) is distinct from 'string' or char_length(lesson->>k)>2000 or (p_published and char_length(btrim(lesson->>k))<2) then return false; end if;
 end loop;
 if jsonb_typeof(lesson->'topics') is distinct from 'array' or jsonb_array_length(lesson->'topics')<>3 then return false; end if;
 for item in select value from jsonb_array_elements(lesson->'topics') loop if jsonb_typeof(item)!='string' or char_length(item#>>'{}')>1000 or (p_published and char_length(btrim(item#>>'{}'))<2) then return false; end if; end loop;
 foreach k in array array['reading','practice','evidence','technique','brief','process','professional'] loop
  if jsonb_typeof(material->k) is distinct from 'array' or jsonb_array_length(material->k)<>(case when k='practice' then 4 else 3 end) then return false; end if;
  for item in select value from jsonb_array_elements(material->k) loop if jsonb_typeof(item)!='string' or char_length(item#>>'{}')>3000 or (p_published and char_length(btrim(item#>>'{}'))<2) then return false; end if; end loop;
 end loop;
 if jsonb_typeof(q) is distinct from 'object' or jsonb_typeof(q->'choices') is distinct from 'array' or jsonb_array_length(q->'choices')<>3 or coalesce(q->>'correct','') !~ '^[012]$' then return false; end if;
 foreach k in array array['question','explanation'] loop if jsonb_typeof(q->k) is distinct from 'string' or char_length(q->>k)>2000 or (p_published and char_length(btrim(q->>k))<2) then return false; end if; end loop;
 for item in select value from jsonb_array_elements(q->'choices') loop if jsonb_typeof(item)!='string' or char_length(item#>>'{}')>1000 or (p_published and char_length(btrim(item#>>'{}'))<2) then return false; end if; end loop;
 if p_published and not p_seed and jsonb_array_length(p_content->'sources')=0 then return false; end if;
 for src in select value from jsonb_array_elements(p_content->'sources') loop
  if jsonb_typeof(src)!='object' or coalesce(src->>'id','') !~ '^[A-Za-z0-9_-]{1,100}$' or char_length(btrim(coalesce(src->>'title',''))) not between 2 and 120 or char_length(coalesce(src->>'url',''))>1200 then return false; end if;
  case src->>'kind'
   when 'youtube' then if coalesce(src->>'url','') !~ '^https://www\.youtube\.com/(watch\?v=[A-Za-z0-9_-]{11}|playlist\?list=[A-Za-z0-9_-]{10,150})$' then return false; end if;
   when 'drive' then if coalesce(src->>'url','') !~ '^https://(drive\.google\.com/(file/d/|drive/(u/[0-9]+/)?folders/)[A-Za-z0-9_-]+(/view)?/?|docs\.google\.com/(document|presentation|spreadsheets|forms)/d/[A-Za-z0-9_-]+(/(edit|view|preview))?/?)$' then return false; end if;
   when 'classroom' then if coalesce(src->>'url','') !~ '^https://classroom\.google\.com/(u/[0-9]+/)?c/[A-Za-z0-9_-]+(/(a|m)/[A-Za-z0-9_-]+(/details)?)?/?$' then return false; end if;
   when 'reference' then if coalesce(src->>'url','') !~ '^https://[A-Za-z0-9.-]+\.[A-Za-z]{2,}([/?#].*)?$' then return false; end if;
   else return false;
  end case;
 end loop;
 if (select count(distinct value->>'id') from jsonb_array_elements(p_content->'sources'))<>jsonb_array_length(p_content->'sources') or (select count(distinct value->>'url') from jsonb_array_elements(p_content->'sources'))<>jsonb_array_length(p_content->'sources') then return false; end if;
 return true;
exception when others then return false;
end $$;
create function public.academy_lms_save_module(p_team uuid,p_program uuid,p_module uuid,p_content jsonb,p_published boolean,p_version integer) returns uuid language plpgsql security definer set search_path='' as $$
declare existing public.academy_lms_modules; pos integer; result uuid;
begin
 if not public.academy_lms_owner(p_team,auth.uid()) then raise exception 'Akses mentor ditolak' using errcode='42501'; end if;
 perform 1 from public.academy_lms_programs where id=p_program and team_id=p_team for update;
 if not found or p_published is null or not public.academy_lms_valid_content(p_content,p_published,false) then raise exception 'Modul tidak valid'; end if;
 if p_module is null then
  select coalesce(max(position),0)+1 into pos from public.academy_lms_modules where program_id=p_program and team_id=p_team;
  if pos>100 then raise exception 'Batas modul tercapai'; end if;
  insert into public.academy_lms_modules(program_id,team_id,position,title,content,published) values(p_program,p_team,pos,p_content->'lesson'->>'title',p_content,p_published) returning id into result;
 else
  select * into existing from public.academy_lms_modules where id=p_module and program_id=p_program and team_id=p_team for update;
  if not found or existing.version is distinct from p_version or exists(select 1 from public.academy_lms_attempts where module_id=p_module and team_id=p_team) then raise exception 'Modul berubah atau sudah memiliki pengumpulan'; end if;
  update public.academy_lms_modules set title=p_content->'lesson'->>'title',content=p_content,published=p_published,version=version+1 where id=p_module returning id into result;
 end if;
 return result;
end $$;
create function public.academy_lms_seed(p_team uuid,p_catalog jsonb) returns void language plpgsql security definer set search_path='' as $$
declare p jsonb; m jsonb; pid uuid; pos integer; key text;
begin
 if not public.academy_lms_owner(p_team,auth.uid()) then raise exception 'Akses mentor ditolak' using errcode='42501'; end if;
 perform 1 from public.teams where id=p_team for update;
 if exists(select 1 from public.academy_lms_programs where team_id=p_team) then raise exception 'Program sudah tersedia; tidak menimpa data'; end if;
 if jsonb_typeof(p_catalog) is distinct from 'array' or jsonb_array_length(p_catalog)<>4 or octet_length(p_catalog::text)>500000 then raise exception 'Katalog awal tidak valid'; end if;
 for p in select value from jsonb_array_elements(p_catalog) loop
  key:=p->>'id';
  if key not in ('dkv','multimedia','pplg','bisnis') or char_length(btrim(coalesce(p->>'name',''))) not between 3 and 100 or char_length(coalesce(p->>'description',''))>1000 or jsonb_typeof(p->'modules') is distinct from 'array' or jsonb_array_length(p->'modules')<>(case when key='dkv' then 18 else 1 end) then raise exception 'Program awal tidak valid'; end if;
  insert into public.academy_lms_programs(team_id,name,description,sequential,template_key) values(p_team,p->>'name',p->>'description',true,key) returning id into pid;
  pos:=0;
  for m in select value from jsonb_array_elements(p->'modules') loop
   pos:=pos+1;
   if not public.academy_lms_valid_content(m,true,key='dkv') then raise exception 'Materi awal tidak valid'; end if;
   insert into public.academy_lms_modules(program_id,team_id,position,title,content,published) values(pid,p_team,pos,m->'lesson'->>'title',m,true);
  end loop;
 end loop;
end $$;
create function public.academy_lms_enroll(p_team uuid,p_program uuid,p_user uuid,p_cohort text) returns uuid language plpgsql security definer set search_path='' as $$
declare cid uuid; result uuid;
begin
 if not public.academy_lms_owner(p_team,auth.uid()) or not public.academy_lms_pkl(p_team,p_user) then raise exception 'Peserta harus anggota PKL tim ini' using errcode='42501'; end if;
 if p_cohort is null or char_length(btrim(p_cohort)) not between 1 and 100 or not exists(select 1 from public.academy_lms_programs where id=p_program and team_id=p_team) then raise exception 'Program/angkatan tidak valid'; end if;
 insert into public.academy_lms_cohorts(team_id,program_id,name) values(p_team,p_program,btrim(p_cohort)) on conflict(program_id,name) do update set name=excluded.name returning id into cid;
 insert into public.academy_lms_enrollments(team_id,program_id,cohort_id,user_id) values(p_team,p_program,cid,p_user) returning id into result;
 return result;
end $$;
create function public.academy_lms_activity_save(p_team uuid,p_enrollment uuid,p_module uuid,p_quiz integer,p_source text) returns void language plpgsql security definer set search_path='' as $$
declare m public.academy_lms_modules;
begin
 if not public.academy_lms_can_study(p_team,p_enrollment,p_module,auth.uid()) then raise exception 'Modul terkunci' using errcode='42501'; end if;
 select * into m from public.academy_lms_modules where id=p_module and team_id=p_team;
 if (p_quiz is null and p_source is null) or (p_quiz is not null and p_quiz not between 0 and 2) or (p_source is not null and not exists(select 1 from jsonb_array_elements(m.content->'sources') where value->>'id'=p_source)) then raise exception 'Aktivitas tidak valid'; end if;
 insert into public.academy_lms_activity(enrollment_id,module_id,team_id,program_id,quiz,watched) values(p_enrollment,p_module,p_team,m.program_id,p_quiz,case when p_source is null then '{}'::text[] else array[p_source] end)
 on conflict(enrollment_id,module_id) do update set quiz=coalesce(excluded.quiz,academy_lms_activity.quiz),watched=case when p_source is null or p_source=any(academy_lms_activity.watched) then academy_lms_activity.watched else array_append(academy_lms_activity.watched,p_source) end;
end $$;
-- Submission preflight is callable by the authenticated student. The actual insert
-- is only available to service_role after byte-level verification in the Edge Function.
create function public.academy_lms_check_submission(p_team uuid,p_enrollment uuid,p_module uuid,p_version integer) returns boolean language sql stable security definer set search_path='' as $$
 select public.academy_lms_can_study(p_team,p_enrollment,p_module,auth.uid()) and exists(select 1 from public.academy_lms_modules where id=p_module and team_id=p_team and version=p_version)
 and coalesce((select coalesce(r.decision,'menunggu') from public.academy_lms_attempts a left join public.academy_lms_reviews r on r.attempt_id=a.id where a.enrollment_id=p_enrollment and a.module_id=p_module order by a.version desc limit 1),'revisi')='revisi'
$$;
create function public.academy_lms_commit_submission(p_actor uuid,p_team uuid,p_enrollment uuid,p_module uuid,p_version integer,p_note text,p_evidence jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare m public.academy_lms_modules; n integer; prev text; ev jsonb; result uuid; total bigint:=0; prefix text:=p_team::text||'/'||p_actor::text||'/'||p_enrollment::text||'/';
begin
 perform 1 from public.academy_lms_enrollments where id=p_enrollment and team_id=p_team for update;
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
create function public.academy_lms_review(p_team uuid,p_enrollment uuid,p_module uuid,p_version integer,p_levels jsonb,p_safety text,p_feedback text,p_decision text) returns void language plpgsql security definer set search_path='' as $$
declare a public.academy_lms_attempts; score numeric; k text; actor uuid:=auth.uid();
begin
 if not public.academy_lms_owner(p_team,actor) then raise exception 'Akses mentor ditolak' using errcode='42501'; end if;
 perform 1 from public.academy_lms_enrollments where id=p_enrollment and team_id=p_team for update;
 select * into a from public.academy_lms_attempts where enrollment_id=p_enrollment and module_id=p_module and team_id=p_team order by version desc limit 1 for update;
 if not found or a.version is distinct from p_version or exists(select 1 from public.academy_lms_reviews where attempt_id=a.id) then raise exception 'Pengumpulan berubah atau sudah dinilai'; end if;
 if jsonb_typeof(p_levels) is distinct from 'object' or p_safety is null or p_safety not in ('pass','fail','unknown') or p_decision is null or p_decision not in ('lulus','revisi') or p_feedback is null or char_length(btrim(p_feedback)) not between 1 and 1000 then raise exception 'Penilaian tidak valid'; end if;
 foreach k in array array['technique','brief','process','professional'] loop if coalesce(p_levels->>k,'') !~ '^[0-4]$' then raise exception 'Rubrik tidak valid'; end if; end loop;
 score:=((p_levels->>'technique')::int*35+(p_levels->>'brief')::int*30+(p_levels->>'process')::int*20+(p_levels->>'professional')::int*15)/4.0;
 if p_decision='lulus' and (score<75 or (p_levels->>'technique')::int<3 or (p_levels->>'brief')::int<3 or (p_levels->>'process')::int<2 or (p_levels->>'professional')::int<2 or p_safety<>'pass') then raise exception 'Kompetensi/SOP belum terpenuhi'; end if;
 insert into public.academy_lms_reviews(attempt_id,team_id,reviewer,decision,score,rubric,feedback) values(a.id,p_team,actor,p_decision,score,jsonb_build_object('levels',p_levels,'safety',p_safety),btrim(p_feedback));
end $$;
-- Private evidence. Authenticated users may create immutable objects only for own active enrollment.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('academy-evidence','academy-evidence',false,10485760,array['image/jpeg','image/png','application/pdf']) on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create function public.academy_lms_storage_upload(p_path text) returns boolean language plpgsql stable security definer set search_path='' as $$
declare parts text[]:=string_to_array(p_path,'/'); actor uuid:=auth.uid();
begin
 if cardinality(parts)<>4 or actor is null or parts[2]<>actor::text or parts[4] !~ '^[a-z0-9-]{8,80}\.(jpg|png|pdf)$' then return false; end if;
 if not public.academy_lms_enrolled(parts[1]::uuid,parts[3]::uuid,actor) then return false; end if;
 -- Bound outstanding uploads per enrollment (successful submissions do not count).
 return (select count(*) from storage.objects o where o.bucket_id='academy-evidence'
   and left(o.name,length(parts[1]||'/'||parts[2]||'/'||parts[3]||'/'))=parts[1]||'/'||parts[2]||'/'||parts[3]||'/'
   and not exists(select 1 from public.academy_lms_attempts a where a.enrollment_id=parts[3]::uuid and a.evidence @> jsonb_build_array(jsonb_build_object('path',o.name))))<60;
exception when invalid_text_representation then return false;
end $$;
create function public.academy_lms_storage_read(p_path text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.academy_lms_attempts a cross join lateral jsonb_array_elements(a.evidence) ev where ev->>'path'=p_path and (public.academy_lms_owner(a.team_id,auth.uid()) or public.academy_lms_enrolled(a.team_id,a.enrollment_id,auth.uid())))
$$;
create policy academy_evidence_upload on storage.objects for insert to authenticated with check(bucket_id='academy-evidence' and public.academy_lms_storage_upload(name));
create policy academy_evidence_read on storage.objects for select to authenticated using(bucket_id='academy-evidence' and public.academy_lms_storage_read(name));
-- Restrictive guards also protect against pre-existing broad storage policies.
create policy academy_evidence_guard_read on storage.objects as restrictive for select to authenticated using(bucket_id<>'academy-evidence' or public.academy_lms_storage_read(name));
create policy academy_evidence_guard_upload on storage.objects as restrictive for insert to authenticated with check(bucket_id<>'academy-evidence' or public.academy_lms_storage_upload(name));
create policy academy_evidence_guard_update on storage.objects as restrictive for update to authenticated using(bucket_id<>'academy-evidence') with check(bucket_id<>'academy-evidence');
create policy academy_evidence_guard_delete on storage.objects as restrictive for delete to authenticated using(bucket_id<>'academy-evidence');
create policy academy_evidence_guard_anon on storage.objects as restrictive for all to anon using(bucket_id<>'academy-evidence') with check(bucket_id<>'academy-evidence');
-- Tutor context is limited to accessible lesson content, no names, grades, or unrelated team tables.
create function public.academy_lms_tutor_context(p_team uuid,p_enrollment uuid,p_module uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); m public.academy_lms_modules; used integer;
begin
 if not (public.academy_lms_owner(p_team,actor) or public.academy_lms_can_study(p_team,p_enrollment,p_module,actor)) then raise exception 'Akses tutor ditolak' using errcode='42501'; end if;
 select * into m from public.academy_lms_modules where id=p_module and team_id=p_team and published;
 if not found then raise exception 'Modul tidak tersedia'; end if;
 insert into public.academy_lms_tutor_limits(user_id,window_start,requests) values(actor,now(),1)
 on conflict(user_id) do update set window_start=case when academy_lms_tutor_limits.window_start<now()-interval '15 minutes' then now() else academy_lms_tutor_limits.window_start end, requests=case when academy_lms_tutor_limits.window_start<now()-interval '15 minutes' then 1 else academy_lms_tutor_limits.requests+1 end returning requests into used;
 if used>10 then raise exception 'Batas tutor: coba lagi dalam 15 menit' using errcode='P0001'; end if;
 return jsonb_build_object('title',m.title,'goal',m.content->'lesson'->'goal','topics',m.content->'lesson'->'topics','reading',m.content->'material'->'reading','sources',m.content->'sources');
end $$;
-- Explicit EXECUTE privileges; helper functions do not permit arbitrary actor impersonation.
do $$ declare signature text; begin
 for signature in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'academy_lms_%' loop
  execute 'revoke all on function '||signature||' from public,anon,authenticated';
 end loop;
end $$;
grant execute on function public.academy_lms_snapshot(uuid),public.academy_lms_create_program(uuid,text,text,boolean),public.academy_lms_save_module(uuid,uuid,uuid,jsonb,boolean,integer),public.academy_lms_seed(uuid,jsonb),public.academy_lms_enroll(uuid,uuid,uuid,text),public.academy_lms_activity_save(uuid,uuid,uuid,integer,text),public.academy_lms_check_submission(uuid,uuid,uuid,integer),public.academy_lms_review(uuid,uuid,uuid,integer,jsonb,text,text,text),public.academy_lms_storage_upload(text),public.academy_lms_storage_read(text),public.academy_lms_tutor_context(uuid,uuid,uuid) to authenticated;
grant execute on function public.academy_lms_commit_submission(uuid,uuid,uuid,uuid,integer,text,jsonb) to service_role;
commit;
