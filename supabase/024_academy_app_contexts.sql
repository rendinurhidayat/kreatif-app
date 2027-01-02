-- Staging pilot: no new privileges and no data mutation. Explicit context list.
begin;
create function public.academy_app_contexts()
returns table(team_id uuid,team_name text,role text)
language sql stable security definer set search_path='' as $$
 select t.id,t.name,case when t.owner_id=auth.uid() then 'owner' else 'pkl' end
 from public.teams t
 where auth.uid() is not null and
 (t.owner_id=auth.uid() or exists(select 1 from public.team_members m where m.team_id=t.id and m.user_id=auth.uid() and m.role='pkl'))
 order by t.name,t.id
$$;
revoke all on function public.academy_app_contexts() from public,anon,authenticated;
grant execute on function public.academy_app_contexts() to authenticated;
commit;
