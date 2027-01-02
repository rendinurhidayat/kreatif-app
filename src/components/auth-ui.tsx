import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Logo } from './brand';
import { tap } from '../lib/haptic';
import { type Colors, fonts, foregroundOn, layout, radius, space, useAppearance, useColors, useIsDark } from '../lib/theme';

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const c = useColors(), dark = useIsDark(), { product, setMode } = useAppearance();
  const { width } = useWindowDimensions(), insets = useSafeAreaInsets();
  const wide = width >= layout.desktopMinWidth;
  const academy = product === 'academy';
  const hero = academy ? '#E8E1FF' : '#182A23';
  const heroInk = academy ? '#262038' : '#FAF8F2';

  return <View style={{ flex: 1, backgroundColor: c.bg }}>
    <StatusBar style={dark ? 'light' : 'dark'} />
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" bounces={false} contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + (wide ? 24 : 12), paddingBottom: insets.bottom + 24, paddingHorizontal: wide ? 32 : 16 }}>
        <View style={{ width: '100%', maxWidth: 1320, alignSelf: 'center', flex: 1, gap: wide ? 24 : 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <View style={{ width: 42, height: 42, borderRadius: radius.md, backgroundColor: '#101614', alignItems: 'center', justifyContent: 'center' }}><Logo size={36} /></View>
              <View><Text style={{ color: c.text, fontFamily: fonts.numHeavy, fontSize: 20, letterSpacing: -.6 }}>STUDIO 8</Text>
              {academy && <Text style={{ color: c.accent, fontFamily: fonts.numBold, fontSize: 11, letterSpacing: 1.6 }}>ACADEMY</Text>}</View>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Ganti tema" onPress={() => setMode(dark ? 'light' : 'dark')} style={{ width: layout.touchTarget, height: layout.touchTarget, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface }}>
              <Ionicons name={dark ? 'sunny-outline' : 'moon-outline'} color={c.text} size={20} />
            </Pressable>
          </View>
          <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', gap: wide ? 28 : 12 }}>
            {wide && <View style={{ flex: 1, minWidth: 0, minHeight: 560, backgroundColor: hero, borderRadius: 30, padding: 40, overflow: 'hidden', justifyContent: 'space-between', gap: 28 }}>
              <View style={{ width: 46, height: 4, borderRadius: 2, backgroundColor: academy ? '#6752A8' : '#FF5E23' }} />
              <View accessible={false} importantForAccessibility="no-hide-descendants" pointerEvents="none" style={{ alignItems: 'center', justifyContent: 'center', height: 260 }}>
                <View style={{ position: 'absolute', width: 246, height: 246, borderRadius: 123, borderWidth: 1, borderColor: academy ? '#B7A8EA' : '#3E594B' }}/>
                <View style={{ position: 'absolute', width: 204, height: 204, borderRadius: 42, backgroundColor: academy ? '#FFC28F' : '#2D473B', transform: [{ rotate: '-11deg' }] }}/>
                <View style={{ width: 170, height: 170, borderRadius: 36, backgroundColor: academy ? '#6752A8' : '#101614', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '8deg' }] }}>
                  {academy ? <Ionicons name="school-outline" size={84} color="#FFFFFF" /> : <Logo size={132} />}
                </View>
                <View style={{ position: 'absolute', right: '14%', top: 26, backgroundColor: academy ? '#F8F6F2' : '#FF5E23', borderRadius: 22, padding: 14 }}>
                  <Ionicons name={academy ? 'sparkles-outline' : 'camera-outline'} color="#211E2A" size={28}/>
                </View>
              </View>
              <View style={{ gap: 14, maxWidth: 460 }}>
                <Text style={{ color: heroInk, fontFamily: fonts.numHeavy, fontSize: 46, lineHeight: 55, letterSpacing: -2 }}>{academy ? 'Belajar. Berkarya. Bertumbuh.' : 'Kelola studio. Fokus berkarya.'}</Text>
                <Text style={{ color: heroInk, fontFamily: fonts.text, fontSize: 15, lineHeight: 23 }}>{academy ? 'Ruang kreatif untuk pembelajaran dan praktik peserta PKL.' : 'Jadwal produksi, tim, invoice, dan keuangan dalam satu tempat.'}</Text>
              </View>
            </View>}
            <View style={{ flex: wide ? 1 : undefined, minWidth: 0, justifyContent: 'center', alignItems: 'center', paddingVertical: wide ? 28 : 12, paddingHorizontal: wide ? 24 : 0 }}>
              <View style={{ maxWidth: 440, width: '100%', backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: wide ? 28 : 22, padding: wide ? 32 : width < 360 ? 16 : 22, gap: space.xl }}>
                <View style={{ gap: 8 }}>
                  <Text accessibilityRole="header" style={{ color: c.text, fontFamily: fonts.numHeavy, fontSize: wide ? 32 : 27, lineHeight: wide ? 40 : 34, letterSpacing: -1 }}>{title}</Text>
                  <Text style={{ color: c.muted, fontFamily: fonts.text, fontSize: 14, lineHeight: 21 }}>{subtitle}</Text>
                </View>
                {children}
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </View>;
}

