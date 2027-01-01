-- Add the four annual PKL 2027 programs alongside existing LMS programs.
-- Owner-only, transactional, idempotent. Never alters prior enrollment or content.
begin;
create function public.academy_lms_seed_edition(p_team uuid,p_catalog jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare
 p jsonb; m jsonb; pid uuid; pos integer; key text; inserted integer:=0; missing integer;
 allowed constant text[]:=array['pkl-2027-1-dkv','pkl-2027-1-multimedia','pkl-2027-1-fotografi','pkl-2027-1-videografi'];
begin
 if not public.academy_lms_owner(p_team,auth.uid()) then raise exception 'Akses mentor ditolak' using errcode='42501'; end if;
 perform 1 from public.teams where id=p_team for update;
 if jsonb_typeof(p_catalog) is distinct from 'array' or jsonb_array_length(p_catalog)<>4 or octet_length(p_catalog::text)>500000 then raise exception 'Katalog edisi tidak valid'; end if;
 if (select count(distinct value->>'id') from jsonb_array_elements(p_catalog))<>4 then raise exception 'Kunci edisi harus unik'; end if;
 for p in select value from jsonb_array_elements(p_catalog) loop
  key:=p->>'id';
  if key is null or not(key=any(allowed)) or p->>'templateKey' is distinct from key or
     char_length(btrim(coalesce(p->>'name',''))) not between 3 and 100 or
     char_length(btrim(coalesce(p->>'description',''))) not between 1 and 1000 or
     p->'sequential' is distinct from 'true'::jsonb or
     jsonb_typeof(p->'modules') is distinct from 'array' or jsonb_array_length(p->'modules')<>18
  then raise exception 'Program edisi tidak valid'; end if;
  pos:=0;
  for m in select value from jsonb_array_elements(p->'modules') loop
   pos:=pos+1;
   if m->'lesson'->'week' is distinct from to_jsonb(pos) or m->'published' is distinct from 'true'::jsonb
      or not public.academy_lms_valid_content(m,true,false)
   then raise exception 'Materi edisi tidak valid'; end if;
  end loop;
 end loop;
 select count(*) into missing from unnest(allowed) as a(k) where not exists(select 1 from public.academy_lms_programs where team_id=p_team and template_key=a.k);
 if missing+(select count(*) from public.academy_lms_programs where team_id=p_team)>50 then raise exception 'Batas program tercapai'; end if;
 for p in select value from jsonb_array_elements(p_catalog) loop
  key:=p->>'id';
  if exists(select 1 from public.academy_lms_programs where team_id=p_team and template_key=key) then continue; end if;
  insert into public.academy_lms_programs(team_id,name,description,sequential,template_key) values(p_team,p->>'name',p->>'description',true,key) returning id into pid;
  pos:=0;
  for m in select value from jsonb_array_elements(p->'modules') loop
   pos:=pos+1;
   insert into public.academy_lms_modules(program_id,team_id,position,title,content,published)
   values(pid,p_team,pos,m->'lesson'->>'title',m,true);
  end loop;
  inserted:=inserted+1;
 end loop;
 return inserted;
end $$;
revoke all on function public.academy_lms_seed_edition(uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.academy_lms_seed_edition(uuid,jsonb) to authenticated;
commit;
