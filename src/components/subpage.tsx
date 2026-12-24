import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { tap } from '../lib/haptic';
import { radius, space, useColors, type Colors } from '../lib/theme';
import { Row, SafeTop, T, useScrolled, type IconName } from './ui';

// Kerangka semua sub-menu Akun: tombol kembali bulat, judul besar, isi bisa digulir.
// Tampilannya sama dengan Beranda dan Akun supaya pindah halaman terasa satu app.

export const brandGradient = ['#171D1B', '#1C2722', '#202B25'] as const;

const back = (fallback: string) => {
  tap();
  if (router.canGoBack()) router.back();
  else router.replace(fallback as never);
};

export function BackButton({
  onPress,
  fallback = '/(tabs)/akun',
  close,
}: {
  onPress?: () => void;
  fallback?: string;
  close?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress ? () => (tap(), onPress()) : () => back(fallback)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={close ? 'Tutup' : 'Kembali'}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 20,
        backgroundColor: c.surface,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Ionicons name={close ? 'close' : 'chevron-back'} size={close ? 22 : 21} color={c.text} />
    </Pressable>
  );
}

// Tombol bulat kecil di kanan atas, misal tambah atau muat ulang
export function RoundButton({
  icon,
  onPress,
  accent,
  label,
}: {
  icon: IconName;
  onPress: () => void;
  accent?: boolean;
  label?: string;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        height: 44,
        minWidth: 44,
        paddingHorizontal: label ? 14 : 0,
        borderRadius: 20,
        flexDirection: 'row',
        gap: 4,
        backgroundColor: accent ? c.accent : c.surface,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.7 : 1,
        transform: [{ scale: pressed ? 0.96 : 1 }],
      })}
    >
      <Ionicons name={icon} size={20} color={accent ? (c.bg === '#0A0E0E' ? '#101614' : '#FFFFFF') : c.text} />
      {label ? (
        <T style={{ fontWeight: '700', fontSize: 14 }} color={accent ? (c.bg === '#0A0E0E' ? '#101614' : '#FFFFFF') : c.text}>
          {label}
        </T>
      ) : null}
    </Pressable>
  );
}

export type Badge = { icon: IconName; label: string; color: string; tone: string };

export function SubHeader({
  title,
  subtitle,
  badge,
  right,
  onBack,
  fallback,
  close,
}: {
  title: string;
  subtitle?: string;
  badge?: Badge;
  right?: ReactNode;
  onBack?: () => void;
  fallback?: string;
  // Form yang muncul dari bawah memakai tombol X, bukan panah kembali
  close?: boolean;
}) {
  return (
    <Animated.View entering={FadeInDown.duration(350)} style={{ gap: space.md }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <BackButton onPress={onBack} fallback={fallback} close={close} />
        <Row style={{ gap: space.sm }}>
          {badge && (
            <Row
              style={{
                gap: 5,
                backgroundColor: badge.tone,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: radius.pill,
              }}
            >
              <Ionicons name={badge.icon} size={14} color={badge.color} />
              <T variant="small" color={badge.color} style={{ fontWeight: '700' }}>
                {badge.label}
              </T>
            </Row>
          )}
          {right}
        </Row>
      </Row>
      <View style={{ gap: 2 }}>
        <T variant="title">{title}</T>
        {subtitle ? <T variant="muted">{subtitle}</T> : null}
      </View>
    </Animated.View>
  );
}

// Halaman sub-menu lengkap. Pakai scroll={false} kalau isi halaman punya daftar sendiri (FlatList).
export function SubPage({
  children,
  refreshing,
  onRefresh,
  scroll = true,
  footer,
  ...header
}: Parameters<typeof SubHeader>[0] & {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  scroll?: boolean;
  footer?: ReactNode;
}) {
  const c = useColors();
  const { scrolled, ...scrollProps } = useScrolled();
  if (!scroll) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeTop />
        {children}
        {footer}
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeTop line={scrolled} />
      <ScrollView
        style={{ flex: 1, backgroundColor: c.bg }}
        {...scrollProps}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ paddingTop: space.md, paddingHorizontal: space.lg, paddingBottom: 120, gap: space.md, maxWidth: 1000, width: '100%', alignSelf: 'center' }}
        refreshControl={
          onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.muted} /> : undefined
        }
      >
        <SubHeader {...header} />
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

// Kartu ungu bergradasi seperti kartu utama Beranda
export function Hero({ children, style, colors }: { children: ReactNode; style?: StyleProp<ViewStyle>; colors?: readonly [string, string, string] }) {
  return (
    <LinearGradient
      colors={colors ?? brandGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: radius.lg + 6, overflow: 'hidden' }}
    >
      <View
        style={{
          position: 'absolute',
          width: 220,
          height: 220,
          borderRadius: 110,
          right: -70,
          top: -90,
          backgroundColor: 'rgba(255,255,255,0.12)',
        }}
      />
      <View style={[{ padding: space.lg + 2, gap: 8 }, style]}>{children}</View>
    </LinearGradient>
  );
}

// Judul kecil huruf kapital di atas kelompok, sama seperti di Akun
export function GroupLabel({ text, right }: { text: string; right?: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', paddingHorizontal: 4 }}>
      <T variant="small" style={{ fontWeight: '700', letterSpacing: 0.6 }}>
        {text.toUpperCase()}
      </T>
      {right}
    </Row>
  );
}

// Kotak bergaris tipis yang membungkus beberapa baris
export function Group({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <View style={[{ borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, overflow: 'hidden' }, style]}>
      {children}
    </View>
  );
}

// Ikon dalam kotak pastel, dipakai di baris menu
export function IconTile({ icon, tone, color, size = 38 }: { icon: IconName; tone: string; color: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: tone,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={icon} size={size * 0.47} color={color} />
    </View>
  );
}

// Pasangan warna pastel per nada, supaya semua halaman memakai warna yang sama
export const tones = (c: Colors) => ({
  blue: { tone: c.pastelBlue, color: c.accent },
  indigo: { tone: c.pastelIndigo, color: c.indigo },
  teal: { tone: c.pastelTeal, color: c.teal },
  plum: { tone: c.pastelPlum, color: c.plum },
  green: { tone: c.incomeSoft, color: c.income },
  red: { tone: c.expenseSoft, color: c.expense },
});

// Halaman form input (job, invoice, transaksi, hutang, tugas): tombol X, judul besar, isi dikelompokkan FormSection
export function FormPage(props: Omit<Parameters<typeof SubPage>[0], 'close'>) {
  return <SubPage fallback="/" {...props} close />;
}

// Baris ringkasan angka, misal Subtotal ... Rp 1.000.000
export function SumRow({ label, value, strong, color }: { label: string; value: string; strong?: boolean; color?: string }) {
  const c = useColors();
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <T variant={strong ? 'body' : 'small'} style={strong ? { fontWeight: '700' } : undefined}>
        {label}
      </T>
      <T variant={strong ? 'body' : 'small'} color={color ?? (strong ? c.text : c.muted)} style={strong ? { fontWeight: '700' } : undefined}>
        {value}
      </T>
    </Row>
  );
}
