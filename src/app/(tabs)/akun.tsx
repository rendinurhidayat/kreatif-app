import { KANAE_ENABLED } from '../../lib/academy-preview-mode';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Switch, View, ScrollView, Text, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Avatar, Row, SafeTop, Segmented, T, useScrolled } from '../../components/ui';
import { avatarOf, displayName, useAuth } from '../../lib/auth';
import { changeAvatar } from '../../lib/foto';
import { tap } from '../../lib/haptic';
import { formatLongDate } from '../../lib/keuangan';
import { isEnabled, remindersSupported, setEnabled, syncReminders } from '../../lib/pengingat';
import { disablePush, enablePush, pushHint, pushState, type PushState } from '../../lib/push';
import { supabase } from '../../lib/supabase';
import { fonts, radius, space, useColors, useAppearance, type Colors } from '../../lib/theme';
import { useRole } from '../../lib/peran';
import { showAlert } from '../../lib/dialog';

type IconName = keyof typeof Ionicons.glyphMap;

export default function Akun() {
  const { session } = useAuth();
  const user = session?.user;
  const { ready, team, isOwner } = useRole();
  const c = useColors();
  const { mode, setMode } = useAppearance();
  const { width } = useWindowDimensions();
  const desktop = width >= 1200;
  const { scrolled, ...scrollProps } = useScrolled();
  const [reminders, setReminders] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [push, setPush] = useState<PushState | null>(null);
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    if (!remindersSupported) pushState().then(setPush, () => setPush('tidak-didukung'));
  }, []);

  async function togglePush(on: boolean) {
    setPushBusy(true);
    try {
      await (on ? enablePush() : disablePush());
      setPush(await pushState());
    } catch (e) {
      pushState().then(setPush, () => setPush(null));
      showAlert('Notifikasi', (e as Error).message);
    } finally {
      setPushBusy(false);
    }
  }

  useEffect(() => {
    isEnabled().then(setReminders);
  }, []);

  async function toggle(on: boolean) {
    setReminders(on);
    try {
      await setEnabled(on);
    } catch (error) {
      setReminders(false);
      await setEnabled(false);
      showAlert('Pengingat belum aktif', (error as Error).message);
    }
  }

  async function pickPhoto() {
    if (!user) return;
    setUploading(true);
    try {
      await changeAvatar(user.id);
    } catch (e) {
      showAlert('Foto gagal diunggah', (e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  function signOut() {
    showAlert('Keluar dari akun?', undefined, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: async () => {
        try { await disablePush(); } catch (e) {
          showAlert('Notifikasi belum dinonaktifkan', (e as Error).message);
          return;
        }
        const { error } = await supabase.auth.signOut();
        if (error) showAlert('Gagal keluar', error.message);
      } },
    ]);
  }

  const block = (i: number) => FadeInDown.delay(i * 70).duration(400);
  const name = displayName(user);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeTop line={scrolled} />
      <ScrollView
        style={{ flex: 1, backgroundColor: c.bg }}
        {...scrollProps}
        contentContainerStyle={{ paddingTop: space.md, paddingHorizontal: space.lg, paddingBottom: 100, gap: space.md, maxWidth: 1240, width: '100%', alignSelf: 'center' }}
      >
        {/* Judul seperti Beranda */}
        <Animated.View entering={block(0)}>
          <T variant="muted">{formatLongDate()}</T>
          <T variant="display">Akun</T>
          <T variant="small">Kelola profil, studio, dan preferensi.</T>
        </Animated.View>

        {/* PROFIL: kartu gradasi seperti kartu utama Beranda */}
        <Animated.View entering={block(1)}>
          <Pressable
            onPress={() => {
              tap();
              router.push('/profil');
            }}
            style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }] })}
          >
            <LinearGradient
              colors={['#171D1B', '#26332D', '#26332D']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ borderRadius: radius.lg + 6, overflow: 'hidden' }}
            >
              <View
                style={{
                  position: 'absolute',
                  width: 220,
                  height: 220,
                  borderRadius: 110,
                  right: -70,
                  top: -90,
                  backgroundColor: 'rgba(255,255,255,0.12)',
                }}
              />
              <Row style={{ padding: space.lg + 2, gap: space.md }}>
                <Pressable onPress={pickPhoto} hitSlop={6}>
                  <View style={{ borderRadius: 40, borderWidth: 3, borderColor: 'rgba(255,255,255,0.35)' }}>
                    <Avatar name={name} uri={avatarOf(user)} size={68} />
                  </View>
                  <View
                    style={{
                      position: 'absolute',
                      right: -2,
                      bottom: -2,
                      width: 26,
                      height: 26,
                      borderRadius: 13,
                      backgroundColor: '#FFFFFF',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {uploading ? (
                      <ActivityIndicator size="small" color="#26332D" />
                    ) : (
                      <Ionicons name="camera" size={13} color="#26332D" />
                    )}
                  </View>
                </Pressable>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text
                    style={{ color: '#FFFFFF', fontFamily: fonts.text, fontSize: 19, fontWeight: '700' }}
                    numberOfLines={1}
                  >
                    {name || 'Tanpa nama'}
                  </Text>
                  <Text
                    style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.text, fontSize: 13 }}
                    numberOfLines={1}
                  >
                    {user?.email || (user?.phone ? `+${user.phone}` : '')}
                  </Text>
                  <View
                    style={{
                      alignSelf: 'flex-start',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      marginTop: 6,
                      backgroundColor: 'rgba(255,255,255,0.18)',
                      borderRadius: radius.pill,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                    }}
                  >
                    <Ionicons name="create-outline" size={12} color="#FFFFFF" />
                    <Text style={{ color: '#FFFFFF', fontFamily: fonts.text, fontSize: 12, fontWeight: '600' }}>
                      Ubah profil
                    </Text>
                  </View>
                </View>
              </Row>
            </LinearGradient>
          </Pressable>
        </Animated.View>

        <View style={{ flexDirection: desktop ? 'row' : 'column', alignItems: 'stretch', gap: space.md }}>
        {/* STUDIO */}
        <Animated.View entering={block(2)} style={{ gap: space.sm, flex: desktop ? 1 : undefined, minWidth: 0 }}>
          <SectionLabel text="Studio" />
          <Group c={c}>
            <MenuRow
              icon="briefcase-outline"
              tone={c.pastelBlue}
              color={c.accent}
              title="Profil dan Usaha"
              subtitle="Nama, kontak, rekening, terms"
              onPress={() => router.push('/profil')}
              c={c}
            />
            <MenuRow
              icon="pricetags-outline"
              tone={c.pastelPlum}
              color={c.plum}
              title="Paket Harga"
              subtitle="Harga jasa untuk isi invoice cepat"
              onPress={() => router.push('/paket')}
              c={c}
            />
            {ready && isOwner && KANAE_ENABLED && !!team && <MenuRow icon="sparkles-outline" tone={c.pastelTeal} color={c.teal}
              title="AI Command Center" subtitle="Kanae Core dan persetujuan" onPress={() => router.push('/command-center')} c={c} />}
            {ready && isOwner && <MenuRow icon="calendar-clear-outline" tone={c.pastelBlue} color={c.accent}
              title="Booking Klien" subtitle="Form publik dan permintaan masuk" onPress={() => router.push('/booking-admin')} c={c} />}
            <MenuRow
              icon="people-outline"
              tone={c.pastelIndigo}
              color={c.indigo}
              title="Tim & Akses PKL"
              subtitle="Anggota dan undangan"
              onPress={() => router.push('/tim')}
              c={c}
            />
            <MenuRow
              icon="document-text-outline"
              tone={c.pastelTeal}
              color={c.teal}
              title="Rekapan Absensi & Logbook"
              subtitle="Pantau kehadiran dan kegiatan harian PKL"
              onPress={() => router.push('/akun/absensi')}
              c={c}
              last
            />
          </Group>
        </Animated.View>

        {/* KEUANGAN */}
        <Animated.View entering={block(3)} style={{ gap: space.sm, flex: desktop ? 1 : undefined, minWidth: 0 }}>
          <SectionLabel text="Keuangan" />
          <Group c={c}>
            <MenuRow
              icon="swap-vertical-outline"
              tone={c.incomeSoft}
              color={c.income}
              title="Hutang dan Piutang"
              subtitle="Kelola kas bon dan tagihan"
              onPress={() => router.push('/hutang')}
              c={c}
            />
            <MenuRow
              icon="bar-chart-outline"
              tone={c.pastelBlue}
              color={c.accent}
              title="Laporan dan Ekspor"
              subtitle="Analisis keuangan studio"
              onPress={() => router.push('/laporan')}
              c={c}
            />
            <MenuRow
              icon="sparkles-outline"
              tone={c.pastelIndigo}
              color={c.indigo}
              title="Asisten AI"
              subtitle="Tanya soal proyek dan keuangan"
              onPress={() => router.push('/asisten')}
              c={c}
              last
            />
          </Group>
        </Animated.View>

        </View>
        <Animated.View entering={block(4)} style={{ gap: space.sm }}>
          <SectionLabel text="Tampilan" />
          <View style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: space.lg, gap: space.sm, borderWidth: 1, borderColor: c.border }}>
            <T variant="heading">Tema STUDIO 8</T>
            <T variant="small">Preferensi disimpan di perangkat ini.</T>
            <Segmented value={mode} options={[{ value: 'dark', label: 'Gelap' }, { value: 'light', label: 'Terang' }, { value: 'system', label: 'Sistem' }]} onChange={setMode} />
          </View>
        </Animated.View>
        {/* PENGATURAN NOTIFIKASI & PENGINGAT */}
        {(push || remindersSupported) && (
          <Animated.View entering={block(4)} style={{ gap: space.sm }}>
            <SectionLabel text="Preferensi" />
            <Group c={c}>
              {push && (
                <SwitchRow
                  c={c}
                  icon="notifications-outline"
                  title="Notifikasi di HP Ini"
                  subtitle={pushHint[push]}
                  last={!remindersSupported}
                >
                  {pushBusy ? (
                    <ActivityIndicator color={c.accent} />
                  ) : (
                    <Switch
                      value={push === 'aktif'}
                      disabled={push !== 'aktif' && push !== 'mati'}
                      onValueChange={togglePush}
                      trackColor={{ true: c.accent }}
                    />
                  )}
                </SwitchRow>
              )}
              {remindersSupported && (
                <SwitchRow
                  c={c}
                  icon="alarm-outline"
                  title="Pengingat Otomatis"
                  subtitle="Shooting H-1 dan 1 jam sebelumnya. Deadline H-1 dan hari H. Hutang dan invoice saat jatuh tempo."
                  last={!reminders}
                >
                  <Switch value={reminders} onValueChange={toggle} trackColor={{ true: c.accent }} />
                </SwitchRow>
              )}
              {remindersSupported && reminders && (
                <Pressable
                  onPress={() => syncReminders(user?.id).then(() => showAlert('Pengingat diperbarui')).catch(e => showAlert('Pengingat', e.message))}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    padding: space.md,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <Ionicons name="refresh" size={15} color={c.accent} />
                  <T color={c.accent} style={{ fontWeight: '600', fontSize: 14 }}>
                    Perbarui pengingat sekarang
                  </T>
                </Pressable>
              )}
            </Group>
          </Animated.View>
        )}

        {/* KELUAR AKUN */}
        <Animated.View entering={block(5)}>
          <Pressable
            onPress={signOut}
            style={({ pressed }) => ({
              backgroundColor: c.expenseSoft,
              borderRadius: radius.lg,
              padding: space.md,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: space.sm,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Ionicons name="log-out-outline" size={18} color={c.expense} />
            <T style={{ fontWeight: '700' }} color={c.expense}>
              Keluar dari Akun
            </T>
          </Pressable>
        </Animated.View>

        <T variant="small" style={{ textAlign: 'center', marginTop: space.xs }}>
          STUDIO 8 1.0
        </T>
      </ScrollView>
    </View>
  );
}

function SectionLabel({ text }: { text: string }) {
  return (
    <T variant="small" style={{ fontWeight: '700', letterSpacing: 0.6, paddingHorizontal: 4 }}>
      {text.toUpperCase()}
    </T>
  );
}

function Group({ children, c }: { children: ReactNode; c: Colors }) {
  return (
    <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, overflow: 'hidden' }}>
      {children}
    </View>
  );
}

