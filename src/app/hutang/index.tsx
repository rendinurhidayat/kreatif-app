import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

import { Hero, RoundButton, SubHeader, SubPage } from '../../components/subpage';
import { Empty, ListItem, Pill, Row, Segmented, SwipeRow } from '../../components/ui';
import { success, warn } from '../../lib/haptic';
import { formatDate, rupiah, today, type Debt } from '../../lib/keuangan';
import { supabase } from '../../lib/supabase';
import { fonts, radius, space, useColors } from '../../lib/theme';
import { showAlert } from '../../lib/dialog';

export default function Hutang() {
  const c = useColors();
  const [items, setItems] = useState<Debt[]>([]);
  const [filter, setFilter] = useState<'aktif' | 'lunas'>('aktif');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('debts')
      .select('*')
      .order('due_date', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false });
    setItems((data as Debt[]) ?? []);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function togglePaid(d: Debt) {
    success();
    const nextPaid = !d.paid;
    setItems(items.map((x) => (x.id === d.id ? { ...x, paid: nextPaid } : x)));
    await supabase.from('debts').update({ paid: nextPaid }).eq('id', d.id);
  }

  function remove(d: Debt) {
    warn();
    showAlert('Hapus catatan ini?', d.person, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          setItems(items.filter((x) => x.id !== d.id));
          await supabase.from('debts').delete().eq('id', d.id);
        },
      },
    ]);
  }

  const open = items.filter((d) => !d.paid);
  const hutang = open.filter((d) => d.direction === 'hutang').reduce((s, d) => s + d.amount, 0);
  const piutang = open.filter((d) => d.direction === 'piutang').reduce((s, d) => s + d.amount, 0);
  const shown = items.filter((d) => (filter === 'lunas' ? d.paid : !d.paid));
  const block = (i: number) => FadeInDown.delay(i * 70).duration(400);

  return (
    <SubPage scroll={false} title="Hutang dan Piutang">
      <FlatList
        data={shown}
        keyExtractor={(d) => d.id}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: 120, gap: space.md }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={c.muted} />}
        ListHeaderComponent={
          <View style={{ gap: space.md, marginBottom: space.sm }}>
            <SubHeader
              title="Hutang dan Piutang"
              subtitle="Geser ke kanan untuk lunas, ke kiri untuk hapus"
              right={<RoundButton icon="add" label="Catat" accent onPress={() => router.push('/hutang/form')} />}
            />

            <Hero>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ gap: 2 }}>
                  <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.text, fontSize: 13 }}>Piutang aktif</Text>
                  <Text style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 26 }}>{rupiah(piutang)}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.text, fontSize: 13 }}>Hutang</Text>
                  <Text style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 18 }}>{rupiah(hutang)}</Text>
                </View>
              </Row>
              <Row
                style={{
                  marginTop: space.xs,
                  backgroundColor: 'rgba(255,255,255,0.14)',
                  borderRadius: radius.md,
                  paddingVertical: space.sm,
                  paddingHorizontal: space.md,
                  justifyContent: 'space-between',
                }}
              >
                <Row style={{ gap: 6 }}>
                  <Ionicons name="wallet-outline" size={16} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontFamily: fonts.text, fontSize: 13 }}>Selisih bersih</Text>
                </Row>
                <Text style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 15 }}>{rupiah(piutang - hutang)}</Text>
              </Row>
            </Hero>

            <Segmented
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'aktif', label: 'Belum lunas' },
                { value: 'lunas', label: 'Lunas' },
              ]}
            />
          </View>
        }
        ListEmptyComponent={loading ? undefined : <Empty icon="checkmark-circle-outline" text="Tidak ada catatan hutang/piutang." />}
        renderItem={({ item, index }) => {
          const late = !item.paid && item.due_date !== null && item.due_date < today();
          return (
            <Animated.View entering={block(index)}>
              <SwipeRow
                left={{
                  label: item.paid ? 'Belum' : 'Lunas',
                  icon: item.paid ? 'arrow-undo-outline' : 'checkmark',
                  color: c.income,
                  onPress: () => togglePaid(item),
                }}
                right={{ label: 'Hapus', icon: 'trash-outline', color: c.expense, onPress: () => remove(item) }}
              >
                <ListItem
                  icon={item.direction === 'hutang' ? 'arrow-up' : 'arrow-down'}
                  iconBg={item.direction === 'hutang' ? c.pastelPlum : c.pastelTeal}
                  iconColor={item.direction === 'hutang' ? c.plum : c.teal}
                  title={item.person}
                  subtitle={[item.due_date && `Jatuh tempo ${formatDate(item.due_date)}`, item.note].filter(Boolean).join(' · ')}
                  right={rupiah(item.amount)}
                  rightSub={
                    <Pill
                      label={item.paid ? 'Lunas' : late ? 'Lewat tempo' : item.direction === 'hutang' ? 'Hutang' : 'Piutang'}
                      tone={item.paid ? 'good' : late ? 'bad' : 'neutral'}
                    />
                  }
                  dim={item.paid}
                  onPress={() => router.push({ pathname: '/hutang/form', params: { id: item.id } })}
                />
              </SwipeRow>
            </Animated.View>
          );
        }}
      />
    </SubPage>
  );
}