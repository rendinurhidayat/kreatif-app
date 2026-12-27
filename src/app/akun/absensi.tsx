import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View, Pressable, RefreshControl, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { SelfieThumb } from '../../components/selfie';
import { SubHeader } from '../../components/subpage';
import { Avatar, Chips, Empty, ErrorText, Row, SafeTop, Section, T, useScrolled } from '../../components/ui';
import { tap } from '../../lib/haptic';
import { formatDay, formatLongDate } from '../../lib/keuangan';
import { supabase } from '../../lib/supabase';
import { fonts, radius, space, useColors } from '../../lib/theme';

type AttendanceRow = {
  id: string;
  user_id: string;
  date: string;
  check_in: string | null;
  check_out: string | null;
  logbook: string | null;
  status: string;
  user_name?: string;
  avatar_url?: string | null;
  photo_path?: string | null;
  distance_m?: number | null;
};

// Jam tampilan, misal 08.05
const jam = (ts: string | null) => {
  if (!ts) return null;
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
};

export default function RekapAbsensiScreen() {
  const c = useColors();
  const { scrolled, ...scrollProps } = useScrolled();
  const [records, setRecords] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Filter tampilan (hanya menyaring daftar di layar)
  const [statusFilter, setStatusFilter] = useState<'semua' | 'tepat' | 'terlambat' | 'izin'>('semua');
  const [person, setPerson] = useState('semua');
  const [openId, setOpenId] = useState<string | null>(null);

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data: attendanceData, error: attendanceError } = await supabase
      .from('attendance')
      .select('*')
      .order('date', { ascending: false })
      .limit(50);

    if (attendanceError) {
      setError(attendanceError.message);
      setLoading(false);
      return;
    }

    // Nama dan foto diambil dari profil akun (nama di tabel anggota dipakai kalau profil kosong)
    const ids = [...new Set((attendanceData || []).map((r) => r.user_id as string))];
    const [{ data: membersData }, { data: profileData }] = await Promise.all([
      supabase.from('team_members').select('user_id, name'),
      ids.length
        ? supabase.from('profiles').select('id, full_name, avatar_url').in('id', ids)
        : Promise.resolve({ data: [] as { id: string; full_name: string | null; avatar_url: string | null }[] }),
    ]);

    const formattedRecords = (attendanceData || []).map((item) => {
      const member = membersData?.find((m) => m.user_id === item.user_id);
      const profile = profileData?.find((p) => p.id === item.user_id);
      return {
        ...item,
        user_name: profile?.full_name || member?.name || 'Anak PKL',
        avatar_url: profile?.avatar_url ?? null,
      };
    });

    setRecords(formattedRecords);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAttendance();
    }, [loadAttendance]),
  );

  const totalHadir = records.filter((r) => r.check_in && r.status !== 'terlambat').length;
  const totalTerlambat = records.filter((r) => r.status === 'terlambat').length;
  const totalSesi = records.length;
  const totalIzin = records.filter((r) => r.status === 'izin' || r.status === 'sakit').length;
  const izinPercentage = totalSesi > 0 ? (totalIzin / totalSesi) * 100 : 0;

  const hadirPercentage = totalSesi > 0 ? (totalHadir / totalSesi) * 100 : 0;
  const telatPercentage = totalSesi > 0 ? (totalTerlambat / totalSesi) * 100 : 0;

  const block = (i: number) => FadeInDown.delay(i * 70).duration(400);

  const names = [...new Set(records.map((r) => r.user_name || 'Anak PKL'))].sort();
  const shown = records.filter(
    (r) =>
      (statusFilter === 'semua' ||
        (statusFilter === 'terlambat'
          ? r.status === 'terlambat'
          : statusFilter === 'izin'
            ? r.status === 'izin' || r.status === 'sakit'
            : !!r.check_in && r.status !== 'terlambat')) &&
      (person === 'semua' || r.user_name === person),
  );
  // Dikelompokkan per tanggal, terbaru di atas
  const days = [...new Set(shown.map((r) => r.date))];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeTop line={scrolled} />
      <ScrollView
        style={{ flex: 1, backgroundColor: c.bg }}
        {...scrollProps}
        contentContainerStyle={{ paddingTop: space.md, paddingHorizontal: space.lg, paddingBottom: 60, gap: space.md }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadAttendance} tintColor={c.muted} />}
      >
        <SubHeader
          title="Rekap absensi"
          subtitle={`${formatLongDate()} · kehadiran dan logbook anak magang`}
          badge={{ icon: 'school-outline', label: 'Laporan PKL', color: c.indigo, tone: c.pastelIndigo }}
        />

        <Pressable accessibilityRole="button" onPress={() => router.push('/academy-mentor')} style={{backgroundColor:c.surface,borderRadius:radius.lg,padding:space.lg,borderWidth:1,borderColor:c.border}}><T variant="heading">STUDIO 8 Academy</T><T variant="small">Kurikulum, penugasan, dan progres pembelajaran PKL</T></Pressable>
        <ErrorText>{error}</ErrorText>

        {/* Kartu utama bergradasi seperti Beranda */}
        <Animated.View entering={block(1)}>
          <LinearGradient
            colors={['#101614', '#26332D', '#943714']}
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
            <View style={{ padding: space.lg + 2, gap: 8 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.text, fontSize: 14 }}>
                  Rasio tepat waktu
                </Text>
                <View
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.18)',
                    borderRadius: radius.pill,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 12 }}>{totalSesi} sesi</Text>
                </View>
              </Row>
              <Text style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 36 }}>
                {Math.round(hadirPercentage)}%
              </Text>

              {/* Bar rasio: hijau tepat waktu, merah terlambat */}
              <View
                style={{
                  flexDirection: 'row',
                  height: 10,
                  borderRadius: 5,
                  overflow: 'hidden',
                  backgroundColor: 'rgba(255,255,255,0.2)',
                }}
              >
                <View style={{ width: `${Math.min(100, hadirPercentage)}%`, backgroundColor: '#6EE7B7' }} />
                <View style={{ width: `${Math.min(100, izinPercentage)}%`, backgroundColor: '#FDE68A' }} />
                <View style={{ width: `${Math.min(100, telatPercentage)}%`, backgroundColor: '#FCA5A5' }} />
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  marginTop: space.sm,
                  backgroundColor: 'rgba(255,255,255,0.12)',
                  borderRadius: radius.md,
                  paddingVertical: space.md,
                }}
              >
                <HeroMini dot="#6EE7B7" label="Tepat waktu" value={String(totalHadir)} />
                <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.18)' }} />
                <HeroMini dot="#FCA5A5" label="Terlambat" value={String(totalTerlambat)} />
                <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.18)' }} />
                <HeroMini dot="#FDE68A" label="Izin/sakit" value={String(totalIzin)} />
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Filter */}
        {records.length > 0 && (
          <Animated.View entering={block(2)} style={{ gap: space.sm }}>
            <Chips
              scroll
              options={[
                { value: 'semua', label: 'Semua status' },
                { value: 'tepat', label: 'Tepat waktu' },
                { value: 'terlambat', label: 'Terlambat' },
                { value: 'izin', label: 'Izin / sakit' },
              ]}
              value={statusFilter}
              onChange={setStatusFilter}
            />
            {names.length > 1 && (
              <Chips
                scroll
                options={[{ value: 'semua', label: 'Semua anak' }, ...names.map((n) => ({ value: n, label: n }))]}
                value={person}
                onChange={setPerson}
              />
            )}
          </Animated.View>
        )}

        {/* Daftar per tanggal */}
        <Animated.View entering={block(3)} style={{ gap: space.sm }}>
          {records.length === 0 && !loading ? (
            <Empty icon="document-text-outline" text="Belum ada data absensi yang masuk." />
          ) : shown.length === 0 ? (
            <Empty icon="funnel-outline" text="Tidak ada data yang cocok dengan filter." />
          ) : (
            days.map((day) => {
              const list = shown.filter((r) => r.date === day);
              return (
                <View key={day} style={{ gap: space.sm }}>
                  <Section title={`${formatDay(day)} · ${list.length}`} />
                  {list.map((item) => {
                    const tone =
                      item.status === 'terlambat'
                        ? { color: c.expense, soft: c.expenseSoft, label: 'Terlambat' }
                        : item.status === 'izin'
                          ? { color: c.warning, soft: c.warning + '22', label: 'Izin' }
                          : item.status === 'sakit'
                            ? { color: c.plum, soft: c.pastelPlum, label: 'Sakit' }
                            : {
                                color: c.income,
                                soft: c.incomeSoft,
                                label: item.status === 'hadir' ? 'Tepat waktu' : item.status,
                              };
                    const leave = item.status === 'izin' || item.status === 'sakit';
                    const open = openId === item.id;
                    const masuk = jam(item.check_in);
                    const pulang = jam(item.check_out);
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => {
                          tap();
                          setOpenId(open ? null : item.id);
                        }}
                        style={({ pressed }) => ({
                          gap: space.sm,
                          padding: 14,
                          borderRadius: radius.lg,
                          borderWidth: 1,
                          borderColor: c.border,
                          opacity: pressed ? 0.75 : 1,
                        })}
                      >
                        <Row style={{ gap: space.md }}>
                          <Avatar name={item.user_name || '?'} uri={item.avatar_url} size={38} />
                          <View style={{ flex: 1, gap: 2 }}>
                            <T style={{ fontWeight: '600' }} numberOfLines={1}>
                              {item.user_name}
                            </T>
                            {leave ? (
                              <T variant="small">Tidak masuk hari ini</T>
                            ) : (
                              <Row style={{ gap: 10 }}>
                                <Row style={{ gap: 3 }}>
                                  <Ionicons name="log-in-outline" size={13} color={c.income} />
                                  <T variant="small">{masuk ?? '–'}</T>
                                </Row>
                                <Row style={{ gap: 3 }}>
                                  <Ionicons name="log-out-outline" size={13} color={pulang ? c.expense : c.muted} />
                                  <T variant="small">{pulang ?? 'Belum pulang'}</T>
                                </Row>
                              </Row>
                            )}
                          </View>
                          <View
                            style={{
                              paddingHorizontal: 9,
                              paddingVertical: 3,
                              borderRadius: radius.pill,
                              backgroundColor: tone.soft,
                            }}
                          >
                            <T variant="small" color={tone.color} style={{ fontWeight: '700', fontSize: 11.5 }}>
                              {tone.label}
                            </T>
                          </View>
                        </Row>
                        <Row
                          style={{
                            gap: 8,
                            alignItems: 'flex-start',
                            backgroundColor: c.surface,
                            borderRadius: radius.md,
                            padding: 10,
                          }}
                        >
                          <Ionicons
                            name="book-outline"
                            size={14}
                            color={item.logbook ? c.accent : c.muted}
                            style={{ marginTop: 2 }}
                          />
                          <T
                            variant="small"
                            color={item.logbook ? c.text : c.muted}
                            numberOfLines={open ? undefined : 2}
                            style={{ flex: 1 }}
                          >
                            {item.logbook || 'Belum ada catatan kegiatan.'}
                          </T>
                          {item.logbook && item.logbook.length > 80 ? (
                            <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={c.muted} />
                          ) : null}
                        </Row>
                        {open && !leave && (item.photo_path || item.distance_m != null) ? (
                          <Row style={{ gap: space.md }}>
                            {item.photo_path ? <SelfieThumb path={item.photo_path} size={64} /> : null}
                            <View style={{ flex: 1, gap: 4 }}>
                              <Row style={{ gap: 5 }}>
                                <Ionicons name="camera-outline" size={14} color={c.muted} />
                                <T variant="small">{item.photo_path ? 'Selfie saat absen masuk' : 'Tanpa foto'}</T>
                              </Row>
                              {item.distance_m != null && (
                                <Row style={{ gap: 5 }}>
                                  <Ionicons name="location-outline" size={14} color={c.muted} />
                                  <T variant="small">{`${item.distance_m} m dari studio`}</T>
                                </Row>
                              )}
                            </View>
                          </Row>
                        ) : null}
                        {!open && !leave && item.photo_path ? (
                          <Row style={{ gap: 5 }}>
                            <Ionicons name="camera-outline" size={13} color={c.muted} />
                            <T variant="small" style={{ fontSize: 12 }}>
                              Ketuk untuk lihat selfie dan lokasi
                            </T>
                          </Row>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              );
            })
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

function HeroMini({ dot, label, value }: { dot: string; label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: dot }} />
        <Text style={{ color: 'rgba(255,255,255,0.7)', fontFamily: fonts.text, fontSize: 11.5 }}>{label}</Text>
      </View>
      <Text style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 16 }}>{value}</Text>
    </View>
  );
}
