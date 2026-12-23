import { exportReport } from '../lib/ekspor';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Hero, RoundButton, SubPage } from '../components/subpage';

import { BarChart, DonutChart } from '../components/charts';
import { Button, ErrorText, Money, Num, Row, Segmented, T } from '../components/ui';
import {
  books,
  exportCsv,
  lastDay,
  monthName,
  monthShort,
  rupiah,
  shiftMonth,
  today,
  TRANSFER,
  type Book,
} from '../lib/keuangan';
import { jobTypeOf, type Kind, type Status } from '../lib/proyek';
import { supabase } from '../lib/supabase';
import { palette, radius, space, useColors } from '../lib/theme';

type TxRow = {
  type: 'masuk' | 'keluar';
  amount: number;
  category: string;
  date: string;
  projects: { title: string } | null;
};

type JobRow = {
  client: string | null;
  kind: Kind;
  job_type: string | null;
  status: Status;
  shoot_date: string | null;
  deadline: string | null;
};

export default function LaporanDashboard() {
  const c = useColors();
  const colors = palette(c);
  const [book, setBook] = useState<Book>('bisnis');
  const [range, setRange] = useState<'1' | '6' | '12'>('6');
  const [rows, setRows] = useState<TxRow[]>([]);
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const thisMonth = today().slice(0, 7);
  const months = Array.from({ length: Number(range) }, (_, i) => shiftMonth(thisMonth, i - Number(range) + 1));
  const from = `${months[0]}-01`;

  const seq = useRef(0);
  const [ready, setReady] = useState('');
  const load = useCallback(async () => {
    const token = ++seq.current;
    setError(null);
    setReady('');
    setRows([]);
    setJobs([]);
    setLoading(true);
    const { data, error, count } = await supabase
      .from('transactions')
      .select('type, amount, category, date, projects(title)', { count: 'exact' })
      .eq('book', book)
      .gte('date', from)
      .lte('date', lastDay(thisMonth))
      .order('date')
      .neq('category', TRANSFER);
    
    if (token !== seq.current) return;
    if (error || !data || (count !== null && data.length < count)) {
      setLoading(false);
      return setError(error?.message ?? 'Pilih periode lebih pendek agar transaksi termuat lengkap.');
    }
    setRows(data as unknown as TxRow[]);
    setReady(book + from);

    const res = await supabase.from('projects').select('client, kind, job_type, status, shoot_date, deadline');
    if (token !== seq.current) return;
    if (res.error) setError(res.error.message);
    else setJobs((res.data as JobRow[]) ?? []);
    setLoading(false);
  }, [book, from, thisMonth]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const perMonth = months.map((m) => {
    const inMonth = rows.filter((r) => r.date.startsWith(m));
    return {
      month: m,
      masuk: inMonth.filter((r) => r.type === 'masuk').reduce((s, r) => s + r.amount, 0),
      keluar: inMonth.filter((r) => r.type === 'keluar').reduce((s, r) => s + r.amount, 0),
    };
  });

  const totalMasuk = perMonth.reduce((s, p) => s + p.masuk, 0);
  const totalKeluar = perMonth.reduce((s, p) => s + p.keluar, 0);
  const net = totalMasuk - totalKeluar;

  const byCategory = group(
    rows.filter((r) => r.type === 'keluar'),
    (r) => r.category,
  );
  const byProject = group(
    rows.filter((r) => r.type === 'masuk' && r.projects),
    (r) => r.projects!.title,
  );

  const end = lastDay(thisMonth);
  const jobsInRange = jobs.filter((j) => {
    const d = j.shoot_date ?? j.deadline;
    return d && d >= from && d <= end;
  });
  const jobsDone = jobsInRange.filter((j) => j.status === 'selesai' || j.status === 'lunas').length;
  const jobsPaid = jobsInRange.filter((j) => j.status === 'lunas').length;

  const typeCount = new Map<string, number>();
  for (const j of jobsInRange) typeCount.set(jobTypeOf(j), (typeCount.get(jobTypeOf(j)) ?? 0) + 1);
  const jobsByKind = [...typeCount.entries()].sort((a, b) => b[1] - a[1]);

  const clientCount = new Map<string, number>();
  for (const j of jobsInRange) if (j.client) clientCount.set(j.client, (clientCount.get(j.client) ?? 0) + 1);
  const topClients = [...clientCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  
  const label = range === '1' ? monthName(thisMonth) : `${monthName(months[0])} - ${monthName(thisMonth)}`;

  async function exportFile(format: 'pdf' | 'xlsx' | 'csv' = 'csv') {
    setExporting(true);
    try {
      if (format === 'csv') await exportCsv(from, end);
      else await exportReport(format, 'studio8-' + book + '-' + from + '-' + end, [
        ['Buku', book, from, end, 'IDR'],
        ['Masuk', totalMasuk, 'Keluar', totalKeluar],
        ['Selisih', net],
        ['Tanggal', 'Jenis', 'Kategori', 'Proyek', 'Jumlah (Rp)'],
        ...rows.map(r => [r.date, r.type, r.category, r.projects?.title ?? '', r.type === 'masuk' ? r.amount : -r.amount]),
      ]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <SubPage
      title="Laporan"
      subtitle="Analisis keuangan dan performa job studio"
      onRefresh={load}
      refreshing={loading}
      right={<RoundButton icon="download-outline" onPress={() => exportFile('csv')} label="CSV" />}
    >
        <View style={{ gap: space.sm }}>
          <Segmented value={book} onChange={setBook} options={books} />
          <Segmented
            value={range}
            onChange={setRange}
            options={[
              { value: '1', label: 'Bulan ini' },
              { value: '6', label: '6 Bulan' },
              { value: '12', label: '1 Tahun' },
            ]}
          />
        </View>

        <ErrorText>{error}</ErrorText>

        <Hero style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ gap: 2 }}>
              <T variant="small" color="rgba(255,255,255,0.75)">
                {book === 'bisnis' ? 'Laba Bersih' : 'Selisih'} · {label}
              </T>
              <T color="#FFFFFF" style={{ fontSize: 30, fontWeight: '700' }}>
                {rupiah(net)}
              </T>
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              backgroundColor: 'rgba(255,255,255,0.14)',
              borderRadius: radius.md,
              paddingVertical: space.md,
              paddingHorizontal: space.md,
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Row style={{ gap: 4 }}>
                <Ionicons name="arrow-down-outline" size={14} color="#3DD68C" />
                <T variant="small" color="rgba(255,255,255,0.75)">Pemasukan</T>
              </Row>
              <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14, marginTop: 2 }}>
                {rupiah(totalMasuk)}
              </T>
            </View>
            <View style={{ width: 1, height: '80%', backgroundColor: 'rgba(255,255,255,0.2)' }} />
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Row style={{ gap: 4 }}>
                <Ionicons name="arrow-up-outline" size={14} color="#FF6369" />
                <T variant="small" color="rgba(255,255,255,0.75)">Pengeluaran</T>
              </Row>
              <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14, marginTop: 2 }}>
                {rupiah(totalKeluar)}
              </T>
            </View>
          </View>
        </Hero>

        <Box>
          <T variant="heading" style={{ fontSize: 16 }}>Ringkasan Job Studio</T>
          <Row style={{ gap: space.sm }}>
            <StatBox label="Total Job" value={jobsInRange.length} color={c.indigo} />
            <StatBox label="Selesai" value={jobsDone} color={c.income} />
            <StatBox label="Lunas" value={jobsPaid} color={c.teal} />
          </Row>

          {jobsByKind.length > 0 && (
            <View style={{ gap: 8, marginTop: 4 }}>
              <T variant="small" style={{ fontWeight: '600', color: c.text }}>Jenis Job Terbanyak</T>
              {jobsByKind.map(([k, n]) => (
                <BarItem key={k} label={k} value={n} max={jobsInRange.length} color={c.indigo} format={(v) => `${v} job`} />
              ))}
            </View>
          )}

          {topClients.length > 0 && (
            <View style={{ gap: 8, marginTop: 4 }}>
              <T variant="small" style={{ fontWeight: '600', color: c.text }}>Klien Utama</T>
              {topClients.map(([name, n]) => (
                <Row key={name} style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
                  <T numberOfLines={1} style={{ flex: 1, fontSize: 13 }}>{name}</T>
                  <Num size={13} color={c.muted}>{`${n} proyek`}</Num>
                </Row>
              ))}
            </View>
          )}
        </Box>

        <Box>
          <T variant="heading" style={{ fontSize: 16 }}>Arus Kas Bulanan</T>
          <T variant="small">Perbandingan total uang masuk dan keluar.</T>
          <View style={{ marginTop: 4 }}>
            <BarChart
              labels={perMonth.map((p) => monthShort(p.month).split(' ')[0])}
              series={[
                { name: 'Masuk', color: c.income, values: perMonth.map((p) => p.masuk) },
                { name: 'Keluar', color: c.expense, values: perMonth.map((p) => p.keluar) },
              ]}
            />
          </View>
        </Box>

        <Box>
          <T variant="heading" style={{ fontSize: 16 }}>Komposisi Pengeluaran</T>
          {byCategory.length === 0 ? (
            <T variant="small">Belum ada data pengeluaran pada periode ini.</T>
          ) : (
            <View style={{ marginTop: 4 }}>
              <DonutChart
                centerLabel={range === '1' ? 'Bulan ini' : range === '12' ? '1 Tahun' : '6 Bulan'}
                data={byCategory.slice(0, 6).map(([label, value], i) => ({
                  label,
                  value,
                  color: colors[i % colors.length],
                }))}
              />
            </View>
          )}
        </Box>

        {book === 'bisnis' && byProject.length > 0 && (
          <Box>
            <T variant="heading" style={{ fontSize: 16 }}>Pemasukan Berdasarkan Proyek</T>
            {byProject.map(([name, total]) => (
              <BarItem key={name} label={name} value={total} max={byProject[0][1]} color={c.teal} />
            ))}
          </Box>
        )}

        <View style={{ marginTop: space.sm }}>
          <T variant="small">Buku {book} · {from} – {end} · tanpa pindah buku. Di web pilih Simpan sebagai PDF saat mencetak.</T>
          {(['pdf', 'xlsx'] as const).map(fmt => <Button key={fmt}
            title={fmt === 'pdf' ? 'Cetak / simpan PDF' : 'Unduh Excel (.xlsx)'}
            disabled={loading || exporting || ready !== book + from}
            onPress={() => exportFile(fmt)} />)}
          <Button
            title="Ekspor semua buku (CSV)"
            icon="download-outline"
            variant="secondary"
            onPress={() => exportFile('csv')}
            loading={exporting}
          />
          <T variant="small" style={{ textAlign: 'center', marginTop: space.sm }}>
            Merekap seluruh transaksi finansial pada rentang waktu terpilih.
          </T>
        </View>
    </SubPage>
  );
}

