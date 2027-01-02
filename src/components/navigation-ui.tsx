import { Ionicons } from '@expo/vector-icons';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { Logo } from './brand';
import { T, type IconName } from './ui';
import { fonts, layout, radius, space, useAppearance, useColors, useIsDark } from '../lib/theme';

export function NavBrand({ academy = false, compact = false }: { academy?: boolean; compact?: boolean }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 }}>
    <View style={{ width: 40, height: 40, backgroundColor: '#101614', borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' }}><Logo size={34}/></View>
    {!compact && <View style={{ minWidth: 0 }}>
      <T style={{ fontFamily: fonts.numHeavy, fontSize: 18, letterSpacing: -.6 }}>STUDIO 8</T>
      {academy && <T variant="small" style={{ fontFamily: fonts.numBold, fontSize: 10, letterSpacing: 1.5 }}>ACADEMY</T>}
    </View>}
  </View>;
}

export function NavIconButton({ label, icon, onPress }: { label: string; icon: IconName; onPress: () => void }) {
  const c = useColors();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({
    width: layout.touchTarget, height: layout.touchTarget, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.md, backgroundColor: pressed ? c.field : c.surface, borderWidth: 1, borderColor: c.border,
  })}><Ionicons name={icon} size={20} color={c.text}/></Pressable>;
}

export function NavThemeToggle({ compact = false, label, showText = false }: { compact?: boolean; label?: string; showText?: boolean }) {
  const dark = useIsDark(), { setMode } = useAppearance(), c = useColors();
  const text = dark ? 'Mode terang' : 'Mode gelap';
  const icon = dark ? 'sunny-outline' : 'moon-outline';
  const action = () => setMode(dark ? 'light' : 'dark');
  const accessibleLabel = label ?? (dark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
  if (compact || !showText) return <NavIconButton label={accessibleLabel} icon={icon} onPress={action}/>;
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibleLabel} onPress={action} style={({ pressed }) => ({
    minHeight: layout.touchTarget, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 10,
    borderRadius: radius.md, backgroundColor: pressed ? c.field : c.surface, borderWidth: 1, borderColor: c.border,
  })}><Ionicons name={icon} color={c.muted} size={20}/><T variant="small">{text}</T></Pressable>;
}

export function NavItem({ label, icon, active, onPress, variant = 'sidebar', academy = false }: {
  label: string; icon: IconName; active: boolean; onPress: () => void;
  variant?: 'sidebar' | 'rail' | 'bottom' | 'inline'; academy?: boolean;
}) {
  const c = useColors();
  const compact = variant === 'rail', bottom = variant === 'bottom', inline = variant === 'inline';
  const selectedBg = bottom ? '#B9B0F5' : academy ? c.pastelIndigo : c.pastelBlue;
  const selectedFg = bottom ? '#201C2B' : c.accent;
  const inactiveFg = bottom ? c.tabInactive : c.muted;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: active }} {...(Platform.OS === 'web' ? { 'aria-current': active ? 'page' : undefined } : {})} onPress={onPress}
    style={({ pressed }) => ({
      flex: bottom || inline ? 1 : undefined, minWidth: inline ? 126 : 0, minHeight: bottom ? 56 : layout.controlHeight,
      paddingHorizontal: compact || bottom ? 2 : 12, paddingVertical: bottom ? 7 : 9,
      borderRadius: bottom ? 20 : radius.md, flexDirection: bottom ? 'column' : 'row',
      alignItems: 'center', justifyContent: compact || bottom ? 'center' : 'flex-start', gap: bottom ? 4 : 10,
      backgroundColor: active ? selectedBg : pressed ? (bottom ? '#403A50' : c.field) : 'transparent',
      borderWidth: 1, borderColor: active && !bottom ? selectedBg : inline ? c.border : 'transparent',
    })}>
    <Ionicons name={icon} color={active ? selectedFg : inactiveFg} size={compact || bottom ? 21 : 20}/>
    {!compact && <T numberOfLines={inline ? 2 : 1} color={active ? (bottom ? selectedFg : c.text) : inactiveFg} style={{ minWidth: 0, flexShrink: 1, fontFamily: active ? fonts.numBold : fonts.text, fontSize: bottom ? 10 : 13 }}>{label}</T>}
  </Pressable>;
}

export function SidebarFrame({ academy = false, children, footer }: {
  academy?: boolean; children: (compact: boolean) => ReactNode; footer?: (compact: boolean) => ReactNode;
}) {
  const c = useColors(), [compact, setCompact] = useState(false);
  return <View style={{ width: compact ? 76 : 244, backgroundColor: c.bg, borderRightWidth: 1, borderRightColor: c.border, paddingHorizontal: compact ? 12 : 14, paddingVertical: 16, gap: 16 }}>
    <View style={{ flexDirection: compact ? 'column' : 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
      <NavBrand academy={academy} compact={compact}/>
      <NavIconButton label={compact ? 'Perluas sidebar' : 'Ringkas sidebar'} icon={compact ? 'chevron-forward' : 'chevron-back'} onPress={() => setCompact(v => !v)}/>
    </View>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: space.lg, paddingBottom: 8 }} showsVerticalScrollIndicator={false}>
      {children(compact)}
    </ScrollView>
    {footer && <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 12, alignItems: compact ? 'center' : 'stretch' }}>{footer(compact)}</View>}
  </View>;
}
