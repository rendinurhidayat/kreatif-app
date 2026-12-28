import { KANAE_ENABLED, KANAE_AI_ENABLED } from '../lib/academy-preview-mode';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { BrandSplash } from '../components/brand';
import { Hero, SubPage } from '../components/subpage';
import { Button, Card, Empty, ErrorText, LoadingCards, Pill, Row, T } from '../components/ui';
import { useAuth } from '../lib/auth';
import { actions, agents, briefing, labels, type Approval, type Dashboard } from '../lib/kanae-core';
import { decideKanae, kanaeError, loadKanae, runKanae, summarizeKanae } from '../lib/kanae';
import { showAlert } from '../lib/dialog';
import { useRole } from '../lib/peran';
import { useColors } from '../lib/theme';

export default function CommandCenter() {
  if(!KANAE_ENABLED)return <Redirect href="/"/>;
  return <EnabledCommandCenter/>;
}
function EnabledCommandCenter() {
  const {session,loading}=useAuth();
  const {ready,isOwner,team,failure,retry}=useRole();
  if(loading)return <BrandSplash/>;
  if(!session)return <Redirect href="/login"/>;
  if(!ready)return failure?<SubPage title="AI Command Center"><ErrorText>Hak akses belum dimuat.</ErrorText><Button title="Coba lagi" onPress={retry}/></SubPage>:<BrandSplash/>;
  if(!isOwner||!team||team.owner_id!==session.user.id) return <SubPage title="AI Command Center"><Empty icon="lock-closed-outline" text="Kanae Foundation hanya tersedia untuk pemilik tim studio."/><Button title="Buka Tim" onPress={()=>router.push('/tim')} /></SubPage>;
  return <Workspace key={session.user.id+team.id} team={team.id} name={team.name}/>;
}
function Workspace({team,name}:{team:string;name:string}) {
  const c=useColors(),wide=useWindowDimensions().width>=1000;
  const [data,setData]=useState<Dashboard|null>(null);
  const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[summary,setSummary]=useState('');
  const lock=useRef(false);
  const load=useCallback(async()=>{
    if(lock.current)return;
    lock.current=true;setLoading(true);setError('');setSummary('');
    try{setData(await loadKanae(team));}catch(e){setData(null);setError(kanaeError(e));}
    finally{lock.current=false;setLoading(false);}
  },[team]);
  useFocusEffect(useCallback(()=>{void load();},[load]));
  async function perform(action:()=>Promise<void>,refresh=true){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');
    try{
      await action();
      if(refresh){setSummary('');setData(await loadKanae(team));}
    }catch(e){setError(kanaeError(e));}
    finally{lock.current=false;setBusy(false);}
  }
  function decide(a:Approval,decision:'approved'|'rejected'){
    showAlert(decision==='approved'?'Setujui rekomendasi?':'Tolak rekomendasi?', 'Keputusan dicatat. Tidak ada perubahan proyek, invoice, tugas, maupun pengiriman pesan.',[
      {text:'Batal',style:'cancel'},
      {text:decision==='approved'?'Setujui':'Tolak',style:decision==='rejected'?'destructive':'default',onPress:()=>void perform(()=>decideKanae(team,a.id,decision))}
    ]);
  }
  const latest=data?.runs[0],m=latest?.metrics;
  const pending=data?.approvals.filter(a=>a.status==='pending')??[];
  const historical=data?.approvals.filter(a=>a.status!=='pending')??[];
  const metrics=m?[{label:'Job aktif',value:m.active_projects},{label:'Job terlambat',value:m.overdue_projects},{label:'Deadline ≤ 7 hari',value:m.upcoming_projects},{label:'Tugas terlambat',value:m.overdue_tasks},{label:'Invoice lewat tempo',value:m.overdue_invoices}]:[];
  return <SubPage title="AI Command Center" subtitle={name+' · STUDIO 8 OS'} fallback="/" onRefresh={()=>void load()} refreshing={loading}>
    <Hero>
      <Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><T variant="heading" color="#FFFFFF">Kanae Core</T><Pill label="Foundation" tone="info"/></Row>
      <T color="#FFFFFF" variant="body">Pusat kendali studio</T>
      <T color="#D6E3DC" variant="small">3 agent monitoring · 6 direncanakan. Tidak ada tindakan otomatis.</T>
      <Button title="Jalankan pemeriksaan" icon="sparkles-outline" disabled={!data||loading||busy} loading={busy} onPress={()=>void perform(()=>runKanae(team))}/>
    </Hero>
    {!!error&&<Card><ErrorText>{error}</ErrorText><Button title="Muat ulang" variant="secondary" disabled={busy||loading} onPress={()=>void load()}/></Card>}
    {loading?<LoadingCards/>:data?<View style={{gap:16}}>
      {m?<Card style={{gap:12}}>
        <T variant="heading">Briefing Kanae</T>
        <T variant="small">Snapshot {m.date_wib} WIB · {new Date(latest.created_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})}</T>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
          {metrics.map(k=><View key={k.label} style={{minWidth:wide?140:120,flex:1,backgroundColor:c.surface,borderRadius:12,padding:12,gap:4}}><T variant="small">{k.label}</T><T variant="display">{k.value}</T></View>)}
        </View>
        <T>{briefing(m)}</T>
        <T variant="small">Invoice hanya milik pemilik dan terhubung dengan proyek tim. Tidak termasuk tagihan pribadi atau tanpa job.</T>
        {KANAE_AI_ENABLED&&<Button title="Ringkas dengan AI (opsional)" variant="secondary" icon="sparkles-outline" disabled={busy} onPress={()=>showAlert('Kirim angka agregat ke OpenAI?','Hanya lima angka pemeriksaan; tidak ada nama, kontak, transaksi pribadi, judul proyek, atau nominal. Provider eksternal dapat mengenakan biaya. Aktif hanya bila administrator mengonfigurasinya.',[{text:'Batal',style:'cancel'},{text:'Setuju & ringkas',onPress:()=>void perform(async()=>{setSummary('');setSummary(await summarizeKanae(team,latest.id));},false)}])}/>}
        {!!summary&&<View style={{gap:6,backgroundColor:c.surface,padding:12,borderRadius:12}}><T variant="heading">Saran AI · belum terverifikasi</T><T>{summary}</T></View>}
      </Card>:<Empty icon="analytics-outline" text="Belum ada pemeriksaan. Jalankan Kanae untuk memperoleh briefing pertama."/>}
      <T variant="heading">Agent directory</T>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
        {agents.map(a=><View key={a.id} style={{width:wide?'32%':'48%',flexGrow:1}}><Card style={{gap:8,flex:1}}><T variant="heading">{a.name}</T><T variant="small">{a.description}</T><Pill label={a.ready?'Monitoring':'Direncanakan'} tone={a.ready?'good':'neutral'}/></Card></View>)}
      </View>
      <Row style={{justifyContent:'space-between'}}><T variant="heading">Perlu persetujuan</T><Pill label={String(pending.length)} tone={pending.length?'warn':'neutral'}/></Row>
      {pending.length===0?<Empty icon="shield-checkmark-outline" text="Tidak ada rekomendasi menunggu keputusan."/>:pending.map(a=><Card key={a.id} style={{gap:10}}>
        <T variant="small">{agents.find(x=>x.id===a.agent)?.name??a.agent} Agent · hingga {new Date(a.expires_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})} WIB</T>
        <T variant="heading">{actions[a.action].title}</T><T>{actions[a.action].description}</T>
        <T variant="small">Temuan {a.metrics.date_wib}: {a.action==='review_deadlines'?a.metrics.overdue_projects+' terlambat, '+a.metrics.upcoming_projects+' mendekati deadline':a.action==='review_invoices'?a.metrics.overdue_invoices+' invoice lewat tempo':a.metrics.overdue_tasks+' tugas terlambat'}.</T>
        <View style={{flexDirection:wide?'row':'column',gap:8}}><View style={{flex:wide?1:undefined}}><Button title="Setujui" disabled={busy} onPress={()=>decide(a,'approved')}/></View><View style={{flex:wide?1:undefined}}><Button title="Tolak" variant="secondary" disabled={busy} onPress={()=>decide(a,'rejected')}/></View></View>
      </Card>)}
      <T variant="heading">Riwayat keputusan</T>
      {historical.length===0?<Empty icon="time-outline" text="Belum ada keputusan."/>:historical.map(a=><Card key={a.id} style={{gap:8}}>
        <Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><T>{actions[a.action].title}</T><Pill label={labels[a.status]} tone={a.status==='approved'?'good':a.status==='rejected'?'bad':'neutral'}/></Row>
        <T variant="small">{a.decided_at?new Date(a.decided_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB':'Usulan kedaluwarsa'}</T>
        {a.status==='approved'&&<Button title="Buka modul terkait" variant="secondary" onPress={()=>router.push(actions[a.action].route)}/>}
      </Card>)}
      <T variant="heading">Riwayat pemeriksaan</T>
      {data.runs.map(r=><Card key={r.id}><T>{new Date(r.created_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})} WIB</T><T variant="small">{briefing(r.metrics)}</T></Card>)}
      <Button title="Buka Asisten AI existing" variant="secondary" onPress={()=>router.push('/asisten')}/>
    </View>:null}
  </SubPage>;
}
