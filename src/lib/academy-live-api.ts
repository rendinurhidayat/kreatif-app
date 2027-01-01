import { Platform, Linking } from 'react-native';
import { File } from 'expo-file-system';
import { supabase } from './supabase';
import { initialPrograms, type Module, type Proof } from './academy-lms';
import { editionPrograms } from './academy-edition';
import { mapSnapshot, type LiveSnapshot, type RawSnapshot } from './academy-live-model';
import type { Levels, Safety } from './academy';
type Args=Record<string,unknown>;
async function rpc(name:string,args:Args){
 const {data,error}=await supabase.rpc('academy_lms_'+name,args);
 if(error)throw new Error(error.code==='42501'?'Akses Academy ditolak.':error.code==='23505'?'Data sudah terdaftar.':error.code==='PGRST202'?'Migrasi Academy belum dipasang di database staging.':error.message.slice(0,240));
 return data;
}
export async function loadAcademy(team:string):Promise<LiveSnapshot>{return mapSnapshot(await rpc('snapshot',{p_team:team}) as RawSnapshot);}
export function academySeed(team:string){return rpc('seed',{p_team:team,p_catalog:initialPrograms()});}
export function academySeedEdition(team:string){return rpc('seed_edition',{p_team:team,p_catalog:editionPrograms()});}
export function academyProgram(team:string,name:string,description:string,sequential:boolean){return rpc('create_program',{p_team:team,p_name:name,p_description:description,p_sequential:sequential});}
export function academySaveModule(team:string,program:string,module:Module){return rpc('save_module',{p_team:team,p_program:program,p_module:module.revision?module.id:null,p_content:{lesson:module.lesson,material:module.material,sources:module.sources},p_published:module.published,p_version:module.revision??null});}
export function academyEnroll(team:string,program:string,user:string,cohort:string){return rpc('enroll',{p_team:team,p_program:program,p_user:user,p_cohort:cohort});}
export function academyActivity(team:string,enrollment:string,module:string,quiz:number|null,source:string|null){return rpc('activity_save',{p_team:team,p_enrollment:enrollment,p_module:module,p_quiz:quiz,p_source:source});}
export function academyReview(team:string,enrollment:string,module:string,version:number,levels:Levels,safety:Safety,feedback:string,decision:'lulus'|'revisi'){return rpc('review',{p_team:team,p_enrollment:enrollment,p_module:module,p_version:version,p_levels:levels,p_safety:safety,p_feedback:feedback,p_decision:decision});}
const localUri=/^(blob:|file:|content:|data:(image\/(jpeg|png)|application\/pdf);base64,)/i;
async function localBytes(proof:Proof){
 if(!localUri.test(proof.uri))throw new Error('Pilih file lokal yang valid.');
 if(Platform.OS==='web'){const data=await fetch(proof.uri);if(!data.ok)throw new Error('File tidak dapat dibaca.');return data.arrayBuffer();}
 return new File(proof.uri).arrayBuffer();
}
async function invoke(name:string,body:Args){
 const {data,error}=await supabase.functions.invoke(name,{body});
 if(error){
  try{const response=(error as {context?:Response}).context;if(response&&typeof response.json==='function'){const payload=await response.json();if(typeof payload.error==='string')throw new Error(payload.error);}}catch(e){if(e instanceof Error&&e.message!=='Unexpected end of JSON input')throw e;}
  throw new Error('Layanan '+(name==='academy-tutor'?'AI Tutor':'pengumpulan')+' belum tersedia. Coba lagi.');
 }
 return data;
}
export async function academySubmit(team:string,user:string,enrollment:string,module:Module,note:string,proof:Proof[]){
 if(!module.revision)throw new Error('Modul belum dimuat.');
 const allowed=await rpc('check_submission',{p_team:team,p_enrollment:enrollment,p_module:module.id,p_version:module.revision});
 if(allowed!==true)throw new Error('Modul terkunci atau sudah dikumpulkan.');
 const files:{path:string;name:string;category:number;mime:string}[]=[];let total=0;
 for(const p of proof){
  const ext=p.mime==='image/jpeg'?'jpg':p.mime==='image/png'?'png':p.mime==='application/pdf'?'pdf':null;
  if(!ext)throw new Error('Jenis dokumen tidak valid.');
  const data=await localBytes(p);
  total+=data.byteLength;
  if(!data.byteLength||data.byteLength>10*1024*1024||total>50*1024*1024)throw new Error('Ukuran lampiran melebihi batas.');
  const path:string=[team,user,enrollment,Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+files.length+'.'+ext].join('/');
  const {error}=await supabase.storage.from('academy-evidence').upload(path,data,{contentType:p.mime,upsert:false});
  if(error)throw new Error('Unggah bukti gagal. Periksa koneksi dan coba lagi.');
  files.push({path,name:p.name,category:p.category,mime:p.mime});
 }
 return invoke('academy-submit',{team,enrollment,module:module.id,version:module.revision,note,evidence:files});
}
export async function academyOpenProof(path:string){
 const {data,error}=await supabase.storage.from('academy-evidence').createSignedUrl(path,60,{download:true});
 if(error||!data?.signedUrl)throw new Error('Bukti tidak dapat diakses.');
 await Linking.openURL(data.signedUrl);
}
export async function academyAskTutor(team:string,enrollment:string|null,module:string,question:string){
 const data=await invoke('academy-tutor',{team,enrollment,module,question});
 if(!data||typeof data.reply!=='string'||!data.reply.trim())throw new Error('Tutor belum memberi jawaban.');
 return data.reply as string;
}
