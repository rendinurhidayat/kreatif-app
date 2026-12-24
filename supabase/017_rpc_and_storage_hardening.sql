-- Restrict execution to the roles that actually use each function.
-- The public client portal intentionally remains callable with an opaque UUID.
revoke execute on function public.add_team_owner(), public.handle_new_user(),
  public.guard_invoice_transaction(), public.jaga_absen()
  from public, anon, authenticated;
revoke execute on function public.can_manage_project(uuid), public.can_see_project(uuid),
  public.is_team_member(uuid), public.is_team_owner(uuid),
  public.invite_member(uuid,text), public.set_portal(uuid,boolean)
  from public, anon;
grant execute on function public.can_manage_project(uuid), public.can_see_project(uuid),
  public.is_team_member(uuid), public.is_team_owner(uuid),
  public.invite_member(uuid,text), public.set_portal(uuid,boolean) to authenticated;
-- RLS helpers are required by policies. Do not revoke the authenticated grant.
-- due_reminders remains service-role only; client_portal remains deliberately public.

-- Prevent direct portal token changes by API roles. The authorized SECURITY DEFINER
-- set_portal RPC continues to work, including revocation.
create or replace function public.guard_project_portal_token()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if current_user in ('authenticated','anon') and
    ((tg_op = 'INSERT' and new.portal_token is not null) or
     (tg_op = 'UPDATE' and new.portal_token is distinct from old.portal_token)) then
    raise exception 'Gunakan pengaturan link klien untuk mengubah token portal.' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke execute on function public.guard_project_portal_token() from public, anon, authenticated;
drop trigger if exists guard_project_portal_token on public.projects;
create trigger guard_project_portal_token before insert or update of portal_token on public.projects
for each row execute function public.guard_project_portal_token();

-- Existing scoped SELECT/INSERT/UPDATE policies remain; no client DELETE on attendance.
drop policy if exists "Akses mandiri untuk anak PKL" on public.attendance;

-- Qualify the outer storage row: unqualified name inside the subquery resolves
-- to teams.name, instead of the actual object path.
drop policy if exists "lihat selfie absen" on storage.objects;
create policy "lihat selfie absen" on storage.objects for select to authenticated
using (
  bucket_id = 'absen' and (
    (storage.foldername(storage.objects.name))[1] = (select auth.uid())::text
    or exists (
      select 1 from public.team_members m join public.teams t on t.id = m.team_id
      where m.user_id::text = (storage.foldername(storage.objects.name))[1]
        and t.owner_id = (select auth.uid())
    )
  )
);
