import { AppState, Platform, View, useWindowDimensions } from 'react-native';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';

import { BrandSplash } from '../../components/brand';
import { tabIcon as icon, tabListeners, useTabBarOptions } from '../../components/tabbar';
import { DesktopSidebar } from '../../components/desktop-sidebar';
import { useAuth } from '../../lib/auth';
import { syncReminders } from '../../lib/pengingat';
import { useRole } from '../../lib/peran';
import { useColors, useIsDark } from '../../lib/theme';

export default function TabsLayout() {
  const { session, loading } = useAuth();
  const dark = useIsDark();
  const c = useColors();
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 1000;
  const tabOptions = useTabBarOptions();
  const userId = session?.user.id;
  // Anak PKL tidak melihat tab Keuangan dan Invoice
  const { isPkl, ready } = useRole();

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

  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: c.bg }}>
        {desktop && ready && <DesktopSidebar isPkl={isPkl} />}
        <View style={{ flex: 1, minWidth: 0 }}>
      <Tabs screenListeners={tabListeners} screenOptions={{ ...tabOptions, ...(desktop && ready ? { tabBarStyle: { display: 'none' } } : {}) }}>
        <Tabs.Screen name="index" options={{ title: 'Studio', tabBarIcon: icon('home-outline') }} />
        <Tabs.Screen name="proyek" options={{ title: 'Produksi', tabBarIcon: icon('briefcase-outline') }} />
        <Tabs.Screen
          name="keuangan"
          options={{ title: 'Keuangan', tabBarIcon: icon('wallet-outline'), href: !ready || isPkl ? null : undefined }}
        />
        <Tabs.Screen
          name="invoice"
          options={{ title: 'Tagihan', tabBarIcon: icon('document-text-outline'), href: !ready || isPkl ? null : undefined }}
        />
        <Tabs.Screen name="akun" options={{ title: 'Akun', tabBarIcon: icon('settings-outline') }} />
      </Tabs>
        </View>
      </View>
    </>
  );
}
