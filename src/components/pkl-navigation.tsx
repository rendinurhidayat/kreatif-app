import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import { useColors } from '../lib/theme';
import { T } from './ui';

export type PklTab = 'academy' | 'absen' | 'tugas' | 'logbook' | 'history';
const items: {value:PklTab;label:string;icon:keyof typeof Ionicons.glyphMap}[] = [
 {value:'absen',label:'Absen',icon:'id-card-outline'},
 {value:'academy',label:'Belajar',icon:'school-outline'},
 {value:'tugas',label:'Tugas',icon:'clipboard-outline'},
 {value:'logbook',label:'Logbook',icon:'journal-outline'},
 {value:'history',label:'Riwayat',icon:'time-outline'},
];
// The same portal-level navigation is used by the live PKL portal and the isolated preview.
export function PklNavigation({value,onChange,openTasks=0}:{value:PklTab;onChange:(v:PklTab)=>void;openTasks?:number}){
 const c=useColors();
 return <View accessibilityRole="tablist" accessibilityLabel="Menu portal PKL" style={{flexDirection:'row',backgroundColor:c.surface,borderColor:c.border,borderWidth:1,borderRadius:20,padding:5,gap:3}}>
 {items.map(item=><Pressable key={item.value} accessibilityRole="tab" accessibilityLabel={item.label} accessibilityState={{selected:item.value===value}} onPress={()=>onChange(item.value)} style={{flex:1,minWidth:0,minHeight:48,borderRadius:15,justifyContent:'center',alignItems:'center',gap:4,paddingVertical:5,backgroundColor:item.value===value?c.primary:'transparent'}}>
 <Ionicons name={item.icon} size={20} color={item.value===value?c.onPrimary:c.muted}/>
 <T color={item.value===value?c.onPrimary:c.muted} style={{fontSize:11}} numberOfLines={1}>{item.label}</T>
 {item.value==='tugas'&&openTasks>0&&<View style={{position:'absolute',top:3,right:5,width:8,height:8,borderRadius:4,backgroundColor:c.accent}}/>}
 </Pressable>)}
 </View>;
}
