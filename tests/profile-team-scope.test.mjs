import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const uuid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
test('profile directory: self and same team only, no global roster',async()=>{
 const db=new PGlite();
 try {
  await db.exec(`create role anon;create role authenticated;create schema auth;
  create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
  grant usage on schema auth to authenticated;
  create table public.profiles(id uuid primary key,full_name text);
  create table public.teams(id uuid primary key,owner_id uuid);
  create table public.team_members(team_id uuid,user_id uuid,role text);
  alter table public.profiles enable row level security;
  grant select,update on public.profiles to authenticated;
  create policy legacy on public.profiles for select to authenticated using(true);
  create policy self_update on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
  insert into public.profiles values ${[1,2,3,4,5,6].map(n=>`('${uuid(n)}','fixture')`).join(',')};
  insert into public.teams values ('${uuid(10)}','${uuid(1)}'),('${uuid(11)}','${uuid(4)}');
  insert into public.team_members values ('${uuid(10)}','${uuid(2)}','member'),('${uuid(10)}','${uuid(3)}','pkl'),('${uuid(11)}','${uuid(5)}','pkl');`);
  await db.exec(await readFile(new URL('../supabase/026_studio8_profile_team_scope.sql',import.meta.url),'utf8'));
  for(const [actor,expected] of [[1,[1,2,3]],[2,[1,2,3]],[3,[1,2,3]],[4,[4,5]],[5,[4,5]],[6,[6]]]){
   await db.exec(`reset role;set role authenticated;select set_config('request.jwt.claim.sub','${uuid(actor)}',false)`);
   assert.deepEqual((await db.query('select id from public.profiles order by id')).rows.map(x=>x.id),expected.map(uuid));
   assert.equal((await db.query("update public.profiles set full_name='updated' where id=$1 returning id",[uuid(actor)])).rows.length,1);
   assert.equal((await db.query("update public.profiles set full_name='forged' where id<>$1 returning id",[uuid(actor)])).rows.length,0);
  }
  await db.exec('reset role;set role anon');
  await assert.rejects(db.query('select id from public.profiles'),/permission denied/);
 } finally {await db.close();}
});
