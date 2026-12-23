import {
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { BrandSplash } from '../components/brand';
import { AuthProvider } from '../lib/auth';
import { DialogHost } from '../lib/dialog';
import { useColors, useIsDark } from '../lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const c = useColors();
  const dark = useIsDark();
  const [loaded] = useFonts({ PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return <BrandSplash />;

  const base = dark ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, background: c.bg, card: c.bg, text: c.text, border: c.border, primary: c.accent },
  };
  // Form memakai header sendiri (tombol X + judul besar, lihat FormPage di components/subpage.tsx)
  const modal = { headerShown: false, presentation: 'modal' as const };
  // Panel dari bawah untuk input cepat. Di web tampil sebagai halaman biasa dengan tombol tutup.
  const sheet =
    Platform.OS === 'web'
      ? { headerShown: false }
      : {
          presentation: 'formSheet' as const,
          sheetAllowedDetents: [0.75, 1],
          sheetGrabberVisible: true,
          sheetCornerRadius: 24,
          headerShown: false,
        };
  // Sub-menu Akun memakai header sendiri (tombol kembali bulat + judul besar, lihat components/subpage.tsx)
  const sub = { headerShown: false, gestureEnabled: true };

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <AuthProvider>
        <ThemeProvider value={theme}>
          <StatusBar style={dark ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false, headerShadowVisible: false, animation: 'default' }}>
            <Stack.Screen name="transaksi/form" options={sheet} />
            <Stack.Screen name="hutang/index" options={sub} />
            <Stack.Screen name="hutang/form" options={sheet} />
            <Stack.Screen name="klien" options={{ ...sub, headerShown: true, title: 'Direktori' }} />
            <Stack.Screen name="laporan" options={sub} />
            <Stack.Screen name="proyek/form" options={{ ...modal, title: 'Job' }} />
            <Stack.Screen name="proyek/impor" options={{ ...modal, title: 'Impor job' }} />
            <Stack.Screen name="proyek/[id]" options={sub} />
            <Stack.Screen name="proyek/tugas" options={sheet} />
            <Stack.Screen name="tim" options={sub} />
            <Stack.Screen name="invoice/form" options={{ ...modal, title: 'Invoice' }} />
            <Stack.Screen name="profil" options={sub} />
            <Stack.Screen name="paket" options={sub} />
            <Stack.Screen name="akun/absensi" options={sub} />
            <Stack.Screen name="asisten" options={sub} />
            <Stack.Screen name="portal/[token]" options={{ headerShown: false, title: 'Progres job' }} />
          </Stack>
          <DialogHost />
        </ThemeProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
