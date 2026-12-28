import { router, Redirect } from 'expo-router';
import { ACADEMY_ENABLED } from '../lib/academy-preview-mode';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../lib/auth';
import { useRole } from '../lib/peran';
import { academySeed,loadAcademy } from '../lib/academy-live-api';
import type { LiveSnapshot } from '../lib/academy-live-model';
import { useColors } from '../lib/theme';
import { Button,Card,ErrorText,SafeTop,T } from './ui';
import { AcademyLmsPreview } from './academy-lms';
function LiveContent({team,user,owner,onExit}:{team:string;user:string;owner:boolean;onExit?:()=>void}){
 const c=useColors(),[data,setData]=useState<LiveSnapshot|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(false);
 const mounted=useRef(true);
 const exit=onExit??(()=>router.replace(owner?'/tim':'/absensi-pkl'));
 const refresh=useCallback(async()=>{try{const result=await loadAcademy(team);if(mounted.current){setData(result);setError('');}}catch(e){if(mounted.current){setData(null);setError((e as Error).message);}throw e;}},[team]);
 useEffect(()=>{mounted.current=true;void refresh().catch(()=>{});return ()=>{mounted.current=false;};},[refresh]);
 const seed=async()=>{if(loading)return;setLoading(true);setError('');try{await academySeed(team);await refresh();}catch(e){setError((e as Error).message);}finally{setLoading(false);}};
 if(data?.programs.length)return <View style={{flex:1,backgroundColor:c.bg}}>{!onExit&&<SafeTop/>}<AcademyLmsPreview embedded={!!onExit} live={{snapshot:data,team,user,refresh,onExit:exit,onPkl:onExit??(()=>router.push(owner?'/akun/absensi':'/absensi-pkl'))}}/></View>;
 return <View style={{flex:1,backgroundColor:c.bg,padding:16,gap:12}}>{!onExit&&<><SafeTop/><Button title="Kembali ke portal STUDIO 8" onPress={exit} variant="secondary"/></>}<Card style={{gap:12}}><T variant="title">STUDIO 8 Academy</T>{!!error?<><ErrorText>{error}</ErrorText><Button title="Muat ulang Academy" onPress={()=>{void refresh().catch(()=>{});}}/></>:!data?<T>Memuat Academy…</T>:data.mentor?<><T>Siapkan katalog awal berisi 18 modul DKV dan tiga jalur starter. Program hanya dibuat jika katalog tim masih kosong.</T><Button title="Siapkan kurikulum awal" onPress={()=>{void seed();}} loading={loading} disabled={loading}/></>:<T>Anda belum terdaftar pada program Academy. Hubungi pemilik tim; absensi, tugas dan logbook tetap tersedia di portal PKL.</T>}</Card></View>;
}
export function AcademyLive({onExit}:{onExit?:()=>void}={}){
 if(!ACADEMY_ENABLED)return <Redirect href="/"/>;
 return <EnabledAcademy onExit={onExit}/>;
}
function EnabledAcademy({onExit}:{onExit?:()=>void}){
 const {session,loading}=useAuth(),{ready,isOwner,isPkl,team,failure,retry}=useRole(),c=useColors();
 if(loading||(!ready&&session&&!failure))return <View style={{flex:1,backgroundColor:c.bg,padding:20}}><SafeTop/><T>Memuat akses…</T></View>;
 if(!session)return <View style={{flex:1,backgroundColor:c.bg,padding:20,gap:12}}><SafeTop/><T>Masuk terlebih dahulu untuk membuka Academy.</T><Button title="Login" onPress={()=>router.replace('/login')}/></View>;
 if(failure)return <View style={{flex:1,backgroundColor:c.bg,padding:20,gap:12}}><SafeTop/><ErrorText>Akses tim belum dapat dimuat.</ErrorText><Button title="Coba lagi" onPress={retry}/></View>;
 if(!team||(!isPkl&&!isOwner))return <View style={{flex:1,backgroundColor:c.bg,padding:20,gap:12}}><SafeTop/><T>Academy hanya tersedia bagi pemilik tim dan peserta PKL terdaftar.</T><Button title="Kembali" onPress={()=>router.replace('/')}/></View>;
 if(isPkl&&!isOwner&&!onExit)return <Redirect href={{pathname:'/absensi-pkl',params:{view:'academy'}}}/>;
 return <LiveContent key={team.id+':'+session.user.id} team={team.id} user={session.user.id} owner={isOwner} onExit={onExit}/>;
}
