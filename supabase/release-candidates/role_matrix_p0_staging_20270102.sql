-- REVIEW ONLY: captured from staging migration 20270102042837. Not applied to production.
-- Requires separate approval, verified backup/restore, and dual-role/account-scoped finance decision.

-- STUDIO 8 role matrix P0 candidate. Staging QA only; do not replay earlier migrations.
create schema if not exists studio8_access_private;
revoke all on schema studio8_access_private from public,anon;
grant usage on schema studio8_access_private to authenticated;
create or replace function studio8_access_private.is_pkl_account()
returns boolean language sql stable security definer set search_path='' as $studio8$
 select auth.uid() is not null and exists(select 1 from public.team_members m where m.user_id=auth.uid() and m.role='pkl');
$studio8$;
revoke all on function studio8_access_private.is_pkl_account() from public,anon;
grant execute on function studio8_access_private.is_pkl_account() to authenticated;
-- Actual owner is the sole job manager until delegated roles exist.
create or replace function public.can_manage_project(pid uuid)
returns boolean language sql stable security definer set search_path='' as $studio8$
 select auth.uid() is not null and exists(select 1 from public.projects p join public.teams t on t.id=p.team_id where p.id=pid and t.owner_id=auth.uid());
$studio8$;
create or replace function public.can_see_project(pid uuid)
returns boolean language sql stable security definer set search_path='' as $studio8$
 select auth.uid() is not null and exists(
   select 1 from public.projects p where p.id=pid and (
   public.is_team_owner(p.team_id) or exists(
     select 1 from public.team_members m where m.team_id=p.team_id and m.user_id=auth.uid() and
     ((m.role is distinct from 'pkl' and p.created_by=auth.uid())
      or exists(select 1 from public.project_crew c where c.project_id=p.id and c.user_id=auth.uid())
      or exists(select 1 from public.tasks t where t.project_id=p.id and t.assignee=auth.uid())))));
$studio8$;
create or replace function studio8_access_private.can_edit_progress(pid uuid)
returns boolean language sql stable security definer set search_path='' as $studio8$
 select auth.uid() is not null and (public.can_manage_project(pid) or exists(
 select 1 from public.projects p join public.team_members m on m.team_id=p.team_id where p.id=pid and m.user_id=auth.uid() and m.role is distinct from 'pkl' and public.can_see_project(pid)));
$studio8$;
revoke all on function studio8_access_private.can_edit_progress(uuid) from public,anon;
grant execute on function studio8_access_private.can_edit_progress(uuid) to authenticated;
drop policy "lihat job sendiri" on public.projects;
create policy "studio8 project read" on public.projects for select to authenticated using (public.can_see_project(id));
drop policy "buat job di tim" on public.projects;
create policy "studio8 project create owner" on public.projects for insert to authenticated with check (public.is_team_owner(team_id) and created_by=auth.uid() and not (select studio8_access_private.is_pkl_account()));
drop policy "hapus job sendiri" on public.projects;
create policy "studio8 project delete owner" on public.projects for delete to authenticated using (public.can_manage_project(id));
drop policy "ubah job sendiri" on public.projects;
create policy "studio8 project progress update" on public.projects for update to authenticated using (studio8_access_private.can_edit_progress(id)) with check (studio8_access_private.can_edit_progress(id));
create or replace function studio8_access_private.guard_project_progress()
returns trigger language plpgsql set search_path='' as $studio8$
begin
 if current_user not in ('authenticated','anon') or public.can_manage_project(old.id) then return new; end if;
 if not studio8_access_private.can_edit_progress(old.id) or
   (to_jsonb(new) - array['status','post_stage','storage_location','backup_status','culling_deadline','post_deadline','preview_url','drive_url','revision_count','notes','links']) is distinct from
   (to_jsonb(old) - array['status','post_stage','storage_location','backup_status','culling_deadline','post_deadline','preview_url','drive_url','revision_count','notes','links'])
   or (new.status is distinct from old.status and (new.status='lunas' or old.status='lunas')) then
   raise exception 'Hanya pengelola job yang boleh mengubah data inti dan status pembayaran.' using errcode='42501';
 end if;
 return new;
