import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
const {PGlite}=await import(process.env.PGLITE_MODULE??'@electric-sql/pglite');
test('Kanae migration: isolation, scope, decision lifecycle, quota and no business mutations',async()=>{
  const db=new PGlite(),owner=randomUUID(),crew=randomUUID(),pkl=randomUUID(),other=randomUUID(),team=randomUUID(),team2=randomUUID(),job=randomUUID(),job2=randomUUID(),done=randomUUID();
  const query=async(s,p=[])=> (await db.query(s,p)).rows;
  const call=async(s,p=[])=> (await query('select '+s+' as r',p))[0].r;
  async function role(r,uid=''){await db.exec('reset role');await query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role '+r);}
  try{
    await db.exec(`
      create role anon;create role authenticated;create schema auth;
      grant usage on schema auth to anon,authenticated;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create table public.teams(id uuid primary key,owner_id uuid not null references auth.users(id));
      create table public.team_members(team_id uuid,user_id uuid,role text);
      create table public.projects(id uuid primary key,team_id uuid,status text,deadline date);
      create table public.tasks(project_id uuid,done boolean,due_date date);
      create table public.invoices(owner_id uuid,project_id uuid,status text,due_date date);
      insert into auth.users values ('${owner}'),('${crew}'),('${pkl}'),('${other}');
      insert into public.teams values ('${team}','${owner}'),('${team2}','${other}');
      insert into public.team_members values ('${team}','${crew}','member'),('${team}','${pkl}','pkl');
      insert into public.projects values ('${job}','${team}','editing',current_date-10),('${job2}','${team2}','editing',current_date-10),('${done}','${team}','selesai',current_date-10);
      insert into public.tasks values ('${job}',false,current_date-10),('${job}',true,current_date-10),('${job2}',false,current_date-10),('${done}',false,current_date-10);
      insert into public.invoices values ('${owner}','${job}','terkirim',current_date-10),('${owner}','${job2}','terkirim',current_date-10),('${other}','${job}','terkirim',current_date-10),('${owner}',null,'terkirim',current_date-10),('${owner}','${job}','lunas',current_date-10);
      alter table public.teams enable row level security;
      grant select on public.teams to authenticated;
      create policy own_team on public.teams for select to authenticated using(owner_id=auth.uid());
    `);
    await db.exec(readFileSync('supabase/023_kanae_core.sql','utf8'));
    await role('anon');await assert.rejects(call('public.kanae_dashboard($1)',[team]),/permission denied/);
    for(const uid of [crew,pkl,other]){await role('authenticated',uid);await assert.rejects(call('public.kanae_run($1)',[team]),/Akses khusus/);}
    await role('authenticated',owner);
    assert.deepEqual(await call('public.kanae_dashboard($1)',[team]),{runs:[],approvals:[]});
    const r=await call('public.kanae_run($1)',[team]);
    assert.equal(r.metrics.active_projects,1);assert.equal(r.metrics.overdue_projects,1);assert.equal(r.metrics.overdue_tasks,1);assert.equal(r.metrics.overdue_invoices,1);
    let d=await call('public.kanae_dashboard($1)',[team]);assert.equal(d.approvals.length,3);
    assert.equal(d.approvals.filter(a=>a.status==='pending').length,3);
    await call('public.kanae_run($1)',[team]);d=await call('public.kanae_dashboard($1)',[team]);assert.equal(d.approvals.length,3);
    await assert.rejects(query('update kanae_private.approvals set status=\'approved\''),/permission denied/);
    await assert.rejects(query('select * from kanae_private.runs'),/permission denied/);
    await assert.rejects(call('public.kanae_decide($1,$2,$3)',[team,d.approvals[0].id,'execute']),/Keputusan/);
    await role('authenticated',other);
    await assert.rejects(call('public.kanae_decide($1,$2,$3)',[team2,d.approvals[0].id,'approved']),/tidak tersedia/);
    await assert.rejects(call('public.kanae_ai_context($1,$2)',[team2,r.id]),/tidak tersedia/);
    await role('authenticated',owner);
    const a=d.approvals[0],b=d.approvals[1],c=d.approvals[2];
    assert.equal((await call('public.kanae_decide($1,$2,$3)',[team,a.id,'approved'])).status,'approved');
    await assert.rejects(call('public.kanae_decide($1,$2,$3)',[team,a.id,'rejected']),/sudah diputuskan/);
    assert.equal((await call('public.kanae_decide($1,$2,$3)',[team,b.id,'rejected'])).status,'rejected');
    await db.exec('reset role');await query("update kanae_private.approvals set expires_at=now()-interval '1 second' where id=$1",[c.id]);
    await role('authenticated',owner);
    await assert.rejects(call('public.kanae_decide($1,$2,$3)',[team,c.id,'approved']),/kedaluwarsa/);
    d=await call('public.kanae_dashboard($1)',[team]);assert.equal(d.approvals.find(x=>x.id===c.id).status,'expired');
    for(let i=0;i<10;i++)assert.deepEqual(await call('public.kanae_ai_context($1,$2)',[team,r.id]),r.metrics);
    await assert.rejects(call('public.kanae_ai_context($1,$2)',[team,r.id]),/Batas 10/);
    await db.exec('reset role');
    assert.equal((await query('select count(*)::int n from public.projects'))[0].n,3);
    assert.equal((await query('select count(*)::int n from public.tasks'))[0].n,4);
    assert.equal((await query("select count(*)::int n from public.invoices where status='terkirim'"))[0].n,4);
    await role('authenticated',owner);
    for(let i=0;i<18;i++) await call('public.kanae_run($1)',[team]);
    await assert.rejects(call('public.kanae_run($1)',[team]),/Batas 20/);
  }finally{await db.close();}
});
