import { createElement, useState, type ReactNode } from 'react';
import { Image, Linking, Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { Logo } from './brand';
import { Button, Card, Chips, ErrorText, Field, Pill, Segmented, T } from './ui';
import { useAppearance, useColors, useIsDark } from '../lib/theme';
import { calculateRubric, LEVELS, RUBRIC, type Levels, type Safety } from '../lib/academy';
import { assessWork, canAccess, createSource, initialLearners, initialPrograms, latest, moduleReady, moduleTemplate, normalizeSource, overallGrade, programProgress, submitWork, type DemoWork, type Module, type ModuleWork, type Program, type Proof, type Source, type SourceKind } from '../lib/academy-lms';

const kinds: {value:SourceKind;label:string}[]=[{value:'youtube',label:'YouTube'},{value:'drive',label:'Google Drive'},{value:'classroom',label:'Classroom'},{value:'reference',label:'Situs referensi'}];
const blankLevels:Levels={technique:0,brief:0,process:0,professional:0};
const emptyWork:ModuleWork={attempts:[],watched:[]};
const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
type Tab='ringkasan'|'materi'|'karya'|'tutor'|'program'|'kurikulum'|'penilaian'|'peserta';
type LessonTab='baca'|'sumber'|'kuis'|'praktik';

function Section({title,detail,children}:{title:string;detail?:string;children:ReactNode}){
 return <Card style={{gap:12}}><T variant="heading">{title}</T>{detail&&<T variant="small">{detail}</T>}{children}</Card>;
}
function SourceCard({source,done,onDone}:{source:Source;done?:boolean;onDone?:()=>void}){
 const c=useColors(),[playing,setPlaying]=useState(false),[error,setError]=useState('');
 const parsed=normalizeSource(source.kind,source.url);
 if(!parsed)return <T variant="small">Tautan sumber tidak valid.</T>;
 const embed='embed' in parsed?parsed.embed:null;
 return <Card style={{gap:10,backgroundColor:c.field}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:8}}><Ionicons name={source.kind==='youtube'?'play-circle-outline':'link-outline'} size={22} color={c.accent}/><T variant="label">{source.provider}</T></View>
  <T variant="heading">{source.title}</T>
  {embed&&Platform.OS==='web'&&(playing?createElement('iframe',{src:embed,title:source.title,style:{width:'100%',aspectRatio:'16 / 9',minHeight:190,border:0,borderRadius:12},allow:'encrypted-media; picture-in-picture; fullscreen',allowFullScreen:true,referrerPolicy:'strict-origin-when-cross-origin',loading:'lazy'}):<Button title="Putar video" icon="play-outline" onPress={()=>setPlaying(true)}/>)}
  <Button title={'Buka '+(source.kind==='reference'?'referensi':source.provider)} variant="secondary" icon="open-outline" onPress={()=>{Linking.openURL(parsed.url).catch(()=>setError('Tautan tidak dapat dibuka.'));}}/>
  {onDone&&<Button title={done?'Ditandai dipelajari':'Tandai dipelajari'} variant="secondary" disabled={done} onPress={onDone}/>}
  {!!error&&<ErrorText>{error}</ErrorText>}
 </Card>;
}
function ProofList({proof,onRemove}:{proof:Proof[];onRemove?:(i:number)=>void}){
 const c=useColors();
 return <View style={{gap:8}}>{proof.map((p,i)=><View key={p.name+':'+p.size+':'+i} style={{flexDirection:'row',alignItems:'center',gap:10,borderColor:c.border,borderWidth:1,borderRadius:10,padding:8}}>
  {p.mime.startsWith('image/')?<Image accessibilityLabel={p.name} source={{uri:p.uri}} style={{width:52,height:52,borderRadius:6,backgroundColor:c.field}} resizeMode="cover"/>:<Ionicons name="document-text-outline" size={30} color={c.muted}/>}
  <View style={{flex:1,minWidth:0}}><T numberOfLines={2}>{p.name}</T><T variant="small">Bukti {p.category+1} · {Math.ceil(p.size/1024)} KB</T></View>
  {onRemove&&<Pressable accessibilityRole="button" accessibilityLabel={'Hapus '+p.name} onPress={()=>onRemove(i)} hitSlop={8}><Ionicons name="close-circle-outline" size={24} color={c.expense}/></Pressable>}
 </View>)}</View>;
}
function History({work}:{work:ModuleWork}){
 return <View style={{gap:8}}>{[...work.attempts].reverse().map(a=><Card key={a.version} style={{gap:8}}><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:8}}><T variant="heading">Pengumpulan {a.version}</T><Pill label={a.status==='lulus'?'Kompeten':a.status==='revisi'?'Perlu revisi':'Menunggu mentor'} tone={a.status==='lulus'?'good':a.status==='revisi'?'warn':'info'}/></View><T>{a.note}</T><ProofList proof={a.proof}/>{a.review&&<><T variant="heading">Nilai {a.review.score.toFixed(1)}</T><T>{a.review.feedback}</T></>}</Card>)}</View>;
}
function ModuleEditor({program,module,onSave,onCancel}:{program:Program;module:Module;onSave:(m:Module)=>void;onCancel:()=>void}){
 const [draft,setDraft]=useState(module),[kind,setKind]=useState<SourceKind>('youtube'),[name,setName]=useState(''),[url,setUrl]=useState(''),[error,setError]=useState('');
 const patchLesson=(k:'title'|'dates'|'category'|'goal'|'assignment',v:string)=>setDraft(d=>({...d,lesson:{...d.lesson,[k]:v}}));
 const patchList=(k:'reading'|'practice'|'evidence'|'technique'|'brief'|'process'|'professional',i:number,v:string)=>setDraft(d=>({...d,material:{...d.material,[k]:d.material[k].map((x,j)=>i===j?v:x)}}));
 const addSource=()=>{const s=createSource(kind,name,url,uid());if(!s||draft.sources.some(x=>x.url===s.url)){setError('Masukkan judul dan URL HTTPS yang valid serta belum ada.');return;}setDraft(d=>({...d,sources:[...d.sources,s]}));setName('');setUrl('');setError('');};
 const save=(published:boolean)=>{if(!draft.lesson.title.trim()||(published&&!moduleReady(draft))){setError('Isi seluruh materi, kuis, indikator dan minimal satu sumber yang valid sebelum publikasi.');return;}onSave({...draft,published});};
 return <View style={{gap:12}}>
  <Button title="Kembali ke kurikulum" variant="secondary" onPress={onCancel}/>
  <Section title={module.lesson.title?'Edit modul':'Modul baru'} detail={program.name}>
   {(['title','category','dates','goal','assignment'] as const).map((key,i)=><Field key={key} label={['Judul modul','Kategori','Jadwal belajar','Tujuan pembelajaran','Brief praktik'][i]} value={draft.lesson[key]} onChangeText={v=>patchLesson(key,v)} multiline={i>=3} maxLength={i>=3?1200:120}/>)}
   {draft.lesson.topics.map((v,i)=><Field key={i} label={'Topik '+(i+1)} value={v} onChangeText={value=>setDraft(d=>({...d,lesson:{...d.lesson,topics:d.lesson.topics.map((x,j)=>j===i?value:x)}}))} maxLength={160}/>)}
  </Section>
  <Section title="Sumber belajar" detail="Tautan YouTube, Google Drive, Classroom, atau dokumentasi resmi. Pastikan izin akses dan relevansi materi.">
   <Chips options={kinds} value={kind} onChange={setKind}/><Field label="Judul sumber" value={name} onChangeText={setName} maxLength={120}/><Field label="URL sumber HTTPS" value={url} onChangeText={setUrl} autoCapitalize="none" maxLength={1200}/><Button title="Tambah sumber" icon="add" onPress={addSource}/>
   {draft.sources.map(src=><View key={src.id} style={{gap:6}}><T>{src.title} · {src.provider}</T><Button title={'Hapus sumber '+src.title} variant="secondary" onPress={()=>setDraft(d=>({...d,sources:d.sources.filter(x=>x.id!==src.id)}))}/></View>)}
  </Section>
  <Section title="Materi dan praktik">
   {(['reading','practice','evidence'] as const).map((key,idx)=><View key={key} style={{gap:8}}><T variant="label">{['Bahan ajar','Langkah praktik','Kategori bukti'][idx]}</T>{draft.material[key].map((v,i)=><Field key={i} label={['Bacaan','Langkah','Bukti'][idx]+' '+(i+1)} value={v} multiline onChangeText={val=>patchList(key,i,val)} maxLength={1800}/>)}</View>)}
  </Section>
  <Section title="Kuis formatif">
   <Field label="Pertanyaan" value={draft.material.quiz.question} onChangeText={v=>setDraft(d=>({...d,material:{...d.material,quiz:{...d.material.quiz,question:v}}}))} maxLength={500}/>
   {draft.material.quiz.choices.map((v,i)=><Field key={i} label={'Pilihan '+(i+1)} value={v} onChangeText={val=>setDraft(d=>({...d,material:{...d.material,quiz:{...d.material.quiz,choices:d.material.quiz.choices.map((x,j)=>j===i?val:x)}}}))} maxLength={500}/>)}
   <T variant="label">Jawaban benar</T><Chips options={[0,1,2].map(i=>({value:String(i),label:'Pilihan '+(i+1)}))} value={String(draft.material.quiz.correct)} onChange={v=>setDraft(d=>({...d,material:{...d.material,quiz:{...d.material.quiz,correct:Number(v)}}}))}/>
   <Field label="Pembahasan" multiline value={draft.material.quiz.explanation} onChangeText={v=>setDraft(d=>({...d,material:{...d.material,quiz:{...d.material.quiz,explanation:v}}}))} maxLength={1200}/>
  </Section>
  <Section title="Rubrik penilaian">{RUBRIC.map(r=><View key={r.key} style={{gap:8}}><T variant="label">{r.label} · {r.weight}%</T>{draft.material[r.key].map((v,i)=><Field key={i} label={'Indikator '+(i+1)} value={v} onChangeText={val=>patchList(r.key,i,val)} multiline maxLength={600}/>)}</View>)}</Section>
  {!!error&&<ErrorText>{error}</ErrorText>}
  <Button title="Simpan draf" variant="secondary" onPress={()=>save(false)}/><Button title="Publikasikan modul" onPress={()=>save(true)}/>
 </View>;
}