export function AuthDivider({ c }: { c: Colors }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <View style={{ flex: 1, height: 1, backgroundColor: c.border }} />
    <Text style={{ color: c.muted, fontFamily: fonts.text, fontSize: 12 }}>atau</Text>
    <View style={{ flex: 1, height: 1, backgroundColor: c.border }} />
  </View>;
}

export function AuthGoogleButton({ c, onPress, loading, disabled }: { c: Colors; onPress: () => void; loading?: boolean; disabled?: boolean }) {
  return <SocialButton c={c} label="Lanjutkan dengan Google" icon={<GoogleIcon />} onPress={onPress} loading={loading} disabled={disabled} />;
}
export function AuthField({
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
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: layout.controlHeight + 4, backgroundColor: c.field, borderRadius: radius.md, borderWidth: 1, borderColor: focused ? c.accent : c.border, paddingHorizontal: 14, gap: 10 }}>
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
          style={{ flex: 1, minWidth: 0, color: c.text, fontFamily: fonts.text, fontSize: 16, paddingVertical: 14, paddingHorizontal: 0 }}
        />
      </View>
    </View>
  );
}

export function AuthPasswordField({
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

  const strength = getPasswordStrength(value, c);

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: c.text, fontFamily: fonts.text, fontSize: 13 }}>{label}</Text>
        {showStrength && value.length > 0 && <Text style={{ color: strength.color, fontSize: 12, fontWeight: '700' }}>{strength.label}</Text>}
      </View>
      <View style={{ minHeight: layout.controlHeight + 4, flexDirection: 'row', alignItems: 'center', backgroundColor: c.field, borderRadius: radius.md, borderWidth: 1, borderColor: focused ? c.accent : c.border, paddingLeft: 14, paddingRight: 4, gap: 10 }}>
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
          style={{ flex: 1, minWidth: 0, color: c.text, fontFamily: fonts.text, fontSize: 16, paddingVertical: 14, paddingHorizontal: 0 }}
        />
        <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onPress={() => setVisible(!visible)} style={{ width: layout.touchTarget, height: layout.touchTarget, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={c.muted} />
        </Pressable>
      </View>
      {showStrength && value.length > 0 && <View style={{ flexDirection: 'row', gap: 4 }}>{[1, 2, 3].map(i => <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: i <= strength.level ? strength.color : c.border }} />)}</View>}
    </View>
  );
}

function getPasswordStrength(pw: string, c: Colors): { level: number; label: string; color: string } {
  if (pw.length < 6) return { level: 1, label: 'Lemah', color: c.expense };
  const hasNum = /\d/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  if (pw.length >= 8 && hasNum && hasUpper) {
    return { level: 3, label: 'Kuat', color: c.income };
  }
  return { level: 2, label: 'Sedang', color: c.plum };
}

export function AuthPrimaryButton({
  c,
  label,
  onPress,
  disabled,
  loading,
}: {
  c: Colors;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  const fg = disabled && !loading ? c.muted : foregroundOn(c.accent);
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled || !!loading, busy: !!loading }} disabled={disabled || loading} onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => ({ minHeight: 54, borderRadius: radius.md, backgroundColor: disabled && !loading ? c.field : c.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: pressed ? 0.85 : 1 })}>
      {loading ? <ActivityIndicator color={fg} /> : <>
        <Text style={{ color: fg, fontFamily: fonts.numHeavy, fontSize: 16 }}>{label}</Text>
        <Ionicons name="arrow-forward" size={19} color={fg} />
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
        minHeight: layout.controlHeight + 4,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingVertical: 14,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: pressed ? c.field : c.surface,
        opacity: disabled ? 0.5 : 1,
      })}
    >
      {loading ? (
        <ActivityIndicator color={c.text} />
      ) : (
        <>
          {icon}
          <Text style={{ color: c.text, fontFamily: fonts.numBold, fontSize: 14 }}>{label}</Text>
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

export function AuthNotice({ c, text, kind }: { c: Colors; text: string; kind: 'error' | 'info' }) {
  const color = kind === 'error' ? c.expense : c.income;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        backgroundColor: kind === 'error' ? c.expenseSoft : c.incomeSoft,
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

