import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Logo, Wordmark, brand } from '../components/brand';
import { useAuth } from '../lib/auth';
import { tap } from '../lib/haptic';
import { resetPassword, signInWithGoogle } from '../lib/masuk';
import { supabase } from '../lib/supabase';
import { type Colors, fonts, useColors } from '../lib/theme';

type Mode = 'masuk' | 'daftar' | 'lupa';

const copy: Record<Mode, { title: string; sub: string }> = {
  masuk: { title: 'Masuk ke STUDIO 8', sub: 'Kelola proyek, klien, dan keuangan dalam satu ruang kerja.' },
  daftar: { title: 'Mulai berkarya.', sub: 'Buat akun untuk ruang kerja STUDIO 8 Anda.' },
  lupa: { title: 'Reset kata sandi.', sub: 'Kami akan mengirim tautan pemulihan ke email Anda.' },
};

export default function Login() {
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const theme = useColors();
  const c: Colors = { ...theme, bg: brand.bg, surface: brand.sheet, field: '#181E1B', border: '#38423C', text: '#F9F8F4', muted: '#A9B5AE', accent: '#FF6A2C' };
  const { width, height } = useWindowDimensions();
  const wide = width >= 900;
  const compact = height < 720;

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

  const googleButton = <SocialButton c={c} label="Lanjutkan dengan Google" loading={busy === 'google'} disabled={busy !== null} onPress={() => run('google', signInWithGoogle)} icon={<GoogleIcon />} />;
  const emailVisible = !wide || showEmail || mode !== 'masuk';

  const emailDisabled =
    busy !== null ||
    !email.includes('@') ||
    (mode !== 'lupa' && password.length < 6) ||
    (mode === 'daftar' && !name.trim());

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, flexDirection: wide ? 'row' : 'column', paddingTop: insets.top, paddingBottom: insets.bottom }}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          {wide ? (
            <LinearGradient colors={['#26382E', '#101614', '#0A0E0E']} style={{ flex: 1, padding: 56, minHeight: 620, justifyContent: 'space-between', overflow: 'hidden' }}>
              <Wordmark size={36} />
              <View style={{ alignSelf: 'center', alignItems: 'center', gap: 30 }}>
                <View style={{ width: 230, height: 230, borderWidth: 1, borderColor: '#405247', borderRadius: 60, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-9deg' }] }}>
                  <View style={{ width: 184, height: 184, backgroundColor: '#101614', borderRadius: 42, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '9deg' }] }}>
                    <Logo size={155} />
                  </View>
                </View>
              </View>
              <View style={{ maxWidth: 420, gap: 14 }}>
                <View style={{ width: 36, height: 4, backgroundColor: c.accent, borderRadius: 2 }} />
                <Text style={{ color: c.text, fontFamily: fonts.numHeavy, fontSize: 46, letterSpacing: -2, lineHeight: 53 }}>Kelola studio.{'\n'}Fokus berkarya.</Text>
                <Text style={{ color: c.muted, fontSize: 16, lineHeight: 24 }}>Jadwal produksi, tim, invoice, dan keuangan dalam satu tempat.</Text>
              </View>
            </LinearGradient>
          ) : (
            <View style={{ paddingHorizontal: 24, paddingTop: compact ? 20 : 32, paddingBottom: compact ? 20 : 32, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
              <Wordmark size={36} />
            </View>
          )}
          <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', justifyContent: wide ? 'center' : 'flex-start', alignItems: 'center', paddingHorizontal: 24, paddingTop: wide ? 36 : 4, paddingBottom: 28 }}>
            <View style={{ width: '100%', maxWidth: 400, gap: compact ? 16 : 22 }}>
              <View style={{ gap: 8 }}>
                <View style={{ width: 32, height: 4, backgroundColor: c.accent, borderRadius: 2 }} />
                <Text accessibilityRole="header" style={{ color: c.text, fontFamily: fonts.numHeavy, fontSize: wide ? 36 : 31, letterSpacing: -1.5, lineHeight: wide ? 44 : 38 }}>{copy[mode].title}</Text>
                <Text style={{ color: c.muted, fontSize: 15, lineHeight: 22 }}>{copy[mode].sub}</Text>
              </View>
              {wide && mode !== 'lupa' && <View style={{ gap: 12 }}>
                {googleButton}
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: emailVisible }} disabled={busy !== null} onPress={() => setShowEmail(v => !v)} style={{ minHeight: 44, borderWidth: 1, borderColor: c.border, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
                  <Ionicons name="mail-outline" size={18} color={c.text}/><Text style={{ color: c.text, fontFamily: fonts.text }}>{emailVisible ? 'Sembunyikan formulir email' : 'Masuk dengan email'}</Text>
                </Pressable>
              </View>}
              {emailVisible && <View style={{ gap: 16 }}>
                <Input c={c} label="Alamat email" value={email} onChangeText={setEmail} placeholder="nama@email.com" keyboardType="email-address" autoCapitalize="none" />
                {mode === 'daftar' && <Input c={c} label="Nama Anda / usaha" value={name} onChangeText={setName} placeholder="Nama studio" />}
                {mode !== 'lupa' && <PasswordInput key={mode} c={c} label="Kata sandi" value={password} onChangeText={setPassword} showStrength={mode === 'daftar'} />}
                {mode === 'masuk' && (
                  <Pressable accessibilityRole="button" disabled={busy !== null} onPress={() => switchMode('lupa')} style={{ alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', marginTop: -12, marginBottom: -8 }}>
                    <Text style={{ color: c.accent, fontFamily: fonts.text, fontSize: 13 }}>Lupa kata sandi?</Text>
                  </Pressable>
                )}
                {!!error && <Banner text={error} kind="error" />}
                {!!info && <Banner text={info} kind="info" />}
                <GradientButton label={mode === 'masuk' ? 'Masuk' : mode === 'daftar' ? 'Buat akun' : 'Kirim tautan reset'} loading={busy === 'email'} disabled={emailDisabled} onPress={submitEmail} />
              </View>}
              {!emailVisible && !!error && <Banner text={error} kind="error" />}
              {!emailVisible && !!info && <Banner text={info} kind="info" />}
              {!wide && mode !== 'lupa' && (
                <View style={{ gap: 14 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ flex: 1, height: 1, backgroundColor: c.border }} />
                    <Text style={{ color: c.muted, fontSize: 12 }}>atau</Text>
                    <View style={{ flex: 1, height: 1, backgroundColor: c.border }} />
                  </View>
                  {googleButton}
                </View>
              )}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 7 }}>
                {mode !== 'lupa' && <Text style={{ color: c.muted, fontSize: 14 }}>{mode === 'daftar' ? 'Sudah punya akun?' : 'Belum punya akun?'}</Text>}
                <Pressable accessibilityRole="button" disabled={busy !== null} onPress={() => switchMode(mode === 'masuk' ? 'daftar' : 'masuk')} style={{ minHeight: 44, justifyContent: 'center' }}>
                  <Text style={{ color: c.accent, fontFamily: fonts.numBold, fontSize: 14 }}>{mode === 'masuk' ? 'Daftar sekarang' : 'Kembali masuk'}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Input({
  c,
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
  maxLength,
}: {
  c: Colors;
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'number-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  maxLength?: number;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: c.text, fontFamily: fonts.text, fontSize: 13 }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54, backgroundColor: c.field, borderRadius: 14, borderWidth: 1, borderColor: focused ? c.accent : c.border, paddingHorizontal: 14, gap: 10 }}>
        <Ionicons name={keyboardType === 'email-address' ? 'mail-outline' : 'person-outline'} size={20} color={c.muted} />
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={c.muted}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          autoComplete={keyboardType === 'email-address' ? 'email' : 'name'}
          maxLength={maxLength}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{ flex: 1, minWidth: 0, color: c.text, fontSize: 16, paddingVertical: 14, paddingHorizontal: 0 }}
        />
      </View>
    </View>
  );
}

function PasswordInput({
  c,
  label,
  value,
  onChangeText,
  showStrength,
}: {
  c: Colors;
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  showStrength?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);

  const strength = getPasswordStrength(value);

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: c.text, fontFamily: fonts.text, fontSize: 13 }}>{label}</Text>
        {showStrength && value.length > 0 && <Text style={{ color: strength.color, fontSize: 12, fontWeight: '700' }}>{strength.label}</Text>}
      </View>
      <View style={{ minHeight: 54, flexDirection: 'row', alignItems: 'center', backgroundColor: c.field, borderRadius: 14, borderWidth: 1, borderColor: focused ? c.accent : c.border, paddingLeft: 14, paddingRight: 4, gap: 10 }}>
        <Ionicons name="lock-closed-outline" size={20} color={c.muted} />
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={showStrength ? 'Minimal 6 karakter' : 'Masukkan kata sandi'}
          placeholderTextColor={c.muted}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={showStrength ? 'new-password' : 'current-password'}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{ flex: 1, minWidth: 0, color: c.text, fontSize: 16, paddingVertical: 14, paddingHorizontal: 0 }}
        />
        <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onPress={() => setVisible(!visible)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={c.muted} />
        </Pressable>
      </View>
      {showStrength && value.length > 0 && <View style={{ flexDirection: 'row', gap: 4 }}>{[1, 2, 3].map(i => <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: i <= strength.level ? strength.color : c.border }} />)}</View>}
    </View>
  );
}

