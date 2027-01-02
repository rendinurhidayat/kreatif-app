import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Text } from 'react-native';

import { AuthShell, AuthPasswordField, AuthPrimaryButton, AuthNotice } from '../components/auth-ui';
import { fonts, useColors } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { success } from '../lib/haptic';
import { supabase } from '../lib/supabase';

// Dibuka dari link "lupa password" di email
export default function PasswordBaru() {
  const c = useColors();
  const handledCode = useRef<string | null>(null);
  const { session, loading } = useAuth();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Di HP kode dari link ditukar dulu jadi sesi login (di web sudah otomatis)
  useEffect(() => {
    if (Platform.OS !== 'web' && !loading && code && !session && handledCode.current !== code) {
      handledCode.current = code;
      supabase.auth.exchangeCodeForSession(code).then(({ error }) => error && setError(error.message));
    }
  }, [code, loading, session]);

  async function save() {
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(error.message);
    success();
    router.replace('/');
  }

  return (
    <AuthShell title="Buat password baru" subtitle="Minimal 6 karakter. Setelah disimpan kamu langsung masuk.">
      <AuthPasswordField c={c} label="Password baru" value={password} onChangeText={setPassword} showStrength />
      {loading && <Text style={{ color: c.muted, fontFamily: fonts.text }}>Memeriksa sesi pemulihan…</Text>}
      {!loading && !session && <AuthNotice c={c} kind="info" text="Buka tautan pemulihan di email untuk mengaktifkan tombol simpan." />}
      {!!error && <AuthNotice c={c} text={error} kind="error" />}
      <AuthPrimaryButton c={c} label="Simpan password" onPress={save} loading={busy} disabled={!session || password.length < 6} />
    </AuthShell>
  );
}
