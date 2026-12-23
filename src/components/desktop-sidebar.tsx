import { Ionicons } from '@expo/vector-icons';
import { router, usePathname, type Href } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { Logo } from './brand';
import { Avatar, Row, T, type IconName } from './ui';
import { useAuth, displayName, avatarOf } from '../lib/auth';
import { space, radius, useColors } from '../lib/theme';

export function DesktopSidebar({ isPkl }: { isPkl: boolean }) {
  const c = useColors();
  const pathname = usePathname();
  const { session } = useAuth();
  const name = displayName(session?.user);
  const links: { title: string; path: Href; icon: IconName }[] = isPkl
    ? [{ title: 'Absensi PKL', path: '/absensi-pkl', icon: 'id-card-outline' }, { title: 'Akun', path: '/akun', icon: 'settings-outline' }]
    : [
      { title: 'Studio', path: '/', icon: 'home-outline' },
      { title: 'Produksi', path: '/proyek', icon: 'calendar-outline' },
      { title: 'Klien', path: '/klien', icon: 'people-outline' },
      { title: 'Keuangan', path: '/keuangan', icon: 'wallet-outline' },
      { title: 'Tagihan', path: '/invoice', icon: 'receipt-outline' },
      { title: 'Tim & PKL', path: '/tim', icon: 'id-card-outline' },
      { title: 'Pengaturan', path: '/akun', icon: 'settings-outline' },
    ];
  return <View style={{ width: 228, backgroundColor: c.tabBar, padding: space.lg, borderRightWidth: 1, borderRightColor: c.border, gap: 28 }}>
    <Row style={{ gap: 12 }}><Logo size={34} /><T variant="heading" color="#FAF8F2" style={{ letterSpacing: 1.6 }}>STUDIO 8</T></Row>
    <ScrollView contentContainerStyle={{ gap: 6 }}>
      {links.map(item => {
        const active = pathname === item.path;
        return <Pressable key={item.title} accessibilityRole="button" accessibilityState={{ selected: active }}
          onPress={() => router.navigate(item.path)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, paddingHorizontal: 12, borderRadius: radius.sm, backgroundColor: active || pressed ? '#27312D' : 'transparent' })}>
          <Ionicons name={item.icon} color={active ? '#FF5E23' : '#B3BDB6'} size={20}/>
          <T color={active ? '#FFFFFF' : '#B3BDB6'}>{item.title}</T>
        </Pressable>;
      })}
    </ScrollView>
    <Row><Avatar name={name} uri={avatarOf(session?.user)} size={40}/><View style={{ flex: 1 }}><T color="#FFFFFF" numberOfLines={1}>{name}</T><T variant="small" color="#B3BDB6">{isPkl ? 'PKL' : 'Akun studio'}</T></View></Row>
  </View>;
}
