-- Run only in a rollback transaction, after applying 017 within that transaction.
-- Synthetic identifiers are generated at runtime and no customer data is queried.
do $test$
declare
  own uuid := gen_random_uuid();
  crew uuid := gen_random_uuid();
  stranger uuid := gen_random_uuid();
  tm uuid := gen_random_uuid();
  job uuid := gen_random_uuid();
  tok uuid;
  obj text := crew::text || '/qa-rollback.jpg';
  n integer;
begin
  if has_function_privilege('anon','public.invite_member(uuid,text)','execute')
      or has_function_privilege('anon','public.set_portal(uuid,boolean)','execute')
      or has_function_privilege('authenticated','public.handle_new_user()','execute')
      or has_function_privilege('anon','public.can_see_project(uuid)','execute') then
    raise exception 'Unexpected public RPC grant';
  end if;
  if not has_function_privilege('anon','public.client_portal(uuid)','execute')
      or not has_function_privilege('authenticated','public.can_see_project(uuid)','execute') then
    raise exception 'Required RPC grant missing';
  end if;
  insert into auth.users(id,email) values
    (own,own::text||'@example.invalid'), (crew,crew::text||'@example.invalid'), (stranger,stranger::text||'@example.invalid');
  insert into public.profiles(id,full_name) values (own,'QA owner'),(crew,'QA crew'),(stranger,'QA outsider') on conflict do nothing;
  insert into public.teams(id,name,owner_id) values(tm,'QA rollback team',own);
  insert into public.team_members(team_id,user_id) values(tm,crew) on conflict do nothing;
  insert into public.projects(id,team_id,created_by,title) values(job,tm,own,'QA rollback job');
  insert into public.project_crew(project_id,user_id) values(job,crew);
  insert into public.attendance(user_id,date,status,logbook) values(crew,current_date,'izin','QA rollback');
  insert into storage.objects(bucket_id,name) values('absen',obj);

  perform set_config('request.jwt.claim.sub',crew::text,true);
  execute 'set local role authenticated';
  update public.projects set title='QA normal edit' where id=job;
  if not found then raise exception 'Crew edit regression'; end if;
  begin
    update public.projects set portal_token=gen_random_uuid() where id=job;
    raise exception 'Crew changed token';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.projects set created_by=crew where id=job;
    raise exception 'Crew changed ownership';
  exception when insufficient_privilege then null;
  end;
  select count(*) into n from storage.objects where bucket_id='absen' and name=obj;
  if n<>1 then raise exception 'Own selfie denied'; end if;
  delete from public.attendance where user_id=crew;
  if found then raise exception 'Attendance deletion still possible'; end if;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub',own::text,true);
  execute 'set local role authenticated';
  select public.set_portal(job,true) into tok;
  if tok is null then raise exception 'Owner portal creation failed'; end if;
  select count(*) into n from storage.objects where bucket_id='absen' and name=obj;
  if n<>1 then raise exception 'Owner selfie denied'; end if;
  select count(*) into n from public.attendance where user_id=crew;
  if n<>1 then raise exception 'Owner attendance denied'; end if;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub',stranger::text,true);
  execute 'set local role authenticated';
  select count(*) into n from storage.objects where bucket_id='absen' and name=obj;
  if n<>0 then raise exception 'Outsider selfie access'; end if;
  select count(*) into n from public.attendance where user_id=crew;
  if n<>0 then raise exception 'Outsider attendance access'; end if;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub','',true);
  execute 'set local role anon';
  if public.client_portal(tok) is null then raise exception 'Public portal regression'; end if;
  execute 'reset role';
  perform set_config('request.jwt.claim.sub',own::text,true);
  execute 'set local role authenticated';
  perform public.set_portal(job,false);
  if public.client_portal(tok) is not null then raise exception 'Portal revocation failed'; end if;
  execute 'reset role';
  perform set_config('request.jwt.claim.sub','',true);
end
$test$;
