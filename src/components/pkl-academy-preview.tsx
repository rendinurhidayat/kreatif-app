import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../lib/theme';
import { AcademyLmsPreview } from './academy-lms';
import { PklNavigation, type PklTab } from './pkl-navigation';
import { Card, Pill, T } from './ui';
import { Logo } from './brand';

// This shell is used only in the explicitly offline release mode. Operational
// screens are explanatory previews, not a second attendance/task database.
export function PklAcademyPreview({onBack}:{onBack:()=>void}){
 const c=useColors(),[tab,setTab]=useState<PklTab>('academy');
 const content={
  absen:{title:'Kehadiran hari ini',detail:'GPS, selfie, absen masuk/pulang serta izin/sakit tetap memakai Portal PKL yang sudah ada.',icon:'id-card-outline' as const,items:['Verifikasi lokasi GPS','Foto selfie wajah','Check-in / check-out']},
  tugas:{title:'Tugas operasional',detail:'Pekerjaan studio tetap terpisah dari praktik akademik yang dinilai mentor.',icon:'clipboard-outline' as const,items:['Tugas dan jadwal kerja','Pekerjaan yang ditugaskan','Status penyelesaian']},
  logbook:{title:'Logbook harian',detail:'Catatan kegiatan kerja tetap disimpan pada absensi PKL, bukan dikirim sebagai bukti Academy.',icon:'journal-outline' as const,items:['Kategori pekerjaan','Rincian kegiatan harian','Rekap mentor']},
  history:{title:'Riwayat kehadiran',detail:'Rekap absen, durasi, izin dan sakit tetap berada dalam Portal PKL.',icon:'time-outline' as const,items:['Riwayat per bulan','Status kehadiran','Durasi kerja']},
 };
 return <View style={{flex:1,backgroundColor:c.bg}}>
  <View style={{paddingHorizontal:16,paddingBottom:6,gap:8}}>
   <View style={{flexDirection:'row',alignItems:'center',gap:8,flexWrap:'wrap'}}><Pressable accessibilityRole="button" accessibilityLabel="Kembali ke pusat preview" onPress={onBack} style={{padding:7,borderRadius:12,backgroundColor:c.field}}><Ionicons name="chevron-back" size={19} color={c.text}/></Pressable><Logo size={23}/><T variant="heading" style={{fontSize:15}}>STUDIO 8 · Portal PKL</T><Pill label="DEMO OFFLINE" tone="warn"/></View>
   <PklNavigation value={tab} onChange={setTab}/>
  </View>
  <View style={{flex:1,display:tab==='academy'?'flex':'none'}}><AcademyLmsPreview embedded/></View>
  {tab!=='academy'&&<ScrollView style={{flex:1}} contentContainerStyle={{padding:16,alignItems:'center'}}><View style={{width:'100%',maxWidth:920,gap:14}}>
   <Card style={{gap:12,backgroundColor:c.pastelIndigo,borderRadius:23}}><Ionicons name={content[tab].icon} size={32} color={c.indigo}/><T variant="title">{content[tab].title}</T><Pill label="Tampilan alur · belum terhubung" tone="warn"/><T>{content[tab].detail}</T></Card>
   {content[tab].items.map((item,i)=><Card key={item} style={{flexDirection:'row',alignItems:'center',gap:12}}><View style={{width:38,height:38,backgroundColor:c.field,borderRadius:12,alignItems:'center',justifyContent:'center'}}><T variant="heading">{i+1}</T></View><T>{item}</T></Card>)}
   <T variant="small">Preview ini tidak mencatat absensi, tugas, atau logbook. Pilih Belajar untuk mencoba LMS demo dengan data rekaan.</T>
  </View></ScrollView>}
 </View>;
}
