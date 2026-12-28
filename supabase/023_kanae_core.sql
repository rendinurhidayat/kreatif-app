-- STUDIO 8 OS Foundation. Apply only to a disposable/staging DB first.
-- Private schema must NOT be exposed in the Supabase Data API.
begin;
create schema kanae_private;
revoke all on schema kanae_private from public, anon, authenticated;
grant usage on schema kanae_private to authenticated;

create table kanae_private.runs (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  actor_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  metrics jsonb not null,
  unique(id,team_id)
);
create index kanae_runs_scope on kanae_private.runs(team_id,actor_id,created_at desc);
create table kanae_private.approvals (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null,
  team_id uuid not null,
  actor_id uuid not null references auth.users(id) on delete cascade,
  agent text not null check (agent in ('project','finance','operations')),
  action text not null check (action in ('review_deadlines','review_invoices','review_tasks')),
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now()+interval '24 hours'),
  decided_at timestamptz,
  decided_by uuid references auth.users(id) on delete cascade,
  check ((agent='project' and action='review_deadlines') or (agent='finance' and action='review_invoices') or (agent='operations' and action='review_tasks')),
  check ((status='pending' and decided_at is null and decided_by is null) or
         (status<>'pending' and decided_at is not null and decided_by is not null)),
  foreign key(run_id,team_id) references kanae_private.runs(id,team_id) on delete cascade,
  unique(run_id,action)
);
create index kanae_approvals_scope on kanae_private.approvals(team_id,actor_id,created_at desc);
-- Each row logs one explicit opt-in attempt (including provider failure).
create table kanae_private.ai_attempts (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references kanae_private.runs(id) on delete cascade,
  actor_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index kanae_ai_quota on kanae_private.ai_attempts(actor_id,created_at);
alter table kanae_private.runs enable row level security;
alter table kanae_private.approvals enable row level security;
alter table kanae_private.ai_attempts enable row level security;
revoke all on all tables in schema kanae_private from public, anon, authenticated;

create function kanae_private.assert_owner(p_team uuid)
returns void language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null or p_team is null or not exists (
    select 1 from public.teams where id=p_team and owner_id=auth.uid()
  ) then raise exception 'Akses khusus pemilik tim' using errcode='42501'; end if;
end $$;

create function kanae_private.snapshot(p_team uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare d date := (now() at time zone 'Asia/Jakarta')::date; m jsonb;
begin
  perform kanae_private.assert_owner(p_team);
  select jsonb_build_object(
    'date_wib', d, 'active_projects', count(*) filter(where p.status not in ('selesai','lunas')),
    'overdue_projects', count(*) filter(where p.status not in ('selesai','lunas') and p.deadline<d),
    'upcoming_projects', count(*) filter(where p.status not in ('selesai','lunas') and p.deadline between d and d+7)
  ) into m from public.projects p where p.team_id=p_team;
  m := m || jsonb_build_object('overdue_tasks', (
    select count(*) from public.tasks t join public.projects p on p.id=t.project_id
    where p.team_id=p_team and p.status not in ('selesai','lunas') and not t.done and t.due_date<d
  ), 'overdue_invoices', (
    select count(*) from public.invoices i join public.projects p on p.id=i.project_id
    where p.team_id=p_team and i.owner_id=auth.uid() and i.status='terkirim' and i.due_date<d
  ));
  return m;
end $$;

create function kanae_private.run(p_team uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_run uuid; m jsonb;
begin
  perform kanae_private.assert_owner(p_team);
  -- Concurrent requests serialize per team to enforce quota and avoid duplicate pending recommendations.
  perform pg_advisory_xact_lock(hashtextextended('kanae-run:'||p_team::text,0));
  if (select count(*) from kanae_private.runs where actor_id=auth.uid() and team_id=p_team and created_at>now()-interval '1 hour') >= 20
  then raise exception 'Batas 20 pemeriksaan per jam tercapai'; end if;
  m := kanae_private.snapshot(p_team);
  insert into kanae_private.runs(team_id,actor_id,metrics) values(p_team,auth.uid(),m) returning id into v_run;
  insert into kanae_private.approvals(run_id,team_id,actor_id,agent,action)
  select v_run,p_team,auth.uid(),v.agent,v.action
  from (values ('project','review_deadlines',(m->>'overdue_projects')::bigint+(m->>'upcoming_projects')::bigint),
               ('finance','review_invoices',(m->>'overdue_invoices')::bigint),
               ('operations','review_tasks',(m->>'overdue_tasks')::bigint)) v(agent,action,n)
  where v.n>0 and not exists (select 1 from kanae_private.approvals a where a.team_id=p_team and a.actor_id=auth.uid() and a.action=v.action and a.status='pending' and a.expires_at>now());
  return jsonb_build_object('id',v_run,'metrics',m);
end $$;

create function kanae_private.dashboard(p_team uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare runs jsonb; approvals jsonb;
begin
  perform kanae_private.assert_owner(p_team);
  select coalesce(jsonb_agg(to_jsonb(r) - 'actor_id' - 'team_id' order by r.created_at desc),'[]'::jsonb)
    into runs from (select * from kanae_private.runs where team_id=p_team and actor_id=auth.uid() order by created_at desc limit 10) r;
  select coalesce(jsonb_agg((to_jsonb(a)-'actor_id'-'team_id') ||
    jsonb_build_object('status',case when a.status='pending' and a.expires_at<=now() then 'expired' else a.status end,
    'metrics',(select r.metrics from kanae_private.runs r where r.id=a.run_id and r.team_id=a.team_id and r.actor_id=a.actor_id))
    order by a.created_at desc),'[]'::jsonb)
    into approvals from (select * from kanae_private.approvals where team_id=p_team and actor_id=auth.uid()
      order by (status='pending' and expires_at>now()) desc,created_at desc limit 40) a;
  return jsonb_build_object('runs',runs,'approvals',approvals);
end $$;

create function kanae_private.decide(p_team uuid,p_id uuid,p_decision text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result kanae_private.approvals;
begin
  perform kanae_private.assert_owner(p_team);
  if p_decision is null or p_decision not in ('approved','rejected') then raise exception 'Keputusan tidak valid'; end if;
  update kanae_private.approvals set status=p_decision,decided_at=now(),decided_by=auth.uid()
    where team_id=p_team and id=p_id and actor_id=auth.uid() and status='pending' and expires_at>now()
    returning * into result;
  if not found then raise exception 'Usulan tidak tersedia, sudah diputuskan, atau kedaluwarsa' using errcode='P0002'; end if;
  -- Deliberately no job/invoice/task writes, emails, payments or connector calls.
  return jsonb_build_object('id',result.id,'status',result.status);
end $$;

create function kanae_private.ai_context(p_team uuid,p_run uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare m jsonb;
begin
  perform kanae_private.assert_owner(p_team);
  perform pg_advisory_xact_lock(hashtextextended('kanae-ai:'||auth.uid()::text,0));
  select metrics into m from kanae_private.runs where id=p_run and team_id=p_team and actor_id=auth.uid();
  if not found then raise exception 'Pemeriksaan tidak tersedia' using errcode='42501'; end if;
  if (select count(*) from kanae_private.ai_attempts where actor_id=auth.uid() and created_at>now()-interval '24 hours')>=10
  then raise exception 'Batas 10 ringkasan AI per 24 jam tercapai'; end if;
  insert into kanae_private.ai_attempts(run_id,actor_id) values(p_run,auth.uid());
  return m;
end $$;

-- Private implementation is not exposed via PostgREST; invoker wrappers are the narrow API.
create function public.kanae_dashboard(p_team uuid) returns jsonb language sql security invoker set search_path='' as $$ select kanae_private.dashboard(p_team) $$;
create function public.kanae_run(p_team uuid) returns jsonb language sql security invoker set search_path='' as $$ select kanae_private.run(p_team) $$;
create function public.kanae_decide(p_team uuid,p_id uuid,p_decision text) returns jsonb language sql security invoker set search_path='' as $$ select kanae_private.decide(p_team,p_id,p_decision) $$;
create function public.kanae_ai_context(p_team uuid,p_run uuid) returns jsonb language sql security invoker set search_path='' as $$ select kanae_private.ai_context(p_team,p_run) $$;
revoke all on all functions in schema kanae_private from public, anon, authenticated;
grant execute on function kanae_private.dashboard(uuid),kanae_private.run(uuid),kanae_private.decide(uuid,uuid,text),kanae_private.ai_context(uuid,uuid) to authenticated;
revoke all on function public.kanae_dashboard(uuid),public.kanae_run(uuid),public.kanae_decide(uuid,uuid,text),public.kanae_ai_context(uuid,uuid) from public,anon,authenticated;
grant execute on function public.kanae_dashboard(uuid),public.kanae_run(uuid),public.kanae_decide(uuid,uuid,text),public.kanae_ai_context(uuid,uuid) to authenticated;
commit;
