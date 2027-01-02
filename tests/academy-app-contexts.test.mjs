import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
test('standalone access: owner, PKL, staff, unrelated and anon',async()=>{
 const db=new PGlite();
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table public.teams(id uuid primary key,name text,owner_id uuid);
 create table public.team_members(team_id uuid,user_id uuid,role text);
 insert into public.teams values ('${id(1)}','A','${id(3)}'),('${id(2)}','B','${id(4)}');
 insert into public.team_members values ('${id(1)}','${id(5)}','pkl'),('${id(1)}','${id(6)}','member'),('${id(2)}','${id(5)}','pkl');`);
 await db.exec(await readFile(new URL('../supabase/024_academy_app_contexts.sql',import.meta.url),'utf8'));
 for(const [actor,expected] of [[3,['owner']],[4,['owner']],[5,['pkl','pkl']],[6,[]],[7,[]]]) {
 await db.exec(`reset role;set role authenticated;select set_config('request.jwt.claim.sub','${id(actor)}',false)`);
 assert.deepEqual((await db.query('select role from public.academy_app_contexts()')).rows.map(x=>x.role),expected);
 }
 await db.exec('reset role;set role anon');
 await assert.rejects(db.query('select * from public.academy_app_contexts()'),/permission denied/);
 }finally{await db.close();}
});
