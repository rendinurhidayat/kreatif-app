import {
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, View, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AcademyLmsPreview } from '../components/academy-lms';
import { Button, Card, T } from '../components/ui';
import { ACADEMY_PREVIEW_ONLY } from '../lib/academy-preview-mode';
import { BrandSplash, Logo } from '../components/brand';
import { AuthProvider, useAuth } from '../lib/auth';
import { DesktopSidebar } from '../components/desktop-sidebar';
import { useRole } from '../lib/peran';
import { DialogHost } from '../lib/dialog';
import { AppearanceProvider, useColors, useIsDark } from '../lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return <AppearanceProvider><AppRoot /></AppearanceProvider>;
}

function WorkspaceShell({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const { session } = useAuth();
  const { ready, isPkl, isOwner, team } = useRole();
  const pathname = usePathname();
  const c = useColors();
  const publicPage = pathname === '/login' || pathname === '/sandi' || pathname.startsWith('/portal/') || pathname === '/booking' || pathname === '/academy-preview';
  const desktop = Platform.OS === 'web' && width >= 1000 && !!session && ready && !publicPage;
  return <View style={{ flex: 1, flexDirection: 'row', backgroundColor: c.bg }}>
    {desktop && <DesktopSidebar isPkl={isPkl} isOwner={isOwner} actualOwner={!!team && team.owner_id===session?.user.id} />}
    <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
  </View>;
}

function AppRoot() {
  const c = useColors();
  const dark = useIsDark();
  const [loaded] = useFonts({ PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return <BrandSplash />;

  if (ACADEMY_PREVIEW_ONLY) return <GestureHandlerRootView style={{ flex: 1 }}><StatusBar style={dark ? 'light' : 'dark'} /><PreviewHub /></GestureHandlerRootView>;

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
          <WorkspaceShell><Stack screenOptions={{ headerShown: false, headerShadowVisible: false, animation: 'default' }}>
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
            <Stack.Screen name="command-center" options={sub} />
            <Stack.Screen name="booking" options={{ headerShown: false, title: 'Booking klien' }} />
            <Stack.Screen name="booking-admin" options={sub} />
            <Stack.Screen name="portal/[token]" options={{ headerShown: false, title: 'Progres job' }} />
          </Stack></WorkspaceShell>
          <DialogHost />
        </ThemeProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

// A demo is a dedicated route on its own build, never the production root.
function PreviewHub(){
  const c=useColors();
  const [open,setOpen]=useState(()=>Platform.OS==='web'&&typeof window!=='undefined'&&window.location.pathname.replace(/\/$/,'')==='/academy-preview');
  if(open)return <View style={{flex:1,backgroundColor:c.bg}}>
    <View style={{padding:12}}><Button title="Kembali ke pusat preview" variant="secondary" onPress={()=>{if(Platform.OS==='web')window.location.assign('/');else setOpen(false);}}/></View>
    <AcademyLmsPreview/>
  </View>;
  return <View style={{flex:1,backgroundColor:c.bg,justifyContent:'center',padding:20}}><View style={{width:'100%',maxWidth:540,alignSelf:'center'}}>
    <Card style={{gap:16}}><Logo size={44}/><T variant="title">STUDIO 8 · QA Integration</T>
      <T>Ini build offline khusus peninjauan. Login, booking, absensi, keuangan dan data produksi tidak terhubung.</T>
      <Button title="Buka demo Academy" onPress={()=>{if(Platform.OS==='web')window.location.assign('/academy-preview');else setOpen(true);}}/>
      <T variant="small">Mode siswa/mentor menggunakan data rekaan. Kanae dan layanan AI live hanya tersedia pada staging terotorisasi.</T>
    </Card>
  </View></View>;
}
