import { router } from 'expo-router';
import { useCallback,useEffect,useState } from 'react';
import { ScrollView } from 'react-native';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { ACADEMY_STAGING } from '../lib/academy-preview-mode';
import { useColors } from '../lib/theme';
import { Button,Card,ErrorText,SafeTop,T } from '../components/ui';
type Context={team_id:string;team_name:string;role:'owner'|'pkl'};
export default function AcademyHome(){
 const {session}=useAuth(),c=useColors();
 const [contexts,setContexts]=useState<Context[]|null>(null),[error,setError]=useState('');
 const load=useCallback(async()=>{setError('');const {data,error}=await supabase.rpc('academy_app_contexts');if(error){setContexts([]);setError('Akses Academy tidak dapat diverifikasi.');return;}setContexts(data??[]);},[]);
 useEffect(()=>{void Promise.resolve().then(load);},[load,session?.user.id]);
 return <ScrollView style={{flex:1,backgroundColor:c.bg}} contentContainerStyle={{width:'100%',maxWidth:760,alignSelf:'center',padding:24,gap:16}}><SafeTop/><T variant="label">STUDIO 8 / ACADEMY</T><T variant="title">Ruang belajar kamu.</T><T variant="small">{ACADEMY_STAGING?'Lingkungan staging · khusus akun uji':'Pembelajaran dan praktik'}</T>{error?<><ErrorText>{error}</ErrorText><Button title="Coba lagi" onPress={()=>void load()}/></>:contexts===null?<T>Memuat akses…</T>:!contexts.length?<Card><T>Akun belum terdaftar di Academy.</T><T variant="small">Hubungi administrator untuk mendapatkan akses.</T></Card>:contexts.map(x=><Card key={x.team_id} style={{gap:12}}><T variant="heading">{x.team_name}</T><T variant="small">{x.role==='owner'?'Mentor / pemilik':'Peserta PKL'}</T><Button title="Buka pembelajaran" onPress={()=>router.push({pathname:'/academy-live',params:{team:x.team_id}})}/>{x.role==='pkl'&&<Button title="Absensi dan logbook" variant="secondary" onPress={()=>router.push('/absensi-pkl')}/>}</Card>)}<Button title="Keluar" variant="secondary" onPress={()=>void supabase.auth.signOut({scope:'local'}).then(({error})=>{if(error)setError('Gagal keluar');else router.replace('/login');})}/></ScrollView>;
}
