import { router, Stack } from 'expo-router';
import { View, Pressable } from 'react-native';
import { AcademyCurriculum } from '../components/academy';
import { T, SafeTop } from '../components/ui';
import { useRole } from '../lib/peran';
import { useColors } from '../lib/theme';
export default function AcademyMentor(){
  const { ready,isOwner,team }=useRole(); const c=useColors();
  return <View style={{flex:1,backgroundColor:c.bg}}><Stack.Screen options={{headerShown:false}}/><SafeTop/><Pressable accessibilityRole="button" onPress={()=>router.back()} style={{padding:12}}><T>‹ Kembali</T></Pressable>{!ready?<T>Memuat akses…</T>:isOwner&&team?<AcademyCurriculum mode="mentor"/>:<T>Akses mentor hanya untuk pemilik tim.</T>}</View>
}
