import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { View } from 'react-native';

import { FormPage } from '../../components/subpage';
import { Button, Chips, DateField, ErrorText, Field, FormSection, MoneyField, Segmented, T } from '../../components/ui';
import { success } from '../../lib/haptic';
import { books, categories, TRANSFER, today, type Book, type TxType } from '../../lib/keuangan';
import { getMyTeam } from '../../lib/proyek';
import { supabase } from '../../lib/supabase';
import { showAlert } from '../../lib/dialog';
import { useColors } from '../../lib/theme';

type Mode = TxType | 'pindah';

export default function TransaksiForm() {
  const params = useLocalSearchParams<{ id?: string; book?: Book; project?: string; mode?: TxType }>();
  const editing = !!params.id;
  const c = useColors();
  const [book, setBook] = useState<Book>(params.book === 'pribadi' ? 'pribadi' : 'bisnis');
  const [mode, setMode] = useState<Mode>(params.mode === 'masuk' ? 'masuk' : 'keluar');
  const [amount, setAmount] = useState(0);
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(today());
  const [projectId, setProjectId] = useState<string | null>(params.project ?? null);
  const [projects, setProjects] = useState<{ value: string; label: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (params.id) {
      supabase
        .from('transactions')
        .select('*')
        .eq('id', params.id)
        .single()
        .then(({ data }) => {
          if (!data) return;
          setBook(data.book);
          setMode(data.type);
          setAmount(data.amount);
          setCategory(data.category);
          setNote(data.note ?? '');
          setDate(data.date);
          setProjectId(data.project_id);
        });
    }
    // Proyek aktif untuk menandai pemasukan bisnis
    getMyTeam()
      .then((team) =>
        team
          ? supabase
              .from('projects')
              .select('id, title')
              .eq('team_id', team.id)
              .order('created_at', { ascending: false })
              .limit(20)
          : null,
      )
      .then((res) => setProjects((res?.data ?? []).map((p) => ({ value: p.id, label: p.title }))))
      .catch(() => setProjects([]));
  }, [params.id]);

  const isTransfer = mode === 'pindah';
  const type: TxType = isTransfer ? 'keluar' : mode;
  const other: Book = book === 'bisnis' ? 'pribadi' : 'bisnis';
  // Pemasukan dan biaya Bisnis bisa ditandai ke job supaya laba per job terhitung
  const linkProject = book === 'bisnis' && !isTransfer && projects.length > 0;
  const valid = amount > 0 && (isTransfer || category !== '');

  const options =
    categories[book][type].includes(category) || !category
      ? categories[book][type]
      : [...categories[book][type], category];

  async function save() {
    setBusy(true);
    setError(null);
    let res;
    if (isTransfer) {
      // Pindah saldo: keluar dari satu buku, masuk ke buku lain
      const label = book === 'bisnis' ? 'Gaji dari bisnis' : TRANSFER;
      res = await supabase.from('transactions').insert([
        { book, type: 'keluar', amount, category: TRANSFER, note: note.trim() || `Ke ${other}`, date },
        { book: other, type: 'masuk', amount, category: label, note: note.trim() || `Dari ${book}`, date },
      ]);
    } else {
      const row = {
        book,
        type,
        amount,
        category,
        note: note.trim() || null,
        date,
        project_id: linkProject ? projectId : null,
      };
      res = editing
        ? await supabase.from('transactions').update(row).eq('id', params.id!)
        : await supabase.from('transactions').insert(row);
    }
    setBusy(false);
    if (res.error) setError(res.error.message);
    else {
      success();
      router.back();
    }
  }

  function remove() {
    showAlert('Hapus transaksi?', undefined, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('transactions').delete().eq('id', params.id!).select('id').single();
          if (error) { setError(error.message); return; }
          router.back();
        },
      },
    ]);
  }

  const tone = isTransfer ? c.accent : mode === 'masuk' ? c.income : c.expense;

  return (
    <FormPage
      title={editing ? 'Edit transaksi' : 'Transaksi baru'}
      subtitle={isTransfer ? 'Pindahkan saldo antar buku' : `Catat uang ${mode} di buku ${book}`}
    >
      <Segmented
        value={mode}
        onChange={(m) => {
          setMode(m);
          setCategory('');
        }}
        options={[
          { value: 'keluar', label: 'Keluar' },
          { value: 'masuk', label: 'Masuk' },
          ...(editing ? [] : [{ value: 'pindah' as const, label: 'Pindah' }]),
        ]}
      />

      <FormSection
        icon={isTransfer ? 'swap-horizontal-outline' : mode === 'masuk' ? 'arrow-down-outline' : 'arrow-up-outline'}
        title="Jumlah"
      >
        <MoneyField label={isTransfer ? 'Yang dipindah' : mode === 'masuk' ? 'Uang masuk' : 'Uang keluar'} value={amount} onChange={setAmount} big />
        <View style={{ height: 3, borderRadius: 2, backgroundColor: tone, opacity: amount > 0 ? 1 : 0.25 }} />
      </FormSection>

      <FormSection icon="albums-outline" title={isTransfer ? 'Dari buku' : 'Buku dan kategori'}>
        <Chips
          options={books}
          value={book}
          onChange={(b) => {
            setBook(b);
            setCategory('');
          }}
        />
        {isTransfer ? (
          <T variant="small">
            Saldo pindah dari {book} ke {other}. Contoh: ambil gaji dari bisnis ke pribadi.
          </T>
        ) : (
          <>
            <T variant="label">Kategori</T>
            <Chips options={options.map((x) => ({ value: x, label: x }))} value={category} onChange={setCategory} />
          </>
        )}
      </FormSection>

      {linkProject && (
        <FormSection
          icon="briefcase-outline"
          title={mode === 'masuk' ? 'Dari job' : 'Untuk job'}
          hint="Opsional, supaya laba per job terhitung"
        >
          <Chips
            scroll
            options={projects}
            value={projectId}
            onChange={(id) => setProjectId(id === projectId ? null : id)}
          />
        </FormSection>
      )}

      <FormSection icon="calendar-outline" title="Tanggal dan catatan">
        <DateField label="Tanggal" value={date} onChange={setDate} />
        <Field label="Catatan" placeholder="Opsional" value={note} onChangeText={setNote} />
      </FormSection>

      <ErrorText>{error}</ErrorText>
      <Button title="Simpan" icon="checkmark" variant="accent" onPress={save} loading={busy} disabled={!valid} />
      {editing && <Button title="Hapus transaksi" icon="trash-outline" variant="danger" onPress={remove} />}
    </FormPage>
  );
}
