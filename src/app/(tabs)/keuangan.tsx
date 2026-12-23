import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, SectionList, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import {
  Empty,
  ErrorText,
  Fab,
  FadeIn,
  ListItem,
  Money,
  Page,
  Row,
  Segmented,
  SwipeRow,
  T,
  IconButton,
} from '../../components/ui';
import { warn } from '../../lib/haptic';
import {
  books,
  byDay,
  formatDay,
  loadMonth,
  monthName,
  rupiah,
  shiftMonth,
  today,
  type Book,
  type Transaction,
} from '../../lib/keuangan';
import { supabase } from '../../lib/supabase';
import { radius, space, useColors } from '../../lib/theme';
import { showAlert } from '../../lib/dialog';

export default function Keuangan() {
  const c = useColors();
  const [book, setBook] = useState<Book>('bisnis');
  const [month, setMonth] = useState(today().slice(0, 7));
  const [items, setItems] = useState<Transaction[]>([]);
  const [sum, setSum] = useState({ saldo: 0, masuk: 0, keluar: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { transactions, ...s } = await loadMonth(book, month);
      setItems(transactions);
      setSum(s);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [book, month]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  function remove(t: Transaction) {
    warn();
    showAlert('Hapus transaksi?', `${t.category} ${rupiah(t.amount)}`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          setItems(items.filter((x) => x.id !== t.id));
          await supabase.from('transactions').delete().eq('id', t.id);
          load();
        },
      },
    ]);
  }

  const isThisMonth = month === today().slice(0, 7);

  const header = (
    <View style={{ gap: space.md, marginBottom: space.md }}>
      <Segmented value={book} onChange={setBook} options={books} />

      {/* Kartu Utama Saldo dengan Gradasi Ungu ala Dashboard */}
      <LinearGradient
        colors={['#3B2FC9', '#5B3FE6', '#8B5CF6']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: radius.lg + 4, padding: space.lg, gap: 12, overflow: 'hidden' }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T variant="small" color="rgba(255,255,255,0.75)">
            Saldo {book === 'bisnis' ? 'Bisnis' : 'Pribadi'} · {monthName(month)}
          </T>
          <Row style={{ gap: 2 }}>
            <Pressable
              onPress={() => setMonth(shiftMonth(month, -1))}
              style={{ padding: 6, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 8 }}
            >
              <Ionicons name="chevron-back" size={16} color="#FFFFFF" />
            </Pressable>
            <Pressable
              onPress={() => !isThisMonth && setMonth(shiftMonth(month, 1))}
              style={[{ padding: 6, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 8 }, isThisMonth && { opacity: 0.4 }]}
              disabled={isThisMonth}
            >
              <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />
            </Pressable>
          </Row>
        </View>

        <Money value={sum.saldo} size={32} color="#FFFFFF" />

        <View
          style={{
            flexDirection: 'row',
            backgroundColor: 'rgba(255,255,255,0.14)',
            borderRadius: radius.md,
            paddingVertical: space.sm,
            paddingHorizontal: space.md,
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Row style={{ gap: 4 }}>
              <Ionicons name="arrow-down-outline" size={14} color="#3DD68C" />
              <T variant="small" color="rgba(255,255,255,0.75)">Masuk</T>
            </Row>
            <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14, marginTop: 2 }}>
              {rupiah(sum.masuk)}
            </T>
          </View>
          <View style={{ width: 1, height: '80%', backgroundColor: 'rgba(255,255,255,0.2)' }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Row style={{ gap: 4 }}>
              <Ionicons name="arrow-up-outline" size={14} color="#FF6369" />
              <T variant="small" color="rgba(255,255,255,0.75)">Keluar</T>
            </Row>
            <T style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14, marginTop: 2 }}>
              {rupiah(sum.keluar)}
            </T>
          </View>
        </View>
      </LinearGradient>

      <ErrorText>{error}</ErrorText>
    </View>
  );

  return (
    <Page
      title="Keuangan"
      scroll={false}
      action={
        <Row>
          <IconButton name="swap-vertical-outline" outline onPress={() => router.push('/hutang')} label="Hutang" />
          <IconButton name="bar-chart-outline" outline onPress={() => router.push('/laporan')} />
        </Row>
      }
    >
      <SectionList
        sections={byDay(items)}
        keyExtractor={(t) => t.id}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 120 }}
        ListHeaderComponent={header}
        stickySectionHeadersEnabled={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={c.muted} />}
        ListEmptyComponent={loading ? undefined : <Empty icon="receipt-outline" text="Belum ada transaksi bulan ini." />}
        renderSectionHeader={({ section }) => (
          <T variant="label" style={{ marginTop: space.md, marginBottom: space.xs }}>
            {formatDay(section.title)}
          </T>
        )}
        renderItem={({ item, index }) => (
          <FadeIn index={index}>
            <SwipeRow right={{ label: 'Hapus', icon: 'trash-outline', color: c.expense, onPress: () => remove(item) }}>
              <ListItem
                icon={item.type === 'masuk' ? 'arrow-down' : 'arrow-up'}
                iconBg={item.type === 'masuk' ? c.incomeSoft : c.surface}
                iconColor={item.type === 'masuk' ? c.income : c.text}
                title={item.category}
                subtitle={[item.projects?.title, item.note].filter(Boolean).join(' · ')}
                right={`${item.type === 'masuk' ? '+' : '-'}${rupiah(item.amount)}`}
                rightColor={item.type === 'masuk' ? c.income : c.text}
                onPress={() => router.push({ pathname: '/transaksi/form', params: { id: item.id } })}
              />
            </SwipeRow>
          </FadeIn>
        )}
      />
      <Fab onPress={() => router.push({ pathname: '/transaksi/form', params: { book } })} />
    </Page>
  );
}