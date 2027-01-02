import { AppState, Platform, Pressable, View, useWindowDimensions } from 'react-native';
import { Redirect, usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';

import { BrandSplash } from '../../components/brand';
import { T } from '../../components/ui';
import { tabIcon as icon, tabListeners, useTabBarOptions } from '../../components/tabbar';
import { useAuth } from '../../lib/auth';
import { syncReminders } from '../../lib/pengingat';
import { useRole } from '../../lib/peran';
import { layout, useColors, useIsDark } from '../../lib/theme';

export default function TabsLayout() {
  const { session, loading } = useAuth();
  const dark = useIsDark();
  const c = useColors();
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= layout.desktopMinWidth;
  const tabOptions = useTabBarOptions();
  const userId = session?.user.id;
  // Anak PKL tidak melihat tab Keuangan dan Invoice
  const { isPkl, ready, failure, retry } = useRole();
  const pathname = usePathname();

  // Pengingat dijadwalkan ulang setiap app dibuka
  useEffect(() => {
    if (loading) return;
    const refresh = () => { syncReminders(userId).catch(() => {}); };
    refresh();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [userId, loading]);

  if (loading) return <BrandSplash />;
  if (!session) return <Redirect href="/login" />;
  // Mount the navigator only after role resolution so a valid finance deep link
  // is not temporarily removed from the navigator and redirected to the dashboard.
  if (!ready) return failure ? <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center', padding: 24, gap: 16 }}>
    <T>Hak akses belum dapat dimuat.</T><Pressable accessibilityRole="button" onPress={retry}><T color={c.accent}>Coba lagi</T></Pressable>
  </View> : <BrandSplash />;
  if (isPkl && (pathname === '/keuangan' || pathname === '/invoice')) return <Redirect href="/absensi-pkl" />;

  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: c.bg }}>
        <View style={{ flex: 1, minWidth: 0 }}>
      <Tabs screenListeners={tabListeners} screenOptions={{ ...tabOptions, ...(desktop && ready ? { tabBarStyle: { display: 'none' } } : {}) }}>
        <Tabs.Screen name="index" options={{ title: 'Studio', tabBarAccessibilityLabel: 'Navigasi Studio', tabBarIcon: icon('home-outline') }} />
        <Tabs.Screen name="proyek" options={{ title: 'Produksi', tabBarAccessibilityLabel: 'Navigasi Produksi', tabBarIcon: icon('briefcase-outline') }} />
        <Tabs.Screen
          name="keuangan"
          options={{ title: 'Keuangan', tabBarAccessibilityLabel: 'Navigasi Keuangan', tabBarIcon: icon('wallet-outline'), href: isPkl ? null : undefined }}
        />
        <Tabs.Screen
          name="invoice"
          options={{ title: 'Tagihan', tabBarAccessibilityLabel: 'Navigasi Tagihan', tabBarIcon: icon('document-text-outline'), href: isPkl ? null : undefined }}
        />
        <Tabs.Screen name="akun" options={{ title: 'Akun', tabBarAccessibilityLabel: 'Navigasi Akun', tabBarIcon: icon('settings-outline') }} />
      </Tabs>
        </View>
      </View>
    </>
  );
}
