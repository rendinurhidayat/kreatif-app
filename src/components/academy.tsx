import { useEffect, useRef, useState, type ReactNode, type ComponentRef } from 'react';
import { View, ScrollView, Text, Pressable, TextInput, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ACADEMY_LESSONS, initialAcademyState, progressAcademy, reviewAcademy, submitAcademy, type AcademyState } from '../lib/academy';
import { fonts, useIsDark, useAppearance } from '../lib/theme';

const yellow='#F4CA52';
type Tab='home'|'materi'|'absen'|'jurnal'|'karya'|'review';
type Mode='student'|'mentor';
type Icon=keyof typeof Ionicons.glyphMap;

export function AcademyPreview(){
  const [mode,setMode]=useState<Mode>('student');
  const [state,setState]=useState(initialAcademyState);
  return <AcademyWorkspace key={mode} mode={mode} state={state} setState={setState} isDemo onRoleChange={()=>setMode(m=>m==='student'?'mentor':'student')}/>;
}
export function AcademyCurriculum({mode,onLegacyTab}:{mode:Mode;onLegacyTab?:(tab:'absen'|'logbook')=>void}) {
  // Keamanan: ketika diintegrasikan ke portal nyata, tampilkan materi saja
  // sampai layanan tugas dan hak akses per tim diuji di database staging.
  const [state,setState]=useState<AcademyState>({submissions:[],journal:[]});
  return <AcademyWorkspace mode={mode} state={state} setState={setState} isDemo={false} onLegacyTab={onLegacyTab}/>;
}

