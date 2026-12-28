import {createClient} from 'npm:@supabase/supabase-js@2';
import {evidenceRequests,MAX_ONE,MAX_TOTAL,sha256,supportedBytes,UUID} from '../_shared/academy-validation.ts';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type'};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='POST')return json({error:'Metode tidak didukung'},405);
 const auth=req.headers.get('Authorization');
 if(!auth?.startsWith('Bearer '))return json({error:'Login diperlukan'},401);
 try{
  const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_ANON_KEY'),service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!key||!service)return json({error:'Backend Academy belum dikonfigurasi'},503);
  const db=createClient(url,key,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await db.auth.getUser(auth.slice(7));
  if(authError||!user)return json({error:'Sesi tidak valid'},401);
  if(Number(req.headers.get('Content-Length')||0)>30000)return json({error:'Permintaan terlalu besar'},413);
  const raw=await req.text();if(raw.length>30000)return json({error:'Permintaan terlalu besar'},413);
  let b;try{b=JSON.parse(raw);}catch{return json({error:'JSON tidak valid'},400);}
  if(!b||![b.team,b.enrollment,b.module].every(v=>typeof v==='string'&&UUID.test(v))||!Number.isInteger(b.version)||b.version<1||typeof b.note!=='string'||!b.note.trim()||b.note.trim().length>1000)return json({error:'Tugas tidak valid'},400);
  const args={p_team:b.team,p_enrollment:b.enrollment,p_module:b.module,p_version:b.version};
  const evidence=evidenceRequests(b.evidence,b.team+'/'+user.id+'/'+b.enrollment+'/');
  if(!evidence)return json({error:'Metadata atau kategori bukti tidak valid'},400);
  const check=await db.rpc('academy_lms_check_submission',args);
  if(check.error||check.data!==true)return json({error:'Modul terkunci, berubah atau sudah dikirim'},403);
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const verified=[];let total=0;const hashes=new Set<string>();
  for(const item of evidence){
   const {data:blob,error}=await admin.storage.from('academy-evidence').download(item.path);
   if(error||!blob)return json({error:'Bukti tidak ditemukan'},400);
   if(!blob.size||blob.size>MAX_ONE||(total+=blob.size)>MAX_TOTAL)return json({error:'Ukuran bukti melampaui batas'},413);
   const data=await blob.arrayBuffer();
   if(!supportedBytes(new Uint8Array(data),item.mime))return json({error:'Isi file bukan jenis yang dipilih'},400);
   const hash=await sha256(data);
   if(hashes.has(hash))return json({error:'Gunakan bukti berbeda untuk setiap kategori'},400);
   hashes.add(hash);verified.push({...item,size:blob.size,sha256:hash});
  }
  const commit=await admin.rpc('academy_lms_commit_submission',{...args,p_actor:user.id,p_note:b.note,p_evidence:verified});
  if(commit.error)return json({error:'Pengumpulan ditolak; muat ulang dan periksa bukti'},409);
  return json({id:commit.data});
 }catch{ return json({error:'Pengumpulan belum dapat diproses'},503); }
});