end $studio8$;
revoke all on function studio8_access_private.guard_project_progress() from public,anon,authenticated;
create trigger guard_project_progress before update on public.projects for each row execute function studio8_access_private.guard_project_progress();
-- Tugas: hanya owner membuat/menetapkan/menghapus. Assignee dapat menandai selesai.
drop policy "tugas job sendiri" on public.tasks;
create policy "studio8 task read" on public.tasks for select to authenticated using (public.can_see_project(project_id));
create policy "studio8 task owner create" on public.tasks for insert to authenticated with check (public.can_manage_project(project_id));
create policy "studio8 task owner delete" on public.tasks for delete to authenticated using (public.can_manage_project(project_id));
create policy "studio8 task assignee update" on public.tasks for update to authenticated
 using (public.can_manage_project(project_id) or (assignee=auth.uid() and public.can_see_project(project_id)))
 with check (public.can_manage_project(project_id) or (assignee=auth.uid() and public.can_see_project(project_id)));
create or replace function studio8_access_private.guard_task_progress()
returns trigger language plpgsql set search_path='' as $studio8$
begin
 if current_user not in ('authenticated','anon') or public.can_manage_project(old.project_id) then return new; end if;
 if old.assignee is distinct from auth.uid() or (to_jsonb(new)-'done') is distinct from (to_jsonb(old)-'done') then
   raise exception 'Hanya status selesai tugas sendiri yang dapat diubah.' using errcode='42501';
 end if;
 return new;
end $studio8$;
revoke all on function studio8_access_private.guard_task_progress() from public,anon,authenticated;
create trigger guard_task_progress before update on public.tasks for each row execute function studio8_access_private.guard_task_progress();
-- Checklist gear: assigned non-PKL may toggle done; owner manages records.
drop policy "alat job" on public.project_gear;
create policy "studio8 gear read" on public.project_gear for select to authenticated using(public.can_see_project(project_id));
create policy "studio8 gear insert" on public.project_gear for insert to authenticated with check(public.can_manage_project(project_id));
create policy "studio8 gear delete" on public.project_gear for delete to authenticated using(public.can_manage_project(project_id));
create policy "studio8 gear update" on public.project_gear for update to authenticated using(studio8_access_private.can_edit_progress(project_id)) with check(studio8_access_private.can_edit_progress(project_id));
create or replace function studio8_access_private.guard_gear_progress()
returns trigger language plpgsql set search_path='' as $studio8$
begin
 if current_user not in ('authenticated','anon') or public.can_manage_project(old.project_id) then return new; end if;
 if (to_jsonb(new)-'done') is distinct from (to_jsonb(old)-'done') then raise exception 'Hanya status checklist yang dapat diubah.' using errcode='42501'; end if;
 return new;
end $studio8$;
revoke all on function studio8_access_private.guard_gear_progress() from public,anon,authenticated;
create trigger guard_gear_progress before update on public.project_gear for each row execute function studio8_access_private.guard_gear_progress();
alter policy studio8_post_deliverables_update on public.post_deliverables using(studio8_access_private.can_edit_progress(project_id)) with check(studio8_access_private.can_edit_progress(project_id));
create or replace function studio8_access_private.guard_deliverable_progress()
returns trigger language plpgsql set search_path='' as $studio8$
begin
 if current_user not in ('authenticated','anon') or public.can_manage_project(old.project_id) then return new; end if;
 if (to_jsonb(new)-array['is_done','updated_at']) is distinct from (to_jsonb(old)-array['is_done','updated_at']) then raise exception 'Hanya status deliverable yang dapat diubah.' using errcode='42501'; end if;
 return new;
