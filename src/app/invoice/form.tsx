import { refreshLater } from '../../lib/pengingat';
import { Pesan } from '../../components/pesan';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
  Button,
  Chips,
  DateField,
  ErrorText,
  Field,
  FormSection,
  MoneyField,
  Num,
  Row,
  T,
} from '../../components/ui';
import { FormPage } from '../../components/subpage';
import { displayName, useAuth } from '../../lib/auth';
import { success } from '../../lib/haptic';
import {
  getBusiness,
  invoiceStatuses,
  markPaid,
  nextNumber,
  openPrintWindow,
  shareInvoicePdf,
  totals,
  unmarkPaid,
  type Invoice,
  type InvoiceStatus,
  type Item,
} from '../../lib/invoice';
import { rupiah, today } from '../../lib/keuangan';
import { invoiceReminderText, openWhatsAppTo } from '../../lib/kontak';
import { loadPackages, packageItem, type Package } from '../../lib/paket';
import { getMyTeam } from '../../lib/proyek';
import { supabase } from '../../lib/supabase';
import { radius, space, useColors } from '../../lib/theme';
import { showAlert } from '../../lib/dialog';

const emptyItem: Item = { desc: '', qty: 1, price: 0 };

export default function InvoiceForm() {
  const params = useLocalSearchParams<{ id?: string; project?: string }>();
  const { session } = useAuth();
  const c = useColors();
  const senderName = displayName(session?.user);

  const [id, setId] = useState<string | undefined>(params.id);
  const [number, setNumber] = useState('');
  const [client, setClient] = useState('');
  const [projectId, setProjectId] = useState<string | null>(params.project ?? null);
  const [projects, setProjects] = useState<
    { value: string; label: string; client: string | null; phone: string | null; jobType: string | null }[]
  >([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [paymentInfo, setPaymentInfo] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([{ ...emptyItem }]);
  const [discount, setDiscount] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [issueDate, setIssueDate] = useState(today());
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState('');
  const [status, setStatus] = useState<InvoiceStatus>('draft');
  const [transactionId, setTransactionId] = useState<string | null>(null);
  const inFlight = useRef(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadPackages().then(setPackages, () => {});
    getBusiness().then((b) => setPaymentInfo(b.payment_info));
    getMyTeam()
      .then((team) =>
        team
          ? supabase
              .from('projects')
              .select('id, title, client, client_phone, job_type')
              .eq('team_id', team.id)
              .order('created_at', { ascending: false })

          : null,
      )
      .then((res) => {
        const list = (res?.data ?? []).map((p) => ({
          value: p.id,
          label: p.title,
          client: p.client,
          phone: p.client_phone as string | null,
          jobType: p.job_type as string | null,
        }));
        setProjects(list);
        if (!params.id && params.project) {
          const p = list.find((x) => x.value === params.project);
          if (p) {
            setClient(p.client ?? '');
            setItems([{ desc: p.label, qty: 1, price: 0 }]);
          }
        }
      })
      .catch(() => {});

    if (params.id) {
      supabase
        .from('invoices')
        .select('*')
        .eq('id', params.id)
        .single()
        .then(({ data }) => {
          if (!data) return;
          const inv = data as Invoice;
          setNumber(inv.number);
          setClient(inv.client);
          setProjectId(inv.project_id);
          setItems(inv.items.length ? inv.items : [{ ...emptyItem }]);
          setDiscount(inv.discount);
          setPaidAmount(inv.paid_amount);
          setIssueDate(inv.issue_date);
          setDueDate(inv.due_date ?? '');
          setNotes(inv.notes ?? '');
          setTerms(inv.terms ?? '');
          setStatus(inv.status);
          setTransactionId(inv.transaction_id);
        });
    } else {
      nextNumber().then(setNumber);
      getBusiness().then((b) => setTerms(b.terms ?? ''));
    }
  }, [params.id, params.project]);

  const cleanItems = items.filter((i) => i.desc.trim() && i.price > 0).map((i) => ({ ...i, desc: i.desc.trim() }));
  const current: Invoice = {
    id: id ?? '',
    number: number.trim(),
    client: client.trim(),
    project_id: projectId,
    items: cleanItems,
    discount,
    paid_amount: paidAmount,
    issue_date: issueDate,
    due_date: dueDate || null,
    notes: notes.trim() || null,
    terms: terms.trim() || null,
    status,
    transaction_id: transactionId,
  };
  const { subtotal, total, due } = totals(current);
  const valid = paidAmount <= total && current.client !== '' && current.number !== '' && cleanItems.length > 0;
  const locked = status === 'lunas';

  const jobType = projects.find((p) => p.value === projectId)?.jobType ?? null;
  const sortedPackages = [...packages].sort(
    (a, b) => Number(b.job_type === jobType && !!jobType) - Number(a.job_type === jobType && !!jobType),
  );

  function addPackage(p: Package) {
    const filled = items.filter((i) => i.desc.trim() || i.price > 0);
    setItems([...filled, packageItem(p)]);
  }

  function remindClient() {
    const phone = projects.find((p) => p.value === projectId)?.phone ?? null;
    openWhatsAppTo(phone, invoiceReminderText(current, due, senderName, paymentInfo));
  }

  function updateItem(i: number, patch: Partial<Item>) {
    setItems(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  }

  async function persist(nextStatus = status): Promise<string | null> {
    if (locked) return id ?? null;
    const { id: _, transaction_id: __, ...row } = current;
    const res = id
      ? await supabase
          .from('invoices')
          .update({ ...row, status: nextStatus })
          .eq('id', id)
          .neq('status', 'lunas')
          .select('id')
          .single()
      : await supabase
          .from('invoices')
          .insert({ ...row, status: nextStatus })
          .select('id')
          .single();
    if (res.error) {
      setError(res.error.message);
      return null;
    }
    setId(res.data.id);
    setStatus(nextStatus);
    refreshLater();
    return res.data.id;
  }

  async function run(label: string, fn: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(label);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  }

  const save = () =>
    run('save', async () => {
      if (await persist()) {
        success();
        router.back();
        refreshLater();
      }
    });

  const share = () => {
    const win = openPrintWindow();
    run('share', async () => {
      if (locked && id) {
        const {data, error} = await supabase.from('invoices').select('*').eq('id', id).single();
        if (error) { win?.close(); throw error; }
        await shareInvoicePdf(data as Invoice, senderName, win);
        return;
      }
      const next = status === 'draft' ? 'terkirim' : status;
      const savedId = await persist(next);
      if (!savedId) return win?.close();
      await shareInvoicePdf({ ...current, id: savedId, status: next }, senderName, win);
    });
  };

  const togglePaid = () =>
    run('paid', async () => {
      if (locked) {
        await unmarkPaid(current);
        setStatus('terkirim');
        refreshLater();
        setTransactionId(null);
        return;
      }
      const savedId = await persist();
      if (!savedId) return;
      await markPaid({ ...current, id: savedId });
      success();
      router.back();
      refreshLater();
    });

  function confirmPaid() {
    if (locked) {
      showAlert('Batalkan status lunas?', 'Pemasukan yang tercatat otomatis akan dihapus.', [
        { text: 'Tidak', style: 'cancel' },
        { text: 'Batalkan', style: 'destructive', onPress: togglePaid },
      ]);
    } else {
      showAlert('Konfirmasi pembayaran diterima?', `${rupiah(due)} akan dicatat sebagai pemasukan Bisnis hari ini.`, [
        { text: 'Batal', style: 'cancel' },
        { text: 'Tandai lunas', onPress: togglePaid },
      ]);
    }
  }

  function remove() {
    if (locked) { setError('Batalkan pelunasan terlebih dahulu sebelum menghapus invoice.'); return; }
    showAlert('Hapus invoice?', undefined, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('invoices').delete().eq('id', id!).neq('status', 'lunas').select('id').single();
          if (error) { setError(error.message); return; }
          router.back();
          refreshLater();
        },
      },
    ]);
  }

  const statusTone =
    status === 'lunas'
      ? { color: c.income, tone: c.incomeSoft, icon: 'checkmark-circle-outline' as const }
      : status === 'terkirim'
        ? { color: c.accent, tone: c.pastelBlue, icon: 'paper-plane-outline' as const }
        : { color: c.muted, tone: c.surface, icon: 'create-outline' as const };

  return (
    <FormPage
      title={id ? 'Edit invoice' : 'Invoice baru'}
      subtitle={number}
      fallback="/invoice"
      badge={{
        icon: statusTone.icon,
        label: invoiceStatuses.find((s) => s.value === status)?.label ?? status,
        color: statusTone.color,
        tone: statusTone.tone,
      }}
    >
        {locked && <T color={c.income}>Lunas · rincian dikunci. Batalkan pelunasan untuk mengedit.</T>}
        <View pointerEvents={locked ? 'none' : 'auto'} style={{ gap: space.md }}>
        {/* Informasi Utama Klien */}
        <FormSection icon="person-outline" title="Klien">
          <Field label="Klien" placeholder="Nama klien atau perusahaan" value={client} onChangeText={setClient} />
          {projects.length > 0 && (
            <View style={{ gap: 6 }}>
              <T variant="label">Hubungkan ke job (opsional)</T>
              <Chips
                scroll
                options={projects}
                value={projectId}
                onChange={(pid) => setProjectId(pid === projectId ? null : pid)}
              />
            </View>
          )}
        </FormSection>

        {/* Rincian Item / Paket */}
        <FormSection icon="list-outline" title="Rincian layanan" hint={sortedPackages.length > 0 && !locked ? 'Ketuk paket untuk mengisi otomatis' : undefined}>

          {sortedPackages.length > 0 && !locked && (
            <View style={{ gap: 6 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
                {sortedPackages.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => addPackage(p)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: radius.md,
                      backgroundColor: p.job_type && p.job_type === jobType ? c.pastelBlue : c.surface,
                    }}
                  >
                    <T variant="small" color={c.text} style={{ fontWeight: '600' }}>{p.name}</T>
                    <T variant="small" color={c.muted}>{rupiah(p.price)}</T>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {items.map((it, i) => (
            <View key={i} style={{ borderRadius: radius.md, padding: space.md, gap: space.sm, borderWidth: 1, borderColor: c.border }}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <T variant="small" style={{ fontWeight: '700' }}>{`Item ${i + 1}`}</T>
                {items.length > 1 && (
                  <Pressable onPress={() => setItems(items.filter((_, j) => j !== i))} style={{ padding: 4 }}>
                    <Ionicons name="trash-outline" size={16} color={c.expense} />
                  </Pressable>
                )}
              </Row>
              <Field
                placeholder="Deskripsi (Misal: Video Highlight 3 Menit)"
                value={it.desc}
                onChangeText={(v) => updateItem(i, { desc: v })} label={''}              />
              <Row style={{ gap: space.sm, alignItems: 'flex-end' }}>
                <View style={{ width: 84 }}>
                  <Field
                    label="Qty"
                    keyboardType="number-pad"
                    value={String(it.qty || '')}
                    onChangeText={(v) => updateItem(i, { qty: Number(v.replace(/\D/g, '')) || 0 })}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <MoneyField label="Harga" value={it.price} onChange={(n) => updateItem(i, { price: n })} />
                </View>
              </Row>
            </View>
          ))}

          <Pressable
            onPress={() => setItems([...items, { ...emptyItem }])}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingVertical: 12,
              borderRadius: radius.md,
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: c.accent,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Ionicons name="add" size={18} color={c.accent} />
            <T color={c.accent} style={{ fontWeight: '700' }}>Tambah item</T>
          </Pressable>
        </FormSection>

        {/* Diskon & Pembayaran Awal (DP) */}
        <FormSection icon="calculator-outline" title="Potongan dan pembayaran">
          <Row style={{ gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <MoneyField label="Diskon" value={discount} onChange={setDiscount} />
            </View>
            <View style={{ flex: 1 }}>
              <MoneyField label="Total DP / cicilan" value={paidAmount} onChange={setPaidAmount} />
            </View>
          </Row>

          {/* Kartu Ringkasan Kalkulasi */}
          <View style={{ backgroundColor: c.surface, borderRadius: radius.md, padding: space.md, gap: 6 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T variant="small">Subtotal</T>
              <T variant="small">{rupiah(subtotal)}</T>
            </Row>
            {discount > 0 && (
              <Row style={{ justifyContent: 'space-between' }}>
                <T variant="small">Diskon</T>
                <T variant="small">-{rupiah(discount)}</T>
              </Row>
            )}
            {paidAmount > 0 && (
              <Row style={{ justifyContent: 'space-between' }}>
                <T variant="small">Sudah dibayar</T>
                <T variant="small">-{rupiah(paidAmount)}</T>
              </Row>
            )}
            <Row style={{ justifyContent: 'space-between', paddingTop: 8, borderTopWidth: 1, borderTopColor: c.border, marginTop: 4 }}>
              <T variant="heading" style={{ fontSize: 15 }}>{locked ? 'Sisa tagihan (lunas)' : paidAmount > 0 ? 'Sisa tagihan' : 'Total tagihan'}</T>
              <Num size={18} weight="bold" color={locked ? c.income : c.accent}>{rupiah(locked ? 0 : due)}</Num>
            </Row>
          </View>
        </FormSection>

        {/* Tanggal & Ketentuan */}
        <FormSection icon="calendar-outline" title="Tanggal dan catatan">
          <DateField label="Tanggal Invoice" value={issueDate} onChange={setIssueDate} />
          <DateField label="Jatuh Tempo" value={dueDate} onChange={setDueDate} optional />
          <Field label="Catatan Tambahan" placeholder="Opsional" multiline value={notes} onChangeText={setNotes} />
          <Field
            label="Syarat & Ketentuan (Terms)"
            multiline
            value={terms}
            onChangeText={setTerms}
            style={{ minHeight: 120, fontSize: 14 }}
          />
          <T variant="small">Teks bawaan bisa diubah di Akun, Profil dan Usaha.</T>
        </FormSection>

        </View>
        {paidAmount > total && <T color={c.expense}>DP melebihi total setelah diskon.</T>}
        {!locked && <T variant="small">Catat DP di Keuangan saat diterima. Saat lunas, hanya sisa tagihan yang masuk otomatis.</T>}
        {valid && <Pesan key={[projectId, projects.length, client, number, status, due, dueDate].join('|')}
          phone={projects.find(p => p.value === projectId)?.phone ?? ''}
          templates={[locked || !due
            ? { label: 'Konfirmasi pelunasan', text: 'Halo ' + client + ', terima kasih atas pelunasan invoice ' + number + '. Salam, STUDIO 8.' }
            : { label: 'Tinjau pengingat tagihan', text: invoiceReminderText(current, due, senderName, paymentInfo) }]} />}
        <ErrorText>{error}</ErrorText>

        {/* Tombol Aksi */}
        <View style={{ gap: space.sm, marginTop: space.sm }}>
          <Button
            title="Bagikan PDF"
            icon="share-outline"
            variant="accent"
            onPress={share}
            loading={busy === 'share'}
            disabled={!valid || busy !== null}
          />
          <Button
            title="Simpan"
            icon="checkmark"
            variant="secondary"
            onPress={save}
            loading={busy === 'save'}
            disabled={locked || !valid || busy !== null}
          />
          <Button
            title={locked ? 'Batalkan status lunas' : 'Tandai lunas'}
            variant="secondary"
            icon={locked ? 'arrow-undo-outline' : 'checkmark-circle-outline'}
            onPress={confirmPaid}
            loading={busy === 'paid'}
            disabled={!valid || busy !== null}
          />
          {id && !locked && due > 0 && (
            <Button title="Ingatkan klien via WhatsApp" icon="logo-whatsapp" variant="secondary" onPress={remindClient} />
          )}
          {id && !locked && <Button title="Hapus invoice" icon="trash-outline" variant="danger" onPress={remove} />}
        </View>
    </FormPage>
  );
}