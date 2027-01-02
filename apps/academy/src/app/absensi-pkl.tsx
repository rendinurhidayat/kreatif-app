import {useEffect,useState} from 'react';
import {router} from 'expo-router';
import {View} from 'react-native';
import {supabase} from '../lib/supabase';
import {useAuth} from '../lib/auth';
import {Button,T,SafeTop} from '../components/ui';
import PklPortal from '../components/academy-pkl-portal';
export default function Attendance(){
 const {session}=useAuth(),[allowed,setAllowed]=useState(false);
 useEffect(()=>{let active=true;if(session)void supabase.rpc('academy_app_contexts').then(({data,error})=>{if(active&&!error)setAllowed(!!data?.some((x:{role:string})=>x.role==='pkl'));});return()=>{active=false;};},[session]);
 if(!allowed)return <View style={{padding:24,gap:12}}><SafeTop/><T>Verifikasi akses absensi PKL.</T><Button title="Kembali" onPress={()=>router.replace('/')}/></View>;
 return <PklPortal/>;
}
