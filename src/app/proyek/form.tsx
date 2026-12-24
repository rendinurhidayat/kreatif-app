import { readAssistantDraft, clearAssistantDraft } from '../../lib/assistant-draft';
import { refreshLater } from '../../lib/pengingat';
import { nearbyDates, overlaps, describeShoot } from '../../lib/jadwal';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, View } from 'react-native';

import {
  Avatar,
  Button,
  Chips,
  DateField,
  ErrorText,
  Field,
  FormSection,
  T,
  TimeField,
  type IconName,
} from '../../components/ui';
import { FormPage } from '../../components/subpage';
import { useAuth } from '../../lib/auth';
import { success, tap } from '../../lib/haptic';
import { formatDate } from '../../lib/keuangan';
import { mapsLink } from '../../lib/kontak';
import {
  addDays,
  daysBetween,
  defaultDays,
  durationLabel,
  jobTypes,
  kinds,
  loadMembers,
  saveCrew,
  statuses,
  type Kind,
  type Member,
  type Status,
} from '../../lib/proyek';
import { supabase } from '../../lib/supabase';
import { radius, space, useColors } from '../../lib/theme';
import { showAlert } from '../../lib/dialog';

// Lama shooting: 1, 2, 3 hari, atau 'atur' (pilih tanggal selesai sendiri)
type Length = '1' | '2' | '3' | 'atur';

const lengths: { value: Length; label: string }[] = [
  { value: '1', label: 'Sehari' },
  { value: '2', label: '2 hari 1 malam' },
  { value: '3', label: '3 hari 2 malam' },
  { value: 'atur', label: 'Atur sendiri' },
];