end $studio8$;
revoke all on function studio8_access_private.guard_deliverable_progress() from public,anon,authenticated;
create trigger guard_deliverable_progress before update on public.post_deliverables for each row execute function studio8_access_private.guard_deliverable_progress();
-- Finance tables are account-scoped (not workspace-scoped). Active PKL membership
-- conservatively denies the entire module; never delete previously owned records.
create policy studio8_deny_pkl_finance on public.transactions as restrictive for all to authenticated using (not (select studio8_access_private.is_pkl_account())) with check (not (select studio8_access_private.is_pkl_account()));
create policy studio8_deny_pkl_finance on public.invoices as restrictive for all to authenticated using (not (select studio8_access_private.is_pkl_account())) with check (not (select studio8_access_private.is_pkl_account()));
create policy studio8_deny_pkl_finance on public.debts as restrictive for all to authenticated using (not (select studio8_access_private.is_pkl_account())) with check (not (select studio8_access_private.is_pkl_account()));
create policy studio8_deny_pkl_finance on public.business_settings as restrictive for all to authenticated using (not (select studio8_access_private.is_pkl_account())) with check (not (select studio8_access_private.is_pkl_account()));
create policy studio8_deny_pkl_finance on public.packages as restrictive for all to authenticated using (not (select studio8_access_private.is_pkl_account())) with check (not (select studio8_access_private.is_pkl_account()));
create policy studio8_deny_pkl_finance on public.crew_fees as restrictive for all to authenticated using (not (select studio8_access_private.is_pkl_account())) with check (not (select studio8_access_private.is_pkl_account()));
create policy studio8_pkl_no_team_create on public.teams as restrictive for insert to authenticated with check (not (select studio8_access_private.is_pkl_account()));
-- Existing service-only reminder delivery: suppress finance module notifications to active PKL.
create or replace function public.due_reminders()
returns table(user_id uuid,title text,body text,url text) language sql stable security definer set search_path='' as $studio8$
 select r.* from public.due_reminders_pre_booking() r
 where not ((r.url like '/invoice/%' or r.url='/hutang') and exists(select 1 from public.team_members m where m.user_id=r.user_id and m.role='pkl'))
 union all
 select distinct t.owner_id,'Booking perlu ditinjau'::text,'Buka STUDIO 8 untuk melihat permintaan.'::text,'/booking-admin'::text
 from public.booking_requests b join public.teams t on t.id=b.team_id
 where (b.status='pending' or (b.status in ('awaiting_dp','confirmed') and b.reschedule_result='pending'))
 and exists(select 1 from public.push_subscriptions sub where sub.user_id=t.owner_id);
$studio8$;
revoke execute on function public.due_reminders() from public,anon,authenticated;

-- Never assign a task to a person outside the task's workspace.
create or replace function studio8_access_private.guard_task_assignment()
returns trigger language plpgsql set search_path='' as $studio8$
begin
 if current_user in ('authenticated','anon') and new.assignee is not null
    and (tg_op='INSERT' or new.assignee is distinct from old.assignee or new.project_id is distinct from old.project_id)
    and not exists(select 1 from public.projects p join public.team_members m on m.team_id=p.team_id where p.id=new.project_id and m.user_id=new.assignee)
 then raise exception 'Penerima tugas harus anggota tim job.' using errcode='42501'; end if;
 return new;
end $studio8$;
revoke all on function studio8_access_private.guard_task_assignment() from public,anon,authenticated;
create trigger guard_task_assignment before insert or update of assignee,project_id on public.tasks for each row execute function studio8_access_private.guard_task_assignment();
create or replace function public.set_portal(pid uuid,enabled boolean)
returns uuid language plpgsql security definer set search_path='' as $studio8$
declare token uuid; begin
 if not public.can_manage_project(pid) then raise exception 'Hanya pemilik tim yang bisa mengelola link klien.'; end if;
 update public.projects set portal_token=case when enabled then coalesce(portal_token,gen_random_uuid()) else null end where id=pid returning portal_token into token;
 return token;
end $studio8$;
