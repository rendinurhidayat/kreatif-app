import { NavBrand } from '../../components/navigation-ui';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState, useEffect } from 'react';
import { Platform, Pressable, RefreshControl, ScrollView, View, ActivityIndicator, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { BarChart } from '../../components/charts';
import { HeroCard } from '../../components/hero';
import {
  Avatar,
  Card,
  LoadingCards,
  Empty,
  ErrorText,
  ListItem,
  Num,
  Pill,
  Row,
  SafeTop,
  Section,
  T,
  useScrolled,
  type IconName,
} from '../../components/ui';
import { avatarOf, displayName, useAuth } from '../../lib/auth';
import { loadDashboard, type Dashboard } from '../../lib/dashboard';
import { tap } from '../../lib/haptic';
import { formatDay, formatLongDate, monthShort, rupiah, today } from '../../lib/keuangan';
import { totals } from '../../lib/invoice';
import { formatTime, invoiceReminderText, openWhatsAppTo, shootReminderText } from '../../lib/kontak';
import { fonts, layout, radius, space, useColors } from '../../lib/theme';
import { pendingBookings } from '../../lib/booking';
import { useRole } from '../../lib/peran';

export default function Beranda() {
  const c = useColors();
  const { width } = useWindowDimensions();
  const wide = width >= 1200;
  const desktop = Platform.OS === 'web' && width >= layout.desktopMinWidth;
  const { scrolled, ...scrollProps } = useScrolled();
  const { session } = useAuth();
  const name = displayName(session?.user);

  const { ready, isPkl, isOwner, team, failure, retry } = useRole();
  const [pending,setPending] = useState<{team:string,count:number}|null>(null);
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && isPkl) router.replace('/absensi-pkl');
  }, [ready, isPkl]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await loadDashboard());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (ready && !isPkl) load();
    }, [load, ready, isPkl]),
  );

  useFocusEffect(useCallback(() => {
    let active=true;
    if(ready && isOwner && team) {
      const load=()=>pendingBookings(team.id).then(count=>{if(active)setPending({team:team.id,count});}).catch(()=>{if(active)setPending(null);});
      void load();
      const timer=setInterval(load,30000);
      return ()=>{active=false;clearInterval(timer);};
    }
    return ()=>{active=false;};
  },[ready,isOwner,team]));
  if (failure && !ready) return <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
    <Pressable onPress={retry}><T>Peran belum dimuat. Ketuk untuk mencoba lagi.</T></Pressable>
  </View>;
  if (!ready || isPkl) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={c.accent} />
        <T style={{ marginTop: 10 }}>Memeriksa hak akses...</T>
      </View>
    );
  }

  const labels = data?.perMonth.map((m) => monthShort(m.month).split(' ')[0]) ?? [];
  const block = (i: number) => FadeInDown.delay(i * 70).duration(400);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeTop line={scrolled} />
      <ScrollView
        style={{ flex: 1, backgroundColor: c.bg }}
        {...scrollProps}
        contentContainerStyle={{ paddingTop: space.md, paddingHorizontal: wide ? 28 : space.lg, paddingBottom: 40, gap: space.md, maxWidth: 1440, width: '100%', alignSelf: 'center' }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={c.muted} />}
      >
        <Row style={{ justifyContent: 'space-between', marginBottom: space.sm }}>
          {desktop ? <View style={{ flex: 1, minWidth: 0, gap: 3 }}><T variant="small">Ruang kerja</T><T variant="heading" numberOfLines={1}>{team?.name ?? 'Studio'}</T></View> : <NavBrand/>}
          <Avatar name={name} uri={avatarOf(session?.user)} size={40} onPress={() => router.push('/akun')} />
        </Row>
        <View style={{ flexDirection: width >= 1000 ? 'row' : 'column', justifyContent: 'space-between', alignItems: width >= 1000 ? 'center' : 'stretch', gap: 12 }}>
          <View style={{ flex: width >= 1000 ? 1 : undefined, minWidth: 0, gap: 3 }}>
            <T variant="small">{formatLongDate()}</T>
            <T variant="display" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Halo, {name.split(' ')[0]}</T>
          </View>
          <Pressable accessibilityRole="button" onPress={() => data?.team
            ? router.push({ pathname: '/proyek/form', params: { team: data.team.id } })
            : router.push('/proyek')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, justifyContent: 'center', backgroundColor: '#FF5E23', borderRadius: 12, minHeight: 48, paddingHorizontal: 16, opacity: pressed ? 0.75 : 1 })}>
            <Ionicons name="add" color="#101614" size={21} />
            <T color="#101614" style={{ fontFamily: fonts.numBold, fontSize: 13 }}>Job baru</T>
          </Pressable>
        </View>
        {isOwner && <Pressable accessibilityRole="button" accessibilityLabel="Booking klien" onPress={()=>router.push('/booking-admin')}>
          <Card style={{padding:15,gap:5}}><Row><View style={{width:42,height:42,borderRadius:12,backgroundColor:c.pastelBlue,alignItems:'center',justifyContent:'center'}}><Ionicons name="calendar-clear-outline" size={22} color={c.accent}/></View><View style={{flex:1,minWidth:0}}><T variant="heading">Booking klien</T><T variant="small">{pending && pending.team===team?.id && pending.count>0 ? pending.count+' permintaan menunggu review' : 'Kelola permintaan dan tautan booking'}</T></View><Ionicons name="chevron-forward" color={c.muted} size={20}/></Row></Card>
        </Pressable>}
        <ErrorText>{error}</ErrorText>
        {!data && loading && <LoadingCards label="Memuat ringkasan studio…" />}
        {data && <View style={{ flexDirection: wide ? 'row' : 'column', gap: space.lg }}>
          <View style={{ flex: wide ? 1.15 : undefined, minWidth: 0, gap: space.md }}>
            <Card style={{ padding: 15, gap: 12 }}>
              <Row style={{ justifyContent: 'space-between' }}><T variant="heading">Agenda terdekat</T><Pressable accessibilityRole="button" onPress={() => router.push('/proyek')} style={{ minHeight: 44, justifyContent: 'center' }}><T variant="small" color={c.accent}>Lihat semua</T></Pressable></Row>
              <T variant="small">{data.thisWeek} agenda dalam 7 hari ke depan</T>
              {data.agenda.length ? data.agenda.map((a, i) => (
                <Pressable accessibilityRole="button" key={a.project.id+a.label} onPress={() => router.push(`/proyek/${a.project.id}`)}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 11, paddingTop: i ? 12 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: c.border, opacity: pressed ? 0.7 : 1 })}>
                  <View style={{ width: 51, minHeight: 58, borderRadius: 12, backgroundColor: a.label === 'Shooting' ? c.pastelBlue : c.pastelIndigo, justifyContent: 'center', alignItems: 'center', gap: 1 }}>
                    <Num size={23} weight="heavy" color={a.label === 'Shooting' ? c.accent : c.indigo}>{Number(a.date.slice(8))}</Num>
                    <T variant="small" style={{ fontSize: 11 }}>{monthShort(a.date.slice(0, 7)).split(' ')[0]}</T>
                  </View>
                  <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                    <Row style={{ gap: 5 }}>
                      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: a.label === 'Shooting' ? c.accent : c.indigo }} />
                      <T variant="small" color={a.label === 'Shooting' ? c.accent : c.indigo}>{a.label}</T>
                    </Row>
                    <T numberOfLines={2} style={{ fontFamily: fonts.numBold, fontSize: 15 }}>{a.project.title}</T>
                    <T variant="small" numberOfLines={1}>{[formatDay(a.date), a.project.shoot_time && a.label === 'Shooting' ? formatTime(a.project.shoot_time) : null, a.project.location].filter(Boolean).join(' · ')}</T>
                  </View>
                  <Ionicons name="chevron-forward" size={17} color={c.muted} />
                </Pressable>
              )) : <View style={{ alignItems: 'center', paddingVertical: 8, gap: 5 }}>
                <Ionicons name="calendar-outline" size={29} color={c.muted} />
                <T variant="small">Belum ada agenda mendatang.</T>
                <Pressable accessibilityRole="button" onPress={() => router.push('/proyek')} style={{ minHeight: 44, justifyContent: 'center' }}><T color={c.accent}>Buka produksi</T></Pressable>
              </View>}
            </Card>
            <Row style={{ gap: 10 }}>
              <SummaryStat label="Job aktif" value={data.activeProjects} icon="briefcase-outline" color={c.indigo} tone={c.pastelIndigo} />
              <SummaryStat label="Terlambat" value={data.overdue} icon="time-outline" color={data.overdue ? c.expense : c.muted} tone={data.overdue ? c.expenseSoft : c.surface} />
            </Row>
          </View>
          <View style={{ flex: wide ? 1 : undefined, minWidth: 0, gap: space.sm }}>
            <Section title="Keuangan" action={<Pressable accessibilityRole="button" onPress={() => router.push('/laporan')} style={{ minHeight: 40, justifyContent: 'center' }}><T variant="small" color={c.accent}>Laporan</T></Pressable>} />
            <HeroCard month={today().slice(0, 7)} profit={data.profit} lastProfit={data.lastProfit} income={data.income} expense={data.expense}
              unpaid={data.unpaid} trend={data.perMonth.map(m => m.masuk - m.keluar)} onPress={() => router.push('/laporan')} compact={!wide} />
          </View>
        </View>}

        <Row style={{ gap: 8 }}>
          <Quick icon="people-outline" label="Klien" onPress={() => router.push('/klien')} />
          <Quick icon="swap-vertical" label="Transaksi" onPress={() => router.push('/transaksi/form')} />
          <Quick icon="document-text-outline" label="Invoice" onPress={() => router.push('/invoice/form')} />
          <Quick icon="sparkles-outline" label="Asisten" onPress={() => router.push('/asisten')} />
        </Row>

        {data && data.followUps.length > 0 && (
          <Animated.View entering={block(2)} style={{ gap: space.sm }}>
            <Section title="Perlu diingatkan" />
            {data.followUps.map((f) => {
              const inv = f.invoice;
              const title = inv ? `${inv.client} · ${inv.number}` : f.project!.title;
              const sub = inv
                ? `Sisa ${rupiah(totals(inv).due)} · ${inv.due_date! < today() ? 'lewat jatuh tempo' : `jatuh tempo ${formatDay(inv.due_date!).toLowerCase()}`}`
                : `Shooting ${formatDay(f.project!.shoot_date!).toLowerCase()} · ingatkan klien`;
              const text = inv
                ? invoiceReminderText(inv, totals(inv).due, name, data.paymentInfo)
                : shootReminderText(f.project!, name);
              return (
                <Row key={f.key} style={{ gap: space.md, paddingVertical: 6 }}>
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: inv ? c.expenseSoft : c.pastelBlue,
                    }}
                  >
                    <Ionicons
                      name={inv ? 'receipt-outline' : 'camera-outline'}
                      size={18}
                      color={inv ? c.expense : c.accent}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <T style={{ fontWeight: '600' }} numberOfLines={1}>
                      {title}
                    </T>
                    <T variant="small" numberOfLines={1}>
                      {sub}
                    </T>
                  </View>
                  <Pressable
                    onPress={() => openWhatsAppTo(f.phone, text)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: radius.pill,
                      backgroundColor: c.incomeSoft,
                    }}
                  >
                    <Ionicons name="logo-whatsapp" size={16} color={c.income} />
                    <T variant="small" color={c.income} style={{ fontWeight: '600' }}>
                      Kirim
                    </T>
                  </Pressable>
                </Row>
              );
            })}
          </Animated.View>
        )}

        <Animated.View entering={block(3)}>
          <Section
            title="Pendapatan 6 bulan"
            action={
              <Pressable onPress={() => router.push('/laporan')} hitSlop={8}>
                <T variant="small" color={c.accent} style={{ fontWeight: '600' }}>
                  Laporan
                </T>
              </Pressable>
            }
          />
          <View style={{ marginTop: space.md }}>
            {data && (
              <BarChart
                labels={labels}
                series={[
                  { name: 'Masuk', color: c.indigo, values: data.perMonth.map((m) => m.masuk) },
                  { name: 'Keluar', color: c.accent, values: data.perMonth.map((m) => m.keluar) },
                ]}
              />
            )}
          </View>
        </Animated.View>

        <Animated.View entering={block(5)}>
          <Section
            title="Transaksi"
            action={
              <Pressable onPress={() => router.push('/keuangan')} hitSlop={8}>
                <T variant="small" color={c.accent} style={{ fontWeight: '600' }}>
                  Lihat semua
                </T>
              </Pressable>
            }
          />
          {data && data.recent.length === 0 && <Empty icon="receipt-outline" text="Belum ada transaksi." />}
          {data?.recent.slice(0, 4).map((t) => (
            <ListItem
              key={t.id}
              title={t.category}
              subtitle={`${formatDay(t.date)} · ${t.book === 'bisnis' ? 'Bisnis' : 'Pribadi'}`}
              right={`${t.type === 'masuk' ? '+' : '-'}${rupiah(t.amount)}`}
              rightColor={t.type === 'masuk' ? c.income : c.text}
              rightSub={
                <Pill label={t.type === 'masuk' ? 'Masuk' : 'Keluar'} tone={t.type === 'masuk' ? 'good' : 'neutral'} />
              }
              icon={t.type === 'masuk' ? 'arrow-down' : 'arrow-up'}
              iconBg={t.type === 'masuk' ? c.incomeSoft : c.surface}
              iconColor={t.type === 'masuk' ? c.income : c.text}
              onPress={() => router.push({ pathname: '/transaksi/form', params: { id: t.id } })}
            />
          ))}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

function Quick({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 80, alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 10, backgroundColor: c.surface, borderRadius: 16, borderWidth: 1, borderColor: c.border, opacity: pressed ? 0.7 : 1 })}>
      <Ionicons name={icon} size={23} color={c.accent} />
      <T variant="small" color={c.text} style={{ fontSize: 11, textAlign: 'center' }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{label}</T>
    </Pressable>
  );
}

function SummaryStat({ label, value, icon, color, tone }: { label: string; value: number; icon: IconName; color: string; tone: string }) {
  const c = useColors();
  return <Card flex style={{ padding: 13, gap: 9 }}>
    <Row style={{ gap: 6, justifyContent: 'space-between' }}>
      <T variant="small" color={c.text} numberOfLines={1} style={{ flex: 1, fontSize: 12 }}>{label}</T>
      <View style={{ borderRadius: 10, backgroundColor: tone, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} color={color} size={18} />
      </View>
    </Row>
    <Num size={30} color={color} weight="heavy">{value}</Num>
  </Card>;
}
