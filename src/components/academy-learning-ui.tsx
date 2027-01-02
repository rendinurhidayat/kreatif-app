import { Ionicons } from '@expo/vector-icons';
import { useState, type ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { layout, useAppearance, useColors, useIsDark } from '../lib/theme';
import type { Learner, Module, Program } from '../lib/academy-lms';
import { type LearningSummary, type ModuleStatus } from '../lib/academy-learning-summary';
import { Logo } from './brand';
import { T, type IconName } from './ui';

export type LearnTab = 'ringkasan' | 'materi' | 'progres' | 'karya' | 'tutor';
export const learnTabs: { value: LearnTab; label: string; icon: IconName }[] = [
  {value:'ringkasan', label:'Beranda', icon:'home-outline'},
  {value:'materi', label:'Kelas', icon:'school-outline'},
  {value:'progres', label:'Progres', icon:'stats-chart-outline'},
  {value:'karya', label:'Karya', icon:'folder-outline'},
  {value:'tutor', label:'Tutor', icon:'sparkles-outline'},
];
const purple = '#B9B0F5', orange = '#FFC28F', ink = '#201C2B', night = '#282632';
const statusLabels: Record<ModuleStatus, string> = { competent:'Kompeten', review:'Menunggu mentor', revision:'Perlu revisi', ready:'Siap dipelajari', locked:'Terkunci' };
const statusIcons: Record<ModuleStatus, IconName> = { competent:'checkmark-circle-outline', review:'time-outline', revision:'refresh-outline', ready:'play-circle-outline', locked:'lock-closed-outline' };
function Row({children, gap=10}:{children:ReactNode;gap?:number}) {
  return <View style={{flexDirection:'row',alignItems:'center',gap}}>{children}</View>;
}
function RoundAction({label,icon,onPress,background=night,color='#FFFFFF'}:{label:string;icon:IconName;onPress:()=>void;background?:string;color?:string}){
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{width:layout.controlHeight,height:layout.controlHeight,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:background}}>
    <Ionicons name={icon} color={color} size={22}/>
  </Pressable>;
}
function Paper({children}:{children:ReactNode}){
  const c=useColors();
  return <View style={{backgroundColor:c.surface,borderRadius:26,borderWidth:1,borderColor:c.border,padding:18,gap:14}}>{children}</View>;
}
// Original Studio 8 geometric creative-study motif; no third-party media or copied artwork.
export function StudyMotif({tone='violet'}:{tone?:'violet'|'peach'}){
  const warm=tone==='peach', {width}=useWindowDimensions();
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none" style={{width:width<360?88:125,height:134,justifyContent:'center',alignItems:'center',overflow:'hidden'}}>
    <View style={{position:'absolute',width:122,height:122,borderRadius:61,borderWidth:1,borderColor:warm?'#A55B38':'#6960B3',opacity:.55,transform:[{rotate:'-17deg'}]}}/>
    <View style={{position:'absolute',width:87,height:87,borderRadius:24,top:18,right:10,backgroundColor:warm?'#F5A66B':'#9A8BEA',transform:[{rotate:'-13deg'}]}}/>
    <View style={{width:76,height:84,borderRadius:20,borderWidth:2,borderColor:ink,backgroundColor:warm?'#FFF0CE':'#F9F3FF',transform:[{rotate:'10deg'}],alignItems:'center',justifyContent:'center',gap:5}}>
      <Ionicons name={warm?'school-outline':'color-palette-outline'} size={35} color={warm?'#9D532E':'#6652BC'}/>
      <View style={{height:4,width:37,borderRadius:3,backgroundColor:warm?'#FFB579':purple}}/>
      <View style={{height:4,width:24,borderRadius:3,backgroundColor:warm?'#FFB579':purple}}/>
    </View>
    <View style={{position:'absolute',right:0,top:0}}><Ionicons name="sparkles" size={24} color="#FFEA9A"/></View>
    <View style={{position:'absolute',left:0,bottom:14}}><Ionicons name="star-outline" size={20} color={ink}/></View>
  </View>;
}