function AcademyWorkspace({mode,state,setState,isDemo,onRoleChange,onLegacyTab}:{mode:Mode;state:AcademyState;setState:(value:AcademyState)=>void;isDemo:boolean;onRoleChange?:()=>void;onLegacyTab?:(tab:'absen'|'logbook')=>void}) {
  const dark=useIsDark();const {setMode}=useAppearance(); const {width}=useWindowDimensions();
  const c=dark?{bg:'#181D24',card:'#262C35',text:'#F5F6FA',muted:'#B2BBC9',line:'#3B4350',field:'#303743'}:{bg:'#F4F5F7',card:'#FFFFFF',text:'#22252B',muted:'#64717D',line:'#E1E5EA',field:'#F0F2F5'};
  const wide=width>=920;
  const [tab,setTab]=useState<Tab>('home');
  const [selected,setSelected]=useState<number|null>(null);
  const [note,setNote]=useState('');
  const [journal,setJournal]=useState('');
  const [score,setScore]=useState('85');
  const [feedback,setFeedback]=useState('');
  const [message,setMessage]=useState('');
  const scroll=useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false})},[tab,selected]);
  const progress=progressAcademy(state);
  const lesson=ACADEMY_LESSONS.find(l=>l.week===selected);
  const next=progress.next??ACADEMY_LESSONS[17];
  const submission=state.submissions.find(s=>s.week===selected);
  const pending=state.submissions.filter(s=>s.status==='menunggu');
  const switchTab=(v:Tab)=>{if(!isDemo&&onLegacyTab&&(v==='absen'||v==='jurnal')){onLegacyTab(v==='absen'?'absen':'logbook');return;}setTab(v);setSelected(null);setNote('');setMessage('');setFeedback('');setScore('85')};
  const open=(week:number)=>{setSelected(week);setTab(mode==='mentor'&&isDemo?'review':'materi');setNote('');setFeedback('');setScore('85');setMessage('')};
  const txt=(children:ReactNode,size=14,color=c.text,bold=false)=><Text style={{color,fontFamily:bold?fonts.numBold:fonts.text,fontSize:size,lineHeight:size*1.42}}>{children}</Text>;
  const card=(children:ReactNode,extra?:object)=><View style={{padding:16,gap:10,backgroundColor:c.card,borderColor:c.line,borderWidth:1,borderRadius:17,...extra}}>{children}</View>;
  const badge=(text:string)=> <View style={{backgroundColor:'#F9E7A8',borderRadius:30,paddingHorizontal:10,paddingVertical:5,alignSelf:'flex-start'}}>{txt(text,11,'#6E5208',true)}</View>;
  const button=(label:string,onPress:()=>void,disabled=false,secondary=false)=><Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={{backgroundColor:secondary?c.field:yellow,borderRadius:11,padding:13,alignItems:'center',opacity:disabled ? 0.45 : 1}}>{txt(label,14,secondary?c.text:'#23262B',true)}</Pressable>;
  const field=(value:string,onChangeText:(v:string)=>void,placeholder:string,multiline=true)=><TextInput accessibilityLabel={placeholder} placeholder={placeholder} placeholderTextColor={c.muted} value={value} onChangeText={onChangeText} multiline={multiline} maxLength={multiline?1000:3} style={{minHeight:multiline?90:48,padding:12,borderRadius:10,backgroundColor:c.field,color:c.text,fontFamily:fonts.text,fontSize:15,textAlignVertical:'top'}}/>;
  const bar=(percent:number,hero=false)=><View style={{backgroundColor:hero?'#4F535B':c.field,height:8,borderRadius:9,overflow:'hidden'}}><View style={{backgroundColor:yellow,width:`${percent}%`,height:8,borderRadius:9}}/></View>;
  const moduleRow=(week:number)=><Pressable key={week} accessibilityRole="button" onPress={()=>open(week)} style={{flexDirection:'row',alignItems:'center',gap:11,paddingVertical:12,borderBottomColor:c.line,borderBottomWidth:1}}>
    <View style={{backgroundColor:c.field,borderRadius:11,minWidth:43,height:43,alignItems:'center',justifyContent:'center'}}>{txt(String(week).padStart(2,'0'),17,c.muted,true)}</View>
    <View style={{flex:1,gap:3}}>{txt(ACADEMY_LESSONS[week-1].title,15,c.text,true)}{txt(ACADEMY_LESSONS[week-1].dates+' • '+ACADEMY_LESSONS[week-1].category,12,c.muted)}</View>
    {state.submissions.some(s=>s.week===week&&s.status==='lulus')?<Ionicons name="checkmark-circle" color="#229867" size={23}/>:<Ionicons name="chevron-forward" size={18} color={c.muted}/>}
  </Pressable>;
  const navigation: {id:Tab;label:string;icon:Icon}[]=mode==='student'?[{id:'home',label:'Beranda',icon:'home-outline'},{id:'materi',label:'Materi',icon:'book-outline'},{id:'absen',label:'Absen',icon:'id-card-outline'},{id:'jurnal',label:'Jurnal',icon:'document-text-outline'},{id:'karya',label:'Karya',icon:'images-outline'}]:[{id:'home',label:'Dashboard',icon:'grid-outline'},{id:'materi',label:'Kurikulum',icon:'book-outline'},{id:'review',label:'Penilaian',icon:'checkmark-done-outline'},{id:'jurnal',label:'Jurnal',icon:'document-text-outline'},{id:'absen',label:'Absensi',icon:'id-card-outline'}];
  const nav=(side=false)=><View style={{flexDirection:side?'column':'row',gap:4,backgroundColor:side?'#22262D':c.card,padding:8,borderTopWidth:side?0:1,borderColor:c.line}}>{navigation.map(n=><Pressable key={n.id} accessibilityRole="button" accessibilityLabel={n.label} onPress={()=>switchTab(n.id)} style={{flex:side?undefined:1,alignItems:side?'flex-start':'center',flexDirection:side?'row':'column',gap:side?10:3,paddingVertical:10,paddingHorizontal:side?12:0,borderRadius:9,backgroundColor:side&&tab===n.id?yellow:'transparent'}}><Ionicons size={21} name={n.icon} color={side?(tab===n.id?'#22262D':'#D1D6DE'):(tab===n.id?(dark?yellow:'#957015'):c.muted)}/>{txt(n.label,side?14:11,side?(tab===n.id?'#22262D':'#D1D6DE'):(tab===n.id?(dark?yellow:'#957015'):c.muted),true)}</Pressable>)}</View>;
  const header=<View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10,backgroundColor:c.card,padding:16,borderBottomWidth:1,borderColor:c.line}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:10,flex:1}}><View style={{backgroundColor:yellow,borderRadius:10,width:37,height:37,alignItems:'center',justifyContent:'center'}}>{txt('8.',23,'#22262D',true)}</View><View>{txt('STUDIO 8',14,c.text,true)}{txt('ACADEMY',10,c.muted,true)}</View></View>
  {isDemo&&onRoleChange&&<Pressable accessibilityRole="button" accessibilityLabel="Ganti mode peran" onPress={onRoleChange}>{txt(mode==='student'?'Mode mentor':'Mode siswa',12,c.muted,true)}</Pressable>}
  <Pressable accessibilityRole="button" accessibilityLabel="Ganti tema" onPress={()=>setMode(dark?'light':'dark')}><Ionicons name={dark?'sunny-outline':'moon-outline'} size={23} color={c.muted}/></Pressable></View>;
  const status=(s:{status:string;score:number|null;feedback:string})=><View style={{gap:4}}>{badge(s.status==='lulus'?'LULUS':s.status==='revisi'?'PERLU REVISI':'MENUNGGU PENILAIAN')}{s.score!==null&&txt('Nilai: '+s.score+' / 100',15,c.text,true)}{s.feedback?txt(s.feedback,14,c.muted):null}</View>;
  let content:ReactNode;
  if(tab==='home'&&mode==='student')content=<>{txt('Hai, Siswa!',30,c.text,true)}{txt('PKL DKV · Angkatan Januari 2027',14,c.muted)}
     <View style={{padding:20,borderRadius:20,backgroundColor:'#22262D',gap:8}}>{txt('PROGRES BELAJAR',12,yellow,true)}<View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>{txt(progress.percent+'%',36,'#FFFFFF',true)}{badge(progress.completed+'/18 minggu')}</View>{bar(progress.percent,true)}{txt('4 Januari – 4 Mei 2027',13,'#CED3DF')}</View>
     {txt('Lanjutkan belajar',20,c.text,true)}{card(<>{badge('MINGGU '+String(next.week).padStart(2,'0'))}<View style={{backgroundColor:'#22262D',height:125,borderRadius:12,alignItems:'center',justifyContent:'center',gap:5}}><Ionicons name="camera-outline" size={49} color={yellow}/>{txt(next.category.toUpperCase(),12,yellow,true)}</View>{txt(next.title,21,c.text,true)}{txt(next.dates+' · 3 materi + 1 tugas praktik',13,c.muted)}{button('Buka materi',()=>open(next.week))}</>)}
     {txt('Jadwal berikutnya',20,c.text,true)}{card(<>{ACADEMY_LESSONS.filter(l=>l.week>next.week).slice(0,2).map(l=>moduleRow(l.week))}{button('Lihat semua materi',()=>switchTab('materi'),false,true)}</>)}</>;
  else if(tab==='home'){content=<>{txt('Pantau perkembangan siswa.',wide?30:26,c.text,true)}{txt('PKL DKV · 4 Jan – 4 Mei 2027',14,c.muted)}
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>{[['SISWA DEMO',isDemo?'1':'—'],['MATERI TERJADWAL','18'],['PERLU DINILAI',String(pending.length)],['PROGRES',progress.percent+'%']].map(([name,value])=><View key={name} style={{flexBasis:wide?'23%':'47%',flexGrow:1,backgroundColor:c.card,borderColor:c.line,borderWidth:1,borderRadius:15,padding:13,gap:5}}>{txt(name,11,c.muted,true)}{txt(value,29,c.text,true)}</View>)}</View>
  {card(<>{txt('Progres siswa',20,c.text,true)}{txt(isDemo?'Siswa Demo · DKV':'Data tunggu koneksi staging',15,c.muted)}{bar(progress.percent)}{txt(progress.completed+'/18 materi lulus',13,c.muted)}</>)}
  {txt('Perlu penilaian',20,c.text,true)}{card(<>{pending.length?pending.map(s=>moduleRow(s.week)):txt('Belum ada tugas menunggu penilaian.',14,c.muted)}{button('Buka penilaian',()=>switchTab('review'),false,true)}</>)}{txt('Materi minggu ini',20,c.text,true)}{card(moduleRow(next.week))}</>}
  else if(tab==='materi'&&!lesson)content=<>{txt('Kurikulum PKL',27,c.text,true)}{txt('18 minggu · Fotografi & komunikasi visual',14,c.muted)}{card(ACADEMY_LESSONS.map(l=>moduleRow(l.week)))}</>;
  else if(tab==='materi'&&lesson)content=<>{button('Kembali ke materi',()=>switchTab('materi'),false,true)}{badge('MINGGU '+String(lesson.week).padStart(2,'0')+' · '+lesson.dates+' 2027')}{txt(lesson.title,27,c.text,true)}{txt(lesson.category,14,c.muted)}{card(<>{txt('Tujuan belajar',19,c.text,true)}{txt(lesson.goal)}</>)}{card(<>{txt('Materi minggu ini',19,c.text,true)}{lesson.topics.map((topic,i)=><View key={topic} style={{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:9,borderBottomColor:c.line,borderBottomWidth:1}}><View style={{backgroundColor:c.field,borderRadius:8,padding:8}}>{txt(String(i+1),14,c.muted,true)}</View><View style={{flex:1}}>{txt(topic,15,c.text,true)}</View></View>)}</>)}{card(<>{badge('TUGAS PRAKTIK')}{txt(lesson.assignment,15,c.text,true)}{submission?status(submission):null}
  {isDemo&&(!submission||submission.status==='revisi')?<>{field(note,setNote,'Catatan tugas contoh / hasil latihan')}{button('Kirim tugas demo',()=>{const n=submitAcademy(state,lesson.week,note);setState(n);setNote('');setMessage(n===state?'Tugas tidak dapat dikirim.':'Tugas demo dikirim. Coba mode mentor untuk menilai.')},!note.trim())}</>:null}
  {!isDemo&&txt('Pengumpulan tugas akan diaktifkan setelah koneksi staging dan pengujian akses.',13,c.muted)}
  {message?txt(message,13,c.muted):null}</>)}</>;
  else if(tab==='review'&&mode==='mentor'&&lesson)content=<>{button('Kembali ke penilaian',()=>switchTab('review'),false,true)}{badge('MINGGU '+lesson.week)}{txt(lesson.title,26,c.text,true)}{card(<>{txt('Brief tugas',19,c.text,true)}{txt(lesson.assignment)}{txt('Hasil siswa demo',17,c.text,true)}{submission? <>{txt(submission.note)}{status(submission)}</>:txt('Belum ada pengumpulan.',14,c.muted)}
    {isDemo&&submission?.status==='menunggu'?<>{field(score,setScore,'Nilai 0–100',false)}{field(feedback,setFeedback,'Umpan balik mentor')}{button('Nyatakan lulus',()=>{const n=reviewAcademy(state,lesson.week,Number(score),feedback,'lulus');setState(n);setMessage(n===state?'Nilai atau komentar tidak valid.':'Penilaian tersimpan dalam simulasi.')},!/^\d{1,3}$/.test(score)||Number(score)>100||!feedback.trim())}{button('Minta revisi',()=>{const n=reviewAcademy(state,lesson.week,Number(score),feedback,'revisi');setState(n);setMessage('Revisi diminta dalam simulasi.')},!/^\d{1,3}$/.test(score)||Number(score)>100||!feedback.trim(),true)}</>:null}{message?txt(message,13,c.muted):null}</>)}</>;
  else if(tab==='review')content=<>{txt('Penilaian tugas',27,c.text,true)}{txt('Rubrik: teknik, komposisi, kreativitas dan ketepatan brief.',14,c.muted)}{card(state.submissions.length?state.submissions.map(s=>moduleRow(s.week)):txt('Belum ada tugas.',14,c.muted))}</>;
  else if(tab==='jurnal')content=<>{txt('Jurnal PKL',27,c.text,true)}{txt(isDemo?'Simulasi catatan harian • tidak masuk database':'Gunakan Logbook di menu absensi lama.',14,c.muted)}{mode==='student'&&isDemo?card(<>{field(journal,setJournal,'Catatan kegiatan hari ini')}{button('Simpan jurnal demo',()=>{setState({...state,journal:[journal.trim(),...state.journal]});setJournal('');setMessage('Jurnal demo disimpan.')},!journal.trim())}{message?txt(message,13,c.muted):null}</>):null}{card(state.journal.length?state.journal.map((j,i)=><View key={i} style={{borderBottomWidth:1,borderColor:c.line,paddingVertical:8}}>{txt(j)}</View>):txt('Belum ada jurnal.',14,c.muted))}</>;
  else if(tab==='absen')content=<>{txt('Absensi & logbook',27,c.text,true)}{card(<>{badge('FITUR LAMA DIPERTAHANKAN')}{txt('Jam masuk 09.00 – 10.30 WIB',17,c.text,true)}{txt('GPS, selfie, masuk/pulang, izin/sakit, riwayat, dan logbook tetap berada di portal asli. Tidak ada absensi sungguhan di preview ini.',14,c.muted)}{txt('Data production tidak disentuh.',13,c.muted)}</>)}</>;
  else content=<>{txt('Portofolio karya',27,c.text,true)}{txt('Kumpulan tugas yang telah dinyatakan lulus.',14,c.muted)}{card(state.submissions.filter(s=>s.status==='lulus').map(s=><View key={s.week} style={{borderBottomWidth:1,borderColor:c.line,paddingVertical:10,gap:5}}>{txt(ACADEMY_LESSONS[s.week-1].title,16,c.text,true)}{txt(s.note,13,c.muted)}{status(s)}</View>))}</>;
  const inner=<View style={{flex:1,backgroundColor:c.bg}}>{header}<ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:14,maxWidth:1100,width:'100%',alignSelf:'center'}}>{isDemo?badge('PREVIEW · DATA SIMULASI · TANPA DATABASE'):badge('KURIKULUM · AKSES PEMBELAJARAN')}{content}</ScrollView>{!wide&&nav()}</View>;
  return <View style={{flex:1,minHeight:isDemo?undefined:640,flexDirection:'row',backgroundColor:c.bg}}>{wide?<View style={{backgroundColor:'#22262D',width:216,paddingTop:20}}>{nav(true)}</View>:null}{inner}</View>;
}
