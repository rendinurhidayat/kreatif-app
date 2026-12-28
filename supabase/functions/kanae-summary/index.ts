// Optional read-only summarization. No service-role key and no external tools.
import { createClient } from 'npm:@supabase/supabase-js@2.118.0';
const cors = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type'};
const json = (body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
Deno.serve(async(req)=>{
  if(req.method==='OPTIONS') return new Response('ok',{headers:cors});
  if(req.method!=='POST') return json({error:'Metode tidak didukung'},405);
  const auth=req.headers.get('Authorization');
  if(!auth?.startsWith('Bearer ')) return json({error:'Belum login'},401);
  const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
  const {data:{user},error:authError}=await db.auth.getUser(auth.slice(7));
  if(authError||!user) return json({error:'Sesi tidak valid'},401);
  let body:Record<string,unknown>;
  try{
    if(Number(req.headers.get('Content-Length')??0)>2048) return json({error:'Payload terlalu besar'},413);
    const text=await req.text();
    if(text.length>2048) return json({error:'Payload terlalu besar'},413);
    body=JSON.parse(text);
    if(!body||typeof body!=='object'||typeof body.team!=='string'||typeof body.run!=='string'||!uuid.test(body.team)||!uuid.test(body.run)||body.consent!==true) return json({error:'Permintaan atau persetujuan tidak valid'},400);
  }catch{return json({error:'JSON tidak valid'},400);}
  const key=Deno.env.get('KANAE_OPENAI_API_KEY'), model=Deno.env.get('KANAE_OPENAI_MODEL');
  if(!key||!model||Deno.env.get('KANAE_AI_ENABLED')!=='true') return json({error:'Ringkasan AI belum diaktifkan'},503);
  // The DB checks owner, run ownership and an atomic rolling 24-hour limit before provider call.
  const {data,error}=await db.rpc('kanae_ai_context',{p_team:body.team,p_run:body.run});
  if(error) return json({error:error.code==='42501'?'Akses ditolak':'Ringkasan tidak dapat dimuat atau kuota tercapai'},error.code==='42501'?403:429);
  // Explicit allowlist: no names, IDs, contact, descriptions, personal finance, or free-form input.
  const metrics:Record<string,number>={};
  for(const k of ['active_projects','overdue_projects','upcoming_projects','overdue_tasks','overdue_invoices']){
    const v=data?.[k];
    if(!Number.isSafeInteger(v)||v<0)return json({error:'Data pemeriksaan tidak valid'},502);
    metrics[k]=v;
  }
  try{
    const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},signal:AbortSignal.timeout(20000),body:JSON.stringify({
      model,store:false,max_output_tokens:600,
      instructions:'Kamu Kanae, asisten studio kreatif. Jawab dalam Bahasa Indonesia, maksimal 3 prioritas. Gunakan hanya angka agregat berikut, beri kualifikasi jika tidak cukup. Jangan mengaku mengubah data, melakukan pembayaran, atau mengirim pesan. Ini hanya saran.',
      input:JSON.stringify(metrics)
    })});
    if(!r.ok)return json({error:'Provider AI belum dapat menjawab'},502);
    const result=await r.json();
    const summary=(Array.isArray(result.output)?result.output:[]).flatMap((o:{type?:string;content?:{type?:string;text?:string}[]})=>o.type==='message'&&Array.isArray(o.content)?o.content:[]).filter((c:{type?:string;text?:string})=>c.type==='output_text'&&typeof c.text==='string').map((c:{text:string})=>c.text).join('\n').trim().slice(0,3000);
    if(!summary)return json({error:'Ringkasan kosong'},502);
    return json({summary});
  }catch{return json({error:'Provider AI belum dapat menjawab'},502);}
});
