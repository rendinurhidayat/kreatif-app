import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Logo } from '../../components/brand';
import { Group, GroupLabel, Hero, IconTile } from '../../components/subpage';
import { Row, SafeTop, T, type IconName } from '../../components/ui';
import { formatDate, formatRange } from '../../lib/keuangan';
import { formatTime, mapsLink } from '../../lib/kontak';
import { loadPortal, type PortalJob } from '../../lib/portal';
import { durationLabel, shootDays, statuses } from '../../lib/proyek';
import { fonts, radius, space, useColors } from '../../lib/theme';

// Halaman untuk klien, dibuka dari link tanpa perlu login
export default function Portal() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const c = useColors();
  const [result, setResult] = useState<{ key: string; job: PortalJob | null; failed: boolean }>();
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([token, attempt]);
  const job = result?.key === key ? result.job : undefined;
  const failed = result?.key === key && result.failed;
  useEffect(() => {
    let live = true;
    loadPortal(token).then(
      value => { if (live) setResult({ key, job: value, failed: false }); },
      () => { if (live) setResult({ key, job: null, failed: true }); },
    );
    return () => { live = false; };
  }, [token, key]);

  if (job === undefined) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
        <ActivityIndicator color={c.accent} />
      </View>
    );
  }

  if (job === null) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: space.xl,
          gap: space.md,
          backgroundColor: c.bg,
        }}
      >
        <Stack.Screen options={{ headerShown: false }} />
        <IconTile icon="link-outline" tone={c.surface} color={c.muted} size={64} />
        <T variant="heading">{failed ? 'Portal belum dapat dimuat' : 'Link tidak aktif'}</T>
        <T variant="muted" style={{ textAlign: 'center' }}>
          {failed ? 'Periksa koneksi, lalu coba lagi.' : 'Link ini sudah dimatikan atau salah. Minta link terbaru ke tim studio.'}
        </T>
        {failed && <Pressable onPress={()=>setAttempt(a=>a+1)}><T color={c.accent}>Coba lagi</T></Pressable>}
      </View>
    );
  }

  // Lunas tidak ditampilkan sebagai tahap kerja untuk klien
  const steps = statuses.filter((s) => s.value !== 'lunas');
  const current = Math.min(
    steps.findIndex((s) => s.value === job.status) === -1
      ? steps.length - 1
      : steps.findIndex((s) => s.value === job.status),
    steps.length - 1,
  );
  const done = job.status === 'selesai' || job.status === 'lunas';
  const maps = mapsLink(job.location, null);
  const links = (job.links ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(l => /^https?:\/\//i.test(l));

  const percent = done ? 100 : Math.round(((current + 1) / steps.length) * 100);
  const hint: Record<string, string> = {
    brief: 'Kebutuhan dan konsep sedang dikumpulkan',
    praproduksi: 'Persiapan jadwal, lokasi, dan alat',
    shooting: 'Pengambilan foto atau video',
    editing: 'Hasil sedang diedit',
    revisi: 'Perbaikan sesuai masukan',
    selesai: 'Hasil sudah jadi dan siap diambil',
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeTop />
      <ScrollView
        contentContainerStyle={{
          padding: space.lg,
          gap: space.md,
          paddingBottom: 60,
          maxWidth: 640,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        {/* Kepala: logo tim seperti Beranda */}
        <Animated.View entering={FadeInDown.duration(350)} style={{ gap: space.md }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row style={{ gap: space.sm }}>
              <Logo size={28} />
              <T style={{ fontWeight: '700' }}>{job.team}</T>
            </Row>
            <Row
              style={{
                gap: 5,
                backgroundColor: c.pastelIndigo,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: radius.pill,
              }}
            >
              <Ionicons name="eye-outline" size={14} color={c.indigo} />
              <T variant="small" color={c.indigo} style={{ fontWeight: '700' }}>
                Portal klien
              </T>
            </Row>
          </Row>
          <View style={{ gap: 2 }}>
            <T variant="title">{job.client ? 'Halo, '+job.client : job.title}</T>
            {!!job.client && <T>{job.title}</T>}
            <T variant="muted">{[job.client, job.job_type].filter(Boolean).join(' · ')}</T>
          </View>
        </Animated.View>

        {/* Progres: kartu ungu, hijau kalau sudah selesai */}
        <Animated.View entering={FadeInDown.delay(70).duration(400)}>
          <Hero colors={done ? ['#143528', '#20563F', '#286547'] : undefined}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.text, fontSize: 14 }}>STUDIO 8  /  Progres</Text>
              <View
                style={{
                  backgroundColor: 'rgba(255,255,255,0.18)',
                  borderRadius: radius.pill,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                }}
              >
                <Text style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 12 }}>
                  {done ? 'Selesai' : `Tahap ${current + 1} dari ${steps.length}`}
                </Text>
              </View>
            </Row>
            <Text style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 40 }}>{`${percent}%`}</Text>
            <Text style={{ color: '#FFFFFF', fontFamily: fonts.text, fontSize: 17, fontWeight: '700' }}>
              {done ? 'Selesai, terima kasih!' : steps[current].label}
            </Text>
            <View
              style={{
                height: 10,
                borderRadius: 5,
                backgroundColor: 'rgba(255,255,255,0.2)',
                overflow: 'hidden',
                marginTop: 4,
              }}
            >
              <View style={{ width: `${percent}%`, height: '100%', borderRadius: 5, backgroundColor: '#FFFFFF' }} />
            </View>
          </Hero>
        </Animated.View>

        {/* Langkah demi langkah */}
        <Animated.View entering={FadeInDown.delay(140).duration(400)} style={{ gap: space.sm }}>
          <GroupLabel text="Tahapan" />
          <Group style={{ padding: space.md }}>
            {steps.map((st, i) => {
              const passed = done || i < current;
              const now = !done && i === current;
              const last = i === steps.length - 1;
              return (
                <Row key={st.value} style={{ gap: space.md, alignItems: 'stretch' }}>
                  <View style={{ alignItems: 'center', width: 28 }}>
                    <View
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: passed ? c.income : now ? c.accent : c.surface,
                      }}
                    >
                      {passed ? (
                        <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                      ) : (
                        <Text style={{ color: now ? '#FFFFFF' : c.muted, fontFamily: fonts.numBold, fontSize: 12 }}>
                          {String(i + 1)}
                        </Text>
                      )}
                    </View>
                    {!last && (
                      <View
                        style={{ flex: 1, width: 2, minHeight: 12, backgroundColor: passed ? c.income : c.border }}
                      />
                    )}
                  </View>
                  <View style={{ flex: 1, paddingBottom: last ? 0 : space.md, paddingTop: 3 }}>
                    <T style={{ fontWeight: now ? '700' : '600' }} color={passed || now ? c.text : c.muted}>
                      {st.label}
                    </T>
                    {(now || (done && last)) && hint[st.value] ? (
                      <T variant="small" color={now ? c.accent : c.income}>
                        {now ? `Sedang berjalan · ${hint[st.value]}` : hint[st.value]}
                      </T>
                    ) : null}
                  </View>
                </Row>
              );
            })}
          </Group>
        </Animated.View>

        {/* Jadwal dan lokasi */}
        {(job.shoot_date || job.deadline || maps) && (
          <Animated.View entering={FadeInDown.delay(210).duration(400)} style={{ gap: space.sm }}>
            <GroupLabel text="Jadwal dan lokasi" />
            <Group>
              {job.shoot_date && (
                <Info
                  icon="camera-outline"
                  tone={c.pastelBlue}
                  color={c.accent}
                  label="Jadwal shooting"
                  value={[
                    formatRange(job.shoot_date, job.shoot_until),
                    shootDays(job) > 1 ? durationLabel(shootDays(job)) : null,
                    job.shoot_time ? `${formatTime(job.shoot_time)} WIB` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  line={!!job.deadline || !!maps}
                />
              )}
              {job.deadline && (
                <Info
                  icon="flag-outline"
                  tone={c.pastelPlum}
                  color={c.plum}
                  label="Perkiraan hasil jadi"
                  value={formatDate(job.deadline)}
                  line={!!maps}
                />
              )}
              {maps && (
                <Info
                  icon="location-outline"
                  tone={c.pastelTeal}
                  color={c.teal}
                  label="Lokasi · buka di Google Maps"
                  value={job.location!}
                  onPress={() => Linking.openURL(maps)}
                />
              )}
            </Group>
          </Animated.View>
        )}

        {/* File hasil */}
        {links.length > 0 && (
          <Animated.View entering={FadeInDown.delay(280).duration(400)} style={{ gap: space.sm }}>
            <GroupLabel text={`File hasil · ${links.length}`} />
            <Group>
              {links.map((l, i) => (
                <Info
                  key={l}
                  icon="download-outline"
                  tone={c.incomeSoft}
                  color={c.income}
                  label={`File ${i + 1}`}
                  value={l.replace(/^https?:\/\//, '')}
                  onPress={() => Linking.openURL(l.startsWith('http') ? l : `https://${l}`)}
                  line={i < links.length - 1}
                />
              ))}
            </Group>
          </Animated.View>
        )}

        <Row style={{ justifyContent: 'center', gap: 6, marginTop: space.lg }}>
          <Ionicons name="refresh" size={13} color={c.muted} />
          <T variant="small">Halaman ini selalu menampilkan progres terbaru</T>
        </Row>
        <T variant="small" style={{ textAlign: 'center' }}>
          STUDIO 8  /  Portal klien
        </T>
      </ScrollView>
    </View>
  );
}

function Info({
  icon,
  tone,
  color,
  label,
  value,
  onPress,
  line,
}: {
  icon: IconName;
  tone: string;
  color: string;
  label: string;
  value: string;
  onPress?: () => void;
  line?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        padding: space.md,
        borderBottomWidth: line ? 0.5 : 0,
        borderBottomColor: c.border,
        backgroundColor: pressed ? c.surface : 'transparent',
      })}
    >
      <IconTile icon={icon} tone={tone} color={color} />
      <View style={{ flex: 1, gap: 2 }}>
        <T variant="small">{label}</T>
        <T style={{ fontWeight: '600' }} numberOfLines={2}>
          {value}
        </T>
      </View>
      {onPress && <Ionicons name="open-outline" size={17} color={c.muted} />}
    </Pressable>
  );
}
