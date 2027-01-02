import { Redirect } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { ACADEMY_STAGING } from '../lib/academy-preview-mode';
import { signInWithGoogle,resetPassword } from '../lib/masuk';
import { useColors } from '../lib/theme';
import { StudyMotif } from '../components/academy-learning-ui';
import { Logo } from '../components/brand';
import { Button,Card,SafeTop,T,ErrorText } from '../components/ui';
export default function AcademyLogin(){
 const c=useColors(),{session}=useAuth(),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 if(session)return <Redirect href="/"/>;
 async function run(fn:()=>Promise<void>){if(busy)return;setBusy(true);setMessage('');try{await fn();}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}}
 const input={color:c.text,borderWidth:1,borderColor:c.border,borderRadius:12,padding:14};
 return <ScrollView style={{flex:1,backgroundColor:c.bg}} contentContainerStyle={{width:'100%',maxWidth:460,alignSelf:'center',padding:24,gap:18}}><SafeTop/><View style={{flexDirection:"row",alignItems:"center",gap:9}}><Logo size={32}/><T variant="label">STUDIO 8 / ACADEMY</T></View><View style={{backgroundColor:"#FFC28F",borderRadius:30,padding:20,flexDirection:"row",alignItems:"center",gap:6}}><View style={{flex:1,gap:8}}><T variant="title" color="#201C2B">Belajar. Berkarya. Bertumbuh.</T><T variant="small" color="#201C2B">Ruang kreatif untuk peserta PKL.</T></View><StudyMotif tone="peach"/></View><T variant="small">{ACADEMY_STAGING?'Staging · hanya akun uji terdaftar.':'Masuk menggunakan akun STUDIO 8.'}</T><Card style={{gap:12}}><Button title="Lanjutkan dengan Google" disabled={busy} onPress={()=>void run(signInWithGoogle)}/><T variant="label">Email</T><TextInput accessibilityLabel="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} style={input}/><T variant="label">Kata sandi</T><TextInput accessibilityLabel="Kata sandi" secureTextEntry value={password} onChangeText={setPassword} style={input}/><Button title="Masuk" disabled={busy||!email||!password} onPress={()=>void run(async()=>{const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(error)throw error;})}/><Button title="Reset kata sandi" variant="secondary" disabled={busy||!email} onPress={()=>void run(async()=>{await resetPassword(email);setMessage('Jika akun terdaftar, tautan pemulihan akan dikirim.');})}/>{message&&<ErrorText>{message}</ErrorText>}</Card></ScrollView>;
}
