-- Only project participants can read; managers can write. Logs are append-only.
alter table public.post_deliverables enable row level security;
alter table public.post_activity_logs enable row level security;

create policy studio8_post_deliverables_read on public.post_deliverables
for select to authenticated
using (public.can_see_project(project_id) or public.can_manage_project(project_id));
create policy studio8_post_deliverables_insert on public.post_deliverables
for insert to authenticated
with check (public.can_manage_project(project_id));
create policy studio8_post_deliverables_update on public.post_deliverables
for update to authenticated
using (public.can_manage_project(project_id))
with check (public.can_manage_project(project_id));

create policy studio8_post_activity_logs_read on public.post_activity_logs
for select to authenticated
using (public.can_see_project(project_id) or public.can_manage_project(project_id));
create policy studio8_post_activity_logs_append on public.post_activity_logs
for insert to authenticated
with check (public.can_manage_project(project_id));

revoke all on public.post_deliverables, public.post_activity_logs from anon;
grant select, insert, update on public.post_deliverables to authenticated;
grant select, insert on public.post_activity_logs to authenticated;
