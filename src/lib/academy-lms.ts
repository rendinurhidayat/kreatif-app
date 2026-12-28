// Pure Academy LMS catalogue and demo workflow; preview has no production access.
import { ACADEMY_LESSONS, calculateRubric, type Attachment, type Levels, type Safety, type Lesson } from './academy.ts';
import { MATERIALS, type Material } from './academy-materials.ts';
export type SourceKind='youtube'|'drive'|'classroom'|'reference';
export type Source={id:string;kind:SourceKind;title:string;url:string;provider:string};
export type Module={id:string;lesson:Lesson;material:Material;published:boolean;sources:Source[];revision?:number;available?:boolean};
export type Program={id:string;name:string;description:string;sequential:boolean;modules:Module[];templateKey?:string};
export type GradePlan={version:1;policy:'dkv-50-30-10-10'|'equal';modules:{id:string;position:number;version:number}[]};
export type GradeSummary={completed:number;total:number;score:number|null};
export type Learner={id:string;programId:string;label:string;cohort:string;gradePlan?:GradePlan|null;gradeSummary?:GradeSummary|null};
export type Proof=Attachment & {category:number;mime:string;path?:string};
export type Attempt={version:number;note:string;proof:Proof[];status:'menunggu'|'revisi'|'lulus';review?:{levels:Levels;safety:Safety;score:number;feedback:string};createdAt:string};
export type ModuleWork={attempts:Attempt[];quiz?:number;watched:string[]};
export type DemoWork=Record<string,Record<string,ModuleWork>>;
const YTID=/^[A-Za-z0-9_-]{11}$/;
const LISTID=/^[A-Za-z0-9_-]{10,150}$/;
export function normalizeSource(kind:SourceKind,raw:string){
  try{
    const url=new URL(raw.trim());
    if(url.protocol!=='https:'||url.username||url.password||url.port||raw.length>1200)return null;
    const host=url.hostname.toLowerCase();
    if(kind==='youtube'){
      let id='',list='';
      if(host==='youtu.be'){id=url.pathname.split('/').filter(Boolean)[0]??'';}
      else if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(host)){
        if(url.pathname==='/watch')id=url.searchParams.get('v')??'';
        else if(url.pathname==='/playlist')list=url.searchParams.get('list')??'';
        else if(/^\/(shorts|embed)\//.test(url.pathname))id=url.pathname.split('/')[2]??'';
      }else return null;
      if(YTID.test(id))return {url:'https://www.youtube.com/watch?v='+id,embed:'https://www.youtube-nocookie.com/embed/'+id,provider:'YouTube'};
      if(LISTID.test(list))return {url:'https://www.youtube.com/playlist?list='+list,embed:'https://www.youtube-nocookie.com/embed/videoseries?list='+list,provider:'YouTube'};
      return null;
    }
    if(kind==='drive'){
      if(host==='drive.google.com'&&/^\/(file\/d\/|drive\/(u\/\d+\/)?folders\/)[A-Za-z0-9_-]+(?:\/view)?\/?$/.test(url.pathname))return {url:url.origin+url.pathname,provider:'Google Drive'};
      if(host==='docs.google.com'&&/^\/(document|presentation|spreadsheets|forms)\/d\/[A-Za-z0-9_-]+(?:\/(edit|view|preview))?\/?$/.test(url.pathname))return {url:url.origin+url.pathname,provider:'Google Docs'};
      return null;
    }
    if(kind==='classroom')return host==='classroom.google.com'&&/^\/(u\/\d+\/)?c\/[A-Za-z0-9_-]+(?:\/(?:a|m)\/[A-Za-z0-9_-]+(?:\/details)?)?\/?$/.test(url.pathname)?{url:url.origin+url.pathname,provider:'Google Classroom'}:null;
    if(!host.includes('.')||host.endsWith('.local')||host.endsWith('.invalid')||/^(?:\d+\.){3}\d+$/.test(host)||!host.match(/^[a-z0-9.-]+$/))return null;
    // Reference links open externally; arbitrary hosts are never embedded or fetched server-side.
    return {url:url.href,provider:host};
  }catch{return null;}
}
export function createSource(kind:SourceKind,title:string,raw:string,id:string):Source|null{
  const parsed=normalizeSource(kind,raw);
  return parsed&&title.trim().length>=2&&title.trim().length<=120?{id,kind,title:title.trim(),url:parsed.url,provider:parsed.provider}:null;
}
const source=(kind:SourceKind,title:string,url:string,id:string)=>createSource(kind,title,url,id)!;
const nikon=source('reference','Nikon · Dasar eksposur','https://www.nikonusa.com/learn-and-explore/c/tips-and-techniques/a-basic-look-at-the-basics-of-exposure','nikon-exposure');
const lightroom=source('reference','Adobe · Tone dan warna Lightroom','https://helpx.adobe.com/lightroom-classic/desktop/process-and-develop-photos/image-tone-and-color.html','adobe-tone');
const premise=source('youtube','Adobe Video · Premiere Pro for Beginners (2025)','https://www.youtube.com/watch?v=48Fn-PQILIY','premiere-video');
const editing=source('reference','Adobe · Edit video di Premiere','https://helpx.adobe.com/premiere/desktop/edit-projects/intro-to-editing/edit-video-in-premiere.html','premiere-guide');
const react=source('reference','React · Quick Start','https://react.dev/learn','react-quick-start');
const thinking=source('reference','React · Thinking in React','https://react.dev/learn/thinking-in-react','react-thinking');
const seo=source('reference','Google Search Central · SEO Starter Guide','https://developers.google.com/search/docs/fundamentals/seo-starter-guide','google-seo');
export function moduleTemplate(id:string,week:number):Module{
  return {id,lesson:{week,dates:'Atur bersama mentor',title:'',category:'',goal:'',topics:['','',''],assignment:''},material:{reading:['','',''],practice:['','','',''],evidence:['','',''],technique:['','',''],brief:['','',''],process:['','',''],professional:['','',''],quiz:{question:'',choices:['','',''],correct:0,explanation:''}},published:false,sources:[]};
}
const material=(reading:Material['reading'],practice:string[],evidence:string[],technique:Material['technique'],brief:Material['brief'],process:Material['process'],professional:Material['professional'],question:string,choices:string[],correct:number,explanation:string):Material=>({reading,practice,evidence,technique,brief,process,professional,quiz:{question,choices,correct,explanation}});
const starter=(id:string,title:string,category:string,goal:string,topics:string[],assignment:string,m:Material,sources:Source[]):Module=>({id,lesson:{week:1,title,category,goal,topics,assignment,dates:'Pekan 1 · sesuaikan jadwal mentor'},material:m,published:true,sources});
export function initialPrograms():Program[]{
  const dkv=ACADEMY_LESSONS.map((lesson,i)=>({id:'dkv-'+lesson.week,lesson:{...lesson},material:MATERIALS[i],published:true,sources:lesson.week===2?[nikon]:[8,9,11].includes(lesson.week)?[lightroom]:[]}));
  return [
   {id:'dkv',name:'Desain Komunikasi Visual',description:'Fotografi, editing, desain komunikasi dan produksi visual · 18 modul PKL.',sequential:true,modules:dkv},
   {id:'multimedia',name:'Broadcasting & Multimedia',description:'Produksi video dan audio, editing, serta konten promosi. Jalur awal; mentor melengkapinya.',sequential:true,modules:[starter('multi-1','Editing video: alur Premiere','Editing video','Menyusun video latihan 30–60 detik dari aset latihan yang diizinkan.',['Organisasi media','Timeline dan potongan','Audio, teks dan ekspor'],'Buat video promosi latihan dengan urutan shot yang menjawab brief.',material(
    ['Pelajari bagian penataan media pada video tutorial Adobe. Susun proyek latihan dengan folder footage, audio, grafis, dan ekspor. Gunakan hanya rekaman yang diizinkan.','Coba tiga bentuk potongan: cut langsung, potongan berdasarkan gerak, serta perubahan durasi untuk menjaga ritme. Bandingkan efeknya terhadap pesan.','Buka referensi timeline dari Adobe. Periksa level dialog, teks yang mudah dibaca, rasio ekspor dan hasil putar ulang sebelum diserahkan.'],
    ['Pilih 5–8 klip latihan dan tulis brief satu kalimat.','Buat sequence, rough cut, lalu revisi ritme berdasarkan tujuan.','Atur level suara dan judul; ekspor 30–60 detik.','Putar ulang, catat dua perbaikan; minta feedback mentor.'],['Shot list dan brief','Screenshot timeline / potongan','Tautan atau bukti ekspor, catatan QC'],
    ['Ritme dan sambungan shot mendukung pesan','Audio dan teks terbaca jelas','Ekspor sesuai rasio dan durasi'],['Tujuan dan audiens jelas','Urutan shot memiliki pembuka, isi, penutup','Output memenuhi brief'],['Media terstruktur','Rough cut dan revisi terdokumentasi','Hasil ekspor diperiksa'],['Aset berizin','Merawat file sumber','Feedback mentor ditindaklanjuti'],'Apa langkah sebelum ekspor final?',['Hapus media asli','Tinjau timeline, suara, teks dan pengaturan ekspor','Ganti rasio tanpa melihat hasil'],1,'Quality control lebih penting daripada sekadar menekan tombol ekspor.'),[premise,editing])]},
   {id:'pplg',name:'PPLG / RPL',description:'Antarmuka aplikasi, komponen, data dan pengujian. Jalur awal berbasis dokumentasi resmi.',sequential:true,modules:[starter('pplg-1','React: komponen interaktif','Pengembangan frontend','Membuat halaman daftar proyek latihan dengan filter menggunakan data dummy.',['Komponen dan props','State dan filter','Pengujian UI'],'Buat daftar proyek latihan dengan filter status dan tampilan kosong.',material(
    ['Baca React Quick Start bagian komponen. Pecah antarmuka menjadi kartu, daftar, dan filter; kirim informasi melalui props, jangan menyalin logika.','Gunakan state hanya untuk pilihan filter. Derive daftar yang tampil dari data dan pilihan pengguna. Jangan menyimpan salinan daftar yang mudah tidak sinkron.','Ikuti Thinking in React: buat UI statis terlebih dahulu, tambahkan interaksi, lalu uji keadaan kosong, pilihan filter dan ukuran layar. Gunakan data rekaan.'],
    ['Buat tiga data proyek latihan.','Definisikan kartu dan daftar sebagai komponen.','Hubungkan filter dan pesan tanpa hasil.','Uji dua ukuran layar, dokumentasikan bug dan perbaikan.'],['Screenshot dua ukuran layar','Kode komponen dan filter','Catatan pengujian tiga kondisi'],
    ['Komponen reusable','Filter menghasilkan data benar','Empty state tampil tanpa error'],['Kartu menampilkan informasi perlu','Filter mudah dipahami','Responsif sesuai brief'],['State minimal','Kode dan pengujian terdokumentasi','Bug ditinjau'],['Tidak memakai data klien nyata','Tidak menyimpan secret di frontend','Perubahan bisa direview'],'Di mana daftar hasil filter sebaiknya dihitung?',['Disimpan berulang dalam tiga state','Dihitung dari data dan filter aktif','Dibuat ulang secara acak'],1,'Hasil turunan sebaiknya dihitung dari sumber data dan filter agar konsisten.'),[react,thinking])]},
   {id:'bisnis',name:'Bisnis Digital',description:'Riset audiens, konten, promosi dan analisis. Jalur awal; mentor menyetujui materi lanjutan.',sequential:true,modules:[starter('business-1','Riset audiens & landing page','Digital marketing','Menyusun brief konten halaman layanan latihan yang berguna bagi calon pelanggan.',['Intent pengguna','Informasi konten','Evaluasi dan privasi'],'Susun kerangka landing page layanan fotografi latihan beserta evaluasi kebutuhan calon klien.',material(
    ['Mulai dengan kebutuhan calon klien: layanan, harga atau cara meminta penawaran, contoh hasil serta cara menghubungi studio. Susun pertanyaan yang perlu dijawab sebelum memilih desain.','Pelajari SEO Starter Guide resmi Google tentang informasi yang mudah dipahami pencari dan pengguna. Tulis judul yang relevan, struktur yang jelas dan teks yang menjawab kebutuhan orang, tanpa menjanjikan peringkat.','Uji kerangka dengan calon pembaca latihan. Catat apakah mereka menemukan layanan, proses dan kontak. Gunakan data dummy; jangan memublikasikan data pelanggan tanpa izin.'],
    ['Tentukan satu persona rekaan dan tujuan halaman.','Susun lima pertanyaan calon klien.','Buat kerangka halaman dengan judul, isi dan CTA.','Uji dengan mentor, revisi bagian yang belum jelas.'],['Brief audiens dan lima pertanyaan','Wireframe atau draft copy halaman','Catatan uji pembaca dan revisi'],
    ['Judul sesuai intent','Informasi tersusun jelas','CTA sesuai tujuan'],['Audiens terdefinisi','Konten menjawab kebutuhan','Klaim realistis'],['Riset dan sumber tercatat','Feedback ditindaklanjuti','Versi revisi tersedia'],['Privasi terjaga','Tidak menjanjikan hasil SEO pasti','Aset berizin'],'Apa prioritas konten halaman layanan?',['Memuat kata kunci sebanyak mungkin','Menjawab kebutuhan calon pelanggan dengan jelas','Menyembunyikan informasi penting'],1,'Konten yang berguna bagi pembaca lebih baik daripada sekadar menumpuk kata kunci.'),[seo])]},
  ];
}
export const initialLearners=():Learner[]=>{const programs=initialPrograms();const learners:Learner[]=[{id:'demo-dkv-a',programId:'dkv',label:'Siswa DKV A',cohort:'Angkatan demo 2027'},{id:'demo-dkv-b',programId:'dkv',label:'Siswa DKV B',cohort:'Angkatan demo 2027'},{id:'demo-multi',programId:'multimedia',label:'Siswa Multimedia',cohort:'Angkatan demo 2027'},{id:'demo-pplg',programId:'pplg',label:'Siswa PPLG',cohort:'Angkatan demo 2027'},{id:'demo-bisnis',programId:'bisnis',label:'Siswa Bisnis Digital',cohort:'Angkatan demo 2027'}];return learners.map(l=>({...l,gradePlan:createGradePlan(programs.find(p=>p.id===l.programId)!)}));};
export function moduleReady(m:Module){
 const value=(x:string)=>typeof x==='string'&&x.trim().length>1;
 return m.lesson.topics.length===3&&m.material.reading.length===3&&m.material.practice.length===4&&m.material.evidence.length===3&&m.material.quiz.choices.length===3&&[m.material.technique,m.material.brief,m.material.process,m.material.professional].every(x=>x.length===3)&&[m.lesson.title,m.lesson.category,m.lesson.goal,m.lesson.assignment,m.lesson.dates,...m.lesson.topics,...m.material.reading,...m.material.practice,...m.material.evidence,...m.material.technique,...m.material.brief,...m.material.process,...m.material.professional,m.material.quiz.question,...m.material.quiz.choices,m.material.quiz.explanation].every(value)&&m.material.quiz.correct>=0&&m.material.quiz.correct<=2&&Number.isInteger(m.material.quiz.correct)&&m.sources.length>0&&m.sources.every(s=>!!normalizeSource(s.kind,s.url));
}
export const latest=(work:ModuleWork|undefined)=>work?.attempts.at(-1);
export function canAccess(program:Program,moduleId:string,learner:Record<string,ModuleWork>={}){
 const modules=program.modules.filter(m=>m.published),i=modules.findIndex(m=>m.id===moduleId);
 return i>=0&&modules[i].available!==false&&(!program.sequential||modules.slice(0,i).every(m=>latest(learner[m.id])?.status==='lulus'));
}
export function isDkvCore(program:Program){return program.id==='dkv'||program.templateKey==='dkv';}
export function createGradePlan(program:Program):GradePlan|null {
 const fixed=isDkvCore(program);
 const core=program.modules.filter(m=>m.published&&(!fixed||m.lesson.week>=1&&m.lesson.week<=18)).sort((a,b)=>a.lesson.week-b.lesson.week);
 if(!core.length||(fixed&&(core.length!==18||!core.every((m,i)=>m.lesson.week===i+1))))return null;
 return {version:1,policy:fixed?'dkv-50-30-10-10':'equal',modules:core.map(m=>({id:m.id,position:m.lesson.week,version:m.revision??1}))};
}
export function summarizeGradePlan(plan:GradePlan|null,work:Record<string,ModuleWork>={}):GradeSummary {
 if(!plan)return {completed:0,total:0,score:null};
 const results=plan.modules.map(m=>({m,a:latest(work[m.id])}));
 const done=results.filter(({a})=>a?.status==='lulus'&&a.review&&Number.isFinite(a.review.score));
 if(!plan.modules.length||done.length!==plan.modules.length)return {completed:done.length,total:plan.modules.length,score:null};
 const average=(numbers:number[])=>numbers.reduce((sum,n)=>sum+n,0)/numbers.length;
 let score:number;
 if(plan.policy==='dkv-50-30-10-10'){
   const ordered=done.sort((a,b)=>a.m.position-b.m.position);
   if(ordered.length!==18||!ordered.every((v,i)=>v.m.position===i+1))return {completed:done.length,total:plan.modules.length,score:null};
   const values=ordered.map(({a})=>a!.review!.score);
   score=average(values.slice(0,15))*0.5+values[15]*0.3+values[16]*0.1+values[17]*0.1;
 }else score=average(done.map(({a})=>a!.review!.score));
 return {completed:done.length,total:plan.modules.length,score:Math.round(score*100)/100};
}
export function programProgress(program:Program,learner:Record<string,ModuleWork>={},plan?:GradePlan|null){
 const fixed=plan===undefined?createGradePlan(program):plan;
 const stats=summarizeGradePlan(fixed,learner);
 const modules=program.modules.filter(m=>m.published&&(!isDkvCore(program)||m.lesson.week<=18));
 const done=fixed?stats.completed:modules.filter(m=>latest(learner[m.id])?.status==='lulus').length;
 const total=fixed?stats.total:isDkvCore(program)?18:modules.length;
 const required= fixed?new Set(fixed.modules.map(m=>m.id)):new Set(modules.map(m=>m.id));
 return {done,total,percent:total?Math.round(done/total*100):0,score:stats.score,next:program.modules.find(m=>m.published&&required.has(m.id)&&latest(learner[m.id])?.status!=='lulus')??null};
}
export function overallGrade(program:Program,learner:Record<string,ModuleWork>={},plan?:GradePlan|null){
 return summarizeGradePlan(plan===undefined?createGradePlan(program):plan,learner).score;
}
export function validProof(proof:Proof[],required:number){
 const seen=new Set<string>();let total=0;
 if(proof.length<required||proof.length>20||required!==3)return false;
 for(const p of proof){
  if(!Number.isInteger(p.category)||p.category<0||p.category>=required||!['image/jpeg','image/png','application/pdf'].includes(p.mime)||!/^\s*[^/\\]+\.(?:jpe?g|png|pdf)$/i.test(p.name)||! /^(blob:|file:|content:|data:(image\/(jpeg|png)|application\/pdf);base64,)/i.test(p.uri)||!Number.isInteger(p.size)||p.size<=0||p.size>10*1024*1024)return false;
  if((p.mime==='application/pdf')!==/\.pdf$/i.test(p.name)||p.mime==='image/jpeg'&&!/\.jpe?g$/i.test(p.name)||p.mime==='image/png'&&!/\.png$/i.test(p.name))return false;
  const key=p.name.toLowerCase()+':'+p.size;if(seen.has(key))return false;seen.add(key);total+=p.size;
 }
 return total<=50*1024*1024&&Array.from({length:required},(_,i)=>proof.some(p=>p.category===i)).every(Boolean);
}
export function submitWork(program:Program,module:Module,current:Record<string,ModuleWork>,note:string,proof:Proof[],now:string){
 const work=current[module.id]??{attempts:[],watched:[]},last=latest(work);
 if(!canAccess(program,module.id,current)||module.material.evidence.length!==3||!note.trim()||note.trim().length>1000||!validProof(proof,3)||last&&last.status!=='revisi')return null;
 // Never overwrite an attempt; retain note/evidence/review of each version.
 return {...current,[module.id]:{...work,attempts:[...work.attempts,{version:(last?.version??0)+1,note:note.trim(),proof:proof.map(p=>({...p})),status:'menunggu' as const,createdAt:now}]}};
}
export function assessWork(current:Record<string,ModuleWork>,moduleId:string,expectedVersion:number,levels:Levels,safety:Safety,feedback:string,decision:'lulus'|'revisi'){
 const work=current[moduleId],attempt=latest(work),result=calculateRubric(levels,safety);
 if(!work||!attempt||attempt.version!==expectedVersion||attempt.status!=='menunggu'||!result||!feedback.trim()||feedback.trim().length>1000||(decision==='lulus'&&!result.competent))return null;
 return {...current,[moduleId]:{...work,attempts:[...work.attempts.slice(0,-1),{...attempt,status:decision,review:{levels:{...levels},safety,score:result.score,feedback:feedback.trim()}}]}};
}
