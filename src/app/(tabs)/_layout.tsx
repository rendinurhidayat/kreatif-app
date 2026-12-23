import { AppState } from 'react-native';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';

import { BrandSplash } from '../../components/brand';
import { tabIcon as icon, tabListeners, useTabBarOptions } from '../../components/tabbar';
import { useAuth } from '../../lib/auth';
import { syncReminders } from '../../lib/pengingat';
import { useRole } from '../../lib/peran';
import { useIsDark } from '../../lib/theme';

export default function TabsLayout() {
  const { session, loading } = useAuth();
  const dark = useIsDark();
  const tabOptions = useTabBarOptions();
  const userId = session?.user.id;
  // Anak PKL tidak melihat tab Keuangan dan Invoice
  const { isPkl } = useRole();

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
      <Tabs screenListeners={tabListeners} screenOptions={tabOptions}>
        <Tabs.Screen name="index" options={{ title: 'Studio', tabBarIcon: icon('home-outline') }} />
        <Tabs.Screen name="proyek" options={{ title: 'Produksi', tabBarIcon: icon('briefcase-outline') }} />
        <Tabs.Screen
          name="keuangan"
          options={{ title: 'Keuangan', tabBarIcon: icon('wallet-outline'), href: isPkl ? null : undefined }}
        />
        <Tabs.Screen
          name="invoice"
          options={{ title: 'Tagihan', tabBarIcon: icon('document-text-outline'), href: isPkl ? null : undefined }}
        />
        <Tabs.Screen name="akun" options={{ title: 'Akun', tabBarIcon: icon('settings-outline') }} />
      </Tabs>
    </>
  );
}
