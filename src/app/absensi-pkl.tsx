import { ACADEMY_ENABLED } from '../lib/academy-preview-mode';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, Text, TextInput, View, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';

import {
  Avatar,
  Button,
  Chips,
  Empty,
  ErrorText,
  Num,
  Row,
  SafeTop,
  Segmented,
  T,
  useScrolled,
} from '../components/ui';
import { AcademyLive } from '../components/academy-live';
import { PklNavigation, type PklTab } from '../components/pkl-navigation';
import { PklTugas } from '../components/pkltugas';
import { SelfieThumb } from '../components/selfie';
import { disablePush } from '../lib/push';
import { uploadSelfie } from '../lib/absenfoto';
import { absenWindow, jakartaDate, validateGps, withDeadline } from '../lib/attendance-proof';
import { useAuth, displayName, avatarOf } from '../lib/auth';
import { changeAvatar } from '../lib/foto';
import { success, tap } from '../lib/haptic';
import { formatDay, formatLongDate, monthShort } from '../lib/keuangan';
import { supabase } from '../lib/supabase';
import { fonts, radius, space, useColors } from '../lib/theme';
import { showAlert } from '../lib/dialog';

const sisa = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} jam ${m % 60} mnt` : `${m} mnt`);

const LEAVE_LABEL: Record<string, string> = { izin: 'Izin', sakit: 'Sakit' };

const TASK_CATEGORIES = ['Desain/Editing', 'Pemotretan', 'Coding/Web', 'Lainnya'];

// Jam tampilan, misal 08.05
const jam = (ts: string | null | undefined) => {
  if (!ts) return '–';
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
};

export default function AbsensiPklScreen() {
  const c = useColors();
  const { session } = useAuth();
  const user = session?.user;
  const { scrolled, ...scrollProps } = useScrolled();

  // Navigasi menu utama: 'absen' (Absensi), 'tugas' (Tugas & jadwal), 'logbook' (Logbook Harian), 'history' (Riwayat)
  const { view }=useLocalSearchParams<{view?:string}>();
  const [legacyTab, setLegacyTab] = useState<PklTab>('absen');
  const activeTab:PklTab=ACADEMY_ENABLED?(view==='academy'||view==='tugas'||view==='logbook'||view==='history'?view:'absen'):legacyTab;
  const [academyOpened,setAcademyOpened]=useState(ACADEMY_ENABLED&&view==='academy');
  const changeTab=(tab:PklTab)=>{
    if(ACADEMY_ENABLED){if(tab==='academy'||activeTab==='academy')setAcademyOpened(true);router.setParams({view:tab});}
    else if(tab!=='academy')setLegacyTab(tab);
  };
  const [openTasks, setOpenTasks] = useState(0);
  const [tugasKey, setTugasKey] = useState(0);
  const [avatarBusy, setAvatarBusy] = useState(false);
  // Bulan yang dilihat di Riwayat, misal 2026-10
  const [historyMonth, setHistoryMonth] = useState(jakartaDate().slice(0, 7));

  const [todayRecord, setTodayRecord] = useState<any>(null);
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [logbook, setLogbook] = useState('');
  const [taskCategory, setTaskCategory] = useState('Desain/Editing');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  // State GPS & Kamera
  const [locationValid, setLocationValid] = useState(false);
  const [distanceText, setDistanceText] = useState('Ketuk untuk memeriksa lokasi GPS.');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [checkingGps, setCheckingGps] = useState(false);
  const checkInLock = useRef(false);
  const gpsRequest = useRef(0);

  // Izin / sakit
  const [leaveKind, setLeaveKind] = useState<'izin' | 'sakit' | null>(null);
  const [leaveReason, setLeaveReason] = useState('');

  // Jam berjalan supaya status buka/tutup absen ikut berubah tanpa memuat ulang
  const [clock, setClock] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const currentDate = jakartaDate(clock);

  const loadAttendanceData = useCallback(async () => {
    const { data, error } = await supabase
      .from('attendance')
      .select('*')
      .eq('user_id', user?.id)
      .eq('date', currentDate)
      .maybeSingle();
    if (error) { setError(error.message); return; }

    setTodayRecord(data ?? null);
    setLogbook(data?.logbook ?? '');
  }, [user?.id, currentDate]);

  const loadAttendanceHistory = useCallback(async () => {
    const { data, error } = await supabase
      .from('attendance')
      .select('*')
      .eq('user_id', user?.id)
      .order('date', { ascending: false });

    if (!error && data) {
      setHistoryList(data);
    }
  }, [user?.id]);

  // Tarik layar ke bawah untuk memuat ulang data dan GPS
  async function refreshAll() {
    setRefreshing(true);
    setTugasKey((k) => k + 1);
    await Promise.all([loadAttendanceData(), loadAttendanceHistory()]);
    setRefreshing(false);
  }

  // Check GPS on explicit user action and repeat just before submitting attendance.
  const verifyGpsLocation = useCallback(async () => {
    const request = ++gpsRequest.current;
    setCheckingGps(true);
    setLocationValid(false);
    try {
      let coords: { latitude: number; longitude: number; accuracy: number | null };
      if (Platform.OS === 'web') {
        // Expo SDK 58 web uses maximumAge: Infinity. Check-in needs a fresh fix.
        if (typeof navigator === 'undefined' || !navigator.geolocation) throw new Error('GPS tidak didukung browser.');
        const position = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { maximumAge: 0, timeout: 20000, enableHighAccuracy: true }));
        coords = position.coords;
      } else {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          if (request === gpsRequest.current) setDistanceText('Izin akses GPS ditolak. Buka pengaturan perangkat.');
          return null;
        }
        coords = (await withDeadline(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest }), 20000)).coords;
      }
      if (request !== gpsRequest.current) return null;
      const result = validateGps(coords.latitude, coords.longitude, coords.accuracy);
      setLocationValid(!!result.point);
      setDistanceText(result.message);
      return result.point;
    } catch (e) {
      const denied = typeof e === 'object' && e !== null && 'code' in e && e.code === 1;
      if (request === gpsRequest.current) setDistanceText(denied ? 'Izin akses GPS ditolak. Buka pengaturan perangkat.' : 'Gagal mendeteksi GPS. Periksa izin/lokasi lalu coba lagi.');
      return null;
    } finally {
      if (request === gpsRequest.current) setCheckingGps(false);
    }
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    let live = true;
    void Promise.resolve().then(() => {
      if (live) void Promise.all([loadAttendanceData(), loadAttendanceHistory()]);
    });
    return () => { live = false; };
  }, [user?.id, loadAttendanceData, loadAttendanceHistory]);

  // 📸 Kamera Selfie Wajah
  async function captureSelfiePhoto() {
    try {
      const permission = Platform.OS === 'web' ? null : await ImagePicker.requestCameraPermissionsAsync();
      if (permission && !permission.granted) {
        showAlert('Izin Kamera', 'Aplikasi memerlukan akses kamera untuk verifikasi wajah.');
        return;
      }

      let result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        cameraType: ImagePicker.CameraType.front,
      });

      if (!result.canceled && result.assets[0]?.uri) {
        setPhotoUri(result.assets[0].uri);
      }
    } catch {
      showAlert('Gagal', 'Terjadi kendala saat menginisialisasi kamera.');
    }
  }

  // ⏰ Proses Check-In
  async function handleCheckInProcess() {
    if (!user || checkInLock.current || todayRecord || loading) return;
    if (!photoUri) {
      showAlert('Foto Wajib', 'Wajib mengambil foto selfie wajah sebelum melakukan Check-In.');
      return;
    }

    const now = new Date();
    const slot = absenWindow(now);
    if (slot.state === 'belum-buka') {
      showAlert('Absen belum dibuka', `Absen masuk dibuka jam 09.00 WIB (${sisa(slot.minutes)} lagi).`);
      return;
    }
    if (slot.state === 'tutup') {
      showAlert(
        'Absen sudah ditutup',
        'Absen masuk hanya bisa jam 09.00 – 10.30 WIB. Kalau berhalangan, kirim izin atau sakit.',
      );
      return;
    }

    checkInLock.current = true;
    setLoading(true);
    setError(null);
    try {
      const gps = await verifyGpsLocation();
      if (!gps) throw new Error('Lokasi belum valid. Periksa GPS dan coba lagi.');
      const confirmedAt = new Date();
      if (absenWindow(confirmedAt).state !== 'buka') throw new Error('Jam absen masuk sudah ditutup.');
      const photoPath = await uploadSelfie(user.id, jakartaDate(confirmedAt), photoUri);
      if (!photoPath) throw new Error('Foto gagal diunggah. Absen belum dicatat; coba lagi.');
      const { error } = await supabase.from('attendance').insert({
        user_id: user.id,
        date: jakartaDate(confirmedAt),
        check_in: confirmedAt.toISOString(),
        status: 'hadir',
        photo_path: photoPath,
        lat: gps.lat,
        lng: gps.lng,
        distance_m: gps.distance,
      });
      if (error) throw error;
      success();
      setPhotoUri(null);
      await Promise.all([loadAttendanceData(), loadAttendanceHistory()]);
      showAlert('Sukses', 'Absen masuk berhasil divalidasi.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      checkInLock.current = false;
      setLoading(false);
    }
  }

  // 🤒 Izin / Sakit: bisa dikirim kapan saja hari itu selama belum absen, wajib ada alasan
  async function handleLeaveRequest() {
    if (!user || !leaveKind || loading || checkInLock.current) return;
    if (todayRecord) {
      showAlert('Sudah tercatat', 'Kehadiran hari ini sudah tercatat.');
      return;
    }
    if (!leaveReason.trim()) {
      showAlert('Alasan wajib', `Tuliskan alasan ${LEAVE_LABEL[leaveKind].toLowerCase()} supaya owner tahu.`);
      return;
    }

    setLoading(true);
    const { error } = await supabase.from('attendance').insert({
      user_id: user.id,
      date: currentDate,
      status: leaveKind,
      logbook: `[${LEAVE_LABEL[leaveKind]}] ${leaveReason.trim()}`,
    });

    setLoading(false);
    if (error) setError(error.message);
    else {
      success();
      setLeaveKind(null);
      setLeaveReason('');
      showAlert('Terkirim', `${LEAVE_LABEL[leaveKind]} hari ini sudah tercatat dan bisa dilihat owner.`);
      loadAttendanceData();
      loadAttendanceHistory();
    }
  }

  // 📝 Proses Check-Out Saja
  async function handleCheckOutProcess() {
    if (!todayRecord) return;
    setLoading(true);

    const { error } = await supabase
      .from('attendance')
      .update({
        check_out: new Date().toISOString(),
      })
      .eq('id', todayRecord.id);

    setLoading(false);
    if (error) setError(error.message);
    else {
      success();
      showAlert('Berhasil', 'Absen pulang berhasil dicatat.');
      loadAttendanceData();
      loadAttendanceHistory();
    }
  }

  // 📋 Simpan Logbook Terpisah
  async function handleSaveLogbook() {
    if (!todayRecord) {
      showAlert('Belum Absen', 'Lakukan Absen Masuk terlebih dahulu sebelum mengisi logbook harian.');
      return;
    }
    if (LEAVE_LABEL[todayRecord.status]) {
      showAlert('Tidak perlu logbook', 'Hari ini kamu tercatat izin/sakit, jadi logbook tidak perlu diisi.');
      return;
    }
    if (!logbook.trim()) {
      showAlert('Logbook Kosong', 'Harap isi rincian kegiatan tugas hari ini.');
      return;
    }

    setLoading(true);
    const formattedLogbook = `[${taskCategory}] ${logbook.trim()}`;
    const { error } = await supabase
      .from('attendance')
      .update({
        logbook: formattedLogbook,
      })
      .eq('id', todayRecord.id);

    setLoading(false);
    if (error) setError(error.message);
    else {
      success();
      showAlert('Berhasil', 'Laporan logbook harian berhasil dikirim dan tersimpan untuk rekapan owner.');
      loadAttendanceData();
      loadAttendanceHistory();
    }
  }

  function calculateDuration(checkIn: string, checkOut: string) {
    if (!checkIn || !checkOut) return '-';
    const diff = new Date(checkOut).getTime() - new Date(checkIn).getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}j ${minutes}m`;
  }

  // Ganti foto profil langsung dari portal
  async function handlePickAvatar() {
    if (!user) return;
    setAvatarBusy(true);
    try {
      const url = await changeAvatar(user.id);
      if (url) {
        success();
        await supabase.auth.refreshSession();
      }
    } catch (e) {
      showAlert('Foto gagal diunggah', (e as Error).message);
    } finally {
      setAvatarBusy(false);
    }
  }

  function handleSignOutSession() {
    showAlert('Keluar Akun', 'Akhiri sesi aktif dan kembali ke halaman login?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluar',
        style: 'destructive',
        onPress: async () => {
          try { await disablePush(); } catch (e) {
            showAlert('Notifikasi belum dinonaktifkan', (e as Error).message);
            return;
          }
          const { error } = await supabase.auth.signOut();
          if (error) { showAlert('Gagal keluar', error.message); return; }
          router.replace('/');
        },
      },
    ]);
  }

  const totalHadir = historyList.filter((i) => i.check_in).length;
  const totalTelat = historyList.filter((i) => i.status === 'terlambat').length;

  // Riwayat per bulan: bulan yang punya catatan, terbaru dulu
  const historyMonths = [...new Set([jakartaDate().slice(0, 7), ...historyList.map((i) => String(i.date).slice(0, 7))])]
    .sort()
    .reverse();
  const monthList = historyList.filter((i) => String(i.date).startsWith(historyMonth));

  const name = displayName(user);
  const checkedIn = !!todayRecord?.check_in;
  const checkedOut = !!todayRecord?.check_out;
  const late = todayRecord?.status === 'terlambat';
  const onLeave = !!todayRecord && !!LEAVE_LABEL[todayRecord.status];
  const slot = absenWindow(clock);
  const block = (i: number) => FadeInDown.delay(i * 70).duration(400);
  // Kartu utama ungu seperti Beranda; merah kalau belum absen dan lokasi di luar studio
  const heroColors: [string, string, string] = onLeave
    ? ['#B45309', '#D97706', '#F59E0B']
    : !checkedIn && (slot.state === 'tutup' || (!checkingGps && !locationValid))
      ? ['#B91C1C', '#DC2626', '#F43F5E']
      : ['#101614', '#26332D', '#943714'];

  const statusTone = (status: string) =>
    status === 'terlambat'
      ? { color: c.expense, soft: c.expenseSoft, label: 'Terlambat' }
      : status === 'izin'
        ? { color: c.warning, soft: c.warning + '22', label: 'Izin' }
        : status === 'sakit'
          ? { color: c.plum, soft: c.pastelPlum, label: 'Sakit' }
          : { color: c.income, soft: c.incomeSoft, label: status === 'hadir' ? 'Tepat waktu' : status };

  const statusPill = (status: string) => {
    const tone = statusTone(status);
    return (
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
    );
  };

  // Langkah sebelum absen masuk: lokasi lalu foto
  const step = (doneStep: boolean, n: number, title: string, hint: string, actionable = false) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        paddingVertical: 10,
      }}
    >
      <View
        style={{
          width: 30,
          height: 30,
          borderRadius: 15,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: doneStep ? c.income : c.surface,
        }}
      >
        {doneStep ? (
          <Ionicons name="checkmark" size={17} color="#FFFFFF" />
        ) : (
          <Num size={13} weight="bold" color={c.muted}>
            {String(n)}
          </Num>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <T style={{ fontWeight: '600' }}>{title}</T>
        <T variant="small" numberOfLines={2}>
          {hint}
        </T>
      </View>
      {actionable && <Ionicons name="chevron-forward" size={16} color={c.muted} />}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeTop line={scrolled} />
      {ACADEMY_ENABLED&&<View style={{paddingHorizontal:space.lg,paddingTop:space.sm,paddingBottom:space.xs,gap:6}}><T variant="label">STUDIO 8 · Portal PKL</T><PklNavigation value={activeTab} onChange={changeTab} openTasks={openTasks}/></View>}
      {ACADEMY_ENABLED&&(academyOpened||activeTab==='academy')&&<View style={{flex:1,display:activeTab==='academy'?'flex':'none'}}><AcademyLive onExit={()=>changeTab('absen')}/></View>}
      <ScrollView
        style={{ flex: 1, backgroundColor: c.bg, display:ACADEMY_ENABLED&&activeTab==='academy'?'none':'flex' }}
        {...scrollProps}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: space.md, paddingHorizontal: space.lg, paddingBottom: 140, gap: space.md }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshAll} tintColor={c.muted} />}
      >
        {/* Header sama seperti Beranda */}
        <Animated.View entering={block(0)}>
          <Row style={{ justifyContent: 'space-between', marginBottom: space.xs }}>
            <View style={{ flex: 1 }}>
              <T variant="muted">{formatLongDate()}</T>
              <T variant="title" numberOfLines={1}>
                Halo, {name.split(' ')[0] || 'teman'}
              </T>
              <T variant="small">{ACADEMY_ENABLED?'Kehadiran dan kegiatan harian':'Portal magang'}</T>
            </View>
            <Row style={{ gap: space.sm }}>
              <Pressable
                onPress={handleSignOutSession}
                hitSlop={6}
                style={({ pressed }) => ({
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: c.expenseSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Ionicons name="log-out-outline" size={19} color={c.expense} />
              </Pressable>
              <Pressable onPress={handlePickAvatar} hitSlop={6} accessibilityLabel="Ganti foto profil">
                <Avatar name={name} uri={avatarOf(user)} />
                <View
                  style={{
                    position: 'absolute',
                    right: -3,
                    bottom: -3,
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: c.bg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {avatarBusy ? (
                    <ActivityIndicator size="small" color={c.accent} style={{ transform: [{ scale: 0.6 }] }} />
                  ) : (
                    <Ionicons name="camera" size={11} color={c.accent} />
                  )}
                </View>
              </Pressable>
            </Row>
          </Row>
        </Animated.View>

        {/* Kartu utama: status hari ini, GPS, dan ringkasan */}
        <Animated.View entering={block(1)}>
          <LinearGradient
            colors={heroColors}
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
                  STUDIO 8  /  Kehadiran hari ini
                </Text>
                <Pressable
                  onPress={() => {
                    tap();
                    verifyGpsLocation();
                  }}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    backgroundColor: 'rgba(255,255,255,0.18)',
                    borderRadius: radius.pill,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  {checkingGps ? (
                    <ActivityIndicator size="small" color="#FFFFFF" style={{ transform: [{ scale: 0.7 }] }} />
                  ) : (
                    <Ionicons name="locate" size={14} color="#FFFFFF" />
                  )}
                  <Text style={{ color: '#FFFFFF', fontFamily: fonts.text, fontSize: 12, fontWeight: '700' }}>
                    Cek GPS
                  </Text>
                </Pressable>
              </Row>

              <Text style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 30 }}>
                {onLeave
                  ? `${LEAVE_LABEL[todayRecord.status]} hari ini`
                  : checkedOut
                    ? 'Sudah pulang'
                    : checkedIn
                      ? `Masuk ${jam(todayRecord.check_in)}`
                      : slot.state === 'tutup'
                        ? 'Absen ditutup'
                        : 'Belum absen'}
              </Text>

              <Row style={{ gap: 6 }}>
                <Ionicons
                  name={locationValid ? 'location' : 'location-outline'}
                  size={15}
                  color={locationValid ? '#A7F3D0' : '#FECACA'}
                />
                <Text
                  style={{ color: 'rgba(255,255,255,0.85)', fontFamily: fonts.text, fontSize: 13, flex: 1 }}
                  numberOfLines={2}
                >
                  {checkingGps ? 'Memindai posisi GPS...' : distanceText}
                </Text>
              </Row>
              <Row style={{ gap: 6 }}>
                <Ionicons name="time-outline" size={15} color="#FDE047" />
                <Text style={{ color: 'rgba(255,255,255,0.85)', fontFamily: fonts.text, fontSize: 13 }}>
                  Jam absen <Text style={{ color: '#FDE047', fontWeight: '700' }}>09.00 – 10.30 WIB</Text>
                  {!checkedIn && !onLeave
                    ? slot.state === 'buka'
                      ? ` · tutup ${sisa(slot.minutes)} lagi`
                      : slot.state === 'belum-buka'
                        ? ` · buka ${sisa(slot.minutes)} lagi`
                        : ' · sudah ditutup'
                    : ''}
                </Text>
              </Row>

              <View
                style={{
                  flexDirection: 'row',
                  marginTop: space.sm,
                  backgroundColor: 'rgba(255,255,255,0.12)',
                  borderRadius: radius.md,
                  paddingVertical: space.md,
                }}
              >
                <HeroMini icon="calendar-outline" label="Total masuk" value={`${totalHadir} hari`} />
                <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.18)' }} />
                <HeroMini icon="alert-circle-outline" label="Terlambat" value={`${totalTelat} kali`} />
                <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.18)' }} />
                <HeroMini
                  icon="hourglass-outline"
                  label="Durasi"
                  value={checkedOut ? calculateDuration(todayRecord.check_in, todayRecord.check_out) : '–'}
                />
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Menu Absen, Logbook, Riwayat */}
        {!ACADEMY_ENABLED&&<Animated.View entering={block(2)}>
          <Segmented
            value={activeTab}
            onChange={changeTab}
            options={[
              { value: 'absen', label: 'Absen' },
              { value: 'tugas', label: openTasks > 0 ? `Tugas · ${openTasks}` : 'Tugas' },
              { value: 'logbook', label: 'Logbook' },
              { value: 'history', label: 'Riwayat' },
            ]}
          />
        </Animated.View>}

        {/* TAB 1: ABSENSI & GPS */}
        {activeTab === 'absen' && (
          <Animated.View
            entering={block(3)}
            style={{ gap: space.md, borderWidth: 1, borderColor: c.border, borderRadius: radius.lg, padding: space.lg }}
          >
            {onLeave ? (
              <View style={{ gap: space.md, alignItems: 'center', paddingVertical: space.sm }}>
                <View
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 32,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: statusTone(todayRecord.status).soft,
                  }}
                >
                  <Ionicons
                    name={todayRecord.status === 'sakit' ? 'medkit-outline' : 'document-text-outline'}
                    size={28}
                    color={statusTone(todayRecord.status).color}
                  />
                </View>
                <T variant="heading">Kamu tercatat {LEAVE_LABEL[todayRecord.status].toLowerCase()} hari ini</T>
                {todayRecord.logbook ? (
                  <T variant="muted" style={{ textAlign: 'center' }}>
                    {todayRecord.logbook}
                  </T>
                ) : null}
                <T variant="small" style={{ textAlign: 'center' }}>
                  Owner sudah bisa melihat ini di rekap absensi. Semoga lekas beres!
                </T>
              </View>
            ) : !checkedIn ? (
              <>
                <T variant="heading">Absen masuk</T>
                <View>
                  {step(
                    slot.state === 'buka',
                    1,
                    'Jam absen 09.00 – 10.30 WIB',
                    slot.state === 'buka'
                      ? `Dibuka, tutup ${sisa(slot.minutes)} lagi`
                      : slot.state === 'belum-buka'
                        ? `Belum dibuka, ${sisa(slot.minutes)} lagi`
                        : 'Sudah ditutup untuk hari ini',
                  )}
                  <View style={{ height: 0.5, backgroundColor: c.border, marginLeft: 42 }} />
                  <Pressable accessibilityRole="button" accessibilityLabel="Periksa lokasi GPS"
                    disabled={checkingGps || loading} onPress={() => { void verifyGpsLocation(); }}>
                    {step(locationValid, 2, 'Berada di area studio',
                      checkingGps ? 'Memindai posisi GPS...' : distanceText, !checkingGps && !loading)}
                  </Pressable>
                  <View style={{ height: 0.5, backgroundColor: c.border, marginLeft: 42 }} />
                  {step(
                    !!photoUri,
                    3,
                    'Foto selfie wajah',
                    photoUri
                      ? 'Foto siap. Ketuk foto untuk mengulang.'
                      : 'Ketuk lingkaran di bawah untuk membuka kamera',
                  )}
                </View>

                {slot.state !== 'tutup' && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Ambil foto selfie"
                    disabled={loading}
                    onPress={captureSelfiePhoto}
                    style={({ pressed }) => ({
                      alignSelf: 'center',
                      width: 132,
                      height: 132,
                      borderRadius: 66,
                      padding: 4,
                      borderWidth: 3,
                      borderColor: photoUri ? c.income : c.accent,
                      borderStyle: photoUri ? 'solid' : 'dashed',
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    })}
                  >
                    <View
                      style={{
                        flex: 1,
                        borderRadius: 62,
                        overflow: 'hidden',
                        backgroundColor: c.surface,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {photoUri ? (
                        <Image source={{ uri: photoUri }} style={{ width: '100%', height: '100%' }} />
                      ) : (
                        <View style={{ alignItems: 'center', gap: 4 }}>
                          <Ionicons name="camera" size={30} color={c.accent} />
                          <T variant="small" style={{ fontWeight: '700', fontSize: 12 }}>
                            Foto wajah
                          </T>
                        </View>
                      )}
                    </View>
                  </Pressable>
                )}

                <Button
                  title={
                    slot.state === 'belum-buka'
                      ? 'Absen dibuka jam 09.00'
                      : slot.state === 'tutup'
                        ? 'Absen sudah ditutup'
                        : !locationValid
                          ? 'Lokasi belum valid'
                          : !photoUri
                            ? 'Ambil foto wajah dulu'
                            : 'Absen masuk sekarang'
                  }
                  icon={slot.state === 'buka' && locationValid && photoUri ? 'finger-print-outline' : undefined}
                  variant="accent"
                  onPress={handleCheckInProcess}
                  loading={loading}
                  disabled={slot.state !== 'buka' || checkingGps || !locationValid || !photoUri || loading}
                />

                {/* Berhalangan hadir: izin atau sakit dengan alasan */}
                <View style={{ height: 0.5, backgroundColor: c.border }} />
                <View style={{ gap: space.sm }}>
                  <T style={{ fontWeight: '600' }}>Tidak bisa datang hari ini?</T>
                  <Row style={{ gap: space.sm }}>
                    {(['izin', 'sakit'] as const).map((k) => {
                      const active = leaveKind === k;
                      const tone = statusTone(k);
                      return (
                        <Pressable
                          key={k}
                          onPress={() => {
                            tap();
                            setLeaveKind(active ? null : k);
                          }}
                          style={({ pressed }) => ({
                            flex: 1,
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            paddingVertical: 12,
                            borderRadius: radius.md,
                            borderWidth: 1.5,
                            borderColor: active ? tone.color : c.border,
                            backgroundColor: active ? tone.soft : 'transparent',
                            opacity: pressed ? 0.7 : 1,
                          })}
                        >
                          <Ionicons
                            name={k === 'sakit' ? 'medkit-outline' : 'document-text-outline'}
                            size={17}
                            color={active ? tone.color : c.muted}
                          />
                          <T style={{ fontWeight: '700' }} color={active ? tone.color : c.text}>
                            {LEAVE_LABEL[k]}
                          </T>
                        </Pressable>
                      );
                    })}
                  </Row>
                  {leaveKind && (
                    <Animated.View entering={FadeInDown.duration(250)} style={{ gap: space.sm }}>
                      <TextInput
                        placeholder={
                          leaveKind === 'sakit'
                            ? 'Keterangan sakit, misal: demam sejak kemarin'
                            : 'Alasan izin, misal: ujian sekolah'
                        }
                        placeholderTextColor={c.muted}
                        multiline
                        value={leaveReason}
                        onChangeText={setLeaveReason}
                        style={{
                          backgroundColor: c.surface,
                          color: c.text,
                          borderRadius: radius.md,
                          padding: space.md,
                          minHeight: 80,
                          textAlignVertical: 'top',
                          fontFamily: fonts.text,
                          fontSize: 16,
                        }}
                      />
                      <Button
                        title={`Kirim ${LEAVE_LABEL[leaveKind].toLowerCase()} ke owner`}
                        icon="paper-plane-outline"
                        onPress={handleLeaveRequest}
                        loading={loading}
                        disabled={!leaveReason.trim()}
                      />
                    </Animated.View>
                  )}
                </View>
              </>
            ) : (
              <>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T variant="heading">Absen hari ini</T>
                  {statusPill(todayRecord.status)}
                </Row>

                {/* Garis waktu masuk dan pulang */}
                <View style={{ gap: 0 }}>
                  <TimelineItem
                    color={c.income}
                    icon="log-in-outline"
                    label="Masuk"
                    value={`${jam(todayRecord.check_in)} WIB`}
                    hint={late ? 'Lewat dari 10.30 WIB' : 'Tepat waktu'}
                    line
                  />
                  <TimelineItem
                    color={checkedOut ? c.accent : c.border}
                    icon="log-out-outline"
                    label="Pulang"
                    value={checkedOut ? `${jam(todayRecord.check_out)} WIB` : 'Belum absen pulang'}
                    hint={
                      checkedOut
                        ? `Durasi ${calculateDuration(todayRecord.check_in, todayRecord.check_out)}`
                        : 'Jangan lupa isi logbook sebelum pulang'
                    }
                  />
                </View>

                {!todayRecord.logbook && (
                  <Pressable
                    onPress={() => changeTab('logbook')}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: space.sm,
                      padding: 12,
                      borderRadius: radius.md,
                      backgroundColor: c.pastelBlue,
                    }}
                  >
                    <Ionicons name="book-outline" size={18} color={c.accent} />
                    <T variant="small" color={c.text} style={{ flex: 1, fontWeight: '600' }}>
                      Logbook hari ini belum diisi
                    </T>
                    <Ionicons name="chevron-forward" size={16} color={c.accent} />
                  </Pressable>
                )}

                {openTasks > 0 && (
                  <Pressable
                    onPress={() => changeTab('tugas')}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: space.sm,
                      padding: 12,
                      borderRadius: radius.md,
                      backgroundColor: c.pastelIndigo,
                    }}
                  >
                    <Ionicons name="checkbox-outline" size={18} color={c.indigo} />
                    <T variant="small" color={c.text} style={{ flex: 1, fontWeight: '600' }}>
                      {`${openTasks} tugas menunggu dikerjakan`}
                    </T>
                    <Ionicons name="chevron-forward" size={16} color={c.indigo} />
                  </Pressable>
                )}

                <Button
                  title={checkedOut ? 'Absen pulang selesai' : 'Absen pulang'}
                  icon={checkedOut ? 'checkmark-circle' : 'log-out-outline'}
                  variant={checkedOut ? 'secondary' : 'primary'}
                  onPress={handleCheckOutProcess}
                  loading={loading}
                  disabled={checkedOut}
                />
              </>
            )}
          </Animated.View>
        )}

        {/* Tugas dan jadwal job (tetap dimuat supaya jumlah tugas di menu selalu benar) */}
        {user && (
          <View style={{ display: activeTab === 'tugas' ? 'flex' : 'none' }}>
            <PklTugas key={tugasKey} userId={user.id} onCount={setOpenTasks} />
          </View>
        )}

        {/* TAB 2: LOGBOOK HARIAN */}
        {activeTab === 'logbook' && (
          <Animated.View
            entering={block(3)}
            style={{ gap: space.md, borderWidth: 1, borderColor: c.border, borderRadius: radius.lg, padding: space.lg }}
          >
            <View style={{ gap: 2 }}>
              <T variant="heading">Logbook hari ini</T>
              <T variant="small">Tulis kegiatanmu hari ini. Laporan ini dikirim ke owner.</T>
            </View>

            {onLeave && (
              <Row style={{ gap: space.sm, padding: 12, borderRadius: radius.md, backgroundColor: c.surface }}>
                <Ionicons name="information-circle-outline" size={18} color={c.muted} />
                <T variant="small" style={{ flex: 1, fontWeight: '600' }}>
                  Hari ini kamu tercatat {LEAVE_LABEL[todayRecord.status].toLowerCase()}, logbook tidak perlu diisi.
                </T>
              </Row>
            )}

            {!todayRecord && (
              <Row style={{ gap: space.sm, padding: 12, borderRadius: radius.md, backgroundColor: c.expenseSoft }}>
                <Ionicons name="information-circle-outline" size={18} color={c.expense} />
                <T variant="small" color={c.expense} style={{ flex: 1, fontWeight: '600' }}>
                  Absen masuk dulu sebelum mengirim logbook.
                </T>
              </Row>
            )}

            <View style={{ gap: space.sm }}>
              <T variant="label">Kategori divisi</T>
              <Chips
                options={TASK_CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
                value={taskCategory}
                onChange={setTaskCategory}
              />
            </View>

            <View style={{ gap: space.sm }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T variant="label">Rincian tugas</T>
                <T variant="small" style={{ fontSize: 12 }}>
                  {logbook.trim().length} karakter
                </T>
              </Row>
              <TextInput
                placeholder="Tuliskan progres tugas, hasil pekerjaan, atau kendala hari ini..."
                placeholderTextColor={c.muted}
                multiline
                value={logbook}
                onChangeText={setLogbook}
                style={{
                  backgroundColor: c.surface,
                  color: c.text,
                  borderRadius: radius.md,
                  padding: space.md,
                  minHeight: 150,
                  textAlignVertical: 'top',
                  fontFamily: fonts.text,
                  fontSize: 16,
                }}
              />
            </View>

            <Button
              title="Kirim logbook ke owner"
              icon="paper-plane-outline"
              onPress={handleSaveLogbook}
              loading={loading}
            />
          </Animated.View>
        )}

        {/* TAB 3: RIWAYAT KEHADIRAN */}
        {activeTab === 'history' && (
          <Animated.View entering={block(3)} style={{ gap: space.sm }}>
            {historyList.length > 0 && (
              <MonthSummary
                list={historyList}
                month={historyMonth}
                onMonth={setHistoryMonth}
                months={historyMonths}
              />
            )}
            {historyList.length === 0 ? (
              <Empty icon="calendar-clear-outline" text="Belum ada riwayat absensi tercatat." />
            ) : monthList.length === 0 ? (
              <Empty icon="calendar-clear-outline" text="Tidak ada catatan di bulan ini." />
            ) : (
              monthList.map((item, i) => {
                const isLate = item.status === 'terlambat';
                const open = openId === item.id;
                return (
                  <Animated.View key={item.id} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(300)}>
                    <Pressable
                      onPress={() => {
                        if (!item.logbook && !item.photo_path) return;
                        tap();
                        setOpenId(open ? null : item.id);
                      }}
                      style={({ pressed }) => ({
                        flexDirection: 'row',
                        gap: space.md,
                        padding: 12,
                        borderRadius: radius.lg,
                        borderWidth: 1,
                        borderColor: c.border,
                        opacity: pressed ? 0.75 : 1,
                      })}
                    >
                      <View
                        style={{
                          width: 48,
                          alignSelf: 'flex-start',
                          alignItems: 'center',
                          paddingVertical: 7,
                          borderRadius: radius.md,
                          backgroundColor: isLate ? c.expenseSoft : c.pastelBlue,
                        }}
                      >
                        <Num size={18} weight="bold" color={isLate ? c.expense : c.accent}>
                          {String(Number(String(item.date).slice(8, 10)))}
                        </Num>
                        <T variant="small" style={{ fontSize: 11 }}>
                          {monthShort(String(item.date).slice(0, 7)).split(' ')[0]}
                        </T>
                      </View>
                      <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
                        <Row style={{ justifyContent: 'space-between', gap: space.sm }}>
                          <T style={{ fontWeight: '600', flex: 1 }} numberOfLines={1}>
                            {formatDay(item.date)}
                          </T>
                          {statusPill(item.status)}
                        </Row>
                        <Row style={{ gap: 12 }}>
                          <Row style={{ gap: 3 }}>
                            <Ionicons name="log-in-outline" size={13} color={c.income} />
                            <T variant="small">{jam(item.check_in)}</T>
                          </Row>
                          <Row style={{ gap: 3 }}>
                            <Ionicons name="log-out-outline" size={13} color={c.expense} />
                            <T variant="small">{jam(item.check_out)}</T>
                          </Row>
                          <Row style={{ gap: 3 }}>
                            <Ionicons name="time-outline" size={13} color={c.muted} />
                            <T variant="small">{calculateDuration(item.check_in, item.check_out)}</T>
                          </Row>
                        </Row>
                        {item.logbook ? (
                          <Row style={{ gap: 6, alignItems: 'flex-start', marginTop: 2 }}>
                            <Ionicons name="book-outline" size={13} color={c.accent} style={{ marginTop: 2 }} />
                            <T variant="small" color={c.text} numberOfLines={open ? undefined : 1} style={{ flex: 1 }}>
                              {item.logbook}
                            </T>
                            <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={c.muted} />
                          </Row>
                        ) : null}
                        {open && item.photo_path ? (
                          <Row style={{ gap: space.sm, marginTop: 4 }}>
                            <SelfieThumb path={item.photo_path} size={56} />
                            <T variant="small" style={{ flex: 1 }}>
                              {item.distance_m != null
                                ? `Selfie absen masuk · ${item.distance_m} m dari studio`
                                : 'Selfie absen masuk'}
                            </T>
                          </Row>
                        ) : null}
                      </View>
                    </Pressable>
                  </Animated.View>
                );
              })
            )}
          </Animated.View>
        )}

        <ErrorText>{error}</ErrorText>
      </ScrollView>
    </View>
  );
}

