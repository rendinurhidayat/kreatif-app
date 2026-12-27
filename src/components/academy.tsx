import { useEffect, useRef, useState, type ReactNode, type ComponentRef } from 'react';
import { View, ScrollView, Text, Pressable, TextInput, Image, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { MATERIALS } from '../lib/academy-materials';
import { LinearGradient } from 'expo-linear-gradient';
import { Logo } from './brand';
import { Avatar, Button, Card, Num, Row, Segmented, T } from './ui';
import { ACADEMY_LESSONS, initialAcademyState, progressAcademy, reviewAcademy, submitAcademy, calculateRubric, recordQuiz, finalAcademyGrade, RUBRIC, LEVELS, validEvidence, type AcademyState, type Attachment, type Levels, type Safety, type Submission } from '../lib/academy';
import { fonts, radius, space, useColors, useIsDark, useAppearance } from '../lib/theme';

type Tab='home'|'materi'|'absen'|'jurnal'|'karya'|'review'|'tugas'|'history'|'akun';
type Mode='student'|'mentor';
type PortalTab='academy'|'absen'|'tugas'|'jurnal'|'history';

export function AcademyPreview(){
  const [mode,setMode]=useState<Mode>('student');
  const [state,setState]=useState(initialAcademyState);
  return <AcademyWorkspace key={mode} mode={mode} state={state} setState={setState} isDemo onRoleChange={()=>setMode(m=>m==='student'?'mentor':'student')}/>;
}
export function AcademyCurriculum({mode,onLegacyTab}:{mode:Mode;onLegacyTab?:(tab:'absen'|'logbook')=>void}) {
  // Keamanan: ketika diintegrasikan ke portal nyata, tampilkan materi saja
  // sampai layanan tugas dan hak akses per tim diuji di database staging.
  const [state,setState]=useState<AcademyState>(initialAcademyState);
  return <AcademyWorkspace mode={mode} state={state} setState={setState} isDemo={false} onLegacyTab={onLegacyTab}/>;
}

function AcademyWorkspace({mode,state,setState,isDemo,onRoleChange,onLegacyTab}:{mode:Mode;state:AcademyState;setState:(value:AcademyState)=>void;isDemo:boolean;onRoleChange?:()=>void;onLegacyTab?:(tab:'absen'|'logbook')=>void}) {
  const dark=useIsDark();const {setMode}=useAppearance(); const {width}=useWindowDimensions();
  const theme=useColors();
  const c={...theme,card:theme.surface,line:theme.border};
  const accent=theme.accent;
  const wide=width>=1000;
  const [tab,setTab]=useState<Tab>('home');
  const [selected,setSelected]=useState<number|null>(null);
  const [note,setNote]=useState('');
  const [journal,setJournal]=useState('');
  const [levels,setLevels]=useState<Partial<Levels>>({});
  const [safety,setSafety]=useState<Safety>('unknown');
  const [evidence,setEvidence]=useState<Attachment[]>([]);
  const [checklist,setChecklist]=useState<boolean[]>([false,false,false]);
  const [detail,setDetail]=useState<'baca'|'kuis'|'praktik'>('baca');
  const [feedback,setFeedback]=useState('');
  const [message,setMessage]=useState('');
  const scroll=useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false})},[tab,selected,detail]);
  const progress=progressAcademy(state);
  const lesson=ACADEMY_LESSONS.find(l=>l.week===selected);
  const next=progress.next??ACADEMY_LESSONS[17];
  const material=selected===null?null:MATERIALS[selected-1];
  const result=calculateRubric(levels,safety);
  const finalGrade=finalAcademyGrade(state);
  const submission=state.submissions.find(s=>s.week===selected);
  const pending=state.submissions.filter(s=>s.status==='menunggu');
  const switchTab=(v:Tab)=>{if(!isDemo&&onLegacyTab&&(v==='absen'||v==='jurnal')){onLegacyTab(v==='absen'?'absen':'logbook');return;}setTab(v);setSelected(null);setNote('');setMessage('');setFeedback('');setLevels({});setSafety('unknown');setEvidence([]);setChecklist([false,false,false]);setDetail('baca')};
  const open=(week:number,forReview=mode==='mentor'&&isDemo&&(tab==='review'||tab==='home'))=>{setSelected(week);setTab(forReview?'review':'materi');setNote('');setFeedback('');setLevels({});setSafety('unknown');setEvidence([]);setChecklist([false,false,false]);setDetail('baca');setMessage('')};
  const txt=(children:ReactNode,size=14,color=c.text,bold=false)=><Text style={{color,fontFamily:bold?fonts.numBold:fonts.text,fontSize:size,lineHeight:size*1.42}}>{children}</Text>;
  const card=(children:ReactNode,extra?:object)=><Card style={extra}>{children}</Card>;
  const badge=(label:string,tone:'default'|'success'|'warning'='default')=> {
    const colors=tone==='success'?[c.incomeSoft,c.income]:tone==='warning'?[c.pastelPlum,c.plum]:[c.pastelBlue,c.accent];
    return <View style={{backgroundColor:colors[0],borderRadius:radius.pill,paddingHorizontal:10,paddingVertical:5,alignSelf:'flex-start'}}>{txt(label,11,colors[1],true)}</View>;
  };
  const button=(label:string,onPress:()=>void,disabled=false,secondary=false)=><Button title={label} onPress={onPress} disabled={disabled} variant={secondary?'secondary':'primary'}/>;
  const field=(value:string,onChangeText:(v:string)=>void,placeholder:string,multiline=true)=><TextInput accessibilityLabel={placeholder} placeholder={placeholder} placeholderTextColor={c.muted} value={value} onChangeText={onChangeText} multiline={multiline} maxLength={1000} style={{minHeight:multiline?90:48,padding:space.md,borderRadius:radius.md,backgroundColor:c.field,borderColor:c.border,borderWidth:1,color:c.text,fontFamily:fonts.text,fontSize:15,textAlignVertical:'top'}}/>;
  const bar=(percent:number,hero=false)=><View style={{backgroundColor:hero?'#FFFFFF25':c.field,height:8,borderRadius:radius.pill,overflow:'hidden'}}><View style={{backgroundColor:hero?'#FF763D':accent,width:`${percent}%`,height:8,borderRadius:radius.pill}}/></View>;
  const moduleRow=(week:number,forReview?:boolean)=><Pressable key={week} accessibilityRole="button" onPress={()=>open(week,forReview)} style={{flexDirection:'row',alignItems:'center',gap:space.md,paddingVertical:space.md,borderBottomColor:c.border,borderBottomWidth:1}}>
    <View style={{backgroundColor:c.pastelBlue,borderRadius:radius.sm,minWidth:43,height:43,alignItems:'center',justifyContent:'center'}}>{txt(String(week).padStart(2,'0'),17,accent,true)}</View>
    <View style={{flex:1,gap:3}}>{txt(ACADEMY_LESSONS[week-1].title,15,c.text,true)}{txt(ACADEMY_LESSONS[week-1].dates+' • '+ACADEMY_LESSONS[week-1].category,12,c.muted)}{state.submissions.some(s=>s.week===week)&&<T variant="small" color={state.submissions.find(s=>s.week===week)?.status==='lulus'?c.income:c.accent}>{state.submissions.find(s=>s.week===week)?.status==='lulus'?'Kompeten':state.submissions.find(s=>s.week===week)?.status==='revisi'?'Perlu revisi':'Menunggu penilaian'}</T>}</View>
    {state.submissions.some(s=>s.week===week&&s.status==='lulus')?<Ionicons name="checkmark-circle" color={c.income} size={23}/>:<Ionicons name="chevron-forward" size={18} color={c.muted}/>}
  </Pressable>;
  const learningTabs:{value:Tab;label:string}[]=mode==='student'?[{value:'home',label:'Ringkasan'},{value:'materi',label:'Materi'},{value:'karya',label:'Karya'}]:[{value:'home',label:'Ringkasan'},{value:'materi',label:'Kurikulum'},{value:'review',label:'Penilaian'},{value:'jurnal',label:'Logbook'}];
  const outsideTabs:{value:PortalTab;label:string}[]=[{value:'academy',label:'Belajar'},{value:'absen',label:'Absen'},{value:'tugas',label:'Tugas'},{value:'jurnal',label:'Logbook'},{value:'history',label:'Riwayat'}];
  const inLearning=tab==='home'||tab==='materi'||tab==='karya';
  const portalTab:PortalTab=inLearning||tab==='akun'||tab==='review'?'academy':tab;
  const portalHeader=<Row style={{justifyContent:'space-between',gap:space.md}}>
    <View style={{flex:1,gap:3}}><T variant="small">PKL DKV · Januari – Mei 2027</T><T variant="title">{mode==='student'?'Halo, Siswa':'Halo, Mentor'}</T><T variant="small">STUDIO 8 · {mode==='student'?'Portal PKL':'Tim & PKL'}</T></View>
    <Row style={{gap:space.xs}}><Pressable accessibilityRole="button" accessibilityLabel="Ganti tema" onPress={()=>setMode(dark?'light':'dark')} style={{width:44,height:44,borderRadius:radius.md,backgroundColor:c.surface,alignItems:'center',justifyContent:'center'}}><Ionicons name={dark?'sunny-outline':'moon-outline'} color={c.text} size={20}/></Pressable><Avatar name={mode==='student'?'Siswa Demo':'Mentor Demo'} size={40}/></Row>
  </Row>;
  const hero=(children:ReactNode)=><LinearGradient colors={['#101614','#26332D','#943714']} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:radius.lg+6,overflow:'hidden'}}>
    <View pointerEvents="none" style={{position:'absolute',width:220,height:220,borderRadius:110,right:-70,top:-90,backgroundColor:'#FFFFFF15'}}/>
    <View style={{padding:space.lg+2,gap:space.sm}}>{children}</View>
  </LinearGradient>;
  const attendanceHero=hero(<><Row style={{justifyContent:'space-between'}}><T variant="small" color="#FFFFFFBF">STUDIO 8 / Kehadiran hari ini</T><Ionicons name="location-outline" size={21} color="#FFFFFF"/></Row><T variant="display" color="#FFFFFF">Absen PKL</T><T variant="small" color="#FFFFFFBF">Jam masuk 09.00 – 10.30 WIB · Simulasi</T>
    <Row style={{gap:space.md,justifyContent:'space-between',borderTopWidth:1,borderColor:'#FFFFFF25',paddingTop:space.md}}>
      {[['Total masuk','—'],['Terlambat','—'],['Durasi','—']].map(([label,value])=><View key={label} style={{flex:1,alignItems:'center',gap:3}}><T variant="small" color="#FFFFFFAD">{label}</T><Num color="#FFFFFF" weight="bold">{value}</Num></View>)}
    </Row></>);
  const status=(s:{status:string;score:number|null;feedback:string})=><View style={{gap:4}}>{badge(s.status==='lulus'?'Kompeten':s.status==='revisi'?'Perlu revisi':'Menunggu penilaian',s.status==='lulus'?'success':s.status==='revisi'?'warning':'default')}{s.score!==null&&txt('Nilai: '+s.score+' / 100',15,c.text,true)}{s.feedback?txt(s.feedback,14,c.muted):null}</View>;
  const list=(items:readonly string[])=>items.map((item,i)=><Row key={i} style={{alignItems:'flex-start',gap:space.sm}}><View style={{width:23,height:23,borderRadius:radius.sm,backgroundColor:c.pastelBlue,alignItems:'center',justifyContent:'center'}}><T variant="small" color={accent}>{i+1}</T></View><View style={{flex:1}}>{txt(item,14)}</View></Row>);
  const chooseEvidence=async()=>{
    try{
      const picked=await DocumentPicker.getDocumentAsync({type:['image/jpeg','image/png'],multiple:true,base64:false,copyToCacheDirectory:true});
      if(picked.canceled)return;
      const files=picked.assets.map(a=>({name:a.name,uri:a.uri,size:a.size??0}));
      if(!picked.assets.every(a=>a.mimeType==='image/jpeg'||a.mimeType==='image/png'||/\.(jpe?g|png)$/i.test(a.name))||!validEvidence([...evidence,...files])){setMessage('Gunakan JPG/PNG latihan, maksimal 20 file, 10 MB per file dan total 50 MB.');return;}
      setEvidence(e=>[...e,...files]);setMessage('');
    }catch{setMessage('File tidak dapat dipilih. Coba gambar JPG/PNG lain.');}
  };
  const fileList=(files:Attachment[],editable=false)=><View style={{gap:space.sm}}>{files.map((a,i)=><Card key={a.uri+i} style={{padding:space.sm}}><Image source={{uri:a.uri}} accessibilityLabel={'Bukti '+a.name} resizeMode="contain" style={{width:'100%',height:180,backgroundColor:c.field,borderRadius:radius.sm}}/><Row style={{justifyContent:'space-between'}}><View style={{flex:1}}><T variant="small">{a.name}</T></View>{editable&&<Pressable accessibilityRole="button" accessibilityLabel={'Hapus bukti '+a.name} onPress={()=>setEvidence(e=>e.filter((_,index)=>index!==i))}><Ionicons name="trash-outline" size={22} color={c.expense}/></Pressable>}</Row></Card>)}</View>;
  const rubric=(editable=false)=><>{card(<><T variant="heading">Cara penilaian</T><T variant="small">Nilai = jumlah (level ÷ 4 × bobot). Kompeten jika minimal 75, teknik dan brief ≥ 3, proses dan profesionalisme ≥ 2, serta SOP/izin/privasi terverifikasi.</T>{LEVELS.map(label=><T key={label} variant="small">{label}</T>)}</>)}{material&&RUBRIC.map(r=><Card key={r.key}><Row style={{justifyContent:'space-between'}}><View style={{flex:1}}><T variant="heading">{r.label}</T></View>{badge(r.weight+'%')}</Row>{list(material[r.key])}{editable?<><T variant="small">Pilih level berdasarkan bukti yang benar-benar diamati.</T><Segmented value={levels[r.key]===undefined?'none':String(levels[r.key])} options={[0,1,2,3,4].map(i=>({value:String(i),label:String(i)}))} onChange={v=>setLevels(l=>({...l,[r.key]:Number(v)}))}/>{levels[r.key]!==undefined&&<T variant="small">{LEVELS[levels[r.key]!]}</T>}</>:null}</Card>)}</>;
  const reviewDetails=(sub:Submission)=><>{sub.reviews.length?sub.reviews.map((r,i)=><Card key={i}><Row style={{justifyContent:'space-between'}}><T variant="heading">Evaluasi versi {r.version}</T>{badge(r.status==='lulus'?'Kompeten':'Revisi',r.status==='lulus'?'success':'warning')}</Row><Num size={26} weight="bold">{r.score}/100</Num>{RUBRIC.map(k=><Row key={k.key} style={{justifyContent:'space-between'}}><View style={{flex:1}}><T variant="small">{k.label}</T></View><T>{r.levels[k.key]}/4</T></Row>)}<T variant="small">SOP & izin: {r.safety==='pass'?'Terverifikasi':r.safety==='fail'?'Tidak terpenuhi':'Belum terverifikasi'}</T><T>{r.feedback}</T></Card>):null}</>;
  const gradeSummary=card(<><T variant="heading">Rekap nilai internal PKL</T><Num size={30} weight="heavy">{finalGrade.score===null?'Belum final':finalGrade.score+'/100'}</Num>{finalGrade.groups.map(g=><Row key={g.label} style={{justifyContent:'space-between'}}><View style={{flex:1}}><T variant="small">{g.label} · {g.weight}%</T><T variant="small">{g.completed}/{g.weeks.length} kompeten</T></View><T>{g.score===null?'—':Math.round(g.score*100)/100}</T></Row>)}<T variant="small">Nilai akhir baru dihitung jika semua 18 modul kompeten. Kuis untuk latihan, kehadiran dicatat terpisah. Bobot usulan STUDIO 8; nilai rapor mengikuti sekolah.</T></>);
  let content:ReactNode;
  if(tab==='home'&&mode==='student')content=<><T variant="heading">Pembelajaran PKL</T>{card(<><Row style={{justifyContent:'space-between'}}><View style={{flex:1}}><T variant="small">Progres belajar</T><Num size={34} weight="heavy">{progress.percent}%</Num></View>{badge(progress.completed+'/18 minggu','success')}</Row>{bar(progress.percent)}{txt('4 Januari – 4 Mei 2027',13,c.muted)}<T variant="small">Progres dihitung dari tugas yang dinyatakan kompeten, bukan jumlah klik materi.</T></>)}
     <T variant="heading">Lanjutkan belajar</T>{card(<><Row style={{gap:space.md}}><View style={{backgroundColor:c.pastelBlue,width:54,height:54,borderRadius:radius.md,alignItems:'center',justifyContent:'center'}}><Ionicons name="camera-outline" size={28} color={accent}/></View><View style={{flex:1,gap:3}}><T variant="small">Minggu {String(next.week).padStart(2,'0')} · {next.category}</T><T variant="heading">{next.title}</T>{txt(next.dates+' · 3 bahan ajar + cek pemahaman + 1 praktik',13,c.muted)}</View></Row>{button('Buka materi',()=>open(next.week))}</>)}
     {txt('Jadwal berikutnya',20,c.text,true)}{card(<>{ACADEMY_LESSONS.filter(l=>l.week>next.week).slice(0,2).map(l=>moduleRow(l.week))}{button('Lihat semua materi',()=>switchTab('materi'),false,true)}</>)}{gradeSummary}</>;
  else if(tab==='home'){content=<>{txt('Pantau perkembangan siswa.',wide?30:26,c.text,true)}{txt('PKL DKV · 4 Jan – 4 Mei 2027',14,c.muted)}
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>{[['SISWA DEMO',isDemo?'1':'—'],['MATERI TERJADWAL','18'],['PERLU DINILAI',String(pending.length)],['PROGRES',progress.percent+'%']].map(([name,value])=><View key={name} style={{flexBasis:wide?'23%':'47%',flexGrow:1,backgroundColor:c.card,borderColor:c.line,borderWidth:1,borderRadius:radius.md,padding:space.md,gap:5}}>{txt(name,11,c.muted,true)}{txt(value,29,c.text,true)}</View>)}</View>
  {card(<>{txt('Progres siswa',20,c.text,true)}{txt(isDemo?'Siswa Demo · DKV':'Data tunggu koneksi staging',15,c.muted)}{bar(progress.percent)}{txt(progress.completed+'/18 materi kompeten',13,c.muted)}</>)}
  {txt('Perlu penilaian',20,c.text,true)}{card(<>{pending.length?pending.map(s=>moduleRow(s.week)):txt('Belum ada tugas menunggu penilaian.',14,c.muted)}{button('Buka penilaian',()=>switchTab('review'),false,true)}</>)}{txt('Materi minggu ini',20,c.text,true)}{card(moduleRow(next.week,false))}{gradeSummary}</>}
  else if(tab==='materi'&&!lesson)content=<>{txt('Kurikulum PKL',27,c.text,true)}{txt('18 minggu · Fotografi & komunikasi visual',14,c.muted)}{card(<><T variant="heading">Panduan belajar</T><T>Setiap pekan: baca teori, coba cek pemahaman, praktik terarah, serahkan bukti, tinjau feedback. Jadwal menyesuaikan libur sekolah/studio; 5 Januari libur nasional dan pekan 8–12 Maret fleksibel.</T><T variant="small">Rujukan: CP DKV Fase F BSKAP (brief, karya, proses produksi); Nikon Learn & Explore (exposure); Adobe Lightroom Classic (tone & color). Rubrik internal usulan, perlu disepakati dengan sekolah.</T></>)}{card(ACADEMY_LESSONS.map(l=>moduleRow(l.week)))}</>;
  else if(tab==='materi'&&lesson&&material)content=<>{button('Kembali ke materi',()=>switchTab('materi'),false,true)}{badge('MINGGU '+String(lesson.week).padStart(2,'0')+' · '+lesson.dates+' 2027')}{txt(lesson.title,27,c.text,true)}{txt(lesson.category,14,c.muted)}
    <Segmented value={detail} options={[{value:'baca',label:'Bahan ajar'},{value:'kuis',label:'Cek paham'},{value:'praktik',label:'Praktik'}]} onChange={v=>{setDetail(v);setMessage('')}}/>
    {detail==='baca'?<>{card(<><T variant="heading">Tujuan belajar</T><T>{lesson.goal}</T></>)}{lesson.topics.map((topic,i)=><Card key={topic}><T variant="small">Bahan ajar {i+1}/3</T><T variant="heading">{topic}</T>{txt(material.reading[i],15)}</Card>)}{button('Lanjut cek pemahaman',()=>setDetail('kuis'))}</>:null}
    {detail==='kuis'?<>{card(<><T variant="heading">Cek pemahaman</T><T variant="small">Latihan formatif: jawaban dan penjelasan langsung; bukan nilai rapor.</T><T>{material.quiz.question}</T>{material.quiz.choices.map((choice,i)=><Pressable key={i} accessibilityRole="button" accessibilityState={{selected:state.quiz[lesson.week]===i}} onPress={()=>setState(recordQuiz(state,lesson.week,i))} style={{padding:space.md,minHeight:48,backgroundColor:state.quiz[lesson.week]===i?c.pastelBlue:c.field,borderRadius:radius.md,borderWidth:1,borderColor:state.quiz[lesson.week]===i?accent:c.border}}><T>{String.fromCharCode(65+i)}. {choice}</T></Pressable>)}{state.quiz[lesson.week]!==undefined&&<Card tone={state.quiz[lesson.week]===material.quiz.correct?c.incomeSoft:c.pastelPlum}><T color={state.quiz[lesson.week]===material.quiz.correct?c.income:c.plum}>{state.quiz[lesson.week]===material.quiz.correct?'Tepat!':'Belum tepat, coba lagi.'}</T><T>{material.quiz.explanation}</T></Card>}</>)}{button('Lanjut ke praktik',()=>setDetail('praktik'))}</>:null}
    {detail==='praktik'?<>{card(<>{badge('BRIEF PRAKTIK')}<T variant="heading">{lesson.assignment}</T><T variant="small">Ikuti jadwal yang disepakati mentor. Gunakan objek latihan/berizin.</T><T variant="heading">Langkah kerja</T>{list(material.practice)}<T variant="heading">Bukti yang harus diserahkan</T>{list(material.evidence)}</>)}{rubric()}
    {submission&&<>{card(<><T variant="heading">Status tugas versi {submission.version}</T>{status(submission)}<T>{submission.note}</T>{fileList(submission.evidence)}</>)}{reviewDetails(submission)}</>}
    {isDemo&&mode==='student'&&(!submission||submission.status==='revisi')?card(<><T variant="heading">{submission?'Kirim versi revisi':'Kumpulkan tugas'}</T><T variant="small">Lampirkan bukti JPG/PNG (foto latihan, contact sheet, atau screenshot dokumen); tidak diunggah ke server. Jangan pilih foto/data pelanggan asli.</T>{material.evidence.map((e,i)=><Pressable key={e} accessibilityRole="checkbox" accessibilityState={{checked:checklist[i]}} onPress={()=>setChecklist(v=>v.map((x,j)=>i===j?!x:x))} style={{flexDirection:'row',gap:space.sm,alignItems:'flex-start',paddingVertical:space.sm}}><Ionicons name={checklist[i]?'checkbox':'square-outline'} color={checklist[i]?accent:c.muted} size={23}/><View style={{flex:1}}><T>{e}</T></View></Pressable>)}{field(note,setNote,'Catatan proses, pengaturan, kendala atau revisi')}{button('Pilih bukti JPG / PNG',chooseEvidence,false,true)}{fileList(evidence,true)}<T variant="small">{evidence.length} file lokal · maks. 20 file / 50 MB</T>{button('Kirim tugas untuk review',()=>{const n=submitAcademy(state,lesson.week,note,evidence,checklist);setState(n);setNote('');setEvidence([]);setChecklist([false,false,false]);setMessage(n===state?'Periksa catatan dan bukti.':'Bukti terkumpul dalam sesi preview. Buka Mode mentor untuk menilai.')},!note.trim()||!checklist.every(Boolean)||!validEvidence(evidence))}{message?txt(message,13,c.muted):null}</>):null}
    {!isDemo&&card(<T variant="small">Bahan ajar tersedia; pengumpulan tugas dan nilai siswa memerlukan koneksi staging serta pengujian hak akses.</T>)}</>:null}</>;
  else if(tab==='review'&&mode==='mentor'&&lesson&&material)content=<>{button('Kembali ke penilaian',()=>switchTab('review'),false,true)}{badge('MINGGU '+lesson.week)}{txt(lesson.title,26,c.text,true)}{card(<><T variant="heading">Brief tugas</T><T>{lesson.assignment}</T><T variant="heading">Bukti wajib</T>{list(material.evidence)}<T variant="heading">Hasil siswa</T>{submission? <><T>{submission.note}</T>{status(submission)}<T variant="small">Versi {submission.version} · {submission.evidence.length} lampiran lokal. Nilai harus berdasarkan bukti dan observasi, bukan centang siswa saja.</T>{fileList(submission.evidence)}</>:txt('Belum ada pengumpulan.',14,c.muted)}</>)}
    {submission&&reviewDetails(submission)}
    {isDemo&&submission?.status==='menunggu'?<>{rubric(true)}{card(<><T variant="heading">Gerbang SOP, izin & privasi</T><T variant="small">Terverifikasi hanya jika mentor melihat alat/area aman, izin subjek/aset sesuai dan data terlindungi. Jika belum terverifikasi atau ada pelanggaran, tugas wajib revisi.</T><Segmented value={safety} options={[{value:'unknown',label:'Belum cek'},{value:'pass',label:'Terpenuhi'},{value:'fail',label:'Tidak'}]} onChange={setSafety}/><T variant="heading">Nilai otomatis</T><Num size={30} weight="heavy">{result?result.score+'/100':'—'}</Num>{result&&<>{badge(result.competent?'Memenuhi ambang kompetensi':'Perlu revisi',result.competent?'success':'warning')}{list(result.reasons)}</>}<T variant="small">Tuliskan bukti kekuatan, kekurangan, dan tindakan revisi yang spesifik.</T>{field(feedback,setFeedback,'Umpan balik mentor')}{button('Nyatakan kompeten',()=>{if(!result?.competent)return;const n=reviewAcademy(state,lesson.week,levels as Levels,safety,feedback,'lulus');setState(n);setMessage(n===state?'Periksa penilaian.':'Penilaian tersimpan di sesi preview.')},!result?.competent||!feedback.trim())}{button('Minta revisi',()=>{if(!result)return;const n=reviewAcademy(state,lesson.week,levels as Levels,safety,feedback,'revisi');setState(n);setMessage(n===state?'Periksa penilaian.':'Revisi diminta; siswa dapat mengirim versi berikutnya.')},!result||!feedback.trim(),true)}{message?txt(message,13,c.muted):null}</>)}</>:null}</>;
  else if(tab==='review')content=<>{txt('Penilaian tugas',27,c.text,true)}{txt('35% teknik · 30% brief · 20% proses · 15% profesionalisme. Berdasarkan bukti, bukan angka bebas.',14,c.muted)}{gradeSummary}{card(state.submissions.length?state.submissions.map(s=>moduleRow(s.week)):txt('Belum ada tugas. Kumpulkan bukti dari mode siswa untuk menguji alur.',14,c.muted))}</>;
  else if(tab==='jurnal')content=<>{txt('Jurnal PKL',27,c.text,true)}{txt(isDemo?'Simulasi catatan harian • tidak masuk database':'Gunakan Logbook di menu absensi lama.',14,c.muted)}{mode==='student'&&isDemo?card(<>{field(journal,setJournal,'Catatan kegiatan hari ini')}{button('Simpan jurnal demo',()=>{setState({...state,journal:[journal.trim(),...state.journal]});setJournal('');setMessage('Jurnal demo disimpan.')},!journal.trim())}{message?txt(message,13,c.muted):null}</>):null}{card(state.journal.length?state.journal.map((j,i)=><View key={i} style={{borderBottomWidth:1,borderColor:c.line,paddingVertical:8}}>{txt(j)}</View>):txt('Belum ada jurnal.',14,c.muted))}</>;
  else if(tab==='absen')content=<><T variant="heading">Absensi & GPS</T>{card(<><Row><Ionicons name="location-outline" color={c.accent} size={22}/><T>Lokasi studio · simulasi</T></Row><T variant="small">GPS dan selfie tidak diaktifkan dalam preview.</T>{button('Absen masuk',()=>{},true)}{button('Absen pulang',()=>{},true,true)}<T variant="small">Izin / sakit tetap tersedia di portal asli.</T></>)}</>;
  else if(tab==='tugas')content=<><T variant="heading">Tugas PKL</T>{card(<><T variant="small">Tugas operasional studio tetap terpisah dari tugas materi.</T><T>Belum ada tugas operasional pada data simulasi.</T>{button('Lihat tugas praktik Academy',()=>switchTab('materi'),false,true)}</>)}</>;
  else if(tab==='history')content=<><T variant="heading">Riwayat absensi</T>{card(<><T>Belum ada riwayat simulasi.</T><T variant="small">Riwayat lama tidak dihapus atau diubah.</T></>)}</>;
  else if(tab==='akun')content=<><T variant="heading">Akun</T>{card(<><Row><Avatar name="Siswa Demo" size={46}/><View><T>Siswa Demo</T><T variant="small">PKL DKV · data simulasi</T></View></Row>{button(dark?'Mode terang':'Mode gelap',()=>setMode(dark?'light':'dark'),false,true)}{button('Kembali ke portal PKL',()=>switchTab('home'),false,true)}</>)}</>;
  else content=<>{txt('Portofolio karya',27,c.text,true)}{txt('Kumpulan tugas yang telah dinyatakan kompeten; foto tetap lokal di sesi preview.',14,c.muted)}{card(state.submissions.filter(s=>s.status==='lulus').length?state.submissions.filter(s=>s.status==='lulus').map(s=><View key={s.week} style={{borderBottomWidth:1,borderColor:c.line,paddingVertical:10,gap:5}}>{txt(ACADEMY_LESSONS[s.week-1].title,16,c.text,true)}{txt(s.note,13,c.muted)}{status(s)}{fileList(s.evidence)}</View>):<T variant="small">Belum ada karya kompeten. Selesaikan praktik dan penilaian mentor.</T>)}</>;
  const learningMenu=<Segmented value={tab} options={learningTabs} onChange={switchTab}/>;
  // Real portal embeds this content inside the existing ScrollView and main tabs;
  // no second sidebar, header, scroll container or duplicate attendance controls.
  if(!isDemo)return mode==='student'?<View style={{gap:space.md}}>{learningMenu}{content}</View>:<ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:space.lg,gap:space.md}}>{learningMenu}{content}</ScrollView>;
  const sideLink=(label:string,icon:'id-card-outline'|'settings-outline'|'people-outline',active:boolean,action:()=>void)=><Pressable accessibilityRole="button" accessibilityState={{selected:active}} onPress={action} style={({pressed})=>({flexDirection:'row',alignItems:'center',gap:space.md,minHeight:46,paddingHorizontal:space.md,borderRadius:radius.sm,backgroundColor:active||pressed?c.surface:'transparent',borderLeftWidth:3,borderLeftColor:active?c.accent:'transparent'})}><Ionicons name={icon} color={active?c.accent:c.muted} size={20}/><T color={active?c.text:c.muted}>{label}</T></Pressable>;
  return <View style={{flex:1,flexDirection:'row',backgroundColor:c.bg}}>
    {wide&&<View style={{width:224,backgroundColor:c.bg,padding:space.lg,borderRightWidth:1,borderRightColor:c.border,gap:space.xl}}><Row style={{gap:space.md}}><Logo size={34}/><T variant="heading" style={{letterSpacing:1.6}}>STUDIO 8</T></Row>
      <View style={{flex:1,gap:6}}>{sideLink(mode==='student'?'Absensi PKL':'Tim & PKL',mode==='student'?'id-card-outline':'people-outline',tab!=='akun',()=>switchTab('home'))}{mode==='student'&&sideLink('Akun','settings-outline',tab==='akun',()=>switchTab('akun'))}</View>
      <Pressable accessibilityRole="button" onPress={()=>setMode(dark?'light':'dark')} style={{flexDirection:'row',alignItems:'center',gap:space.sm,padding:space.md,borderRadius:radius.sm,backgroundColor:c.surface}}><Ionicons name={dark?'sunny-outline':'moon-outline'} color={c.muted} size={19}/><T variant="small">{dark?'Mode terang':'Mode gelap'}</T></Pressable><Row><Avatar name={mode==='student'?'Siswa Demo':'Mentor Demo'} size={40}/><View style={{flex:1}}><T>{mode==='student'?'Siswa Demo':'Mentor Demo'}</T><T variant="small">{mode==='student'?'PKL':'Akun studio'}</T></View></Row>
    </View>}
    <View style={{flex:1,minWidth:0}}>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:space.lg,paddingBottom:48,gap:space.md,maxWidth:1100,width:'100%',alignSelf:'center'}}>
        {portalHeader}
        <Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><T variant="small" color={c.muted}>Preview · bahan ajar nyata · data sesi lokal</T>{onRoleChange&&<Pressable accessibilityRole="button" accessibilityLabel="Ganti mode peran" onPress={onRoleChange} style={{minHeight:44,flexDirection:'row',alignItems:'center',gap:space.sm,paddingHorizontal:space.md,borderRadius:radius.md,backgroundColor:c.surface}}><Ionicons name="swap-horizontal-outline" size={18} color={c.accent}/><T variant="small" color={c.text}>{mode==='student'?'Mode mentor':'Mode siswa'}</T></Pressable>}</Row>
        {mode==='student'&&tab!=='akun'&&<>{attendanceHero}<Segmented<PortalTab> value={portalTab} options={outsideTabs} onChange={v=>switchTab(v==='academy'?'home':v)}/>{inLearning&&learningMenu}</>}
        {mode==='mentor'&&learningMenu}
        {content}
      </ScrollView>
    </View>
  </View>;
}