export function AcademyStudentHeader({learner, summary, onExit, onProgress}:{learner?:Learner;summary:LearningSummary;onExit:()=>void;onProgress:()=>void}){
  const c=useColors(), dark=useIsDark(), {setMode}=useAppearance(), {width}=useWindowDimensions();
  const desktop=width>=layout.desktopMinWidth;
  const themeButton=<Pressable accessibilityRole="button" accessibilityLabel="Ganti tema" onPress={()=>setMode(dark?'light':'dark')} style={{minWidth:layout.touchTarget,minHeight:layout.touchTarget,alignItems:'center',justifyContent:'center',padding:10,borderRadius:22,backgroundColor:c.surface,borderColor:c.border,borderWidth:1}}><Ionicons name={dark?'sunny-outline':'moon-outline'} color={c.text} size={21}/></Pressable>;
  return <View style={{gap:12}}>
    {!desktop&&<View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:10}}>
      <Row gap={8}><Logo size={26}/><T color={c.text} style={{fontSize:12,fontWeight:'700'}}>STUDIO 8 ACADEMY</T></Row>
      {themeButton}
    </View>}
    <Row gap={11}>
      <View style={{width:52,height:52,borderRadius:26,backgroundColor:purple,alignItems:'center',justifyContent:'center'}}><T color={ink} style={{fontSize:21,fontWeight:'800'}}>{learner?.label.trim().slice(0,1).toUpperCase()||'S8'}</T></View>
      <View style={{flex:1,minWidth:0,gap:4}}>
        <T variant="heading" numberOfLines={2} style={{fontSize:21}}>Halo, {learner?.label.trim().split(/\s+/)[0]||'peserta'}!</T>
        <Pressable accessibilityRole="button" accessibilityLabel="Lihat progres kompetensi" onPress={onProgress} style={{flexDirection:'row',alignItems:'center',gap:5}}><Ionicons name="flash" color={c.accent} size={15}/><T variant="small">{learner?'Progres kompetensi '+summary.stats.percent+'%':'Belum ada enrollment aktif'}</T></Pressable>
      </View>
      {desktop&&themeButton}<RoundAction label="Kembali ke ruang Academy" icon="arrow-back-outline" onPress={onExit} background={c.surface} color={c.text}/>
    </Row>
  </View>;
}

