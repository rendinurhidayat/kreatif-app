import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {randomUUID} from 'node:crypto';
import {initialPrograms,moduleTemplate} from '../src/lib/academy-lms.ts';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
test('024 freezes enrolled curriculum, server DKV grade survives optional modules and denies cross-team access',async()=>{
 const db=new PGlite(),team=randomUUID(),owner=randomUUID(),s1=randomUUID(),s2=randomUUID(),other=randomUUID();
 const rows=async(q,p=[])=> (await db.query(q,p)).rows;
 const role=async(r,u='')=>{await db.exec('reset role');await rows("select set_config('request.jwt.claim.sub',$1,false)",[u]);await db.exec('set role '+r)};
 const fn=async(name,p)=> (await rows('select public.academy_lms_'+name+'('+p.map((_,i)=>'$'+(i+1)).join(',')+') r',p))[0].r;
 try{
 await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create schema storage;
 create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth,storage to authenticated,anon,service_role;grant execute on function auth.uid() to authenticated,anon,service_role;
 create table public.teams(id uuid primary key,owner_id uuid);create table public.team_members(team_id uuid,user_id uuid,role text);create table public.profiles(id uuid primary key,full_name text);
 create function public.is_team_owner(p_team uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.teams where id=p_team and owner_id=auth.uid())$$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,unique(bucket_id,name));
 alter table storage.objects enable row level security;grant select,insert,update,delete on storage.objects to authenticated,anon;
 insert into auth.users values ('${owner}'),('${s1}'),('${s2}'),('${other}');
 insert into public.teams values ('${team}','${owner}');
 insert into public.team_members values ('${team}','${s1}','pkl'),('${team}','${s2}','pkl');
 `);
 for(const migration of ['021_academy_lms_staging.sql','022_academy_lms_live.sql'])await db.exec(readFileSync('supabase/'+migration,'utf8'));
 await role('authenticated',owner);await fn('seed',[team,JSON.stringify(initialPrograms())]);
 let snap=await fn('snapshot',[team]);const prog=snap.programs.find(p=>p.template_key==='dkv'),multi=snap.programs.find(p=>p.template_key==='multimedia');
 const old=await fn('enroll',[team,multi.id,s2,'Existing cohort']);
 await db.exec('reset role');await db.exec(readFileSync('supabase/024_academy_grade_plan_qa.sql','utf8'));
 await role('authenticated',owner);snap=await fn('snapshot',[team]);assert.equal(snap.enrollments.find(e=>e.id===old).grade_plan,null);
 await fn('lock_grade_plan',[team,old]);
 const added=initialPrograms()[1].modules[0];await fn('save_module',[team,multi.id,null,JSON.stringify({...added,lesson:{...added.lesson,title:'Pengayaan cohort'}}),true,null]);
 const sameCohort=await fn('enroll',[team,multi.id,s1,'Existing cohort']);
 snap=await fn('snapshot',[team]);assert.equal(snap.enrollments.find(e=>e.id===sameCohort).grade_plan.modules.length,1);
 const enrollment=await fn('enroll',[team,prog.id,s1,'DKV 2027']);
 snap=await fn('snapshot',[team]);const e=snap.enrollments.find(e=>e.id===enrollment);
 assert.equal(e.grade_plan.policy,'dkv-50-30-10-10');assert.equal(e.grade_plan.modules.length,18);assert.deepEqual(e.grade_summary,{total:18,completed:0,score:null});
 const mods=snap.modules.filter(m=>m.program_id===prog.id);const first=mods[0];
 await assert.rejects(fn('save_module',[team,prog.id,first.id,JSON.stringify({...first.content,sources:[{id:'ref',kind:'reference',title:'Referensi resmi',url:'https://react.dev/learn'}]}),true,first.version]),/terkunci/);
 // Direct synthetic grade fixtures isolate summary from existing submission validation tests.
 await db.exec('reset role');
 for(const [i,m] of mods.entries()){
  const a=randomUUID();
  await rows("insert into public.academy_lms_attempts(id,team_id,program_id,module_id,enrollment_id,version,module_version,note,evidence) values($1,$2,$3,$4,$5,1,$6,'QA synthetic','[{},{},{}]'::jsonb)",[a,team,prog.id,m.id,enrollment,m.version]);
  await rows("insert into public.academy_lms_reviews(attempt_id,team_id,reviewer,decision,score,rubric,feedback) values($1,$2,$3,'lulus',$4,'{}'::jsonb,'QA synthetic')",[a,team,owner,i<15?80:i===15?100:90]);
 }
 await role('authenticated',owner);snap=await fn('snapshot',[team]);assert.equal(snap.enrollments.find(e=>e.id===enrollment).grade_summary.score,88);
 const draft=moduleTemplate('extra',19);draft.lesson.title='Pengayaan draft';
 await fn('save_module',[team,prog.id,null,JSON.stringify(draft),false,null]);
 snap=await fn('snapshot',[team]);assert.equal(snap.enrollments.find(e=>e.id===enrollment).grade_summary.score,88);
 const extra=initialPrograms()[1].modules[0];
 await fn('save_module',[team,prog.id,null,JSON.stringify({...extra,lesson:{...extra.lesson,title:'Pengayaan dipublikasikan'}}),true,null]);
 snap=await fn('snapshot',[team]);assert.equal(snap.enrollments.find(e=>e.id===enrollment).grade_summary.score,88);assert.equal(snap.enrollments.find(e=>e.id===enrollment).grade_summary.total,18);
 await role('authenticated',s1);snap=await fn('snapshot',[team]);assert.equal(snap.enrollments.length,2);assert.equal(snap.enrollments.find(e=>e.id===enrollment).grade_summary.score,88);
 await assert.rejects(fn('lock_grade_plan',[team,old]),/Akses mentor/);await assert.rejects(rows('select academy_private.grade_summary($1)',[old]),/permission denied/);
 await role('authenticated',other);await assert.rejects(fn('snapshot',[team]),/Akses Academy/);
 await db.exec('reset role');await assert.rejects(rows("update public.academy_lms_enrollments set grade_plan=null where id=$1",[enrollment]),/tidak dapat diubah/);
 }finally{await db.close();}
});
