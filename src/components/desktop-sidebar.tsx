import { Ionicons } from '@expo/vector-icons';
import { router, usePathname, type Href } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { Logo } from './brand';
import { Avatar, Row, T, type IconName } from './ui';
import { useAuth, displayName, avatarOf } from '../lib/auth';
import { ACADEMY_ENABLED, KANAE_ENABLED } from '../lib/academy-preview-mode';
import { space, radius, useColors, useAppearance, useIsDark } from '../lib/theme';

export function DesktopSidebar({ isPkl, isOwner, actualOwner }: { isPkl: boolean; isOwner: boolean; actualOwner:boolean }) {
  const c = useColors();
  const pathname = usePathname();
  const { setMode } = useAppearance();
  const dark = useIsDark();
  const { session } = useAuth();
  const name = displayName(session?.user);
  const links: { title: string; path: Href; icon: IconName }[] = isPkl
    ? [{ title: ACADEMY_ENABLED?'Portal PKL':'Absensi PKL', path: '/absensi-pkl', icon: 'id-card-outline' }, { title: 'Akun', path: '/akun', icon: 'settings-outline' }]
    : [
      { title: 'Studio', path: '/', icon: 'home-outline' },
      { title: 'Produksi', path: '/proyek', icon: 'calendar-outline' },
      ...(actualOwner && KANAE_ENABLED ? [{ title: 'AI Command Center', path: '/command-center' as Href, icon: 'sparkles-outline' as IconName }] : []),
      { title: 'Klien', path: '/klien', icon: 'people-outline' },
      ...(isOwner ? [{ title: 'Booking', path: '/booking-admin' as Href, icon: 'calendar-clear-outline' as IconName }] : []),
      { title: 'Keuangan', path: '/keuangan', icon: 'wallet-outline' },
      { title: 'Tagihan', path: '/invoice', icon: 'receipt-outline' },
      { title: 'Tim & PKL', path: '/tim', icon: 'id-card-outline' },
      { title: 'Pengaturan', path: '/akun', icon: 'settings-outline' },
    ];
  return <View style={{ width: 224, backgroundColor: c.bg, padding: space.lg, borderRightWidth: 1, borderRightColor: c.border, gap: 24 }}>
    <Row style={{ gap: 12 }}><Logo size={34} /><T variant="heading" color={c.text} style={{ letterSpacing: 1.6 }}>STUDIO 8</T></Row>
    <ScrollView contentContainerStyle={{ gap: 6 }}>
      {links.map(item => {
        const path = String(item.path);
        const active = (pathname==='/academy-live' && path===(isPkl?'/absensi-pkl':'/tim')) || pathname === path || (path !== '/' && pathname.startsWith(path + '/'));
        return <Pressable key={item.title} accessibilityRole="button" accessibilityState={{ selected: active }}
          onPress={() => router.navigate(item.path)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, paddingHorizontal: 12, borderRadius: radius.sm, backgroundColor: active || pressed ? c.surface : 'transparent', borderLeftWidth: 3, borderLeftColor: active ? c.accent : 'transparent' })}>
          <Ionicons name={item.icon} color={active ? c.accent : c.muted} size={20}/>
          <T color={active ? c.text : c.muted}>{item.title}</T>
        </Pressable>;
      })}
    </ScrollView>
    <Pressable accessibilityRole="button" accessibilityLabel={dark ? "Aktifkan mode terang" : "Aktifkan mode gelap"} onPress={() => setMode(dark ? "light" : "dark")} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: radius.sm, backgroundColor: c.surface }}><Ionicons name={dark ? "sunny-outline" : "moon-outline"} color={c.muted} size={19}/><T variant="small">{dark ? "Mode terang" : "Mode gelap"}</T></Pressable>
    <Row><Avatar name={name} uri={avatarOf(session?.user)} size={40}/><View style={{ flex: 1 }}><T color={c.text} numberOfLines={1}>{name}</T><T variant="small" color={c.muted}>{isPkl ? 'PKL' : 'Akun studio'}</T></View></Row>
  </View>;
}