export function AcademyStudentNav({tab,onSelect,desktop}:{tab:LearnTab;onSelect:(tab:LearnTab)=>void;desktop:boolean}) {
  const insets=useSafeAreaInsets();
  return <View style={{flexDirection:desktop?'column':'row',gap:desktop?6:2,padding:desktop?10:6,marginBottom:desktop?0:Math.max(0,insets.bottom-12),borderRadius:desktop?25:34,backgroundColor:night,alignItems:'stretch'}}>
    {learnTabs.map(t=><Pressable key={t.value} accessibilityRole="button" accessibilityLabel={t.label} accessibilityState={{selected:tab===t.value}} onPress={()=>onSelect(t.value)} style={{flex:desktop?undefined:1,minWidth:0,minHeight:54,paddingHorizontal:desktop?14:1,paddingVertical:desktop?12:7,borderRadius:desktop?17:26,flexDirection:desktop?'row':'column',gap:desktop?12:4,alignItems:'center',justifyContent:desktop?'flex-start':'center',backgroundColor:tab===t.value?purple:'transparent'}}>
      <Ionicons name={t.icon} color={tab===t.value?ink:'#EEEAF4'} size={21}/><T color={tab===t.value?ink:'#EEEAF4'} style={{fontSize:desktop?13:10,fontWeight:tab===t.value?'800':'600'}} numberOfLines={1}>{t.label}</T>
    </Pressable>)}
  </View>;
}
function Metric({label,value,icon,tone}:{label:string;value:number;icon:IconName;tone:'orange'|'purple'|'neutral'}){
  const c=useColors(),bg=tone==='orange'?orange:tone==='purple'?purple:c.field;
  const fg=tone==='neutral'?c.text:ink;
  return <View style={{flex:1,minWidth:0,backgroundColor:bg,borderRadius:24,padding:13,gap:8}}>
    <Row gap={6}><Ionicons name={icon} size={18} color={fg}/><T color={fg} style={{fontSize:11}} numberOfLines={2}>{label}</T></Row>
    <T color={fg} style={{fontWeight:'800',fontSize:28}}>{value}</T>
  </View>;
}
function CompletionChart({summary}:{summary:LearningSummary}){
  const c=useColors(),{width}=useWindowDimensions(),barHeight=width>=layout.desktopMinWidth?100:76;
  return <Paper>
    <Row><View style={{flex:1}}><T variant="heading">Perjalanan kompetensi</T><T variant="small">Modul yang disetujui mentor</T></View><Ionicons name="bar-chart-outline" size={25} color={c.accent}/></Row>
    {summary.groups.length?<View style={{flexDirection:'row',alignItems:'flex-end',gap:12,justifyContent:'space-around'}}>
      {summary.groups.map((g,i)=><View key={g.label} style={{flex:1,minWidth:0,alignItems:'center',gap:7}}>
        <T variant="small" color={c.text}>{g.done}/{g.total}</T>
        <View style={{height:barHeight,width:'78%',maxWidth:58,borderRadius:20,backgroundColor:c.field,overflow:'hidden',justifyContent:'flex-end'}}>
          <View style={{height:barHeight*g.done/g.total,width:'100%',backgroundColor:i%2===0?'#9584DF':'#F5A66B',borderRadius:18}}/>
        </View>
        <T variant="small" numberOfLines={1}>{g.label}</T>
      </View>)}
    </View>:<T variant="small">Belum ada modul terbit.</T>}
    <T variant="small">Kelompok nomor modul • bukan estimasi jam belajar</T>
  </Paper>;
}
type DashboardProps={program:Program;learner?:Learner;summary:LearningSummary;onOpen:(module:Module)=>void;onTab:(tab:LearnTab)=>void;onPkl:()=>void};
export function AcademyStudentDashboard({program,learner,summary,onOpen,onTab,onPkl}:DashboardProps){
  const c=useColors(),{width}=useWindowDimensions(),desktop=width>=layout.desktopMinWidth, next=summary.next;
  return <View style={{gap:16}}>
    <View style={{flexDirection:desktop?'row':'column',gap:16}}>
      <View style={{flex:desktop?1.3:undefined,gap:12}}>
        <View style={{borderRadius:30,backgroundColor:"#6C60BA",padding:20,minHeight:desktop?230:208,overflow:'hidden',gap:12}}>
          <Row gap={5}><Ionicons name="sparkles-outline" color="#FFFFFF" size={18}/><T color="#FFFFFF" style={{fontSize:12,fontWeight:'700'}}>LANJUTKAN BELAJAR</T></Row>
          <Row gap={6}><View style={{flex:1,minWidth:0,gap:8}}>
            <T color="#FFFFFF" style={{fontSize:27,lineHeight:33,fontWeight:'800'}}>{next?.lesson.title??(learner&&summary.stats.total>0&&summary.stats.done===summary.stats.total?'Program selesai!':'Ruang eksplorasi kamu')}</T>
            <T color="#FFFFFF" style={{fontSize:13,lineHeight:19}}>{next?'Modul '+next.lesson.week+' · '+(next.lesson.category||'Kelas aktif'):program.name}</T>
            <Pressable accessibilityRole="button" accessibilityLabel={next?'Lanjutkan belajar':'Lihat kelas'} onPress={()=>next?onOpen(next):onTab('materi')} style={{alignSelf:'flex-start',backgroundColor:night,borderRadius:100,flexDirection:'row',alignItems:'center',paddingHorizontal:14,paddingVertical:12,gap:9}}><T color="#FFFFFF" style={{fontSize:13,fontWeight:'700'}}>{next?'Mulai belajar':'Lihat kelas'}</T><Ionicons name="arrow-forward" size={18} color="white"/></Pressable>
          </View><StudyMotif/></Row>
        </View>
        <Row><Metric label="Kompeten" value={summary.stats.done} icon="checkmark-circle-outline" tone="orange"/><Metric label="Modul terbit" value={summary.stats.total} icon="book-outline" tone="purple"/></Row>
      </View>
      <View style={{flex:desktop?1:undefined,gap:13}}><CompletionChart summary={summary}/><View style={{flexDirection:'row',gap:10}}><Metric label="Menunggu" value={summary.pending} icon="time-outline" tone="neutral"/><Metric label="Revisi" value={summary.revision} icon="refresh-outline" tone="neutral"/></View></View>
    </View>
    <Paper><Row><View style={{width:44,height:44,borderRadius:16,backgroundColor:orange,alignItems:'center',justifyContent:'center'}}><Ionicons name="briefcase-outline" color={ink} size={22}/></View><View style={{flex:1,minWidth:0}}><T variant="heading">Portal PKL</T><T variant="small">Absensi, tugas dan logbook</T></View><RoundAction label="Buka portal PKL" icon="arrow-forward" onPress={onPkl} background={c.field} color={c.text}/></Row></Paper>
    <Paper><Row><View style={{width:44,height:44,borderRadius:16,backgroundColor:purple,alignItems:'center',justifyContent:'center'}}><Ionicons name="sparkles-outline" color={ink} size={23}/></View><View style={{flex:1,minWidth:0}}><T variant="heading">Kanae · AI Tutor</T><T variant="small">Cari referensi dan panduan latihan</T></View><RoundAction label="Buka AI Tutor" icon="arrow-forward" onPress={()=>onTab('tutor')} background={c.field} color={c.text}/></Row></Paper>
  </View>;
}
export function AcademyStudentCourses({program,summary,onOpen}:{program:Program;summary:LearningSummary;onOpen:(m:Module)=>void}) {
  const c=useColors(), {width}=useWindowDimensions(), [filter,setFilter]=useState<'all'|ModuleStatus>('all');
  const filters: {value:'all'|ModuleStatus;label:string}[]=[{value:'all',label:'Semua'},{value:'ready',label:'Siap belajar'},{value:'competent',label:'Kompeten'},{value:'review',label:'Menunggu'},{value:'revision',label:'Revisi'},{value:'locked',label:'Terkunci'}];
  const rows=summary.rows.filter(r=>filter==='all'||r.status===filter);
  return <View style={{gap:15}}>
    <View style={{backgroundColor:orange,borderRadius:30,padding:20,gap:10}}>
      <Row><View style={{flex:1,minWidth:0,gap:8}}><T color={ink} style={{fontSize:30,lineHeight:35,fontWeight:'800'}}>Kelas saya</T><T color={ink} style={{fontSize:14,lineHeight:20}}>{program.name}</T><T color={ink} style={{fontSize:13,fontWeight:'700'}}>{summary.stats.done} / {summary.stats.total} modul kompeten</T></View><StudyMotif tone="peach"/></Row>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingVertical:3}}>{filters.map(f=><Pressable key={f.value} accessibilityRole="button" accessibilityLabel={f.label} accessibilityState={{selected:filter===f.value}} onPress={()=>setFilter(f.value)} style={{borderRadius:24,paddingHorizontal:14,paddingVertical:11,backgroundColor:filter===f.value?night:c.surface,borderColor:c.border,borderWidth:1}}><T color={filter===f.value?'#FFFFFF':c.text} style={{fontSize:12,fontWeight:'700'}}>{f.label}</T></Pressable>)}</ScrollView>
    <View style={{flexDirection:width>=layout.desktopMinWidth?'row':'column',flexWrap:width>=layout.desktopMinWidth?'wrap':'nowrap',gap:12}}>
      {rows.map((r,i)=>{
        const bg=r.status==='locked'?c.field:i%3===0?night:i%3===1?purple:orange, fg=r.status==='locked'?c.text:i%3===0?'#FFFFFF':ink;
        return <Pressable key={r.module.id} accessibilityRole="button" accessibilityLabel={r.module.lesson.title+(r.accessible?'':' terkunci')} accessibilityState={{disabled:!r.accessible}} disabled={!r.accessible} onPress={()=>onOpen(r.module)} style={{width:width>=layout.desktopMinWidth?'48.5%':'100%',minHeight:150,backgroundColor:bg,borderRadius:26,padding:17,gap:12}}>
          <Row><View style={{width:42,height:42,borderRadius:15,backgroundColor:r.status==='locked'?c.surface:'#FFFFFF30',alignItems:'center',justifyContent:'center'}}><Ionicons name={statusIcons[r.status]} size={22} color={fg}/></View><View style={{flex:1}}/><Ionicons name={r.accessible?'arrow-up-outline':'lock-closed-outline'} size={23} color={fg}/></Row>
          <T color={fg} style={{fontSize:10,fontWeight:'700'}}>MODUL {r.module.lesson.week}{r.module.lesson.category?' · '+r.module.lesson.category:''}</T><T color={fg} style={{fontSize:19,fontWeight:'800'}}>{r.module.lesson.title}</T><T color={fg} style={{fontSize:12}}>{statusLabels[r.status]}</T>
        </Pressable>;
      })}
    </View>
    {!rows.length&&<Paper><T variant="small">Tidak ada modul dengan status ini.</T></Paper>}
  </View>;
}
export function AcademyStudentProgress({summary,program,onTab}:{summary:LearningSummary;program:Program;onTab:(t:LearnTab)=>void}){
  const c=useColors();
  return <View style={{gap:16}}><View style={{backgroundColor:orange,borderRadius:30,padding:20,gap:14}}>
    <T color={ink} style={{fontSize:26,fontWeight:'800'}}>Progres belajar</T><T color={ink} style={{fontSize:13}}>{program.name}</T>
    <Row><View style={{flex:1}}><T color={ink} style={{fontSize:42,fontWeight:'800'}}>{summary.stats.percent}%</T><T color={ink} style={{fontSize:13}}>{summary.stats.done} dari {summary.stats.total} modul kompeten</T></View><View style={{width:84,height:84,borderRadius:42,borderWidth:9,borderColor:'#F2A56E',alignItems:'center',justifyContent:'center',backgroundColor:'#FFE9D5'}}><Ionicons name="ribbon-outline" size={34} color={ink}/></View></Row>
    <View accessibilityLabel={'Progres '+summary.stats.percent+' persen'} accessibilityRole="progressbar" accessibilityValue={{min:0,max:100,now:summary.stats.percent}} aria-valuemin={0} aria-valuemax={100} aria-valuenow={summary.stats.percent} style={{height:12,borderRadius:6,backgroundColor:'#E9A36E',overflow:'hidden'}}><View style={{height:12,width:`${summary.stats.percent}%`,backgroundColor:night,borderRadius:6}}/></View>
  </View><CompletionChart summary={summary}/><Row><Metric label="Menunggu" value={summary.pending} icon="time-outline" tone="purple"/><Metric label="Revisi" value={summary.revision} icon="refresh-outline" tone="orange"/></Row><Paper><Row><View style={{flex:1}}><T variant="heading">Karya yang disetujui</T><T variant="small">Lihat hasil karya dan feedback mentor</T></View><RoundAction label="Lihat portofolio" icon="arrow-forward" onPress={()=>onTab('karya')} background={c.field} color={c.text}/></Row></Paper></View>;
}