function getPasswordStrength(pw: string): { level: number; label: string; color: string } {
  if (pw.length < 6) return { level: 1, label: 'Lemah', color: '#F97066' };
  const hasNum = /\d/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  if (pw.length >= 8 && hasNum && hasUpper) {
    return { level: 3, label: 'Kuat', color: '#32D583' };
  }
  return { level: 2, label: 'Sedang', color: '#FDB022' };
}

function GradientButton({
  label,
  onPress,
  disabled,
  loading,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled || !!loading, busy: !!loading }} disabled={disabled || loading} onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => ({ minHeight: 56, borderRadius: 15, backgroundColor: disabled && !loading ? '#38423C' : '#FF6A2C', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: pressed ? 0.85 : 1 })}>
      {loading ? <ActivityIndicator color="#101614" /> : <>
        <Text style={{ color: disabled ? '#B9C3BD' : '#101614', fontFamily: fonts.numHeavy, fontSize: 16 }}>{label}</Text>
        <Ionicons name="arrow-forward" size={19} color={disabled ? '#B9C3BD' : '#101614'} />
      </>}
    </Pressable>
  );
}

function SocialButton({
  c,
  label,
  icon,
  onPress,
  disabled,
  loading,
}: {
  c: Colors;
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled || !!loading, busy: !!loading }}
      onPress={() => {
        tap();
        onPress();
      }}
      disabled={disabled || loading}
      style={({ pressed }) => ({
        minHeight: 54,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingVertical: 14,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: pressed ? '#DDE3DF' : '#FAF8F2',
        opacity: disabled ? 0.5 : 1,
      })}
    >
      {loading ? (
        <ActivityIndicator color="#101614" />
      ) : (
        <>
          {icon}
          <Text style={{ color: '#101614', fontFamily: fonts.numBold, fontSize: 14 }}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

function GoogleIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 48 48">
      <Path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.5z"
      />
      <Path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <Path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <Path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.5z"
      />
    </Svg>
  );
}

function Banner({ text, kind }: { text: string; kind: 'error' | 'info' }) {
  const color = kind === 'error' ? '#F97066' : '#32D583';
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        backgroundColor: `${color}1F`,
        borderColor: `${color}55`,
        borderWidth: 1,
        padding: 12,
        borderRadius: 12,
      }}
    >
      <Text style={{ color, fontSize: 13 }}>{text}</Text>
    </View>
  );
}

function translate(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Email atau kata sandi salah.';
  if (m.includes('email not confirmed')) return 'Email belum dikonfirmasi. Cek kotak masuk Anda.';
  if (m.includes('user already registered')) return 'Email sudah terdaftar. Silakan masuk.';
  if (m.includes('token has expired') || m.includes('invalid')) return 'Kode tidak valid atau sudah kedaluwarsa.';
  return msg;
}