// Kotak bergaris tipis, sama seperti kelompok menu di Akun
function Box({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <View style={{ borderWidth: 1, borderColor: c.border, borderRadius: radius.lg, padding: space.lg, gap: space.md }}>
      {children}
    </View>
  );
}

function group(rows: TxRow[], key: (r: TxRow) => string) {
  const map = new Map<string, number>();
  for (const r of rows) map.set(key(r), (map.get(key(r)) ?? 0) + r.amount);
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

function StatBox({ label, value, color }: { label: string; value: number; color: string }) {
  const c = useColors();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: c.bg,
        borderRadius: radius.md,
        padding: space.md,
        gap: 2,
        borderWidth: 1,
        borderColor: c.border,
        alignItems: 'center',
      }}
    >
      <Num size={20} color={color} weight="bold">{String(value)}</Num>
      <T variant="small" style={{ fontSize: 11 }}>{label}</T>
    </View>
  );
}

function BarItem({
  label,
  value,
  max,
  color,
  format = rupiah,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  format?: (v: number) => string;
}) {
  const c = useColors();
  return (
    <View style={{ gap: 4, marginTop: 4 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="small" color={c.text} numberOfLines={1} style={{ flex: 1, fontWeight: '500' }}>
          {label}
        </T>
        <Num size={12.5}>{format(value)}</Num>
      </Row>
      <View
        style={{
          height: 6,
          backgroundColor: c.border,
          borderRadius: radius.pill,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: `${(value / Math.max(1, max)) * 100}%`,
            height: '100%',
            backgroundColor: color,
            borderRadius: radius.pill,
          }}
        />
      </View>
    </View>
  );
}