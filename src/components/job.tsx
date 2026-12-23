import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, Share, TextInput, View } from 'react-native';

import { addGear, gearPresets, loadGear, removeGear, setGearDone, type Gear } from '../lib/alat';
import { showAlert } from '../lib/dialog';
import { success, tap } from '../lib/haptic';
import { rupiah } from '../lib/keuangan';
import { openWhatsAppTo } from '../lib/kontak';
import { portalUrl, setPortal } from '../lib/portal';
import type { Member, Project } from '../lib/proyek';
import { supabase } from '../lib/supabase';
import { fonts, radius, space, useColors } from '../lib/theme';
import { Group, GroupLabel, IconTile } from './subpage';
import { Avatar, Button, ErrorText, MoneyField, Num, Row, T } from './ui';

// Checklist alat yang dibawa ke lokasi
export function GearList({ projectId }: { projectId: string }) {
  const c = useColors();
  const [items, setItems] = useState<Gear[]>([]);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    loadGear(projectId).then(setItems, (e) => setError(e.message));
  }, [projectId]);

  useEffect(load, [load]);

  async function run(fn: () => Promise<void>) {
    try {
      await fn();
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
    load();
  }

  const add = (names: string[]) => run(() => addGear(projectId, names));
  const missing = gearPresets.filter((p) => !items.some((i) => i.name.toLowerCase() === p.toLowerCase()));
  const ready = items.filter((i) => i.done).length;

  return (
    <View style={{ gap: space.sm }}>
      <GroupLabel
        text="Checklist alat"
        right={items.length > 0 ? <T variant="small">{`${ready}/${items.length} siap`}</T> : undefined}
      />
      <Group style={{ padding: space.md, gap: space.sm }}>
        {items.map((g) => (
          <Row key={g.id} style={{ gap: space.md, paddingVertical: 4 }}>
            <Pressable
              hitSlop={10}
              onPress={() => {
                tap();
                setItems(items.map((i) => (i.id === g.id ? { ...i, done: !g.done } : i)));
                run(() => setGearDone(g.id, !g.done));
              }}
            >
              <Ionicons name={g.done ? 'checkbox' : 'square-outline'} size={24} color={g.done ? c.income : c.muted} />
            </Pressable>
            <T style={{ flex: 1, ...(g.done ? { color: c.muted, textDecorationLine: 'line-through' } : null) }}>
              {g.name}
            </T>
            <Pressable hitSlop={10} onPress={() => run(() => removeGear(g.id))}>
              <Ionicons name="close" size={18} color={c.muted} />
            </Pressable>
          </Row>
        ))}
        <Row
          style={{
            backgroundColor: c.surface,
            borderRadius: radius.md,
            paddingLeft: 14,
            paddingRight: 6,
          }}
        >
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Tambah alat, misal Lensa 85mm"
            placeholderTextColor={c.muted}
            onSubmitEditing={() => {
              add([text]);
              setText('');
            }}
            returnKeyType="done"
            style={{ flex: 1, paddingVertical: 11, fontFamily: fonts.text, fontSize: 16, color: c.text }}
          />
          <Pressable
            disabled={!text.trim()}
            onPress={() => {
              add([text]);
              setText('');
            }}
            style={{ padding: 8 }}
          >
            <Ionicons name="add-circle" size={26} color={text.trim() ? c.accent : c.muted} />
          </Pressable>
        </Row>
        {missing.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {missing.map((name) => (
              <Pressable
                key={name}
                onPress={() => {
                  tap();
                  add([name]);
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: radius.pill,
                  borderWidth: 1,
                  borderColor: c.border,
                }}
              >
                <T variant="small" color={c.text}>
                  + {name}
                </T>
              </Pressable>
            ))}
          </View>
        )}
      </Group>
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

type Fee = { user_id: string; fee: number; paid: boolean };

// Uang per job: pemasukan dan pengeluaran yang ditandai ke job ini, dikurangi fee kru
export function JobMoney({ project, members }: { project: Project; members: Member[] }) {
  const c = useColors();
  const [income, setIncome] = useState(0);
  const [expense, setExpense] = useState(0);
  const [fees, setFees] = useState<Fee[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [tx, f] = await Promise.all([
      supabase.from('transactions').select('type, amount').eq('project_id', project.id),
      supabase.from('crew_fees').select('user_id, fee, paid').eq('project_id', project.id),
    ]);
    if (tx.error || f.error) return setError((tx.error ?? f.error)!.message);
    const rows = (tx.data ?? []) as { type: string; amount: number }[];
    setIncome(rows.filter((r) => r.type === 'masuk').reduce((s, r) => s + r.amount, 0));
    setExpense(rows.filter((r) => r.type === 'keluar').reduce((s, r) => s + r.amount, 0));
    setFees((f.data ?? []) as Fee[]);
  }, [project.id]);

  // Muat ulang setelah kembali dari form transaksi
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const crewIds = new Set([...(project.project_crew ?? []).map((m) => m.user_id), ...fees.map((f) => f.user_id)]);
  const crew = members.filter((m) => crewIds.has(m.user_id));
  const feeTotal = fees.reduce((s, f) => s + f.fee, 0);
  const net = income - expense - feeTotal;

  async function saveFee(userId: string, patch: Partial<Fee>) {
    const now = fees.find((f) => f.user_id === userId) ?? { user_id: userId, fee: 0, paid: false };
    const row = { project_id: project.id, ...now, ...patch };
    const { error } = await supabase.from('crew_fees').upsert(row);
    if (error) return setError(error.message);
    success();
    setEditing(null);
    load();
  }

  return (
    <View style={{ gap: space.sm }}>
      <GroupLabel text="Keuangan job" right={<T variant="small">Hanya pengelola job</T>} />
      <Group style={{ padding: space.md, gap: 6 }}>
        <Line label="Pemasukan job" value={income} color={c.income} />
        <Line label="Pengeluaran job" value={-expense} />
        <Line label="Fee kru" value={-feeTotal} />
        <View style={{ height: 1, backgroundColor: c.border, marginVertical: 4 }} />
        <Row style={{ justifyContent: 'space-between' }}>
          <T style={{ fontWeight: '600' }}>Laba bersih</T>
          <Num size={20} weight="bold" color={net >= 0 ? c.income : c.expense}>
            {rupiah(net)}
          </Num>
        </Row>
        <T variant="small">
          Pemasukan dan pengeluaran dihitung dari transaksi Bisnis yang ditandai ke job ini. Fee kru tidak perlu dicatat
          lagi sebagai pengeluaran.
        </T>
      </Group>

      <Row>
        <View style={{ flex: 1 }}>
          <Button
            title="Catat pemasukan"
            icon="arrow-down"
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: '/transaksi/form',
                params: { project: project.id, mode: 'masuk', book: 'bisnis' },
              })
            }
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            title="Catat biaya"
            icon="arrow-up"
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: '/transaksi/form',
                params: { project: project.id, mode: 'keluar', book: 'bisnis' },
              })
            }
          />
        </View>
      </Row>

      {crew.length === 0 && <T variant="small">Pilih kru di form job untuk mengisi fee.</T>}
      {crew.map((m) => {
        const f = fees.find((x) => x.user_id === m.user_id);
        const name = m.full_name || 'Tanpa nama';
        if (editing === m.user_id) {
          return (
            <Group key={m.user_id} style={{ padding: space.md, gap: space.sm }}>
              <MoneyField label={`Fee ${name}`} value={draft} onChange={setDraft} />
              <Row>
                <View style={{ flex: 1 }}>
                  <Button title="Batal" variant="secondary" onPress={() => setEditing(null)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title="Simpan" variant="accent" onPress={() => saveFee(m.user_id, { fee: draft })} />
                </View>
              </Row>
            </Group>
          );
        }
        return (
          <Row key={m.user_id} style={{ gap: space.md, paddingVertical: 6 }}>
            <Avatar name={name} uri={m.avatar_url} size={34} />
            <Pressable
              style={{ flex: 1 }}
              onPress={() => {
                setDraft(f?.fee ?? 0);
                setEditing(m.user_id);
              }}
            >
              <T>{name}</T>
              <T variant="small">{f?.fee ? rupiah(f.fee) : 'Ketuk untuk isi fee'}</T>
            </Pressable>
            {!!f?.fee && (
              <Pressable
                onPress={() => saveFee(m.user_id, { paid: !f.paid })}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: radius.pill,
                  backgroundColor: f.paid ? c.incomeSoft : c.surface,
                }}
              >
                <T variant="small" color={f.paid ? c.income : c.text}>
                  {f.paid ? 'Sudah dibayar' : 'Belum dibayar'}
                </T>
              </Pressable>
            )}
          </Row>
        );
      })}
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

