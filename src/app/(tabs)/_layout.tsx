import { AppState } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import type { ColorValue } from 'react-native';

import { BrandSplash } from '../../components/brand';
import type { IconName } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { tap } from '../../lib/haptic';
import { syncReminders } from '../../lib/pengingat';
import { fonts, useColors, useIsDark } from '../../lib/theme';

const icon =
  (name: IconName) =>
  ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <Ionicons name={focused ? (name.replace('-outline', '') as IconName) : name} size={23} color={color as string} />
  );

export default function TabsLayout() {
  const { session, loading } = useAuth();
  const c = useColors();
  const dark = useIsDark();
  const userId = session?.user.id;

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
    <Tabs
      screenListeners={{ tabPress: () => tap() }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#FF7949',
        tabBarInactiveTintColor: c.tabInactive,
        tabBarStyle: { backgroundColor: c.tabBar, borderTopWidth: 0 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', fontFamily: fonts.text },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Studio', tabBarIcon: icon('grid-outline') }} />
      <Tabs.Screen name="proyek" options={{ title: 'Produksi', tabBarIcon: icon('calendar-outline') }} />
      <Tabs.Screen name="keuangan" options={{ title: 'Keuangan', tabBarIcon: icon('wallet-outline') }} />
      <Tabs.Screen name="invoice" options={{ title: 'Tagihan', tabBarIcon: icon('document-text-outline') }} />
      <Tabs.Screen name="akun" options={{ title: 'Akun', tabBarIcon: icon('settings-outline') }} />
    </Tabs>
    </>
  );
}
