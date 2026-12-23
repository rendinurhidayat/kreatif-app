import { refreshLater } from '../../lib/pengingat';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Switch, View } from 'react-native';

import { FormPage } from '../../components/subpage';
import { Button, DateField, ErrorText, Field, FormSection, MoneyField, Row, Segmented, T } from '../../components/ui';
import { success } from '../../lib/haptic';
import { today } from '../../lib/keuangan';
import { supabase } from '../../lib/supabase';
import { useColors, radius, space } from '../../lib/theme';
import { showAlert } from '../../lib/dialog';

export default function HutangForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const c = useColors();
  const [direction, setDirection] = useState<'hutang' | 'piutang'>('piutang');
  const [person, setPerson] = useState('');
  const [amount, setAmount] = useState(0);
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [paid, setPaid] = useState(false);
  const [wasPaid, setWasPaid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    supabase
      .from('debts')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data }) => {
        if (!data) return;
        setDirection(data.direction);
        setPerson(data.person);
        setAmount(data.amount);
        setDueDate(data.due_date ?? '');
        setNote(data.note ?? '');
        setPaid(data.paid);
        setWasPaid(data.paid);
      });
  }, [id]);

  const valid = amount > 0 && person.trim() !== '';

  async function write(recordTransaction: boolean) {
    setBusy(true);
    const row = { direction, person: person.trim(), amount, due_date: dueDate || null, note: note.trim() || null, paid };
    const res = id ? await supabase.from('debts').update(row).eq('id', id) : await supabase.from('debts').insert(row);
    
    if (!res.error && recordTransaction) {
      await supabase.from('transactions').insert({
        book: 'bisnis',
        type: direction === 'piutang' ? 'masuk' : 'keluar',
        amount,
        category: 'Lainnya',
        note: `${direction === 'piutang' ? 'Pelunasan piutang' : 'Bayar hutang'} · ${person.trim()}`,
        date: today(),
      });
    }
    
    setBusy(false);
    if (res.error) setError(res.error.message);
    else {
      success();
      router.back();
      refreshLater();
    }
  }

  function save() {
    if (paid && !wasPaid) {
      showAlert('Catat ke Keuangan Bisnis?', 'Apakah pelunasan ini ingin langsung dimasukkan sebagai arus kas masuk/keluar di laporan keuangan?', [
        { text: 'Tidak', onPress: () => write(false) },
        { text: 'Ya, Catat', onPress: () => write(true) },
      ]);
    } else {
      write(false);
    }
  }

  function remove() {
    showAlert('Hapus catatan ini?', undefined, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await supabase.from('debts').delete().eq('id', id!);
          router.back();
          refreshLater();
        },
      },
    ]);
  }

  return (
    <FormPage
      title={id ? 'Edit catatan' : 'Hutang / Piutang baru'}
      subtitle={direction === 'piutang' ? 'Uang yang masih harus kamu terima' : 'Uang yang masih harus kamu bayar'}
      fallback="/hutang"
    >
      <Segmented
        value={direction}
        onChange={setDirection}
        options={[
          { value: 'piutang', label: 'Piutang' },
          { value: 'hutang', label: 'Hutang' },
        ]}
      />

      <FormSection icon={direction === 'piutang' ? 'arrow-down-outline' : 'arrow-up-outline'} title="Jumlah dan pihak">
        <MoneyField label="Jumlah" value={amount} onChange={setAmount} big />
        <Field
          label={direction === 'piutang' ? 'Siapa yang berhutang' : 'Hutang ke siapa'}
          placeholder="Misal: Klien A / Vendor B"
          value={person}
          onChangeText={setPerson}
        />
      </FormSection>

      <FormSection icon="calendar-outline" title="Jatuh tempo dan catatan">
        <DateField label="Tanggal jatuh tempo" value={dueDate} onChange={setDueDate} optional />
        <Field label="Catatan" placeholder="Keterangan opsional" value={note} onChangeText={setNote} />
      </FormSection>

      {id && (
        <Row
          style={{
            justifyContent: 'space-between',
            borderWidth: 1,
            borderColor: paid ? c.income : c.border,
            backgroundColor: paid ? c.incomeSoft : 'transparent',
            borderRadius: radius.lg,
            padding: space.lg,
          }}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <T style={{ fontWeight: '700' }}>Sudah lunas</T>
            <T variant="small">Bisa langsung dicatat ke Keuangan Bisnis</T>
          </View>
          <Switch value={paid} onValueChange={setPaid} trackColor={{ true: c.income }} />
        </Row>
      )}

      <ErrorText>{error}</ErrorText>
      <Button title="Simpan" icon="checkmark" variant="accent" onPress={save} loading={busy} disabled={!valid} />
      {id && <Button title="Hapus catatan" icon="trash-outline" variant="danger" onPress={remove} />}
    </FormPage>
  );
}
