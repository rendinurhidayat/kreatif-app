import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import { Group, IconTile, RoundButton, SubPage } from '../components/subpage';
import { Button, Empty, ErrorText, Field, FormSection, MoneyField, Num, T } from '../components/ui';
import { showAlert } from '../lib/dialog';
import { success, tap } from '../lib/haptic';
import { rupiah } from '../lib/keuangan';
import { loadPackages, removePackage, savePackage, type Package } from '../lib/paket';
import { jobTypes } from '../lib/proyek';
import { radius, space, useColors } from '../lib/theme';

const blank = { name: '', job_type: '', price: 0, description: '' };

// Daftar paket harga. Dipakai untuk mengisi rincian invoice dengan sekali ketuk.
export default function Paket() {
  const c = useColors();
  const [list, setList] = useState<Package[]>([]);
  const [edit, setEdit] = useState<(typeof blank & { id?: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    loadPackages().then(setList, (e) => setError(e.message));
  }, []);

  useFocusEffect(load);

  async function save() {
    if (!edit) return;
    setBusy(true);
    try {
      await savePackage({
        id: edit.id,
        name: edit.name.trim(),
        job_type: edit.job_type.trim() || null,
        price: edit.price,
        description: edit.description.trim() || null,
      });
      success();
      setEdit(null);
      setError(null);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function remove(p: Package) {
    showAlert(`Hapus paket ${p.name}?`, undefined, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await removePackage(p.id).catch((e) => setError(e.message));
          setEdit(null);
          load();
        },
      },
    ]);
  }

  if (edit) {
    return (
      <SubPage
        title={edit.id ? 'Ubah paket' : 'Paket baru'}
        subtitle="Isi paket akan muncul di rincian invoice"
        onBack={() => setEdit(null)}
      >
        <FormSection icon="pricetag-outline" title="Info paket">
          <Field
            label="Nama paket"
            placeholder="Misal: Wedding Gold"
            value={edit.name}
            onChangeText={(name) => setEdit({ ...edit, name })}
          />
          <MoneyField label="Harga" value={edit.price} onChange={(price) => setEdit({ ...edit, price })} big />
        </FormSection>
        <FormSection icon="albums-outline" title="Untuk jenis job" hint="Opsional, ketuk lagi untuk batal memilih">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {jobTypes.map((t) => {
              const active = edit.job_type === t.label;
              return (
                <Pressable
                  key={t.label}
                  onPress={() => {
                    tap();
                    setEdit({ ...edit, job_type: active ? '' : t.label });
                  }}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: radius.pill,
                    backgroundColor: active ? c.primary : c.surface,
                  }}
                >
                  <T variant="small" color={active ? c.onPrimary : c.text}>
                    {t.label}
                  </T>
                </Pressable>
              );
            })}
          </View>
        </FormSection>
        <FormSection icon="list-outline" title="Isi paket">
          <Field
            label="Muncul di invoice"
            placeholder="Misal: 8 jam liputan, 2 fotografer, highlight 3 menit"
            multiline
            value={edit.description}
            onChangeText={(description) => setEdit({ ...edit, description })}
          />
        </FormSection>
        <ErrorText>{error}</ErrorText>
        <Button
          title="Simpan paket"
          icon="checkmark"
          variant="accent"
          onPress={save}
          loading={busy}
          disabled={!edit.name.trim() || edit.price <= 0}
        />
        {edit.id && (
          <Button
            title="Hapus paket"
            icon="trash-outline"
            variant="danger"
            onPress={() => {
              const p = list.find((x) => x.id === edit.id);
              if (p) remove(p);
            }}
          />
        )}
      </SubPage>
    );
  }

  return (
    <SubPage
      title="Paket Harga"
      subtitle="Ketuk paket di invoice untuk langsung mengisi rinciannya"
      right={<RoundButton icon="add" label="Paket" accent onPress={() => setEdit({ ...blank })} />}
    >
      <ErrorText>{error}</ErrorText>
      {list.length === 0 ? (
        <Empty icon="pricetags-outline" text="Belum ada paket harga. Ketuk + Paket untuk menambah." />
      ) : (
        <Group>
          {list.map((p, i) => (
            <Pressable
              key={p.id}
              onPress={() => {
                tap();
                setEdit({
                  id: p.id,
                  name: p.name,
                  job_type: p.job_type ?? '',
                  price: p.price,
                  description: p.description ?? '',
                });
              }}
              onLongPress={() => remove(p)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                padding: space.md,
                borderBottomWidth: i === list.length - 1 ? 0 : 0.5,
                borderBottomColor: c.border,
                backgroundColor: pressed ? c.surface : 'transparent',
              })}
            >
              <IconTile icon="pricetag-outline" tone={c.pastelPlum} color={c.plum} />
              <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                <T style={{ fontWeight: '600', fontSize: 15 }} numberOfLines={1}>
                  {p.name}
                </T>
                <T variant="small" numberOfLines={1}>
                  {[p.job_type, p.description].filter(Boolean).join(' · ') || 'Tanpa keterangan'}
                </T>
              </View>
              <Num size={15} weight="bold">
                {rupiah(p.price)}
              </Num>
              <Ionicons name="chevron-forward" size={16} color={c.muted} />
            </Pressable>
          ))}
        </Group>
      )}
      {list.length > 0 && (
        <T variant="small" style={{ textAlign: 'center' }}>
          Ketuk untuk mengubah, tekan lama untuk menghapus.
        </T>
      )}
    </SubPage>
  );
}
