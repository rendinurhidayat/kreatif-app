import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { ACADEMY_STAGING } from '../lib/academy-preview-mode';
import { signInWithGoogle, resetPassword } from '../lib/masuk';
import { fonts, layout, useColors } from '../lib/theme';
import { AuthDivider, AuthField, AuthGoogleButton, AuthNotice, AuthPasswordField, AuthPrimaryButton, AuthShell } from '../components/auth-ui';

export default function AcademyLogin() {
  const c = useColors(), { session } = useAuth();
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [busy, setBusy] = useState<'google' | 'email' | 'reset' | null>(null);
  const [error, setError] = useState(''), [info, setInfo] = useState('');
  if (session) return <Redirect href="/" />;
  async function run(key: 'google' | 'email' | 'reset', fn: () => Promise<void>) {
    if (busy) return;
    setBusy(key); setError(''); setInfo('');
    try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(null); }
  }

  return <AuthShell title="Masuk ke Academy" subtitle="Belajar, berkarya, dan lanjutkan perjalanan kreatifmu dengan akun STUDIO 8.">
    {ACADEMY_STAGING && <Text style={{ color: c.muted, fontFamily: fonts.text, fontSize: 12 }}>Staging · hanya akun uji terdaftar.</Text>}
    <AuthGoogleButton c={c} onPress={() => void run('google', signInWithGoogle)} disabled={!!busy} loading={busy === 'google'} />
    <AuthDivider c={c} />
    <View style={{ gap: 14 }}>
      <AuthField c={c} label="Email" value={email} onChangeText={setEmail} placeholder="nama@email.com" keyboardType="email-address" autoCapitalize="none" />
      <AuthPasswordField c={c} label="Kata sandi" value={password} onChangeText={setPassword} />
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!busy || !email, busy: busy === 'reset' }} disabled={!!busy || !email} onPress={() => void run('reset', async () => { await resetPassword(email); setInfo('Jika akun terdaftar, tautan pemulihan akan dikirim.'); })} style={{ alignSelf: 'flex-end', minHeight: layout.touchTarget, justifyContent: 'center', marginTop: -4 }}>
        <Text style={{ color: busy || !email ? c.muted : c.accent, fontFamily: fonts.numBold, fontSize: 13 }}>{busy === 'reset' ? 'Mengirim…' : 'Reset kata sandi'}</Text>
      </Pressable>
      {!!error && <AuthNotice c={c} kind="error" text={error} />}
      {!!info && <AuthNotice c={c} kind="info" text={info} />}
      <AuthPrimaryButton c={c} label="Masuk" disabled={!!busy || !email || !password} loading={busy === 'email'} onPress={() => void run('email', async () => { const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password }); if (error) throw error; })} />
    </View>
  </AuthShell>;
}
