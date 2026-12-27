import { useEffect, useRef, useState, type ReactNode, type ComponentRef } from 'react';
import { View, ScrollView, Text, Pressable, TextInput, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Logo } from './brand';
import { Avatar, Button, Card, Num, Row, Segmented, T } from './ui';
import { ACADEMY_LESSONS, initialAcademyState, progressAcademy, reviewAcademy, submitAcademy, type AcademyState } from '../lib/academy';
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
  const [state,setState]=useState<AcademyState>({submissions:[],journal:[]});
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
  const open=(week:number,forReview=mode==='mentor'&&isDemo&&(tab==='review'||tab==='home'))=>{setSelected(week);setTab(forReview?'review':'materi');setNote('');setFeedback('');setScore('85');setMessage('')};
  const txt=(children:ReactNode,size=14,color=c.text,bold=false)=><Text style={{color,fontFamily:bold?fonts.numBold:fonts.text,fontSize:size,lineHeight:size*1.42}}>{children}</Text>;
  const card=(children:ReactNode,extra?:object)=><Card style={extra}>{children}</Card>;
  const badge=(label:string,tone:'default'|'success'|'warning'='default')=> {
    const colors=tone==='success'?[c.incomeSoft,c.income]:tone==='warning'?[c.pastelPlum,c.plum]:[c.pastelBlue,c.accent];
    return <View style={{backgroundColor:colors[0],borderRadius:radius.pill,paddingHorizontal:10,paddingVertical:5,alignSelf:'flex-start'}}>{txt(label,11,colors[1],true)}</View>;
  };
  const button=(label:string,onPress:()=>void,disabled=false,secondary=false)=><Button title={label} onPress={onPress} disabled={disabled} variant={secondary?'secondary':'primary'}/>;
  const field=(value:string,onChangeText:(v:string)=>void,placeholder:string,multiline=true)=><TextInput accessibilityLabel={placeholder} placeholder={placeholder} placeholderTextColor={c.muted} value={value} onChangeText={onChangeText} multiline={multiline} maxLength={multiline?1000:3} style={{minHeight:multiline?90:48,padding:space.md,borderRadius:radius.md,backgroundColor:c.field,borderColor:c.border,borderWidth:1,color:c.text,fontFamily:fonts.text,fontSize:15,textAlignVertical:'top'}}/>;
  const bar=(percent:number,hero=false)=><View style={{backgroundColor:hero?'#FFFFFF25':c.field,height:8,borderRadius:radius.pill,overflow:'hidden'}}><View style={{backgroundColor:hero?'#FF763D':accent,width:`${percent}%`,height:8,borderRadius:radius.pill}}/></View>;
  const moduleRow=(week:number,forReview?:boolean)=><Pressable key={week} accessibilityRole="button" onPress={()=>open(week,forReview)} style={{flexDirection:'row',alignItems:'center',gap:space.md,paddingVertical:space.md,borderBottomColor:c.border,borderBottomWidth:1}}>
    <View style={{backgroundColor:c.pastelBlue,borderRadius:radius.sm,minWidth:43,height:43,alignItems:'center',justifyContent:'center'}}>{txt(String(week).padStart(2,'0'),17,accent,true)}</View>
    <View style={{flex:1,gap:3}}>{txt(ACADEMY_LESSONS[week-1].title,15,c.text,true)}{txt(ACADEMY_LESSONS[week-1].dates+' • '+ACADEMY_LESSONS[week-1].category,12,c.muted)}</View>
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
  const status=(s:{status:string;score:number|null;feedback:string})=><View style={{gap:4}}>{badge(s.status==='lulus'?'Lulus':s.status==='revisi'?'Perlu revisi':'Menunggu penilaian',s.status==='lulus'?'success':s.status==='revisi'?'warning':'default')}{s.score!==null&&txt('Nilai: '+s.score+' / 100',15,c.text,true)}{s.feedback?txt(s.feedback,14,c.muted):null}</View>;
  let content:ReactNode;
  if(tab==='home'&&mode==='student')content=<><T variant="heading">Pembelajaran PKL</T>{card(<><Row style={{justifyContent:'space-between'}}><View style={{flex:1}}><T variant="small">Progres belajar</T><Num size={34} weight="heavy">{progress.percent}%</Num></View>{badge(progress.completed+'/18 minggu','success')}</Row>{bar(progress.percent)}{txt('4 Januari – 4 Mei 2027',13,c.muted)}</>)}
     <T variant="heading">Lanjutkan belajar</T>{card(<><Row style={{gap:space.md}}><View style={{backgroundColor:c.pastelBlue,width:54,height:54,borderRadius:radius.md,alignItems:'center',justifyContent:'center'}}><Ionicons name="camera-outline" size={28} color={accent}/></View><View style={{flex:1,gap:3}}><T variant="small">Minggu {String(next.week).padStart(2,'0')} · {next.category}</T><T variant="heading">{next.title}</T>{txt(next.dates+' · 3 materi + 1 tugas praktik',13,c.muted)}</View></Row>{button('Buka materi',()=>open(next.week))}</>)}
     {txt('Jadwal berikutnya',20,c.text,true)}{card(<>{ACADEMY_LESSONS.filter(l=>l.week>next.week).slice(0,2).map(l=>moduleRow(l.week))}{button('Lihat semua materi',()=>switchTab('materi'),false,true)}</>)}</>;
  else if(tab==='home'){content=<>{txt('Pantau perkembangan siswa.',wide?30:26,c.text,true)}{txt('PKL DKV · 4 Jan – 4 Mei 2027',14,c.muted)}
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>{[['SISWA DEMO',isDemo?'1':'—'],['MATERI TERJADWAL','18'],['PERLU DINILAI',String(pending.length)],['PROGRES',progress.percent+'%']].map(([name,value])=><View key={name} style={{flexBasis:wide?'23%':'47%',flexGrow:1,backgroundColor:c.card,borderColor:c.line,borderWidth:1,borderRadius:radius.md,padding:space.md,gap:5}}>{txt(name,11,c.muted,true)}{txt(value,29,c.text,true)}</View>)}</View>
  {card(<>{txt('Progres siswa',20,c.text,true)}{txt(isDemo?'Siswa Demo · DKV':'Data tunggu koneksi staging',15,c.muted)}{bar(progress.percent)}{txt(progress.completed+'/18 materi lulus',13,c.muted)}</>)}
  {txt('Perlu penilaian',20,c.text,true)}{card(<>{pending.length?pending.map(s=>moduleRow(s.week)):txt('Belum ada tugas menunggu penilaian.',14,c.muted)}{button('Buka penilaian',()=>switchTab('review'),false,true)}</>)}{txt('Materi minggu ini',20,c.text,true)}{card(moduleRow(next.week,false))}</>}
  else if(tab==='materi'&&!lesson)content=<>{txt('Kurikulum PKL',27,c.text,true)}{txt('18 minggu · Fotografi & komunikasi visual',14,c.muted)}{card(ACADEMY_LESSONS.map(l=>moduleRow(l.week)))}</>;
  else if(tab==='materi'&&lesson)content=<>{button('Kembali ke materi',()=>switchTab('materi'),false,true)}{badge('MINGGU '+String(lesson.week).padStart(2,'0')+' · '+lesson.dates+' 2027')}{txt(lesson.title,27,c.text,true)}{txt(lesson.category,14,c.muted)}{card(<>{txt('Tujuan belajar',19,c.text,true)}{txt(lesson.goal)}</>)}{card(<>{txt('Materi minggu ini',19,c.text,true)}{lesson.topics.map((topic,i)=><View key={topic} style={{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:9,borderBottomColor:c.line,borderBottomWidth:1}}><View style={{backgroundColor:c.field,borderRadius:8,padding:8}}>{txt(String(i+1),14,c.muted,true)}</View><View style={{flex:1}}>{txt(topic,15,c.text,true)}</View></View>)}</>)}{card(<>{badge('TUGAS PRAKTIK')}{txt(lesson.assignment,15,c.text,true)}{submission?status(submission):null}
  {isDemo&&(!submission||submission.status==='revisi')?<>{field(note,setNote,'Catatan tugas contoh / hasil latihan')}{button('Kirim tugas demo',()=>{const n=submitAcademy(state,lesson.week,note);setState(n);setNote('');setMessage(n===state?'Tugas tidak dapat dikirim.':'Tugas demo dikirim. Coba mode mentor untuk menilai.')},!note.trim())}</>:null}
  {!isDemo&&txt('Pengumpulan tugas akan diaktifkan setelah koneksi staging dan pengujian akses.',13,c.muted)}
  {message?txt(message,13,c.muted):null}</>)}</>;
  else if(tab==='review'&&mode==='mentor'&&lesson)content=<>{button('Kembali ke penilaian',()=>switchTab('review'),false,true)}{badge('MINGGU '+lesson.week)}{txt(lesson.title,26,c.text,true)}{card(<>{txt('Brief tugas',19,c.text,true)}{txt(lesson.assignment)}{txt('Hasil siswa demo',17,c.text,true)}{submission? <>{txt(submission.note)}{status(submission)}</>:txt('Belum ada pengumpulan.',14,c.muted)}
    {isDemo&&submission?.status==='menunggu'?<>{field(score,setScore,'Nilai 0–100',false)}{field(feedback,setFeedback,'Umpan balik mentor')}{button('Nyatakan lulus',()=>{const n=reviewAcademy(state,lesson.week,Number(score),feedback,'lulus');setState(n);setMessage(n===state?'Nilai atau komentar tidak valid.':'Penilaian tersimpan dalam simulasi.')},!/^\d{1,3}$/.test(score)||Number(score)>100||!feedback.trim())}{button('Minta revisi',()=>{const n=reviewAcademy(state,lesson.week,Number(score),feedback,'revisi');setState(n);setMessage('Revisi diminta dalam simulasi.')},!/^\d{1,3}$/.test(score)||Number(score)>100||!feedback.trim(),true)}</>:null}{message?txt(message,13,c.muted):null}</>)}</>;
  else if(tab==='review')content=<>{txt('Penilaian tugas',27,c.text,true)}{txt('Rubrik: teknik, komposisi, kreativitas dan ketepatan brief.',14,c.muted)}{card(state.submissions.length?state.submissions.map(s=>moduleRow(s.week)):txt('Belum ada tugas.',14,c.muted))}</>;
  else if(tab==='jurnal')content=<>{txt('Jurnal PKL',27,c.text,true)}{txt(isDemo?'Simulasi catatan harian • tidak masuk database':'Gunakan Logbook di menu absensi lama.',14,c.muted)}{mode==='student'&&isDemo?card(<>{field(journal,setJournal,'Catatan kegiatan hari ini')}{button('Simpan jurnal demo',()=>{setState({...state,journal:[journal.trim(),...state.journal]});setJournal('');setMessage('Jurnal demo disimpan.')},!journal.trim())}{message?txt(message,13,c.muted):null}</>):null}{card(state.journal.length?state.journal.map((j,i)=><View key={i} style={{borderBottomWidth:1,borderColor:c.line,paddingVertical:8}}>{txt(j)}</View>):txt('Belum ada jurnal.',14,c.muted))}</>;
  else if(tab==='absen')content=<><T variant="heading">Absensi & GPS</T>{card(<><Row><Ionicons name="location-outline" color={c.accent} size={22}/><T>Lokasi studio · simulasi</T></Row><T variant="small">GPS dan selfie tidak diaktifkan dalam preview.</T>{button('Absen masuk',()=>{},true)}{button('Absen pulang',()=>{},true,true)}<T variant="small">Izin / sakit tetap tersedia di portal asli.</T></>)}</>;
  else if(tab==='tugas')content=<><T variant="heading">Tugas PKL</T>{card(<><T variant="small">Tugas operasional studio tetap terpisah dari tugas materi.</T><T>Belum ada tugas operasional pada data simulasi.</T>{button('Lihat tugas praktik Academy',()=>switchTab('materi'),false,true)}</>)}</>;
  else if(tab==='history')content=<><T variant="heading">Riwayat absensi</T>{card(<><T>Belum ada riwayat simulasi.</T><T variant="small">Riwayat lama tidak dihapus atau diubah.</T></>)}</>;
  else if(tab==='akun')content=<><T variant="heading">Akun</T>{card(<><Row><Avatar name="Siswa Demo" size={46}/><View><T>Siswa Demo</T><T variant="small">PKL DKV · data simulasi</T></View></Row>{button(dark?'Mode terang':'Mode gelap',()=>setMode(dark?'light':'dark'),false,true)}{button('Kembali ke portal PKL',()=>switchTab('home'),false,true)}</>)}</>;
  else content=<>{txt('Portofolio karya',27,c.text,true)}{txt('Kumpulan tugas yang telah dinyatakan lulus.',14,c.muted)}{card(state.submissions.filter(s=>s.status==='lulus').map(s=><View key={s.week} style={{borderBottomWidth:1,borderColor:c.line,paddingVertical:10,gap:5}}>{txt(ACADEMY_LESSONS[s.week-1].title,16,c.text,true)}{txt(s.note,13,c.muted)}{status(s)}</View>))}</>;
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
        <Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><T variant="small" color={c.muted}>Preview · data simulasi</T>{onRoleChange&&<Pressable accessibilityRole="button" accessibilityLabel="Ganti mode peran" onPress={onRoleChange} style={{minHeight:44,flexDirection:'row',alignItems:'center',gap:space.sm,paddingHorizontal:space.md,borderRadius:radius.md,backgroundColor:c.surface}}><Ionicons name="swap-horizontal-outline" size={18} color={c.accent}/><T variant="small" color={c.text}>{mode==='student'?'Mode mentor':'Mode siswa'}</T></Pressable>}</Row>
        {mode==='student'&&tab!=='akun'&&<>{attendanceHero}<Segmented<PortalTab> value={portalTab} options={outsideTabs} onChange={v=>switchTab(v==='academy'?'home':v)}/>{inLearning&&learningMenu}</>}
        {mode==='mentor'&&learningMenu}
        {content}
      </ScrollView>
    </View>
  </View>;
}
