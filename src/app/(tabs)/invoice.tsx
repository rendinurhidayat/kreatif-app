import { refreshLater } from '../../lib/pengingat';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, RefreshControl, Text, View } from 'react-native';

import { Hero } from '../../components/subpage';
import { Empty, ErrorText, Fab, FadeIn, ListItem, Page, Pill, Segmented, SwipeRow, T } from '../../components/ui';
import { success, warn } from '../../lib/haptic';
import { invoiceStatuses, markPaid, totals, type Invoice } from '../../lib/invoice';
import { formatDate, formatLongDate, rupiah, today } from '../../lib/keuangan';
import { supabase } from '../../lib/supabase';
import { fonts, radius, space, useColors } from '../../lib/theme';
import { showAlert } from '../../lib/dialog';

export default function Invoices() {
  const c = useColors();
  const paying = useRef(new Set<string>());
  const [items, setItems] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('invoices').select('*').order('created_at', { ascending: false });
    setLoading(false);
    if (error) setError(error.message);
    else {
      setItems((data as Invoice[]) ?? []);
      setError(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  function paid(inv: Invoice) {
    showAlert('Tandai lunas?', `${rupiah(totals(inv).due)} dicatat sebagai pemasukan Bisnis hari ini.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Tandai lunas',
        onPress: async () => {
          if (paying.current.has(inv.id)) return;
          paying.current.add(inv.id);
          try {
            await markPaid(inv);
            refreshLater();
            success();
            load();
          } catch (e) {
            setError((e as Error).message);
            load();
          } finally { paying.current.delete(inv.id); }
        },
      },
    ]);
  }

  function remove(inv: Invoice) {
    warn();
    showAlert('Hapus invoice?', inv.number, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('invoices').delete().eq('id', inv.id).neq('status', 'lunas').select('id').single();
          if (error) { setError(error.message); return; }
          refreshLater();
          load();
        },
      },
    ]);
  }

  const unpaid = items.filter((i) => i.status !== 'lunas');
  const paidItems = items.filter((i) => i.status === 'lunas');

  const outstanding = unpaid.reduce((s, i) => s + totals(i).due, 0);
  const now = today();
  const late = unpaid.filter((i) => i.due_date && i.due_date < now);
  const paidTotal = paidItems.reduce((s, i) => s + totals(i).total, 0);

  const [tab, setTab] = useState<'aktif' | 'dp' | 'telat' | 'lunas'>('aktif');
  const partial = unpaid.filter(i => i.paid_amount > 0 && totals(i).due > 0);
  const shown = tab === 'dp' ? partial : tab === 'telat' ? late : tab === 'aktif' ? unpaid : paidItems;

  return (
    <Page title="Tagihan" subtitle={formatLongDate()} scroll={false}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 120, gap: space.md }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={c.muted} />}
      >
        {/* Ringkasan tagihan, satu kartu seperti Beranda */}
        <Hero>
          <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.text, fontSize: 14 }}>Belum dibayar klien</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 30 }}>{rupiah(outstanding)}</Text>
          <View
            style={{
              flexDirection: 'row',
              marginTop: space.xs,
              backgroundColor: 'rgba(255,255,255,0.12)',
              borderRadius: radius.md,
              paddingVertical: space.md,
            }}
          >
            <HeroStat label="Aktif" value={String(unpaid.length)} />
            <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.18)' }} />
            <HeroStat label="Lewat tempo" value={String(late.length)} warn={late.length > 0} />
            <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.18)' }} />
            <HeroStat label="Total lunas" value={rupiahShort(paidTotal)} />
          </View>
        </Hero>

        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'aktif', label: 'Aktif' },
            { value: 'dp', label: 'DP' },
            { value: 'telat', label: 'Telat' },
            { value: 'lunas', label: 'Lunas' },
          ]}
        />

        <ErrorText>{error}</ErrorText>

        {shown.length === 0 ? (
          <Empty
            icon={tab === 'aktif' ? 'checkmark-circle-outline' : 'document-text-outline'}
            text={tab === 'dp' ? 'Tidak ada pembayaran sebagian.' : tab === 'telat' ? 'Tidak ada tagihan terlambat.' : tab === 'aktif' ? 'Semua invoice sudah lunas.' : 'Belum ada invoice yang lunas.'}
          />
        ) : (
          <View style={{ gap: space.sm }}>
            {shown.map((item, index) => {
              const { due, total } = totals(item);
              const isPaid = item.status === 'lunas';
              const isLate = !isPaid && item.due_date !== null && item.due_date < now;
              const tone = isPaid ? 'good' : isLate ? 'bad' : item.status === 'terkirim' ? 'info' : 'neutral';
              return (
                <FadeIn key={item.id} index={index}>
                  <SwipeRow
                    left={isPaid ? undefined : { label: 'Lunas', icon: 'checkmark', color: c.income, onPress: () => paid(item) }}
                    right={isPaid ? undefined : { label: 'Hapus', icon: 'trash-outline', color: c.expense, onPress: () => remove(item) }}
                  >
                    <ListItem
                      icon={isPaid ? 'checkmark-done-outline' : isLate ? 'alert-circle-outline' : 'document-text-outline'}
                      iconBg={isPaid ? c.incomeSoft : isLate ? c.expenseSoft : c.pastelBlue}
                      iconColor={isPaid ? c.income : isLate ? c.expense : c.accent}
                      title={item.client}
                      subtitle={[
                        `#${item.number.replace('INV-', '')}`,
                        isPaid
                          ? `Terbit ${formatDate(item.issue_date)}`
                          : item.due_date
                            ? `Tempo ${formatDate(item.due_date)}`
                            : `Terbit ${formatDate(item.issue_date)}`,
                      ].join(' · ')}
                      right={rupiah(isPaid ? total : due)}
                      rightSub={
                        <Pill
                          label={isLate ? 'Lewat tempo' : invoiceStatuses.find((s) => s.value === item.status)!.label}
                          tone={tone}
                        />
                      }
                      onPress={() => router.push({ pathname: '/invoice/form', params: { id: item.id } })}
                    />
                  </SwipeRow>
                  {!isPaid && <View style={{ paddingHorizontal: 12, gap: 6, paddingBottom: 10 }}>
                    <T variant="small">DP {rupiah(item.paid_amount)} dari {rupiah(total)} · Sisa {rupiah(due)}</T>
                    <View style={{ height: 5, backgroundColor: c.border, borderRadius: 4 }}>
                      <View style={{ height: 5, backgroundColor: c.income, borderRadius: 4,
                        width: `${total ? Math.min(100, 100 * item.paid_amount / total) : 0}%` }} />
                    </View>
                  </View>}
                </FadeIn>
              );
            })}
            <T variant="small" style={{ textAlign: 'center', marginTop: space.xs }}>
              {tab === 'aktif' ? 'Geser ke kanan untuk lunas, ke kiri untuk hapus.' : tab === 'lunas' ? 'Buka invoice untuk membatalkan pelunasan.' : 'Geser ke kiri untuk hapus.'}
            </T>
          </View>
        )}
      </ScrollView>
      <Fab label="Invoice baru" onPress={() => router.push('/invoice/form')} />
    </Page>
  );
}

// Rp 3.500.000 jadi 3,5 jt supaya muat di kartu
function rupiahShort(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  if (n >= 1_000) return `${Math.round(n / 1_000)} rb`;
  return String(n);
}

function HeroStat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Text style={{ color: 'rgba(255,255,255,0.7)', fontFamily: fonts.text, fontSize: 11.5 }}>{label}</Text>
      <Text style={{ color: warn ? '#FECACA' : '#FFFFFF', fontFamily: fonts.numBold, fontSize: 16 }}>{value}</Text>
    </View>
  );
}
