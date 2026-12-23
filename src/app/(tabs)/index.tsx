import { Logo } from '../../components/brand';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState, useEffect } from 'react';
import { Pressable, RefreshControl, ScrollView, View, ActivityIndicator } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { BarChart } from '../../components/charts';
import { HeroCard } from '../../components/hero';
import {
  Avatar,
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
import { durationLabel, shootDays } from '../../lib/proyek';
import { radius, space, useColors } from '../../lib/theme';
import { useRole } from '../../lib/peran';

export default function Beranda() {
  const c = useColors();
  const { scrolled, ...scrollProps } = useScrolled();
  const { session } = useAuth();
  const name = displayName(session?.user);

  const { ready, isPkl, failure, retry } = useRole();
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
        contentContainerStyle={{ paddingTop: space.md, paddingHorizontal: space.lg, paddingBottom: 40, gap: space.md }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={c.muted} />}
      >
        <Row style={{ justifyContent: 'space-between', marginBottom: space.xs }}>
          <View style={{ borderRadius: 12, backgroundColor: '#101614', padding: 4 }}><Logo size={38} /></View>
          <View style={{ flex: 1 }}>
            <T variant="label" color={c.accent}>STUDIO 8</T>
            <T variant="small">{formatLongDate()}</T>
            <T variant="title" numberOfLines={1}>
              Halo, {name.split(' ')[0]}
            </T>
          </View>
          <Avatar name={name} uri={avatarOf(session?.user)} onPress={() => router.push('/akun')} />
        </Row>

        <ErrorText>{error}</ErrorText>

        <Animated.View entering={block(0)}>
          <HeroCard
            month={today().slice(0, 7)}
            profit={data?.profit ?? 0}
            lastProfit={data?.lastProfit ?? 0}
            income={data?.income ?? 0}
            expense={data?.expense ?? 0}
            unpaid={data?.unpaid ?? 0}
            trend={data?.perMonth.map((m) => m.masuk - m.keluar) ?? []}
            onPress={() => router.push('/laporan')}
          />
        </Animated.View>

        <Pressable accessibilityRole="button" onPress={() => router.push('/klien')}
          style={{ backgroundColor: c.surface, borderRadius: radius.md, padding: 14, gap: 10 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="heading">Direktori klien</T>
            <Ionicons name="arrow-forward" size={20} color={c.accent} />
          </Row>
          <T variant="small">Kontak, riwayat, dan pemesanan ulang</T>
        </Pressable>
        {data && <Row style={{ justifyContent: 'space-between', paddingHorizontal: 6 }}>
          {[
            ['Margin bulan ini', data.income ? Math.round(100 * data.profit / data.income) + '%' : '—'],
            ['Job aktif', data.activeProjects],
            ['Lewat tenggat', data.overdue],
          ].map(([label, value]) => <View key={label} style={{ flex: 1 }}>
            <T variant="small">{label}</T><T variant="heading">{value}</T>
          </View>)}
        </Row>}
        <Animated.View entering={block(1)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Quick
              icon="add"
              label="Job"
              onPress={() =>
                data?.team
                  ? router.push({ pathname: '/proyek/form', params: { team: data.team.id } })
                  : router.push('/proyek')
              }
            />
            <Quick icon="swap-vertical" label="Transaksi" onPress={() => router.push('/transaksi/form')} />
            <Quick icon="document-text-outline" label="Invoice" onPress={() => router.push('/invoice/form')} />
            <Quick icon="sparkles" label="Asisten" onPress={() => router.push('/asisten')} />
          </Row>
        </Animated.View>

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

        <Animated.View entering={block(2)} style={{ gap: space.sm }}>
          <Section
            title="Minggu ini"
            action={
              <Pressable onPress={() => router.push('/proyek')} hitSlop={8}>
                <T variant="small" color={c.accent} style={{ fontWeight: '600' }}>
                  {data ? `${data.activeProjects} job aktif` : 'Job'}
                </T>
              </Pressable>
            }
          />
          {data && data.agenda.length === 0 && <T variant="small">Belum ada jadwal shooting atau deadline.</T>}
          {data?.agenda.map((a) => (
            <Pressable
              key={a.project.id + a.label}
              onPress={() => router.push(`/proyek/${a.project.id}`)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                paddingVertical: 10,
                borderBottomWidth: 0.5,
                borderBottomColor: c.border,
              }}
            >
              <View
                style={{
                  width: 46,
                  alignItems: 'center',
                  paddingVertical: 6,
                  borderRadius: radius.md,
                  backgroundColor: a.label === 'Deadline' ? c.pastelPlum : c.pastelBlue,
                }}
              >
                <Num size={17} weight="bold" color={a.label === 'Deadline' ? c.plum : c.accent}>
                  {String(Number(a.date.slice(8)))}
                </Num>
                <T variant="small" style={{ fontSize: 11 }}>
                  {monthShort(a.date.slice(0, 7)).split(' ')[0]}
                </T>
              </View>
              <View style={{ flex: 1 }}>
                <T style={{ fontWeight: '600' }} numberOfLines={1}>
                  {a.project.title}
                </T>
                <T variant="small" numberOfLines={1}>
                  {[
                    a.label,
                    a.until !== a.date ? durationLabel(shootDays(a.project)) : formatDay(a.date),
                    a.label === 'Shooting' && a.project.shoot_time ? `${formatTime(a.project.shoot_time)} WIB` : null,
                    a.project.location,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </T>
              </View>
              <Ionicons name="chevron-forward" size={16} color={c.muted} />
            </Pressable>
          ))}
        </Animated.View>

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
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={{ alignItems: 'center', gap: 6, width: 72 }}
    >
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: c.surface,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icon} size={22} color={c.text} />
      </View>
      <T variant="small" color={c.text}>
        {label}
      </T>
    </Pressable>
  );
}