function Line({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <T variant="small">{label}</T>
      <Num size={14} color={color}>
        {rupiah(value)}
      </Num>
    </Row>
  );
}

// Link untuk klien: status job, jadwal, dan file hasil tanpa perlu login
export function PortalCard({ project, onChange }: { project: Project; onChange: (token: string | null) => void }) {
  const c = useColors();
  const [busy, setBusy] = useState(false);
  const token = project.portal_token;
  const url = token ? portalUrl(token) : '';

  async function toggle(enabled: boolean) {
    setBusy(true);
    try {
      onChange(await setPortal(project.id, enabled));
      success();
    } catch (e) {
      showAlert('Gagal', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    const message = `Halo ${project.client ?? 'Kak'}, progres "${project.title}" bisa dilihat di sini:\n${url}`;
    if (Platform.OS === 'web') {
      const nav = navigator as Navigator & { share?: (d: { text: string }) => Promise<void> };
      if (nav.share) return nav.share({ text: message }).catch(() => {});
      await navigator.clipboard?.writeText(url);
      return showAlert('Link disalin', url);
    }
    await Share.share({ message });
  }

  return (
    <Group style={{ padding: space.md, gap: space.md }}>
      <Row style={{ gap: space.md }}>
        <IconTile icon="globe-outline" tone={c.pastelBlue} color={c.accent} />
        <View style={{ flex: 1 }}>
          <T style={{ fontWeight: '600' }}>Link untuk klien</T>
          <T variant="small">Klien bisa melihat tahapan, jadwal, dan link file tanpa login.</T>
        </View>
      </Row>
      {token ? (
        <>
          <T variant="small" color={c.text} numberOfLines={1}>
            {url}
          </T>
          <Row>
            <View style={{ flex: 1 }}>
              <Button title="Bagikan" icon="share-outline" variant="secondary" onPress={share} />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="WhatsApp"
                icon="logo-whatsapp"
                variant="accent"
                onPress={() =>
                  openWhatsAppTo(
                    project.client_phone,
                    `Halo ${project.client ?? 'Kak'}, progres "${project.title}" bisa dilihat di sini:\n${url}`,
                  )
                }
              />
            </View>
          </Row>
          <Pressable onPress={() => toggle(false)} disabled={busy}>
            <T variant="small" color={c.expense}>
              Matikan link
            </T>
          </Pressable>
        </>
      ) : (
        <Button title="Buat link klien" icon="add" variant="secondary" onPress={() => toggle(true)} loading={busy} />
      )}
    </Group>
  );
}
