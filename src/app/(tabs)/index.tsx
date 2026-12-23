import { Logo } from '../../components/brand';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { BarChart, DonutChart, LineChart } from '../../components/charts';
import { Avatar, Card, Empty, ErrorText, ListItem, Pill, Row, SafeTop, Section, Segmented, StatCard, T, useScrolled } from '../../components/ui';
import { avatarOf, displayName, useAuth } from '../../lib/auth';
import { loadDashboard, type Dashboard } from '../../lib/dashboard';
import { formatDay, monthShort, rupiah } from '../../lib/keuangan';
import { palette, space, useColors } from '../../lib/theme';

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi,';
  if (h < 15) return 'Selamat siang,';
  if (h < 19) return 'Selamat sore,';
  return 'Selamat malam,';
}

export default function Beranda() {
  const c = useColors();
  const { scrolled, ...scrollProps } = useScrolled();
  const { session } = useAuth();
  const name = displayName(session?.user);
  const [data, setData] = useState<Dashboard | null>(null);
  const [flow, setFlow] = useState<'masuk' | 'keluar'>('masuk');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      load();
    }, [load]),
  );

  const labels = data?.perMonth.map((m) => monthShort(m.month).split(' ')[0]) ?? [];
  const colors = palette(c);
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
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: space.sm }}>
        <View style={{ flex: 1 }}>
          <Row>
            <View style={{ borderRadius: 10, overflow: 'hidden' }}><Logo size={40} /></View>
            <View style={{ flex: 1 }}>
              <T variant="heading" style={{ letterSpacing: 1 }}>STUDIO 8</T>
              <T variant="small" numberOfLines={1}>{greeting()} {name.split(' ')[0]}</T>
            </View>
          </Row>
        </View>
        <Row>
          <Pressable
            onPress={() => router.push('/asisten')}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: c.pastelIndigo,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="sparkles" size={20} color={c.indigo} />
          </Pressable>
          <Avatar name={name} uri={avatarOf(session?.user)} onPress={() => router.push('/akun')} />
        </Row>
      </Row>

      <ErrorText>{error}</ErrorText>
      <View style={{ backgroundColor: '#101714', borderRadius: 22, padding: 20, gap: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="label" color="#FF8757">PERFORMA STUDIO</T>
          <Pressable accessibilityRole="button" hitSlop={10} onPress={() => router.push('/laporan')}>
            <T color="#F9F9EF" variant="small">Laporan ↗</T>
          </Pressable>
        </Row>
        <T variant="small" color="#C6CFC9">Pemasukan bisnis bulan ini</T>
        <T variant="display" color="#FFFFFF" numberOfLines={1} adjustsFontSizeToFit>{data ? rupiah(data.income) : '—'}</T>
        <T variant="small" color="#C6CFC9">
          {data && data.previousIncome > 0 ? Math.round((data.income / data.previousIncome - 1) * 100) + '% dibanding bulan lalu' : 'Belum ada pembanding bulan lalu'}
        </T>
        <View style={{ height: 1, backgroundColor: '#39443E' }} />
        <Row>
          {[
            ['Margin', data?.margin == null ? '—' : data.margin + '%'],
            ['Job selesai', data ? data.completed + '/' + data.totalProjects : '—'],
            ['Terlambat', data ? String(data.overdue) : '—'],
          ].map(([label, value]) => <View key={label} style={{ flex: 1 }}>
            <T color="#FFFFFF" variant="heading">{value}</T>
            <T color="#C6CFC9" variant="small">{label}</T>
          </View>)}
        </Row>
      </View>
      <Row style={{ gap: 8 }}>
        {([
          ['Job baru', 'add-circle-outline', () => data?.team ? router.push({ pathname: '/proyek/form', params: { team: data.team.id } }) : router.push('/proyek')],
          ['Klien', 'people-outline', () => router.push('/klien')],
          ['Invoice', 'receipt-outline', () => router.push('/invoice/form')],
          ['Laporan', 'bar-chart-outline', () => router.push('/laporan')],
        ] as const).map(([label, icon, go]) => (
          <Pressable accessibilityRole="button" key={label} onPress={go}
            style={({ pressed }) => ({ flex: 1, paddingVertical: 12, gap: 6, alignItems: 'center', borderRadius: 14, backgroundColor: pressed ? c.pastelBlue : c.surface })}>
            <Ionicons name={icon} size={22} color={c.accent} />
            <T variant="small" color={c.text}>{label}</T>
          </Pressable>
        ))}
      </Row>
      {data && !data.agenda.length && <Card onPress={() => router.push('/proyek')}>
        <T variant="heading">Belum ada agenda</T>
        <T variant="small">Buka Produksi untuk mengatur jadwal shooting dan deadline.</T>
      </Card>}
      {data && data.agenda.length > 0 && (
        <Animated.View entering={block(0)} style={{ gap: space.sm }}>
          <Section title="Jadwal terdekat" />
          {data.agenda.map((a) => (
            <Card key={a.project.id + a.label} onPress={() => router.push(`/proyek/${a.project.id}`)}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T variant="small">{formatDay(a.date)}</T>
                <Pill label={a.label} tone={a.label === 'Deadline' ? 'bad' : 'info'} />
              </Row>
              <T variant="heading" numberOfLines={1}>
                {a.project.title}
              </T>
            </Card>
          ))}
        </Animated.View>
      )}


      <Section title="Keuangan & produksi" />

      <Animated.View entering={block(0)} style={{ gap: space.md }}>
        <StatCard
          value={data?.profit ?? 0}
          label="Laba bulan ini"
          icon="pie-chart-outline"
          tone={c.pastelIndigo}
          iconColor={c.indigo}
          onPress={() => router.push('/laporan')}
        />
        <Row style={{ gap: space.md }}>
          <StatCard
            compact
            value={data?.unpaid ?? 0}
            label={`Invoice belum dibayar (${data?.unpaidCount ?? 0})`}
            icon="document-text-outline"
            tone={c.pastelTeal}
            iconColor={c.teal}
            onPress={() => router.push('/invoice')}
          />
          <StatCard
            compact
            value={String(data?.activeProjects ?? 0)}
            label="Proyek aktif"
            icon="folder-open-outline"
            tone={c.pastelPlum}
            iconColor={c.plum}
            onPress={() => router.push('/proyek')}
          />
        </Row>
      </Animated.View>

      <Animated.View entering={block(1)}>
        <Section title="Pendapatan" />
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

      <View style={{ height: 1, backgroundColor: c.border, marginVertical: space.sm }} />

      <Animated.View entering={block(2)}>
        <Section
          title="Cashflow"
          action={
            <Segmented
              small
              value={flow}
              onChange={setFlow}
              options={[
                { value: 'masuk', label: 'Masuk' },
                { value: 'keluar', label: 'Keluar' },
              ]}
            />
          }
        />
        <View style={{ marginTop: space.md }}>
          {data && (
            <LineChart
              key={flow}
              labels={labels}
              series={[
                {
                  name: flow === 'masuk' ? 'Masuk' : 'Keluar',
                  color: c.accent,
                  values: data.perMonth.map((m) => (flow === 'masuk' ? m.masuk : m.keluar)),
                },
                {
                  name: flow === 'masuk' ? 'Keluar' : 'Masuk',
                  color: c.indigo,
                  dashed: true,
                  values: data.perMonth.map((m) => (flow === 'masuk' ? m.keluar : m.masuk)),
                },
              ]}
            />
          )}
        </View>
      </Animated.View>

      <View style={{ height: 1, backgroundColor: c.border, marginVertical: space.sm }} />

      <Animated.View entering={block(3)}>
        <Section title="Pengeluaran" action={<T variant="small">6 bulan</T>} />
        <View style={{ marginTop: space.md }}>
          {data && data.expenses.length > 0 ? (
            <DonutChart
              centerLabel="6 bulan"
              data={data.expenses.map((e, i) => ({ ...e, color: colors[i % colors.length] }))}
            />
          ) : (
            <T variant="small">Belum ada pengeluaran bisnis.</T>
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
        {data?.recent.map((t) => (
          <ListItem
            key={t.id}
            title={t.category}
            subtitle={`${formatDay(t.date)} · ${t.book === 'bisnis' ? 'Bisnis' : 'Pribadi'}`}
            right={`${t.type === 'masuk' ? '+' : '-'}${rupiah(t.amount)}`}
            rightColor={t.type === 'masuk' ? c.income : c.text}
            rightSub={<Pill label={t.type === 'masuk' ? 'Masuk' : 'Keluar'} tone={t.type === 'masuk' ? 'good' : 'neutral'} />}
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