// Ringkasan satu bulan: jumlah hadir, izin, sakit, rata-rata jam kerja, dan logbook terisi
function MonthSummary({
  list,
  month,
  months,
  onMonth,
}: {
  list: any[];
  month: string;
  months: string[];
  onMonth: (m: string) => void;
}) {
  const c = useColors();
  const rows = list.filter((i) => String(i.date).startsWith(month));
  const hadir = rows.filter((i) => i.check_in).length;
  const izin = rows.filter((i) => i.status === 'izin').length;
  const sakit = rows.filter((i) => i.status === 'sakit').length;
  const durations = rows
    .filter((i) => i.check_in && i.check_out)
    .map((i) => new Date(i.check_out).getTime() - new Date(i.check_in).getTime());
  const avg = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
  const avgText = avg ? `${Math.floor(avg / 3600000)}j ${Math.round((avg % 3600000) / 60000)}m` : '–';
  const filled = rows.filter((i) => i.check_in && i.logbook).length;
  const logPct = hadir ? Math.round((filled / hadir) * 100) : 0;

  const stat = (label: string, value: string, color: string) => (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Num size={18} weight="bold" color={color}>
        {value}
      </Num>
      <T variant="small" style={{ fontSize: 11.5 }}>
        {label}
      </T>
    </View>
  );

  return (
    <View style={{ gap: space.sm, borderWidth: 1, borderColor: c.border, borderRadius: radius.lg, padding: space.md }}>
      <Chips
        scroll
        options={months.map((m) => ({ value: m, label: monthShort(m) }))}
        value={month}
        onChange={onMonth}
      />
      <Row style={{ paddingVertical: space.xs }}>
        {stat('Hadir', String(hadir), c.income)}
        {stat('Izin', String(izin), c.warning)}
        {stat('Sakit', String(sakit), c.plum)}
        {stat('Rata-rata', avgText, c.accent)}
      </Row>
      <View style={{ gap: 6 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="small">Logbook terisi</T>
          <T variant="small" color={c.text} style={{ fontWeight: '700' }}>
            {`${filled}/${hadir} hari`}
          </T>
        </Row>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: c.surface, overflow: 'hidden' }}>
          <View style={{ width: `${logPct}%`, height: '100%', backgroundColor: c.accent, borderRadius: 4 }} />
        </View>
      </View>
    </View>
  );
}

function HeroMini({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Ionicons name={icon} size={12} color="rgba(255,255,255,0.7)" />
        <Text style={{ color: 'rgba(255,255,255,0.7)', fontFamily: fonts.text, fontSize: 11.5 }}>{label}</Text>
      </View>
      <Text style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 15 }}>{value}</Text>
    </View>
  );
}

function TimelineItem({
  color,
  icon,
  label,
  value,
  hint,
  line,
}: {
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  hint: string;
  line?: boolean;
}) {
  const c = useColors();
  return (
    <Row style={{ gap: space.md, alignItems: 'stretch' }}>
      <View style={{ alignItems: 'center', width: 34 }}>
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: color,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={icon} size={17} color="#FFFFFF" />
        </View>
        {line && <View style={{ flex: 1, width: 2, minHeight: 14, backgroundColor: c.border }} />}
      </View>
      <View style={{ flex: 1, paddingBottom: line ? space.md : 0 }}>
        <T variant="small">{label}</T>
        <T style={{ fontWeight: '700', fontSize: 16 }}>{value}</T>
        <T variant="small" style={{ fontSize: 12 }}>
          {hint}
        </T>
      </View>
    </Row>
  );
}