export function AcademyLmsPreview(){
 const c=useColors(),dark=useIsDark(),{setMode}=useAppearance(),{width}=useWindowDimensions(),wide=width>=1000;
 const [programs,setPrograms]=useState(initialPrograms),[learners,setLearners]=useState(initialLearners),[work,setWork]=useState<DemoWork>({});
 const [programId,setProgramId]=useState('dkv'),[learnerId,setLearnerId]=useState('demo-dkv-a'),[mode,setRole]=useState<'student'|'mentor'>('student'),[tab,setTab]=useState<Tab>('ringkasan'),[moduleId,setModuleId]=useState<string|null>(null),[lessonTab,setLessonTab]=useState<LessonTab>('baca');
 const [edit,setEdit]=useState<Module|null>(null),[proof,setProof]=useState<Proof[]>([]),[note,setNote]=useState(''),[levels,setLevels]=useState<Levels>(blankLevels),[safety,setSafety]=useState<Safety>('unknown'),[feedback,setFeedback]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [name,setName]=useState(''),[description,setDescription]=useState(''),[sequential,setSequential]=useState('yes'),[studentName,setStudentName]=useState(''),[cohort,setCohort]=useState(''),[query,setQuery]=useState('');
 const program=programs.find(p=>p.id===programId)??programs[0],learner=learners.find(p=>p.id===learnerId&&p.programId===program.id),current=learner?work[learner.id]??{}:{},stats=programProgress(program,current),selected=program.modules.find(m=>m.id===moduleId),record=selected?current[selected.id]??emptyWork:emptyWork,last=latest(record),mentor=mode==='mentor';
 const reset=()=>{setModuleId(null);setEdit(null);setProof([]);setNote('');setLevels(blankLevels);setSafety('unknown');setFeedback('');setError('');setNotice('');setLessonTab('baca');};
 const navigate=(t:Tab)=>{reset();setTab(t);};
 const chooseProgram=(id:string)=>{reset();setProgramId(id);setLearnerId(learners.find(l=>l.programId===id)?.id??'');};
 const chooseLearner=(id:string)=>{reset();setLearnerId(id);};
 const chooseModule=(id:string)=>{reset();setModuleId(id);};
 const saveWork=(next:Record<string,ModuleWork>)=>{if(learner)setWork(w=>({...w,[learner.id]:next}));};
 const patchRecord=(patch:Partial<ModuleWork>)=>{if(selected&&learner)saveWork({...current,[selected.id]:{...record,...patch}});};
 const addProof=async(category:number)=>{
  try{const result=await DocumentPicker.getDocumentAsync({type:['image/jpeg','image/png','application/pdf'],multiple:true,copyToCacheDirectory:true});
   if(result.canceled)return;
   const list=result.assets.map(a=>({name:a.name,uri:a.uri,size:a.size??0,mime:a.mimeType||(/\.pdf$/i.test(a.name)?'application/pdf':/\.png$/i.test(a.name)?'image/png':'image/jpeg'),category}));
   {const accepted=[...proof];let invalid=false;for(const a of list){if(!a.size||a.size>10*1024*1024||!['image/jpeg','image/png','application/pdf'].includes(a.mime)||! /\.(jpe?g|png|pdf)$/i.test(a.name)||accepted.some(p=>p.name.toLowerCase()===a.name.toLowerCase()&&p.size===a.size)||accepted.length>=20||accepted.reduce((s,p)=>s+p.size,0)+a.size>50*1024*1024){invalid=true;continue;}accepted.push(a);}setError(invalid?'Sebagian file ditolak: duplikat, jenis/ukuran tidak sesuai, atau batas total terlampaui.':'');setProof(accepted);}
  }catch{setError('File gagal dipilih. Coba lagi.');}
 };
 const submit=()=>{if(!selected||!learner)return;const next=submitWork(program,selected,current,note,proof,new Date().toISOString());if(!next){setError('Isi catatan dan lampirkan bukti berbeda untuk ketiga kategori (JPG, PNG, PDF).');return;}saveWork(next);setNote('');setProof([]);setError('');setNotice('Tugas terkirim untuk dinilai mentor.');};
 const review=(decision:'lulus'|'revisi')=>{if(!selected||!learner||!last)return;const next=assessWork(current,selected.id,last.version,levels,safety,feedback,decision);if(!next){setError('Lengkapi nilai, verifikasi SOP dan catatan. Kelulusan harus mencapai kompetensi.');return;}saveWork(next);setError('');setNotice(decision==='lulus'?'Penilaian disimpan. Modul berikutnya terbuka.':'Revisi diminta. Riwayat tugas tetap tersimpan.');};
 const tabs:{value:Tab;label:string;icon:keyof typeof Ionicons.glyphMap}[]=mentor?[{value:'ringkasan',label:'Ringkasan',icon:'grid-outline'},{value:'program',label:'Program',icon:'school-outline'},{value:'kurikulum',label:'Kurikulum',icon:'book-outline'},{value:'peserta',label:'Peserta',icon:'people-outline'},{value:'penilaian',label:'Penilaian',icon:'checkmark-done-outline'},{value:'tutor',label:'Tutor referensi',icon:'search-outline'}]:[{value:'ringkasan',label:'Ringkasan',icon:'grid-outline'},{value:'materi',label:'Materi',icon:'book-outline'},{value:'karya',label:'Portofolio',icon:'folder-outline'},{value:'tutor',label:'Tutor referensi',icon:'search-outline'}];
 const nav=(desktop:boolean)=><View style={{flexDirection:desktop?'column':'row',flexWrap:desktop?'nowrap':'wrap',gap:6}}>{tabs.map(t=><Pressable key={t.value} accessibilityRole="button" accessibilityLabel={t.label} accessibilityState={{selected:tab===t.value}} onPress={()=>navigate(t.value)} style={{flexDirection:'row',alignItems:'center',gap:8,paddingVertical:12,paddingHorizontal:desktop?12:9,borderRadius:10,backgroundColor:tab===t.value?c.field:'transparent',borderWidth:1,borderColor:tab===t.value?c.border:'transparent'}}><Ionicons name={t.icon} size={18} color={tab===t.value?c.accent:c.muted}/><T variant="small" color={tab===t.value?c.text:c.muted}>{t.label}</T></Pressable>)}</View>;
 const learnerPicker=<View style={{gap:6}}><T variant="label">Peserta demo</T><Chips options={learners.filter(l=>l.programId===program.id).map(l=>({value:l.id,label:l.label}))} value={learnerId} onChange={chooseLearner}/>{!learner&&<T variant="small">Belum ada peserta. Tambahkan melalui mode Mentor.</T>}</View>;
 const moduleList=(reviewOnly=false)=><View style={{gap:8}}>{program.modules.filter(m=>reviewOnly?!!latest(current[m.id]):mentor||m.published).map(m=>{const a=latest(current[m.id]),open=mentor||!!learner&&canAccess(program,m.id,current);return <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={m.lesson.title+(open?'':' terkunci')} accessibilityState={{disabled:!open}} disabled={!open} onPress={()=>{if(tab==='ringkasan')setTab(mentor?'kurikulum':'materi');chooseModule(m.id);}} style={{flexDirection:'row',alignItems:'center',gap:12,padding:14,backgroundColor:c.surface,borderWidth:1,borderColor:c.border,borderRadius:14,opacity:open?1:0.6}}><View style={{width:42,height:42,backgroundColor:c.field,borderRadius:10,alignItems:'center',justifyContent:'center'}}><Ionicons name={a?.status==='lulus'?'checkmark-circle-outline':open?'book-outline':'lock-closed-outline'} color={a?.status==='lulus'?c.income:open?c.accent:c.muted} size={22}/></View><View style={{flex:1,minWidth:0,gap:4}}><T variant="small">Modul {m.lesson.week} · {m.lesson.category||'Draf'}</T><T variant="heading">{m.lesson.title||'Modul tanpa judul'}</T><T variant="small">{!m.published?'Draf':!open?'Selesaikan modul sebelumnya':a?.status==='lulus'?'Kompeten':a?.status==='revisi'?'Perlu revisi':a?.status==='menunggu'?'Menunggu penilaian':'Siap dipelajari'}</T></View><Ionicons name={open?'chevron-forward':'lock-closed-outline'} size={18} color={c.muted}/></Pressable>;})}{!(mentor?program.modules.length:program.modules.some(m=>m.published))&&<T variant="small">Belum ada modul yang tersedia. Mentor dapat mengelola modul di Kurikulum.</T>}</View>;
 const addProgram=()=>{if(name.trim().length<3||!description.trim()||programs.some(p=>p.name.toLowerCase()===name.trim().toLowerCase())){setError('Isi nama unik dan deskripsi program.');return;}const id=uid();setPrograms(p=>[...p,{id,name:name.trim(),description:description.trim(),sequential:sequential==='yes',modules:[]}]);setProgramId(id);setLearnerId('');setName('');setDescription('');setError('');setNotice('Program berhasil dibuat. Tambahkan modul dan peserta.');};
 const saveModule=(m:Module)=>{setPrograms(ps=>ps.map(p=>p.id!==program.id?p:{...p,modules:p.modules.some(mod=>mod.id===m.id)?p.modules.map(mod=>mod.id===m.id?m:mod):[...p.modules,m]}));setEdit(null);setModuleId(null);setNotice(m.published?'Modul dipublikasikan dalam demo.':'Draf tersimpan selama sesi.');};
 const addLearner=()=>{if(studentName.trim().length<2||!cohort.trim()){setError('Isi nama peserta dan angkatan demo.');return;}const id=uid();setLearners(ls=>[...ls,{id,programId:program.id,label:studentName.trim(),cohort:cohort.trim()}]);setStudentName('');setCohort('');setError('');setNotice('Peserta demo ditambahkan.');};
 const result=calculateRubric(levels,safety);
 const next=program.modules.find(m=>m.published&&canAccess(program,m.id,current)&&latest(current[m.id])?.status!=='lulus');
 const subjects=program.modules.filter(m=>m.published&&(!learner||canAccess(program,m.id,current)));
 const results=subjects.flatMap(m=>m.sources.map(s=>({m,s}))).filter(({m,s})=>!query.trim()||[m.lesson.title,m.lesson.goal,m.lesson.topics.join(' '),s.title,s.provider].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 return <View style={{flex:1,backgroundColor:c.bg,flexDirection:wide?'row':'column'}}>
  {wide&&<View style={{width:238,borderRightWidth:1,borderRightColor:c.border,padding:20,gap:22}}><View style={{flexDirection:'row',alignItems:'center',gap:10}}><Logo size={34}/><View><T variant="heading">STUDIO 8</T><T variant="small">ACADEMY</T></View></View>{nav(true)}<T variant="small">Preview LMS · data demo</T></View>}
  <ScrollView style={{flex:1}} contentContainerStyle={{padding:wide?28:16,paddingBottom:44,alignItems:'center'}}>
   <View style={{width:'100%',maxWidth:1120,gap:16}}>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12}}><View style={{flex:1,gap:4}}>{!wide&&<View style={{flexDirection:'row',alignItems:'center',gap:8}}><Logo size={28}/><T variant="label">STUDIO 8</T></View>}<T variant="display">Academy</T><T variant="small">Belajar. Praktik. Berkarya.</T></View><Pressable accessibilityRole="button" accessibilityLabel="Ganti tema" onPress={()=>setMode(dark?'light':'dark')} style={{padding:12,borderRadius:12,backgroundColor:c.field}}><Ionicons name={dark?'sunny-outline':'moon-outline'} color={c.text} size={22}/></Pressable></View>
    <Card style={{gap:12}}><View style={{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8}}><Pill label="PREVIEW · Data demo" tone="warn"/><T variant="small">Perubahan dan lampiran hanya selama sesi, bukan data production.</T></View><Segmented value={mode} options={[{value:'student',label:'Mode siswa'},{value:'mentor',label:'Mode mentor'}]} onChange={v=>{setRole(v);navigate('ringkasan');}}/><T variant="label">Program keahlian</T><Chips options={programs.map(p=>({value:p.id,label:p.name}))} value={program.id} onChange={chooseProgram}/>{learnerPicker}</Card>
    {!wide&&nav(false)}
    {!!notice&&<Card tone={c.incomeSoft}><T color={c.income}>{notice}</T></Card>}{!!error&&<ErrorText>{error}</ErrorText>}
    {tab==='ringkasan'&&<>
      <Card style={{gap:12,backgroundColor:c.pastelIndigo}}><T variant="label" color={c.indigo}>PROGRAM AKTIF</T><T variant="title">{program.name}</T><T>{program.description}</T><T variant="heading">{stats.done} dari {stats.total} modul kompeten</T><View style={{height:8,borderRadius:8,backgroundColor:c.border,overflow:'hidden'}}><View style={{height:8,width:stats.total?((stats.done/stats.total)*100)+'%':'0%',backgroundColor:c.income}}/></View><T variant="small">Nilai akhir: {overallGrade(program,current)?.toFixed(1)??'Belum tersedia'}</T>{!mentor&&learner&&next?<Button title="Lanjutkan belajar" onPress={()=>{setTab('materi');chooseModule(next.id);}}/>:!mentor&&stats.total>0&&stats.done===stats.total?<Pill label="Program selesai" tone="good"/>:mentor?<Button title="Kelola kurikulum" onPress={()=>navigate('kurikulum')}/>:null}</Card>
      <Section title={mentor?'Kurikulum program':'Modul pembelajaran'}>{moduleList()}</Section>
      <T variant="small">Absensi, jurnal PKL, dan tugas operasional tetap di portal STUDIO 8; tidak tersambung dalam preview ini.</T>
    </>}
    {tab==='materi'&&(!selected?<Section title="Materi pembelajaran">{moduleList()}</Section>:learner&&canAccess(program,selected.id,current)?<>
      <Button title="Kembali ke daftar modul" variant="secondary" onPress={()=>reset()}/>
      <Section title={selected.lesson.title} detail={selected.lesson.dates}><T>{selected.lesson.goal}</T><Segmented value={lessonTab} options={[{value:'baca',label:'Materi'},{value:'sumber',label:'Sumber'},{value:'kuis',label:'Kuis'},{value:'praktik',label:'Praktik'}]} onChange={setLessonTab}/></Section>
      {lessonTab==='baca'&&<Section title="Bahan ajar">{selected.material.reading.map((p,i)=><View key={i} style={{gap:5}}><T variant="heading">{selected.lesson.topics[i]}</T><T>{p}</T></View>)}<Button title="Lihat sumber belajar" onPress={()=>setLessonTab('sumber')}/></Section>}
      {lessonTab==='sumber'&&<Section title="Referensi pembelajaran" detail="Konten eksternal dibuka dari penyedia asli. Penanda belajar bukan bukti video ditonton.">{selected.sources.length?selected.sources.map(s=><SourceCard key={s.id} source={s} done={record.watched.includes(s.id)} onDone={()=>patchRecord({watched:[...record.watched,s.id]})}/>):<T>Materi orisinal tersedia di tab Materi. Mentor belum menambahkan sumber eksternal.</T>}<Button title="Lanjut ke kuis" onPress={()=>setLessonTab('kuis')}/></Section>}
      {lessonTab==='kuis'&&<Section title="Cek pemahaman" detail="Kuis formatif, dapat diulang; bukan nilai praktik."><T variant="heading">{selected.material.quiz.question}</T>{selected.material.quiz.choices.map((v,i)=><Button key={i} title={v} variant={record.quiz===i?'accent':'secondary'} onPress={()=>patchRecord({quiz:i})}/>)}{record.quiz!==undefined&&<><Pill label={record.quiz===selected.material.quiz.correct?'Jawaban benar':'Coba lagi'} tone={record.quiz===selected.material.quiz.correct?'good':'warn'}/><T>{selected.material.quiz.explanation}</T></>}<Button title="Lanjut ke praktik" onPress={()=>setLessonTab('praktik')}/></Section>}
      {lessonTab==='praktik'&&<><Section title="Tugas praktik"><T>{selected.lesson.assignment}</T>{selected.material.practice.map((v,i)=><T key={i}>{i+1}. {v}</T>)}</Section>{(!last||last.status==='revisi')&&<Section title="Kumpulkan tugas" detail="Gunakan file latihan nonpribadi saja. JPG, PNG, PDF · maks. 10 MB/file, 50 MB total. Satu bukti berbeda per kategori."><Field label="Catatan pengerjaan" multiline value={note} onChangeText={setNote} maxLength={1000}/>{selected.material.evidence.map((v,i)=><View key={i} style={{gap:6}}><T variant="heading">{i+1}. {v}</T><Button title={'Pilih bukti '+(i+1)} variant="secondary" icon="attach-outline" onPress={()=>{void addProof(i);}}/></View>)}<ProofList proof={proof} onRemove={i=>setProof(p=>p.filter((_,j)=>i!==j))}/><Button title="Kirim tugas" onPress={submit}/></Section>}{record.attempts.length>0&&<Section title="Riwayat pengumpulan"><History work={record}/></Section>}</>}
    </>:<T>Modul tidak dapat diakses.</T>)}
    {tab==='karya'&&<Section title="Portofolio" detail="Karya dan nilai yang sudah disetujui mentor.">{program.modules.filter(m=>latest(current[m.id])?.status==='lulus').map(m=><View key={m.id} style={{gap:8}}><T variant="heading">{m.lesson.title}</T><History work={current[m.id]}/></View>)}{!program.modules.some(m=>latest(current[m.id])?.status==='lulus')&&<T variant="small">Belum ada karya yang dinilai kompeten.</T>}</Section>}
    {tab==='tutor'&&<Section title="Tutor referensi" detail="Pencarian materi terkurasi sesuai program; bukan chatbot generatif. Asisten AI belum terhubung."><Field label="Cari materi, topik, atau penyedia" value={query} onChangeText={setQuery} placeholder="Contoh: editing, React, eksposur"/>{results.slice(0,30).map(({m,s})=><View key={m.id+s.id} style={{gap:6}}><T variant="small">{m.lesson.title}</T><SourceCard source={s}/></View>)}{!results.length&&<T>Belum ada referensi yang cocok. Coba kata kunci lain atau minta mentor menambah sumber.</T>}</Section>}
    {mentor&&tab==='program'&&<Section title="Tambah program keahlian" detail="Siapkan jalur belajar baru tanpa mengubah kurikulum jurusan yang lain."><Field label="Nama program" value={name} onChangeText={setName} maxLength={100}/><Field label="Deskripsi program" multiline value={description} onChangeText={setDescription} maxLength={400}/><T variant="label">Urutan pembelajaran</T><Chips value={sequential} options={[{value:'yes',label:'Berurutan'},{value:'no',label:'Fleksibel'}]} onChange={setSequential}/><Button title="Buat program" onPress={addProgram}/></Section>}
    {mentor&&tab==='peserta'&&<><Section title="Peserta program">{learners.filter(l=>l.programId===program.id).map(l=><Card key={l.id} style={{gap:5}}><T variant="heading">{l.label}</T><T variant="small">{l.cohort}</T><T>{programProgress(program,work[l.id]??{}).done} modul kompeten</T></Card>)}</Section><Section title="Tambah peserta demo"><Field label="Nama peserta demo" value={studentName} onChangeText={setStudentName} maxLength={100}/><Field label="Angkatan" value={cohort} onChangeText={setCohort} maxLength={100}/><Button title="Tambah peserta" onPress={addLearner}/></Section></>}
    {mentor&&tab==='kurikulum'&&(edit?<ModuleEditor key={edit.id} module={edit} program={program} onSave={saveModule} onCancel={()=>setEdit(null)}/>:selected?<><Button title="Kembali ke kurikulum" variant="secondary" onPress={()=>reset()}/><Section title={selected.lesson.title} detail={selected.published?'Dipublikasikan':'Draf'}><T>{selected.lesson.goal}</T>{selected.sources.map(s=><SourceCard key={s.id} source={s}/>)}{learners.some(l=>work[l.id]?.[selected.id]?.attempts.length)?<T>Modul ini sudah memiliki pengumpulan. Konten terkunci untuk menjaga kesesuaian nilai.</T>:<Button title="Edit modul" onPress={()=>setEdit(selected)}/>}</Section></>:<Section title="Kelola kurikulum" detail="Materi DKV lama dipertahankan. Program baru dapat dikembangkan sesuai kebutuhan PKL."><Button title="Tambah modul" icon="add" onPress={()=>setEdit(moduleTemplate(uid(),program.modules.length+1))}/>{moduleList()}</Section>)}
    {mentor&&tab==='penilaian'&&(!selected?<Section title="Penilaian peserta" detail="Pilih peserta dan modul yang telah dikumpulkan.">{learner?moduleList(true):<T>Belum ada peserta.</T>}{learner&&!program.modules.some(m=>latest(current[m.id]))&&<T variant="small">Belum ada pengumpulan dari peserta ini.</T>}</Section>:<>
       <Button title="Kembali ke penilaian" variant="secondary" onPress={()=>reset()}/>
       <Section title={selected.lesson.title} detail={learner?.label}><History work={record}/></Section>
       {last?.status==='menunggu'&&<Section title="Rubrik mentor" detail="Nilai 0–4 berdasarkan tiga indikator per kriteria. Kelulusan memerlukan nilai ≥75 dan SOP terverifikasi.">{RUBRIC.map(r=><View key={r.key} style={{gap:6}}><T variant="heading">{r.label} · {r.weight}%</T>{selected.material[r.key].map((indicator,i)=><T key={i} variant="small">{i+1}. {indicator}</T>)}<Chips value={String(levels[r.key])} options={LEVELS.map((_,i)=>({value:String(i),label:String(i)}))} onChange={v=>setLevels(l=>({...l,[r.key]:Number(v)}))}/><T variant="small">{LEVELS[levels[r.key]]}</T></View>)}<T variant="label">SOP, izin, privasi dan keselamatan</T><Chips value={safety} options={[{value:'unknown',label:'Belum diperiksa'},{value:'pass',label:'Terverifikasi'},{value:'fail',label:'Tidak sesuai'}]} onChange={setSafety}/><Field label="Feedback mentor" multiline value={feedback} onChangeText={setFeedback} maxLength={1000}/><T variant="heading">Nilai {result?.score.toFixed(1)??'—'}</T>{result?.reasons.map(r=><T key={r} variant="small">{r}</T>)}<Button title="Minta revisi" variant="secondary" onPress={()=>review('revisi')}/><Button title="Setujui kompetensi" disabled={!result?.competent||!feedback.trim()} onPress={()=>review('lulus')}/></Section>}
    </>)}
   </View>
  </ScrollView>
 </View>;
}
