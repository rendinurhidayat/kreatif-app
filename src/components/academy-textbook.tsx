import { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, T } from './ui';
import { useColors } from '../lib/theme';
import type { TextbookModule, TextbookVisual } from '../lib/academy-dkv-textbook';

export function LessonVisual({visual}:{visual:TextbookVisual}){
 const c=useColors();
 const cell={padding:12,borderRadius:9,backgroundColor:c.surface,borderWidth:1,borderColor:c.border,gap:4};
 return <Card style={{backgroundColor:c.field,gap:12}}>
  <T variant="heading">{visual.title}</T>
  {visual.kind==='ratios'?<View style={{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-evenly',gap:6}}>
   {visual.items.map((v,i)=><View key={v.label} style={{flex:1,minWidth:0,alignItems:'center',gap:6}}><View style={{width:'82%',aspectRatio:[1,4/5,9/16][i],maxWidth:102,borderRadius:6,borderWidth:2,borderColor:c.accent,backgroundColor:c.surface,padding:7,justifyContent:'space-between'}}><View style={{height:8,width:'78%',backgroundColor:c.accent,borderRadius:3}}/><View style={{flex:1,marginVertical:8,backgroundColor:c.field,borderRadius:3}}/><View style={{height:7,width:'65%',backgroundColor:c.accent,borderRadius:3}}/></View><T variant="heading">{v.label}</T><T variant="small">{v.detail}</T></View>)}
  </View>:visual.kind==='layout'?<View style={{flexDirection:'row',flexWrap:'wrap',gap:12,alignItems:'center'}}>
    <View style={{width:154,padding:10,backgroundColor:'#F8F4EC',borderWidth:1,borderColor:'#AD9F8B',borderRadius:6,gap:9}}>
      <T color="#172433" variant="heading">JUDUL ACARA</T>
      <View style={{height:88,backgroundColor:'#D6E5E5',justifyContent:'center',alignItems:'center',borderRadius:4}}><Ionicons name="image-outline" size={38} color="#172433"/></View>
      <T color="#172433" variant="small">Tanggal · Lokasi</T><View style={{backgroundColor:'#B94A17',padding:6,borderRadius:4}}><T color="#FFFFFF" variant="label">DAFTAR</T></View>
    </View><View style={{flex:1,minWidth:140,gap:10}}>{visual.items.map((v,i)=><View key={v.label}><T variant="label">{i+1}. {v.label}</T><T variant="small">{v.detail}</T></View>)}</View>
  </View>:visual.kind==='palette'?<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{visual.items.map(v=><View key={v.label} style={{...cell,flexGrow:1,flexBasis:125}}><View accessibilityLabel={v.detail} style={{height:48,borderRadius:5,borderWidth:1,borderColor:c.border,backgroundColor:'color' in v?v.color:c.field}}/><T variant="label">{v.label}</T><T variant="small">{v.detail}</T></View>)}</View>
  :visual.kind==='matrix'?<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{visual.items.map((v,i)=><View key={i} style={{...cell,flexBasis:'44%',flexGrow:1}}><T variant="label">{v.label}</T><T variant="small">{v.detail}</T></View>)}</View>
  :visual.kind==='layers'||visual.kind==='tree'?<View style={{gap:6}}>{visual.items.map((v,i)=><View key={i} style={{...cell,marginLeft:visual.kind==='tree'?i===0?0:16:0,flexDirection:'row',alignItems:'center',gap:10}}>{visual.kind==='tree'?<Ionicons name="folder-outline" size={20} color={c.accent}/>:<View style={{width:20,height:20,borderRadius:4,backgroundColor:'color' in v?v.color:c.field,borderWidth:1,borderColor:c.border}}/>}<View style={{flex:1}}><T variant="label">{v.label}</T><T variant="small">{v.detail}</T></View></View>)}</View>
  :<View style={{gap:6}}>{visual.items.map((v,i)=><View key={i} style={{gap:6}}><View style={{...cell,flexDirection:'row',alignItems:'center',gap:12}}><View style={{width:30,height:30,borderRadius:15,backgroundColor:c.field,justifyContent:'center',alignItems:'center'}}><T color={c.accent} variant="label">{i+1}</T></View><View style={{flex:1}}><T variant="label">{v.label}</T><T variant="small">{v.detail}</T></View></View>{i<visual.items.length-1&&visual.kind!=='compare'&&<View style={{alignItems:'center'}}><Ionicons name="arrow-down" size={16} color={c.muted}/></View>}</View>)}</View>}
  <T variant="small">Ilustrasi konsep / contoh latihan, bukan data nilai peserta.</T>
 </Card>;
}

export function LessonReading({module}:{module:TextbookModule}){
 return <View style={{gap:16}}>
  {module.sections.map(s=><View key={s.heading} style={{gap:6}}><T variant="heading">{s.heading}</T><T>{s.body}</T></View>)}
  <LessonVisual visual={module.visual}/>
  <Card style={{gap:6}}><T variant="heading">Contoh penerapan</T><T>{module.example}</T></Card>
 </View>;
}
export function LessonSelfCheck({module}:{module:TextbookModule}){
 const [show,setShow]=useState(false);
 return <View style={{gap:8}}><T variant="heading">Cek konsep mandiri</T><T>{module.check.question}</T><Button title={show?'Sembunyikan pembahasan':'Lihat pembahasan'} variant="secondary" onPress={()=>setShow(v=>!v)}/>{show&&<T>{module.check.answer}</T>}</View>;
}
