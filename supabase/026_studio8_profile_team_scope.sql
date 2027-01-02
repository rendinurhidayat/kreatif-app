-- Additive security policy: self and visible team roster only, no global directory.
-- Keeps existing team roster/profile joins and own-profile updates unchanged.
begin;
create schema if not exists studio8_access_private;
grant usage on schema studio8_access_private to authenticated;
create or replace function studio8_access_private.can_read_profile(p_profile uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (
   p_profile=auth.uid() or exists(
     select 1 from public.teams t
      where (t.owner_id=auth.uid() or exists(select 1 from public.team_members actor where actor.team_id=t.id and actor.user_id=auth.uid()))
        and (t.owner_id=p_profile or exists(select 1 from public.team_members target where target.team_id=t.id and target.user_id=p_profile))
   )
 )
$$;
revoke all on function studio8_access_private.can_read_profile(uuid) from public,anon,authenticated;
grant execute on function studio8_access_private.can_read_profile(uuid) to authenticated;
-- Restrictive policy is ANDed with every permissive SELECT policy (including legacy).
create policy studio8_profile_team_scope on public.profiles as restrictive
 for select to authenticated using (studio8_access_private.can_read_profile(id));
commit;