export default function ProyekForm() {
  const params = useLocalSearchParams<{ id?: string; team?: string; source?: string; draft?: string }>();
  const editing = !!params.id;
  const [teamId, setTeamId] = useState(params.team ?? '');
  const [title, setTitle] = useState('');
  const [client, setClient] = useState('');
  const [kind, setKind] = useState<Kind>('video');
  const [jobType, setJobType] = useState('');
  const [typing, setTyping] = useState(false);
  const [usedTypes, setUsedTypes] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>('brief');
  const [length, setLength] = useState<Length>('1');
  const [shootDate, setShootDate] = useState('');
  const [shootUntil, setShootUntil] = useState('');
  const [deadline, setDeadline] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [location, setLocation] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [shootTime, setShootTime] = useState('');
  const [shootEnd, setShootEnd] = useState('');
  const [links, setLinks] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [crew, setCrew] = useState<string[]>([]);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [createdBy, setCreatedBy] = useState<string | null>(null);
  const me = useAuth().session?.user.id;
  const c = useColors();

  // An AI suggestion is only a pre-filled form; the normal validation and Save action still apply.
  useEffect(() => {
    if (!params.draft || params.id || !me) return;
    let live = true;
    const draft = readAssistantDraft(me, params.draft);
    void Promise.resolve().then(() => {
    if (!live) return;
    if (!draft) { setError('Draf Asisten sudah tidak tersedia. Isi formulir secara manual.'); return; }
    setTitle(draft.title);
    setClient(draft.client ?? '');
    setKind(draft.kind ?? 'video');
    setJobType(draft.job_type ?? '');
    setShootDate(draft.shoot_date ?? '');
    setDeadline(draft.deadline ?? '');
    setShootTime(draft.shoot_time ?? '');
    setLocation(draft.location ?? '');
    setNotes(draft.notes ?? '');
    });
    return () => { live = false; };
  }, [me, params.draft, params.id]);

  const [warning, setWarning] = useState<{ schedule: string; matches: string; message: string } | null>(null);

  useEffect(() => {
    if (params.id || !params.source || !teamId) return;
    let live = true;
    supabase.from('projects').select('client, client_phone')
      .eq('team_id', teamId).eq('id', params.source).single()
      .then(({ data, error }) => {
        if (!live) return;
        if (error) return setError('Kontak tidak tersedia. Isi secara manual.');
        setClient(value => value || data.client || '');
        setClientPhone(value => value || data.client_phone || '');
      });
    return () => { live = false; };
  }, [params.id, params.source, teamId]);

  useEffect(() => {
    if (!params.id) return;
    supabase
      .from('projects')
      .select('*, project_crew(user_id)')
      .eq('id', params.id)
      .single()
      .then(({ data: p }) => {
        if (!p) return;
        setTeamId(p.team_id);
        setCreatedBy(p.created_by);
        setCrew(((p.project_crew ?? []) as { user_id: string }[]).map((m) => m.user_id));
        setTitle(p.title);
        setClient(p.client ?? '');
        setKind(p.kind);
        setJobType(p.job_type ?? '');
        setStatus(p.status);
        setShootDate(p.shoot_date ?? '');
        setDeadline(p.deadline ?? '');
        setClientPhone(p.client_phone ?? '');
        setLocation(p.location ?? '');
        setMapsUrl(p.maps_url ?? '');
        setShootTime(p.shoot_time?.slice(0, 5) ?? '');
        setShootEnd(p.shoot_end?.slice(0, 5) ?? '');
        setLinks(p.links ?? '');
        setNotes(p.notes ?? '');
        const days = p.shoot_date && p.shoot_until ? daysBetween(p.shoot_date, p.shoot_until) + 1 : 1;
        if (days > 3) {
          setLength('atur');
          setShootUntil(p.shoot_until);
        } else setLength(String(Math.max(1, days)) as Length);
      });
  }, [params.id]);

  // Jenis job buatan sendiri yang pernah dipakai tim, supaya bisa dipilih lagi
  useEffect(() => {
    if (!teamId) return;
    loadMembers(teamId).then(setMembers, () => {});
    supabase
      .from('teams')
      .select('owner_id')
      .eq('id', teamId)
      .maybeSingle()
      .then(({ data }) => setOwnerId(data?.owner_id ?? null));
    supabase
      .from('projects')
      .select('job_type')
      .eq('team_id', teamId)
      .not('job_type', 'is', null)
      .then(({ data }) => {
        const preset = new Set(jobTypes.map((t) => t.label.toLowerCase()));
        const custom = new Map<string, string>();
        for (const r of (data ?? []) as { job_type: string | null }[]) {
          const t = (r.job_type ?? '').trim();
          if (t && !preset.has(t.toLowerCase())) custom.set(t.toLowerCase(), t);
        }
        setUsedTypes([...custom.values()]);
      });
  }, [teamId]);

  function chooseType(label: string) {
    setTyping(false);
    setJobType(label);
    // Lama shooting mengikuti kebiasaan jenis job, misal Travel 2 hari 1 malam
    if (length !== 'atur') setLength(String(Math.min(3, defaultDays(label))) as Length);
  }

  const until =
    length === 'atur' ? shootUntil : shootDate && length !== '1' ? addDays(shootDate, Number(length) - 1) : '';
  const totalDays = shootDate && until && until >= shootDate ? daysBetween(shootDate, until) + 1 : 1;
  // Kru diatur oleh pemilik tim atau pembuat job
  const canManage = !editing || (!!me && (me === ownerId || me === createdBy));

  const schedule = JSON.stringify([params.id, teamId, shootDate, until, shootTime, shootEnd, crew]);
  const pending = warning?.schedule === schedule ? warning : null;

  async function save() {
    if (shootDate && until && until < shootDate) {
      return setError('Tanggal selesai shooting tidak boleh sebelum tanggal mulai.');
    }
    if (busy) return;
    setError(null);
    setBusy(true);
    const row = {
      team_id: teamId,
      title: title.trim(),
      client: client.trim() || null,
      kind,
      job_type: jobType.trim() || null,
      status,
      shoot_date: shootDate || null,
      shoot_until: shootDate && until && until !== shootDate ? until : null,
      deadline: deadline || null,
      links: links.trim() || null,
      notes: notes.trim() || null,
      client_phone: clientPhone.trim() || null,
      location: location.trim() || null,
      maps_url: mapsUrl.trim() || null,
      shoot_time: shootTime || null,
      shoot_end: shootEnd || null,
    };
    try {
      if (shootDate) {
        const low = nearbyDates(shootDate)[0];
        const high = nearbyDates(row.shoot_until || shootDate)[2];
        const { data, error, count } = await supabase.from('projects')
          .select('id,title,shoot_date,shoot_until,shoot_time,shoot_end', { count: 'exact' })
          .eq('team_id', teamId).lte('shoot_date', high)
          .or('shoot_date.gte.' + low + ',shoot_until.gte.' + low).order('id');
        if (error) throw error;
        if (count !== null && count > data.length) throw new Error('Jadwal belum termuat lengkap.');
        const conflicts = data.filter(p => p.id !== params.id && overlaps(row, p));
        const matches = JSON.stringify(conflicts);
        if (conflicts.length && pending?.matches !== matches) {
          const names = conflicts.slice(0, 4).map(describeShoot);
          setWarning({ schedule, matches, message: [
            conflicts.length + ' job tim bertumpuk dengan jadwal ini.', ...names,
            'Cek ketersediaan kru sebelum memilih Tetap simpan.',
          ].join('\n') });
          return;
        }
      }
      setWarning(null);
      if (editing) {
        const { error } = await supabase.from('projects').update(row).eq('id', params.id!);
        if (error) throw error;
        if (canManage) await saveCrew(params.id!, crew);
        success();
        router.back();
        refreshLater();
      } else {
        const { data, error } = await supabase.from('projects').insert(row).select('id').single();
        if (error) throw error;
        await saveCrew(data.id, crew);
        success();
        if (params.draft) clearAssistantDraft();
        router.replace(`/proyek/${data.id}`);
        refreshLater();
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function remove() {
    showAlert('Hapus job?', 'Semua tugas di job ini ikut terhapus.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await supabase.from('projects').delete().eq('id', params.id!);
          router.dismissAll();
          refreshLater();
        },
      },
    ]);
  }

  const kindIcon: Record<Kind, IconName> = {
    video: 'videocam-outline',
    foto: 'camera-outline',
    editing: 'cut-outline',
    lainnya: 'ellipsis-horizontal',
  };

  const maps = mapsLink(location.trim() || null, mapsUrl.trim() || null);

  return (
    <FormPage
      title={editing ? 'Edit job' : 'Job baru'}
      subtitle="Isi yang perlu saja, sisanya bisa dilengkapi nanti"
      fallback="/proyek"
    >
      <FormSection icon="briefcase-outline" title="Info job">
        <Field label="Nama job" placeholder="Misal: Prewedding Andi dan Sari" value={title} onChangeText={setTitle} />
        <T variant="label">Jenis job</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {[...jobTypes.map((t) => t.label), ...usedTypes].map((label) => (
            <TypeChip
              key={label}
              label={label}
              active={!typing && jobType.toLowerCase() === label.toLowerCase()}
              onPress={() => chooseType(label)}
            />
          ))}
          <TypeChip
            label="Lainnya"
            icon="add"
            active={typing}
            onPress={() => {
              setTyping(true);
              setJobType('');
            }}
          />
        </View>
        {typing && (
          <Field
            label="Tulis jenis job"
            placeholder="Misal: Konser, Aqiqah, Behind the scene"
            value={jobType}
            onChangeText={setJobType}
            autoFocus
          />
        )}
        <T variant="label">Layanan</T>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {kinds.map((k) => {
            const active = k.value === kind;
            return (
              <Pressable
                key={k.value}
                onPress={() => {
                  tap();
                  setKind(k.value);
                }}
                style={{
                  flex: 1,
                  minWidth: 0,
                  alignItems: 'center',
                  gap: 6,
                  paddingVertical: 12,
                  borderRadius: radius.md,
                  backgroundColor: active ? c.primary : c.surface,
                }}
              >
                <Ionicons name={kindIcon[k.value]} size={20} color={active ? c.onPrimary : c.muted} />
                <T variant="small" color={active ? c.onPrimary : c.text} numberOfLines={1}>
                  {k.label}
                </T>
              </Pressable>
            );
          })}
        </View>
        <T variant="label">Tahapan</T>
        <Chips options={statuses} value={status} onChange={setStatus} />
      </FormSection>

      {members.length > 1 && (
        <FormSection
          icon="people-outline"
          title="Kru"
          hint="Anggota tim hanya melihat job yang melibatkan dirinya. Pemilik tim melihat semua job."
        >
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {members.map((m) => {
              const active = crew.includes(m.user_id);
              const name = m.full_name || 'Tanpa nama';
              return (
                <Pressable
                  key={m.user_id}
                  disabled={!canManage}
                  onPress={() => {
                    tap();
                    setCrew(active ? crew.filter((u) => u !== m.user_id) : [...crew, m.user_id]);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    paddingLeft: 4,
                    paddingRight: 14,
                    paddingVertical: 4,
                    borderRadius: radius.pill,
                    backgroundColor: active ? c.primary : c.surface,
                    opacity: canManage || active ? 1 : 0.5,
                  }}
                >
                  <Avatar name={name} uri={m.avatar_url} size={30} />
                  <T variant="small" color={active ? c.onPrimary : c.text}>
                    {m.user_id === me ? `${name} (kamu)` : name}
                  </T>
                  {active && <Ionicons name="checkmark" size={16} color={c.onPrimary} />}
                </Pressable>
              );
            })}
          </View>
          {!canManage && <T variant="small">Hanya pemilik tim atau pembuat job yang bisa mengubah kru.</T>}
        </FormSection>
      )}

      <FormSection icon="person-outline" title="Klien" hint="Tim bisa langsung telepon atau WhatsApp klien">
        <Field label="Nama klien" placeholder="Opsional" value={client} onChangeText={setClient} />
        <Field
          label="No HP / WhatsApp"
          placeholder="0812 3456 7890"
          keyboardType="phone-pad"
          autoComplete="tel"
          value={clientPhone}
          onChangeText={setClientPhone}
        />
      </FormSection>

      <FormSection icon="location-outline" title="Lokasi" hint="Tersambung ke Google Maps">
        <Field
          label="Tempat atau alamat"
          placeholder="Misal: Gedung Sate, Bandung"
          value={location}
          onChangeText={setLocation}
        />
        <Field
          label="Link Google Maps (opsional)"
          placeholder="Tempel link dari tombol Bagikan di Google Maps"
          autoCapitalize="none"
          keyboardType="url"
          value={mapsUrl}
          onChangeText={setMapsUrl}
        />
        {maps && (
          <Button
            title="Cek di Google Maps"
            variant="secondary"
            icon="map-outline"
            onPress={() => Linking.openURL(maps)}
          />
        )}
      </FormSection>

      <FormSection icon="calendar-outline" title="Jadwal" hint="Bisa ditambahkan ke Google Calendar dari halaman job">
        <T variant="label">Lama shooting</T>
        <Chips
          options={lengths}
          value={length}
          onChange={(v) => {
            setLength(v);
            if (v === 'atur' && !shootUntil && shootDate) setShootUntil(addDays(shootDate, 1));
          }}
        />
        <DateField
          label={length === '1' ? 'Tanggal shooting' : 'Mulai shooting'}
          value={shootDate}
          onChange={setShootDate}
          optional
        />
        {length === 'atur' && <DateField label="Sampai tanggal" value={shootUntil} onChange={setShootUntil} optional />}
        {length !== '1' && shootDate !== '' && until !== '' && until >= shootDate && (
          <Duration text={`${formatDate(shootDate)} sampai ${formatDate(until)} · ${durationLabel(totalDays)}`} />
        )}
        <TimeField
          label={totalDays > 1 ? 'Jam mulai (hari pertama)' : 'Jam mulai'}
          value={shootTime}
          onChange={setShootTime}
        />
        <TimeField
          label={totalDays > 1 ? 'Jam selesai (hari terakhir)' : 'Jam selesai'}
          value={shootEnd}
          onChange={setShootEnd}
        />
        <DateField label="Deadline" value={deadline} onChange={setDeadline} optional />
      </FormSection>

      <FormSection icon="document-text-outline" title="File dan catatan">
        <Field
          label="Link file (satu per baris)"
          placeholder="Google Drive, Frame.io, WeTransfer"
          autoCapitalize="none"
          multiline
          value={links}
          onChangeText={setLinks}
        />
        <Field
          label="Catatan"
          placeholder="Brief, kebutuhan alat, kru"
          multiline
          value={notes}
          onChangeText={setNotes}
        />
      </FormSection>

      {pending && <ErrorText>{pending.message}</ErrorText>}
      <ErrorText>{error}</ErrorText>
      <Button
        title={pending ? 'Tetap simpan' : editing ? 'Simpan perubahan' : 'Buat job'}
        icon="checkmark"
        variant="accent"
        onPress={save}
        loading={busy}
        disabled={!teamId || busy || title.trim() === ''}
      />
      {editing && <Button title="Hapus job" icon="trash-outline" variant="danger" onPress={remove} />}
    </FormPage>
  );
}

function TypeChip({
  label,
  active,
  icon,
  onPress,
}: {
  label: string;
  active: boolean;
  icon?: IconName;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: radius.pill,
        backgroundColor: active ? c.primary : c.surface,
      }}
    >
      {icon && <Ionicons name={icon} size={16} color={active ? c.onPrimary : c.text} />}
      <T variant="small" color={active ? c.onPrimary : c.text}>
        {label}
      </T>
    </Pressable>
  );
}

function Duration({ text }: { text: string }) {
  const c = useColors();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: c.pastelBlue,
        borderRadius: radius.md,
        paddingHorizontal: 14,
        paddingVertical: 10,
      }}
    >
      <Ionicons name="moon-outline" size={16} color={c.accent} />
      <T variant="small" color={c.text} style={{ flex: 1 }}>
        {text}
      </T>
    </View>
  );
}
