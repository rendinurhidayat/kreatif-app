import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../lib/auth';
import { useRole } from '../lib/peran';
import { academySeed,academySeedEdition,loadAcademy } from '../lib/academy-live-api';
import type { LiveSnapshot } from '../lib/academy-live-model';
import { useColors } from '../lib/theme';
import { Button,Card,ErrorText,SafeTop,T } from './ui';
import { AcademyLmsPreview } from './academy-lms';
function LiveContent({team,user,owner}:{team:string;user:string;owner:boolean}){
 const c=useColors(),[data,setData]=useState<LiveSnapshot|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(false);
 const mounted=useRef(true);
 const exit=()=>router.replace(owner?'/tim':'/absensi-pkl');
 const refresh=useCallback(async()=>{try{const result=await loadAcademy(team);if(mounted.current){setData(result);setError('');}}catch(e){if(mounted.current){setData(null);setError((e as Error).message);}throw e;}},[team]);
 useEffect(()=>{mounted.current=true;void refresh().catch(()=>{});return ()=>{mounted.current=false;};},[refresh]);
 const seed=async(annual=false)=>{if(loading)return;setLoading(true);setError('');try{await (annual?academySeedEdition(team):academySeed(team));await refresh();}catch(e){setError((e as Error).message);}finally{setLoading(false);}};
 if(data?.programs.length)return <View style={{flex:1,backgroundColor:c.bg}}><SafeTop/><AcademyLmsPreview live={{snapshot:data,team,user,refresh,onExit:exit,onPkl:()=>router.push(owner?'/akun/absensi':'/absensi-pkl')}}/></View>;
 return <View style={{flex:1,backgroundColor:c.bg,padding:16,gap:12}}><SafeTop/><Button title="Kembali ke portal STUDIO 8" onPress={exit} variant="secondary"/><Card style={{gap:12}}><T variant="title">STUDIO 8 Academy</T>{!!error?<><ErrorText>{error}</ErrorText><Button title="Muat ulang Academy" onPress={()=>{void refresh().catch(()=>{});}}/></>:!data?<T>Memuat Academy…</T>:data.mentor?<><T>Mulai dengan kurikulum PKL 2027: empat jalur, masing-masing 18 modul. Tambahkan peserta sesuai peminatan setelah katalog tersedia.</T><Button title="Siapkan PKL 2027" onPress={()=>{void seed(true);}} loading={loading} disabled={loading}/><Button title="Siapkan kurikulum awal" variant="secondary" onPress={()=>{void seed();}} loading={loading} disabled={loading}/></>:<T>Anda belum terdaftar pada program Academy. Hubungi pemilik tim; absensi, tugas dan logbook tetap tersedia di portal PKL.</T>}</Card></View>;
}
export function AcademyLive(){
 const {session,loading}=useAuth(),{ready,isOwner,isPkl,team,failure,retry}=useRole(),c=useColors();
 if(loading||(!ready&&session&&!failure))return <View style={{flex:1,backgroundColor:c.bg,padding:20}}><SafeTop/><T>Memuat akses…</T></View>;
 if(!session)return <View style={{flex:1,backgroundColor:c.bg,padding:20,gap:12}}><SafeTop/><T>Masuk terlebih dahulu untuk membuka Academy.</T><Button title="Login" onPress={()=>router.replace('/login')}/></View>;
 if(failure)return <View style={{flex:1,backgroundColor:c.bg,padding:20,gap:12}}><SafeTop/><ErrorText>Akses tim belum dapat dimuat.</ErrorText><Button title="Coba lagi" onPress={retry}/></View>;
 if(!team||(!isPkl&&!isOwner))return <View style={{flex:1,backgroundColor:c.bg,padding:20,gap:12}}><SafeTop/><T>Academy hanya tersedia bagi pemilik tim dan peserta PKL terdaftar.</T><Button title="Kembali" onPress={()=>router.replace('/')}/></View>;
 return <LiveContent key={team.id+':'+session.user.id} team={team.id} user={session.user.id} owner={isOwner}/>;
}
