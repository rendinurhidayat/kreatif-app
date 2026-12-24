-- Keep the ownership identity immutable for browser/API roles, even if an
-- assigned teammate has RLS permission to update other project fields.
-- Administrative maintenance and FK ON DELETE SET NULL remain possible.
create or replace function public.guard_project_identity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon')
     and (new.created_by is distinct from old.created_by
          or new.team_id is distinct from old.team_id) then
    raise exception 'Identitas pembuat dan tim job tidak dapat diubah.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke execute on function public.guard_project_identity() from public, anon, authenticated;

drop trigger if exists guard_project_identity on public.projects;
create trigger guard_project_identity
before update of created_by, team_id on public.projects
for each row execute function public.guard_project_identity();
