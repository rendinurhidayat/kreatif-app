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
} from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Wordmark, brand } from '../components/brand';
import { useAuth } from '../lib/auth';
import { tap } from '../lib/haptic';
import { resetPassword, signInWithGoogle } from '../lib/masuk';
import { supabase } from '../lib/supabase';
import { type Colors, fonts, useColors, useIsDark } from '../lib/theme';

type Mode = 'masuk' | 'daftar' | 'lupa';

const copy: Record<Mode, { title: string; sub: string }> = {
  masuk: { title: 'Selamat Datang', sub: 'Masuk ke ruang kerja studio Anda' },
  daftar: { title: 'Buat akun', sub: 'Siapkan akun STUDIO 8 Anda.' },
  lupa: { title: 'Lupa Kata Sandi', sub: 'Kami kirim link reset ke email Anda' },
};

export default function Login() {
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const c = useColors();
  const isDark = useIsDark();

  const [mode, setMode] = useState<Mode>('masuk');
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

  const emailDisabled =
    busy !== null ||
    !email.includes('@') ||
    (mode !== 'lupa' && password.length < 6) ||
    (mode === 'daftar' && !name.trim());

  const sheetBg = isDark ? brand.sheet : c.surface;

  return (
    <View style={{ flex: 1, backgroundColor: isDark ? brand.bg : c.bg }}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, maxWidth: 560, width: '100%', alignSelf: 'center' }}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          {/* Bagian atas: gradien ungu + kata merek */}
          <LinearGradient
            colors={[brand.heroTop, brand.heroBottom]}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={{
              paddingTop: insets.top + 14,
              paddingHorizontal: 22,
              paddingBottom: 78,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'flex-end',
                alignItems: 'center',
                minHeight: 36,
              }}
            >
              <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 13 }}>
                {mode === 'daftar' ? 'Sudah punya akun?' : 'Belum punya akun?'}
              </Text>
              <Pressable
                onPress={() => switchMode(mode === 'daftar' ? 'masuk' : 'daftar')}
                style={{
                  marginLeft: 10,
                  backgroundColor: 'rgba(255,255,255,0.14)',
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 10,
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>
                  {mode === 'daftar' ? 'Masuk' : 'Daftar'}
                </Text>
              </Pressable>
            </View>

            <View style={{ alignItems: 'center', marginTop: 28, marginBottom: 10 }}>
              <Wordmark size={34} />
            </View>
          </LinearGradient>

          {/* Efek kartu bertumpuk */}
          <View
            style={{
              marginTop: -50,
              marginHorizontal: 22,
              height: 24,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              backgroundColor: 'rgba(124,92,255,0.35)',
            }}
          />

          {/* Lembar utama mengikuti tema sistem (Light / Dark) */}
          <View
            style={{
              flex: 1,
              marginTop: -12,
              backgroundColor: sheetBg,
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              paddingHorizontal: 24,
              paddingTop: 30,
              paddingBottom: Math.max(insets.bottom, 24) + 16,
            }}
          >
            <Animated.View
              key={mode}
              entering={FadeInDown.duration(260)}
              style={{ alignItems: 'center', marginBottom: 24 }}
            >
              <Text
                style={{
                  color: c.text,
                  fontFamily: fonts.numHeavy,
                  fontSize: 26,
                  letterSpacing: -0.5,
                }}
              >
                {copy[mode].title}
              </Text>
              <Text style={{ color: c.muted, fontSize: 14, marginTop: 6, textAlign: 'center' }}>
                {copy[mode].sub}
              </Text>
            </Animated.View>

            <Animated.View
              key={`form-${mode}`}
              entering={FadeIn.duration(220)}
              exiting={FadeOut.duration(120)}
              style={{ gap: 14 }}
            >
              <Input
                c={c}
                label="Alamat Email"
                value={email}
                onChangeText={setEmail}
                placeholder="nama@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
              />
              {mode === 'daftar' ? (
                <Input
                  c={c}
                  label="Nama Anda / Usaha"
                  value={name}
                  onChangeText={setName}
                  placeholder="cth. Studio Kinanthi"
                />
              ) : null}
              {mode !== 'lupa' ? (
                <PasswordInput
                  c={c}
                  label="Kata Sandi"
                  value={password}
                  onChangeText={setPassword}
                  showStrength={mode === 'daftar'}
                />
              ) : null}

              <GradientButton
                label={
                  mode === 'masuk'
                    ? 'Masuk'
                    : mode === 'daftar'
                      ? 'Daftar'
                      : 'Kirim Link Reset'
                }
                loading={busy === 'email'}
                disabled={emailDisabled}
                onPress={submitEmail}
              />

              {mode === 'masuk' ? (
                <Pressable
                  onPress={() => switchMode('lupa')}
                  style={{ alignItems: 'center', paddingVertical: 6 }}
                >
                  <Text style={{ color: c.muted, fontWeight: '600', fontSize: 13 }}>
                    Lupa kata sandi?
                  </Text>
                </Pressable>
              ) : mode === 'lupa' ? (
                <Pressable
                  onPress={() => switchMode('masuk')}
                  style={{ alignItems: 'center', paddingVertical: 6 }}
                >
                  <Text style={{ color: c.muted, fontWeight: '600', fontSize: 13 }}>
                    Kembali ke halaman masuk
                  </Text>
                </Pressable>
              ) : null}
            </Animated.View>

            {error ? <Banner text={error} kind="error" /> : null}
            {info ? <Banner text={info} kind="info" /> : null}

            {/* Pembatas & tombol sosial (Hanya Google, tanpa No HP) */}
            {mode !== 'lupa' ? (
              <View style={{ marginTop: 22, gap: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1, height: 1, backgroundColor: c.border }} />
                  <Text style={{ color: c.muted, fontSize: 12 }}>
                    {mode === 'daftar' ? 'atau daftar dengan' : 'atau masuk dengan'}
                  </Text>
                  <View style={{ flex: 1, height: 1, backgroundColor: c.border }} />
                </View>

                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <SocialButton
                    c={c}
                    label="Google"
                    loading={busy === 'google'}
                    disabled={busy !== null}
                    onPress={() => run('google', signInWithGoogle)}
                    icon={<GoogleIcon />}
                  />
                </View>
              </View>
            ) : null}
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
    <View
      style={{
        backgroundColor: c.field,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: focused ? brand.violet : c.border,
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 12,
      }}
    >
      <Text style={{ color: c.muted, fontSize: 11, fontWeight: '600', marginBottom: 2 }}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        maxLength={maxLength}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          color: c.text,
          fontSize: 15,
          fontWeight: '600',
          padding: 0,
        }}
      />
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
    <View
      style={{
        backgroundColor: c.field,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: focused ? brand.violet : c.border,
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 12,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: c.muted, fontSize: 11, fontWeight: '600', marginBottom: 2 }}>
          {label}
        </Text>
        {showStrength && value.length > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ flexDirection: 'row', gap: 3 }}>
              {[1, 2, 3].map((bar) => (
                <View
                  key={bar}
                  style={{
                    width: 14,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: bar <= strength.level ? strength.color : c.border,
                  }}
                />
              ))}
            </View>
            <Text style={{ color: strength.color, fontSize: 11, fontWeight: '700' }}>
              {strength.label}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="Minimal 6 karakter"
          placeholderTextColor={c.muted}
          secureTextEntry={!visible}
          autoCapitalize="none"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            flex: 1,
            color: c.text,
            fontSize: 15,
            fontWeight: '600',
            padding: 0,
          }}
        />
        <Pressable onPress={() => setVisible(!visible)} hitSlop={10}>
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={c.muted} />
        </Pressable>
      </View>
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
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      disabled={disabled || loading}
      style={({ pressed }) => ({
        opacity: disabled ? 0.5 : pressed ? 0.9 : 1,
        borderRadius: 16,
        overflow: 'hidden',
        marginTop: 4,
      })}
    >
      <LinearGradient
        colors={[brand.indigo, brand.violet, brand.pink]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{
          paddingVertical: 16,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>{label}</Text>
        )}
      </LinearGradient>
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
      onPress={() => {
        tap();
        onPress();
      }}
      disabled={disabled || loading}
      style={({ pressed }) => ({
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingVertical: 14,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: pressed ? c.border : c.field,
        opacity: disabled ? 0.5 : 1,
      })}
    >
      {loading ? (
        <ActivityIndicator color={c.text} />
      ) : (
        <>
          {icon}
          <Text style={{ color: c.text, fontWeight: '600', fontSize: 14 }}>{label}</Text>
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
      style={{
        marginTop: 14,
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
