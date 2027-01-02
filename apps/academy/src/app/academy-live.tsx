import { router,useLocalSearchParams } from 'expo-router';
import { useCallback,useEffect,useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../lib/auth';
import { loadAcademy,academySeedEdition } from '../lib/academy-live-api';
import type { LiveSnapshot } from '../lib/academy-live-model';
import { AcademyLmsPreview } from '../components/academy-lms';
import { Button,Card,ErrorText,SafeTop,T } from '../components/ui';
import { useColors } from '../lib/theme';
import { supabase } from '../lib/supabase';
export default function AcademyLive(){const {team}=useLocalSearchParams<{team:string}>(),{session}=useAuth();return <Live key={String(team)+':'+session?.user.id} team={team}/>;}
function Live({team}:{team:string}){
 const {session}=useAuth(),c=useColors();
 const [data,setData]=useState<LiveSnapshot|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const refresh=useCallback(async()=>{if(!team||!session){setError('Pilih ruang belajar terlebih dahulu.');return;}try{const {data:contexts,error}=await supabase.rpc('academy_app_contexts');if(error||!contexts?.some((x:{team_id:string})=>x.team_id===team))throw Error('Akses program ditolak.');setData(await loadAcademy(team));setError('');}catch(e){setData(null);setError((e as Error).message);}},[team,session]);
 useEffect(()=>{void Promise.resolve().then(refresh);},[refresh]);
 if(data?.programs.length&&session&&team)return <View style={{flex:1,backgroundColor:c.bg}}><SafeTop/><AcademyLmsPreview standalone live={{snapshot:data,team,user:session.user.id,refresh,onExit:()=>router.replace('/'),onPkl:()=>data.mentor?router.replace('/'):router.push('/absensi-pkl')}}/></View>;
 return <View style={{flex:1,backgroundColor:c.bg,padding:24,gap:12}}><SafeTop/><Button title="Kembali" variant="secondary" onPress={()=>router.replace('/')}/><Card style={{gap:12}}><T variant="title">STUDIO 8 Academy</T>{error?<><ErrorText>{error}</ErrorText><Button title="Coba lagi" onPress={()=>void refresh()}/></>:!data?<T>Memuat pembelajaran…</T>:data.mentor?<><T>Belum ada program.</T><Button title="Siapkan PKL 2027" disabled={busy} loading={busy} onPress={()=>{if(!team||busy)return;setBusy(true);void academySeedEdition(team).then(refresh).catch(e=>setError(e.message)).finally(()=>setBusy(false));}}/></>:<T>Belum ada enrollment aktif.</T>}</Card></View>;
}
