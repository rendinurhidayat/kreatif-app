import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { useFonts, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import { AuthProvider,useAuth } from '../lib/auth';
import { AppearanceProvider,useColors,useIsDark } from '../lib/theme';
import { DialogHost } from '../lib/dialog';
import { T,SafeTop } from '../components/ui';
import { View } from 'react-native';
function Routes(){
 const {session,loading}=useAuth(),c=useColors(),dark=useIsDark();
 const [fonts]=useFonts({PlusJakartaSans_600SemiBold,PlusJakartaSans_700Bold,PlusJakartaSans_800ExtraBold});
 if(loading||!fonts)return <View style={{flex:1,backgroundColor:c.bg,padding:24}}><SafeTop/><T>Memuat Academy…</T></View>;
 return <GestureHandlerRootView style={{flex:1,backgroundColor:c.bg}}><StatusBar style={dark?'light':'dark'}/><Stack key={session?.user.id??"anonymous"} screenOptions={{headerShown:false}}><Stack.Protected guard={!!session}><Stack.Screen name="index"/><Stack.Screen name="academy-live"/><Stack.Screen name="absensi-pkl"/></Stack.Protected><Stack.Protected guard={!session}><Stack.Screen name="login"/></Stack.Protected><Stack.Screen name="sandi"/></Stack><DialogHost/></GestureHandlerRootView>;
}
export default function Layout(){return <AppearanceProvider product="academy"><AuthProvider><Routes/></AuthProvider></AppearanceProvider>;}
