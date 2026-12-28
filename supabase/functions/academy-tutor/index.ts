import {createClient} from 'npm:@supabase/supabase-js@2';
import {TUTOR_SYSTEM,tutorInput,UUID} from '../_shared/academy-validation.ts';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type'};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='POST')return json({error:'Metode tidak didukung'},405);
 if(Deno.env.get('ACADEMY_TUTOR_ENABLED')!=='true')return json({error:'AI Tutor belum diaktifkan oleh administrator'},503);
 const auth=req.headers.get('Authorization');
 if(!auth?.startsWith('Bearer '))return json({error:'Login diperlukan'},401);
 try{
  const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_ANON_KEY');
  if(!url||!key)return json({error:'Backend Academy belum dikonfigurasi'},503);
  const db=createClient(url,key,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await db.auth.getUser(auth.slice(7));
  if(authError||!user)return json({error:'Sesi tidak valid'},401);
  if(Number(req.headers.get('Content-Length')||0)>8000)return json({error:'Permintaan terlalu besar'},413);
  const raw=await req.text();if(raw.length>8000)return json({error:'Permintaan terlalu besar'},413);
  let b;try{b=JSON.parse(raw);}catch{return json({error:'JSON tidak valid'},400);}
  if(!b||![b.team,b.module].every(v=>typeof v==='string'&&UUID.test(v))||(b.enrollment!==null&&(typeof b.enrollment!=='string'||!UUID.test(b.enrollment)))||typeof b.question!=='string'||!b.question.trim()||b.question.trim().length>1200)return json({error:'Pertanyaan tidak valid'},400);
  const gemini=Deno.env.get('GEMINI_API_KEY'),anthropic=Deno.env.get('ANTHROPIC_API_KEY'),claudeModel=Deno.env.get('ACADEMY_ANTHROPIC_MODEL');
  if(!gemini&&!(anthropic&&claudeModel))return json({error:'Provider AI Tutor belum dikonfigurasi'},503);
  const ctx=await db.rpc('academy_lms_tutor_context',{p_team:b.team,p_enrollment:b.enrollment,p_module:b.module});
  if(ctx.error)return json({error:ctx.error.code==='42501'?'Modul terkunci atau akses ditolak':'Tutor tidak tersedia atau batas penggunaan tercapai'},ctx.error.code==='42501'?403:429);
  const context=tutorInput(ctx.data,b.question.trim());let reply='';
  if(gemini){
   const model=Deno.env.get('ACADEMY_GEMINI_MODEL')||Deno.env.get('GEMINI_MODEL')||'gemini-2.5-flash';
   if(!/^[a-zA-Z0-9_.-]{1,100}$/.test(model))return json({error:'Model Tutor belum dikonfigurasi'},503);
   const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':gemini},signal:AbortSignal.timeout(30000),body:JSON.stringify({systemInstruction:{parts:[{text:TUTOR_SYSTEM}]},contents:[{role:'user',parts:[{text:context}]}],generationConfig:{maxOutputTokens:1300,temperature:0.3}})});
   if(!response.ok)return json({error:'Provider Tutor tidak tersedia'},response.status===429?429:502);
   const data=await response.json();reply=(data.candidates?.[0]?.content?.parts??[]).filter((part:{text?:string;thought?:boolean})=>typeof part.text==='string'&&!part.thought).map((part:{text:string})=>part.text).join('\n');
  }else{
   if(!claudeModel||!anthropic||!/^[a-zA-Z0-9_.-]{1,100}$/.test(claudeModel))return json({error:'Model Tutor belum dikonfigurasi'},503);
   const response=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'Content-Type':'application/json','x-api-key':anthropic,'anthropic-version':'2026-10-21'},signal:AbortSignal.timeout(30000),body:JSON.stringify({model:claudeModel,max_tokens:1200,system:TUTOR_SYSTEM,messages:[{role:'user',content:context}]})});
   if(!response.ok)return json({error:'Provider Tutor tidak tersedia'},response.status===429?429:502);
   const data=await response.json();reply=(data.content??[]).filter((part:{type:string;text?:string})=>part.type==='text'&&typeof part.text==='string').map((part:{text:string})=>part.text).join('\n');
  }
  if(!reply.trim())return json({error:'Tutor belum memberi jawaban. Coba lagi.'},502);
  return json({reply:reply.trim().slice(0,6000)});
 }catch{return json({error:'Tutor tidak dapat menjawab saat ini'},503);}
});
