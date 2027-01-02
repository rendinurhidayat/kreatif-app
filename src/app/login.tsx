import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';

import { AuthDivider, AuthField, AuthGoogleButton, AuthNotice, AuthPasswordField, AuthPrimaryButton, AuthShell } from '../components/auth-ui';
import { useAuth } from '../lib/auth';
import { tap } from '../lib/haptic';
import { resetPassword, signInWithGoogle } from '../lib/masuk';
import { supabase } from '../lib/supabase';
import { fonts, layout, useColors } from '../lib/theme';

type Mode = 'masuk' | 'daftar' | 'lupa';

const copy: Record<Mode, { title: string; sub: string }> = {
  masuk: { title: 'Masuk ke STUDIO 8', sub: 'Kelola proyek, klien, dan keuangan dalam satu ruang kerja.' },
  daftar: { title: 'Mulai berkarya.', sub: 'Buat akun untuk ruang kerja STUDIO 8 Anda.' },
  lupa: { title: 'Reset kata sandi.', sub: 'Kami akan mengirim tautan pemulihan ke email Anda.' },
};

export default function Login() {
  const { session } = useAuth();
  const c = useColors();
  const { width } = useWindowDimensions();
  const wide = width >= layout.desktopMinWidth;

  const [mode, setMode] = useState<Mode>('masuk');
  const [showEmail, setShowEmail] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (session) return <Redirect href="/" />;

  function switchMode(next: Mode) {
    tap();
    setError(null);
    setInfo(null);
    setMode(next);
    setShowEmail(true);
  }

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError(null);
    setInfo(null);
    try {
      await fn();
    } catch (e) {
      setError(translate((e as Error).message));
    } finally {
      setBusy(null);
    }
  }

  async function submitEmail() {
    await run('email', async () => {
      if (mode === 'masuk') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      } else if (mode === 'daftar') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim() } },
        });
        if (error) throw error;
        if (!data.session) {
          setMode('masuk');
          setInfo('Akun dibuat. Cek email Anda untuk konfirmasi, lalu masuk.');
        }
      } else if (mode === 'lupa') {
        await resetPassword(email);
        setMode('masuk');
        setInfo('Link reset sudah dikirim. Cek kotak masuk atau folder spam email Anda.');
      }
    });
  }

  const googleButton = <AuthGoogleButton c={c} loading={busy === 'google'} disabled={busy !== null} onPress={() => run('google', signInWithGoogle)} />;
  const emailVisible = !wide || showEmail || mode !== 'masuk';

  const emailDisabled =
    busy !== null ||
    !email.includes('@') ||
    (mode !== 'lupa' && password.length < 6) ||
    (mode === 'daftar' && !name.trim());

  return <AuthShell title={copy[mode].title} subtitle={copy[mode].sub}>
    {wide && mode !== 'lupa' && <View style={{ gap: 12 }}>
      {googleButton}
      {mode === 'masuk' && <Pressable accessibilityRole="button" accessibilityState={{ expanded: emailVisible }} disabled={busy !== null} onPress={() => setShowEmail(v => !v)} style={{ minHeight: 44, borderWidth: 1, borderColor: c.border, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
        <Ionicons name="mail-outline" size={18} color={c.text}/><Text style={{ color: c.text, fontFamily: fonts.text }}>{emailVisible ? 'Sembunyikan formulir email' : 'Masuk dengan email'}</Text>
      </Pressable>}
    </View>}
    {emailVisible && <View style={{ gap: 16 }}>
      <AuthField c={c} label="Alamat email" value={email} onChangeText={setEmail} placeholder="nama@email.com" keyboardType="email-address" autoCapitalize="none" />
      {mode === 'daftar' && <AuthField c={c} label="Nama Anda / usaha" value={name} onChangeText={setName} placeholder="Nama studio" />}
      {mode !== 'lupa' && <AuthPasswordField key={mode} c={c} label="Kata sandi" value={password} onChangeText={setPassword} showStrength={mode === 'daftar'} />}
      {mode === 'masuk' && (
        <Pressable accessibilityRole="button" disabled={busy !== null} onPress={() => switchMode('lupa')} style={{ alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', marginTop: -12, marginBottom: -8 }}>
          <Text style={{ color: c.accent, fontFamily: fonts.text, fontSize: 13 }}>Lupa kata sandi?</Text>
        </Pressable>
      )}
      {!!error && <AuthNotice c={c} text={error} kind="error" />}
      {!!info && <AuthNotice c={c} text={info} kind="info" />}
      <AuthPrimaryButton c={c} label={mode === 'masuk' ? 'Masuk' : mode === 'daftar' ? 'Buat akun' : 'Kirim tautan reset'} loading={busy === 'email'} disabled={emailDisabled} onPress={submitEmail} />
    </View>}
    {!emailVisible && !!error && <AuthNotice c={c} text={error} kind="error" />}
    {!emailVisible && !!info && <AuthNotice c={c} text={info} kind="info" />}
    {!wide && mode !== 'lupa' && (
      <View style={{ gap: 14 }}>
        <AuthDivider c={c} />
        {googleButton}
      </View>
    )}
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 7 }}>
      {mode !== 'lupa' && <Text style={{ color: c.muted, fontSize: 14 }}>{mode === 'daftar' ? 'Sudah punya akun?' : 'Belum punya akun?'}</Text>}
      <Pressable accessibilityRole="button" disabled={busy !== null} onPress={() => switchMode(mode === 'masuk' ? 'daftar' : 'masuk')} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ color: c.accent, fontFamily: fonts.numBold, fontSize: 14 }}>{mode === 'masuk' ? 'Daftar sekarang' : 'Kembali masuk'}</Text>
      </Pressable>
    </View>
  </AuthShell>;
}

function translate(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Email atau kata sandi salah.';
  if (m.includes('email not confirmed')) return 'Email belum dikonfirmasi. Cek kotak masuk Anda.';
  if (m.includes('user already registered')) return 'Email sudah terdaftar. Silakan masuk.';
  if (m.includes('token has expired') || m.includes('invalid')) return 'Kode tidak valid atau sudah kedaluwarsa.';
  return msg;
}
