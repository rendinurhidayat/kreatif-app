import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import { cohortSummary, DKV_2027_COHORT, isDkv2027, learningStatus } from '../lib/academy-cohort';
import { programProgress, latest, overallGrade, type Learner, type Program, type DemoWork, type ModuleWork } from '../lib/academy-lms';
import { useColors } from '../lib/theme';
import { Button, Card, Pill, T } from './ui';

function Progress({percent}:{percent:number}){
  const c=useColors();
  return <View accessibilityRole="progressbar" accessibilityValue={{min:0,max:100,now:percent}} style={{height:8,backgroundColor:c.border,borderRadius:8,overflow:'hidden'}}><View style={{height:'100%',width:`${percent}%`,borderRadius:8,backgroundColor:c.income}}/></View>;
}
function Metric({label,value,icon}:{label:string;value:string|number;icon:keyof typeof Ionicons.glyphMap}){
  const c=useColors();
  return <View style={{flexGrow:1,flexBasis:140,minWidth:110,borderWidth:1,borderColor:c.border,borderRadius:14,padding:14,backgroundColor:c.surface,gap:7}}><Ionicons name={icon} size={20} color={c.accent}/><T variant="title">{value}</T><T variant="small">{label}</T></View>;
}
export function AcademyDashboard({program,learners,learner,work,mentor,onResume,onReview,onLearner,onCurriculum}:{program:Program;learners:Learner[];learner?:Learner;work:DemoWork;mentor:boolean;onResume:(id:string,practice:boolean)=>void;onReview:(learnerId:string,moduleId:string)=>void;onLearner:(id:string)=>void;onCurriculum:()=>void}){
  const c=useColors(),annual=isDkv2027(program),cohort=annual?DKV_2027_COHORT:undefined;
  const summary=cohortSummary(program,learners,work,cohort);
  const current:Record<string,ModuleWork>=learner?work[learner.id]??{}:{};
  const stats=programProgress(program,current);
  const next=program.modules.find(m=>['ready','revision','waiting'].includes(learningStatus(program,m,current)));
  const status=next?learningStatus(program,next,current):null;
  const pending=program.modules.filter(m=>latest(current[m.id])?.status==='menunggu').length;
  const revision=program.modules.filter(m=>latest(current[m.id])?.status==='revisi').length;
  const feedback=[...program.modules].reverse().map(m=>({m,a:latest(current[m.id])})).find(({a})=>a?.review);
  return <View style={{gap:14}}>
    <Card style={{gap:16,backgroundColor:c.pastelIndigo,borderRadius:20,padding:20}}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:10}}><Pill label={annual?'Angkatan 2027 · DKV':learner?.cohort||'Program pembelajaran'} tone="good"/><Ionicons name="school-outline" size={30} color={c.indigo}/></View>
      <T variant="display">{mentor?(annual?'Kelas DKV 2027':program.name):(`Halo, ${learner?.label??'peserta PKL'}!`)}</T>
      <T variant="heading">{mentor?'Pantau pembelajaran kelas':program.name}</T><T variant="small">{program.description}</T>
      <View style={{gap:8}}><T variant="heading">{mentor?summary.percent:stats.percent}% {mentor?'progres kompetensi kelas':'kompetensi tercapai'}</T><Progress percent={mentor?summary.percent:stats.percent}/><T variant="small">{mentor?`${summary.completed} dari ${summary.total} target kompetensi peserta`:`${stats.done} dari ${stats.total} modul kompeten`}</T></View>
      {mentor?<Button title="Kelola kurikulum" onPress={onCurriculum}/>:learner&&next?<Button title={status==='revision'?'Perbaiki tugas':status==='waiting'?'Lihat tugas yang dikirim':'Lanjutkan belajar'} onPress={()=>onResume(next.id,status==='revision'||status==='waiting')} icon={status==='waiting'?'time-outline':'arrow-forward'}/>:stats.total>0&&stats.done===stats.total?<Pill label="Program selesai" tone="good"/>:null}
    </Card>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>
      {mentor?<><Metric label="Peserta aktif" value={summary.roster.length} icon="people-outline"/><Metric label="Menunggu review" value={summary.queue.length} icon="clipboard-outline"/><Metric label="Perlu revisi" value={summary.revision} icon="refresh-outline"/><Metric label="Kompetensi disetujui" value={summary.completed} icon="checkmark-done-outline"/></>:<><Metric label="Modul kompeten" value={`${stats.done}/${stats.total}`} icon="checkmark-circle-outline"/><Metric label="Menunggu review" value={pending} icon="time-outline"/><Metric label="Perlu revisi" value={revision} icon="refresh-outline"/><Metric label="Nilai akhir" value={overallGrade(program,current)?.toFixed(1)??'—'} icon="ribbon-outline"/></>}
    </View>
    {mentor?<><Card style={{gap:12}}><T variant="heading">Antrean review</T>{summary.queue.length?summary.queue.map(({learner:l,module:m,attempt})=><Pressable key={l.id+m.id} accessibilityRole="button" accessibilityLabel={`Review ${l.label}: ${m.lesson.title}`} onPress={()=>onReview(l.id,m.id)} style={{flexDirection:'row',alignItems:'center',padding:12,borderRadius:12,backgroundColor:c.field,gap:10}}><Ionicons name="clipboard-outline" size={24} color={c.accent}/><View style={{flex:1,gap:4}}><T variant="heading">{l.label}</T><T variant="small">{m.lesson.title} · Pengumpulan {attempt.version}</T></View><Ionicons name="chevron-forward" size={18} color={c.muted}/></Pressable>):<T variant="small">Tidak ada tugas menunggu review.</T>}</Card>
      <Card style={{gap:14}}><T variant="heading">Progres peserta aktif</T>{summary.rows.length?summary.rows.map(({learner:l,progress,needsRevision})=><Pressable key={l.id} accessibilityRole="button" accessibilityLabel={`Progres ${l.label}`} onPress={()=>onLearner(l.id)} style={{gap:8,paddingVertical:8,borderBottomWidth:1,borderBottomColor:c.border}}><View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8}}><View style={{flex:1}}><T variant="heading">{l.label}</T><T variant="small">{progress.done}/{progress.total} modul{needsRevision?` · ${needsRevision} revisi`:''}</T></View><T variant="heading" color={c.income}>{progress.percent}%</T></View><Progress percent={progress.percent}/></Pressable>):<T variant="small">Belum ada peserta aktif di program ini.</T>}</Card></>:<><Card style={{gap:10}}><T variant="heading">Prioritas belajar</T>{next?<><Pill label={status==='revision'?'Perlu revisi':status==='waiting'?'Menunggu mentor':'Siap dipelajari'} tone={status==='revision'?'warn':'info'}/><T variant="title">{next.lesson.title}</T><T variant="small">{next.lesson.dates}</T><T>{next.lesson.goal}</T><Button title="Buka modul" variant="secondary" onPress={()=>onResume(next.id,status==='revision'||status==='waiting')}/></>:<T variant="small">{stats.total>0&&stats.done===stats.total?'Seluruh modul sudah kompeten. Lihat portofolio.':'Belum ada modul yang dapat dipelajari.'}</T>}</Card>{feedback?.a?.review&&<Card style={{gap:8}}><T variant="heading">Feedback mentor</T><T variant="label">{feedback.m.lesson.title}</T><T>{feedback.a.review.feedback}</T><T variant="small">Nilai {feedback.a.review.score.toFixed(1)}</T></Card>}</>}
  </View>;
}
