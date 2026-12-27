// Kurikulum PKL DKV STUDIO 8 2027. Materi dan tugas dibuat untuk uji preview.
export type Lesson = { week: number; dates: string; title: string; category: string; goal: string; topics: readonly string[]; assignment: string };
const plan: Omit<Lesson, 'week'>[] = [
  { dates:'4–8 Jan', title:'Orientasi studio', category:'Dunia kerja', goal:'Memahami alur kerja studio, penggunaan alat yang aman, etika, dan tanggung jawab terhadap foto pelanggan.', topics:['SOP dan keselamatan kerja','Pengenalan kamera, lensa dan lampu','Izin penggunaan foto dan backup'], assignment:'Buat checklist setup studio dan simulasi brief pemotretan.' },
  { dates:'11–15 Jan', title:'Dasar kamera', category:'Fotografi', goal:'Mengatur eksposur dan fokus secara sadar sesuai kondisi cahaya.', topics:['Aperture: bukaan dan depth of field','Shutter speed: gerakan dan ketajaman','ISO: sensitivitas dan noise'], assignment:'Ambil 6 foto dengan variasi exposure; catat EXIF dan alasan pengaturan.' },
  { dates:'18–22 Jan', title:'Komposisi visual', category:'Fotografi', goal:'Mengarahkan perhatian audiens pada pesan utama melalui komposisi.', topics:['Rule of thirds dan negative space','Framing, leading lines dan angle','Hierarki visual dalam foto'], assignment:'Buat 5 foto dengan komposisi berbeda, sertakan tujuan visual tiap foto.' },
  { dates:'25–29 Jan', title:'Lighting studio', category:'Fotografi', goal:'Pahami pengaruh arah cahaya terhadap bentuk, bayangan, dan suasana foto. Praktikkan satu setup lampu sederhana.', topics:['Karakter dan arah cahaya','Lampu utama dan pengisi','Praktik dan evaluasi hasil'], assignment:'Buat 3 foto portrait dengan front light, side light, dan back light beserta catatan setup.' },
  { dates:'1–5 Feb', title:'Portrait & posing', category:'Fotografi', goal:'Mengarahkan model dengan nyaman dan menghasilkan portrait sesuai brief.', topics:['Moodboard dan referensi pose','Komunikasi dan izin model','Variasi crop dan ekspresi'], assignment:'Buat seri 5 portrait dari model yang menyetujui pemotretan.' },
  { dates:'8–12 Feb', title:'Fotografi produk', category:'Fotografi', goal:'Menonjolkan manfaat produk menggunakan styling dan cahaya.', topics:['Brief produk dan khalayak sasaran','Background dan penataan objek','Hero shot, detail dan variasi angle'], assignment:'Foto satu produk dalam 4 angle untuk bahan promosi.' },
  { dates:'15–19 Feb', title:'Manajemen file', category:'Workflow', goal:'Menyeleksi dan menyimpan foto dengan aman serta mudah dicari.', topics:['RAW, JPEG dan penamaan file','Seleksi dan rating','Backup serta privasi pelanggan'], assignment:'Susun folder proyek contoh, pilih 10 foto terbaik, buat daftar backup.' },
  { dates:'22–26 Feb', title:'Editing dasar', category:'Editing', goal:'Mengolah exposure dan white balance tanpa merusak file asli.', topics:['Histogram dan exposure','White balance dan warna','Crop, straighten dan export'], assignment:'Edit 5 foto latihan; tampilkan before/after dan pengaturan yang digunakan.' },
  { dates:'1–5 Mar', title:'Color grading', category:'Editing', goal:'Membuat tone yang konsisten dan selaras dengan pesan visual.', topics:['Color harmony dan mood','Kurva dan HSL','Sinkronisasi tone satu seri'], assignment:'Edit 6 foto menjadi satu seri dengan palet dan tone yang konsisten.' },
  { dates:'8–12 Mar', title:'Review & latihan', category:'Evaluasi', goal:'Mengevaluasi teknik dan menyempurnakan karya yang belum memenuhi brief. Jadwal fleksibel mengikuti libur.', topics:['Review teknik kamera','Evaluasi komposisi dan warna','Refleksi serta revisi'], assignment:'Revisi 3 karya sebelumnya dan jelaskan perbaikan.' },
  { dates:'15–19 Mar', title:'Retouching', category:'Editing', goal:'Membersihkan distraksi dan memperbaiki tekstur secara natural.', topics:['Layer dan masking','Healing dan selective adjustments','Retouch natural serta etika'], assignment:'Retouch 3 foto latihan; bandingkan sebelum dan sesudah.' },
  { dates:'22–26 Mar', title:'Desain konten', category:'DKV', goal:'Mengubah hasil fotografi menjadi media promosi sesuai audiens dan brand.', topics:['Brief, layout dan hierarki','Tipografi, warna dan branding','Format feed dan story'], assignment:'Buat satu desain feed dan satu story dari foto produk latihan.' },
  { dates:'29 Mar–2 Apr', title:'Simulasi produksi', category:'DKV', goal:'Menjalankan proses pra-produksi, produksi, dan pascaproduksi dari brief.', topics:['Brief dan moodboard','Shot list serta pemotretan','Editing, layout dan revisi'], assignment:'Selesaikan simulasi kampanye mini: 5 foto dan 1 visual promosi.' },
  { dates:'5–9 Apr', title:'Pelayanan studio', category:'Dunia kerja', goal:'Melayani pelanggan dan mengarahkan grup dengan sopan dan efisien.', topics:['Brief pelanggan dan komunikasi','Foto grup dan workflow studio','Quality control dan serah terima'], assignment:'Simulasi sesi foto grup dengan mentor dan catat hasil QC.' },
  { dates:'12–16 Apr', title:'Praktik terarah', category:'Fotografi', goal:'Menerapkan teknik pada pekerjaan latihan dengan pengawasan mentor.', topics:['Persiapan alat dan brief','Shooting sesuai target','Editing dan umpan balik'], assignment:'Selesaikan satu sesi latihan dengan mentor, 8 foto siap review.' },
  { dates:'19–23 Apr', title:'Proyek mandiri', category:'DKV', goal:'Mengembangkan satu konsep visual dan menghasilkan karya berdasarkan brief.', topics:['Strategi kreatif dan shot list','Pemotretan serta editing','Desain promosi dan revisi'], assignment:'Serahkan proyek final: brief, moodboard, 8 foto final, dan 2 desain promosi.' },
  { dates:'26–30 Apr', title:'Portofolio & laporan', category:'Workflow', goal:'Mengkurasi karya, mendokumentasikan proses, dan menyusun laporan PKL.', topics:['Seleksi karya dan izin publikasi','Studi kasus singkat','Jurnal dan laporan'], assignment:'Kurasi 15–20 foto pilihan dan susun laporan kegiatan PKL.' },
  { dates:'3–4 Mei', title:'Evaluasi akhir', category:'Evaluasi', goal:'Mempresentasikan proyek, menunjukkan kemampuan praktik, dan menerima evaluasi mentor.', topics:['Presentasi portofolio','Uji praktik sesuai brief','Refleksi perkembangan'], assignment:'Presentasi portofolio dan proyek final kepada mentor.' },
];
export const ACADEMY_LESSONS: readonly Lesson[] = plan.map((lesson, i) => ({ ...lesson, week:i+1 }));
export type Submission = { week:number; note:string; status:'menunggu'|'revisi'|'lulus'; score:number|null; feedback:string };
export type AcademyState = { submissions:Submission[]; journal:string[] };
export const initialAcademyState = (): AcademyState => ({
  submissions: [1,2,3].map(week => ({week, note:'Contoh tugas latihan', status:'lulus', score:85, feedback:'Contoh: hasil memenuhi brief.'})),
  journal: ['Contoh: latihan pengaturan ISO, aperture, dan shutter speed.'],
});
export function submitAcademy(state: AcademyState, week:number, note:string): AcademyState {
  const clean = note.trim();
  if (!ACADEMY_LESSONS.some(x=>x.week===week) || !clean || clean.length>1000) return state;
  const previous = state.submissions.find(s=>s.week===week);
  if(previous && previous.status!=='revisi') return state;
  return { ...state, submissions: [...state.submissions.filter(s=>s.week!==week), {week,note:clean,status:'menunggu',score:null,feedback:''}] };
}
export function reviewAcademy(state: AcademyState, week:number, score:number, feedback:string, decision:'lulus'|'revisi'): AcademyState {
  const clean=feedback.trim();
  if(!Number.isInteger(score)||score<0||score>100||!clean||clean.length>1000||!state.submissions.some(s=>s.week===week && s.status==='menunggu'))return state;
  return { ...state, submissions:state.submissions.map(s=>s.week===week?{...s,score,feedback:clean,status:decision}:s) };
}
export function progressAcademy(state:AcademyState) { const completed = new Set(state.submissions.filter(s=>s.status==='lulus').map(s=>s.week)).size; return { completed,percent:Math.round(completed/ACADEMY_LESSONS.length*100), next:ACADEMY_LESSONS.find(l=>!state.submissions.some(s=>s.week===l.week && s.status==='lulus'))??null }; }
