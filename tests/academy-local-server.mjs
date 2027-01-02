// Isolated test transport: PGlite executes the real SQL. Auth, Storage HTTP and
// AI providers are test doubles. Never bind publicly or point this at production.
import {createServer} from 'node:http';
import {initialPrograms} from '../src/lib/academy-lms.ts';
import {readFile} from 'node:fs/promises';
import {evidenceRequests,supportedBytes,sha256} from '../supabase/functions/_shared/academy-validation.ts';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite(),id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),[team,owner,student]=[1,2,3].map(id);
const q=x=>"'"+x+"'";
await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; create schema storage;
 create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth,storage to authenticated,anon,service_role; grant execute on function auth.uid() to authenticated,anon,service_role;
 create table public.teams(id uuid primary key,owner_id uuid,name text,created_at timestamptz default now()); create table public.team_members(team_id uuid,user_id uuid,role text); create table public.profiles(id uuid primary key,full_name text);
 create function public.is_team_owner(p_team uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.teams where id=p_team and owner_id=auth.uid())$$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,unique(bucket_id,name));
 alter table storage.objects enable row level security; grant select,insert,update,delete on storage.objects to authenticated,anon;
 insert into auth.users values (${q(owner)}),(${q(student)});
 insert into public.profiles values (${q(owner)},'Mentor Demo'),(${q(student)},'Siswa Demo');
 insert into public.teams(id,owner_id,name) values (${q(team)},${q(owner)},'Studio Test');
 insert into public.team_members values (${q(team)},${q(student)},'pkl');`);
for(const path of ['021_academy_lms_staging.sql','022_academy_lms_live.sql','023_academy_lms_edition_2027.sql','024_academy_app_contexts.sql','025_academy_canonical_evidence_paths.sql'])await db.exec(await readFile(new URL('../supabase/'+path,import.meta.url),'utf8'));
const role=async (user,role='authenticated')=>db.exec(`reset role; set role ${role}; select set_config('request.jwt.claim.sub',${q(user||'')},false)`);
const allowed=new Set(['snapshot','seed','seed_edition','create_program','save_module','enroll','activity_save','check_submission','review','tutor_context','commit_submission']);
async function rpc(name,body){
 if(!allowed.has(name)||(!body||typeof body!=='object')||Object.keys(body).some(key=>!/^p_[a-z_]+$/.test(key)))throw Error('Unsupported RPC');
 const entries=Object.entries(body),params=entries.map(([,v])=>v!==null&&typeof v==='object'?JSON.stringify(v):v);
 return (await db.query('select public.academy_lms_'+name+'('+entries.map(([k],i)=>k+'=> $'+(i+1)).join(',')+') result',params)).rows[0].result;
}
if(process.env.ACADEMY_STANDALONE_QA==='1'){await role(owner);await rpc('seed',{p_team:team,p_catalog:initialPrograms()});await db.exec('reset role');}
const files=new Map();
const handle=async(req,res)=>{
 res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS,HEAD');res.setHeader('Access-Control-Allow-Headers','authorization,apikey,content-type,x-client-info,x-upsert,x-client-platform,x-client-version,prefer,accept,range,content-profile,accept-profile');res.setHeader('Access-Control-Expose-Headers','content-range');res.setHeader('Content-Type','application/json');
 const json=(status,body)=>{res.writeHead(status);res.end(JSON.stringify(body));};
 if(req.method==='OPTIONS'){res.writeHead(204);res.end();return;}
 const url=new URL(req.url,'http://127.0.0.1'),auth=req.headers.authorization??'';
 let actor='';try{actor=JSON.parse(Buffer.from(auth.split('.')[1],'base64url').toString()).sub;}catch{}
 if(![owner,student].includes(actor))return json(401,{message:'test auth missing',code:'42501'});
 let chunks=[];for await(const chunk of req)chunks.push(chunk);const bytes=Buffer.concat(chunks);
 if(bytes.length>12*1024*1024)return json(413,{error:'file too large'});
 let body={};if(bytes.length&&String(req.headers['content-type']).includes('json')){try{body=JSON.parse(bytes.toString());}catch{return json(400,{message:'invalid JSON'});}}
 try{
  await role(actor);
  if(url.pathname==='/auth/v1/user')return json(200,{id:actor,email:actor===owner?'mentor@example.invalid':'student@example.invalid',aud:'authenticated',role:'authenticated',user_metadata:{full_name:actor===owner?'Mentor Demo':'Siswa Demo'},app_metadata:{provider:'google'},created_at:'2027-01-01T00:00:00Z'});
  if(url.pathname==='/rest/v1/teams')return json(200,[{id:team,owner_id:owner,name:'Studio Test',created_at:'2027-01-01T00:00:00Z'}]);
  if(url.pathname==='/rest/v1/team_members')return json(200,{role:'pkl',user_id:student,team_id:team});
  if(url.pathname==='/rest/v1/rpc/academy_app_contexts')return json(200,(await db.query('select * from public.academy_app_contexts()')).rows);
  if(url.pathname.startsWith('/rest/v1/rpc/academy_lms_')){
   const name=url.pathname.split('academy_lms_')[1];if(name==='commit_submission')return json(403,{message:'service only',code:'42501'});
   return json(200,await rpc(name,body));
  }
  if(url.pathname.startsWith('/storage/v1/object/academy-evidence/')&&req.method==='POST'){
   const path=decodeURIComponent(url.pathname.slice('/storage/v1/object/academy-evidence/'.length));
   await db.query("insert into storage.objects(bucket_id,name) values ('academy-evidence',$1)",[path]);files.set(path,bytes);return json(200,{Key:'academy-evidence/'+path});
  }
  if(url.pathname==='/functions/v1/academy-submit'){
   const args={p_team:body.team,p_enrollment:body.enrollment,p_module:body.module,p_version:body.version};
   if(!await rpc('check_submission',args))return json(403,{error:'Modul terkunci'});
   const evidence=evidenceRequests(body.evidence,body.team+'/'+actor+'/'+body.enrollment+'/');if(!evidence)return json(400,{error:'Metadata tidak valid'});
   const verified=[];for(const e of evidence){const f=files.get(e.path);if(!f||!supportedBytes(f,e.mime))return json(400,{error:'Bukti tidak valid'});verified.push({...e,size:f.length,sha256:await sha256(Uint8Array.from(f).buffer)});}
   await role(null,'service_role');const result=await rpc('commit_submission',{...args,p_actor:actor,p_note:body.note,p_evidence:verified});return json(200,{id:result});
  }
  if(url.pathname==='/functions/v1/academy-tutor'){
   const context=await rpc('tutor_context',{p_team:body.team,p_enrollment:body.enrollment,p_module:body.module});return json(200,{reply:'[Simulasi provider] Materi: '+context.title});
  }
  // Existing PKL shell reads unrelated existing tables; fixture returns empty
  // datasets instead of touching production.
  if(url.pathname.startsWith('/rest/v1/'))return json(200,[]);
  return json(404,{message:'Unknown local fixture endpoint'});
 }catch(error){return json(400,{message:error.message,code:error.code||'P0001',error:error.message});}
};
let queue=Promise.resolve();
createServer((req,res)=>{queue=queue.then(()=>handle(req,res)).catch(()=>{res.statusCode=500;res.end('{}');});}).listen(54321,'127.0.0.1',()=>console.log('Academy test backend ready; isolated loopback only'));
