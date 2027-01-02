import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import { fonts, layout, useColors } from '../lib/theme';
import { T, type IconName } from './ui';

// Dashboard primitives share visual hierarchy, never data access or navigation logic.
export function DashboardPanel({children,style}:{children:ReactNode;style?:ViewStyle}) {
  const c=useColors();
  return <View style={[{backgroundColor:c.surface,borderColor:c.border,borderWidth:1,borderRadius:22,padding:16,gap:12,minWidth:0},style]}>{children}</View>;
}

export function DashboardHeading({title,detail,action,onPress}:{title:string;detail?:string;action?:string;onPress?:()=>void}) {
  const c=useColors();
  return <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
    <View style={{flex:1,minWidth:0,gap:3}}><T variant="heading">{title}</T>{detail&&<T variant="small">{detail}</T>}</View>
    {action&&onPress&&<Pressable accessibilityRole="button" onPress={onPress} style={{minHeight:layout.touchTarget,justifyContent:'center'}}><T color={c.accent} variant="small">{action}</T></Pressable>}
  </View>;
}

export function DashboardMetric({label,value,icon,tone,color,detail}:{label:string;value:number;icon:IconName;tone?:string;color?:string;detail?:string}) {
  const c=useColors(), fg=color??c.text;
  return <DashboardPanel style={{flex:1,padding:12,gap:8}}>
    <View style={{width:34,height:34,borderRadius:11,backgroundColor:tone??c.field,alignItems:'center',justifyContent:'center'}}><Ionicons name={icon} size={18} color={fg}/></View>
    <T color={fg} style={{fontFamily:fonts.numHeavy,fontSize:28,lineHeight:34}}>{value}</T>
    <T variant="small" color={c.text} style={{fontSize:12}}>{label}</T>
    {detail&&<T variant="small" style={{fontSize:11}}>{detail}</T>}
  </DashboardPanel>;
}

export function DashboardProgress({value,label,color}:{value:number;label:string;color?:string}) {
  const c=useColors(), percent=Math.max(0,Math.min(100,value));
  return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{min:0,max:100,now:percent}} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} style={{height:8,backgroundColor:c.field,borderRadius:8,overflow:'hidden'}}>
    <View style={{width:`${percent}%`,height:8,backgroundColor:color??c.accent,borderRadius:8}}/>
  </View>;
}
