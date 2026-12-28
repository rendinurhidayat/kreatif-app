// Run against isolated PGlite only (never production): PGLITE_MODULE=/path/to/pglite/dist/index.js node --test ...
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const id=(n)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const [t1,t2,owner,other,s1,s2,p1,p2,c1,c2,m1,m2,m3,e1,e2,a1,a2]=Array.from({length:17},(_,i)=>id(i+1));
const q=x=>"'"+x+"'";
test('isolated database: tenant linkage, RLS, draft visibility and denied grading writes',async()=>{
 const db=new PGlite();
 try {
 await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated,anon; grant execute on function auth.uid() to authenticated,anon;
 create table public.teams(id uuid primary key, owner uuid);
 create function public.is_team_owner(p_team uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.teams where id=p_team and owner=auth.uid())$$;
 insert into auth.users values (${q(owner)}),(${q(other)}),(${q(s1)}),(${q(s2)});
 insert into public.teams values (${q(t1)},${q(owner)}),(${q(t2)},${q(other)});`);
 await db.exec(await readFile(new URL('../supabase/021_academy_lms_staging.sql',import.meta.url),'utf8'));
 await db.exec(`insert into academy_lms_programs(id,team_id,name) values (${q(p1)},${q(t1)},'Program A'),(${q(p2)},${q(t2)},'Program B');
 insert into academy_lms_cohorts(id,team_id,program_id,name) values (${q(c1)},${q(t1)},${q(p1)},'Cohort A'),(${q(c2)},${q(t2)},${q(p2)},'Cohort B');
 insert into academy_lms_modules(id,team_id,program_id,position,title,published) values (${q(m1)},${q(t1)},${q(p1)},1,'Module A',true),(${q(m2)},${q(t1)},${q(p1)},2,'Draft A',false),(${q(m3)},${q(t2)},${q(p2)},1,'Module B',true);
 insert into academy_lms_enrollments(id,team_id,program_id,cohort_id,user_id) values (${q(e1)},${q(t1)},${q(p1)},${q(c1)},${q(s1)}),(${q(e2)},${q(t2)},${q(p2)},${q(c2)},${q(s2)});
 insert into academy_lms_resources(team_id,program_id,module_id,kind,title,url) values (${q(t1)},${q(p1)},${q(m1)},'reference','Public source','https://react.dev/learn'),(${q(t1)},${q(p1)},${q(m2)},'reference','Draft source','https://react.dev/learn');
 insert into academy_lms_attempts(id,team_id,program_id,module_id,enrollment_id,version,module_version,note,evidence) values (${q(a1)},${q(t1)},${q(p1)},${q(m1)},${q(e1)},1,1,'a','[1,2,3]'),(${q(a2)},${q(t2)},${q(p2)},${q(m3)},${q(e2)},1,1,'b','[1,2,3]');
 insert into academy_lms_reviews(attempt_id,team_id,reviewer,decision,score,rubric,feedback) values (${q(a1)},${q(t1)},${q(owner)},'lulus',100,'{}','Good'),(${q(a2)},${q(t2)},${q(other)},'lulus',100,'{}','Good');`);
 const user=async u=>db.exec(`reset role; set role authenticated; select set_config('request.jwt.claim.sub',${q(u)},false)`);
 const count=async rel=>Number((await db.query('select count(*)::int n from public.academy_lms_'+rel)).rows[0].n);
 await user(s1);
 for(const relation of ['programs','cohorts','enrollments','modules','resources','attempts','reviews'])assert.equal(await count(relation),1,relation);
 assert.equal((await db.query('select id from academy_lms_modules')).rows[0].id,m1);
 assert.equal((await db.query('update academy_lms_modules set published=true returning id')).rows.length,0);
 await assert.rejects(db.exec('insert into academy_lms_attempts default values'),/permission denied/i);
 await assert.rejects(db.exec('update academy_lms_reviews set score=100'),/permission denied/i);
 await user(owner);assert.equal(await count('modules'),2);assert.equal(await count('reviews'),1);
 await assert.rejects(db.exec(`insert into academy_lms_modules(team_id,program_id,position,title) values (${q(t1)},${q(p2)},9,'cross tenant')`),/foreign key/i);
 await assert.rejects(db.exec(`insert into academy_lms_programs(team_id,name) values (${q(t2)},'unauthorized')`),/row-level security/i);
 await db.exec(`update academy_lms_enrollments set active=false where id=${q(e1)}`);
 await user(s1);assert.equal(await count('programs'),0);assert.equal(await count('attempts'),0);
 await db.exec("reset role; set role anon; select set_config('request.jwt.claim.sub','',false)");
 await assert.rejects(db.exec('select * from academy_lms_programs'),/permission denied/i);
 } finally {await db.close();}
});