function MenuRow({
  icon,
  title,
  subtitle,
  onPress,
  last,
  tone,
  color,
  c,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  onPress: () => void;
  last?: boolean;
  tone: string;
  color: string;
  c: Colors;
}) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        padding: space.md,
        gap: space.md,
        borderBottomWidth: last ? 0 : 0.5,
        borderBottomColor: c.border,
        backgroundColor: pressed ? c.field : c.surface,
      })}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 12,
          backgroundColor: tone,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T style={{ fontWeight: '600', fontSize: 15 }}>{title}</T>
        <T variant="small" numberOfLines={1}>
          {subtitle}
        </T>
      </View>
      <Ionicons name="chevron-forward" size={16} color={c.muted} />
    </Pressable>
  );
}

function SwitchRow({
  icon,
  title,
  subtitle,
  last,
  children,
  c,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  last?: boolean;
  children: ReactNode;
  c: Colors;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        padding: space.md,
        gap: space.md,
        borderBottomWidth: last ? 0 : 0.5,
        borderBottomColor: c.border,
      }}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 12,
          backgroundColor: c.surface,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Ionicons name={icon} size={18} color={c.text} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T style={{ fontWeight: '600', fontSize: 15 }}>{title}</T>
        <T variant="small">{subtitle}</T>
      </View>
      {children}
    </View>
  );
}
