import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { academyTrack, curriculum, learningProgress, moduleCode, modulesFor, type TrackId } from '../lib/academy-curriculum';
import { supabase } from '../lib/supabase';
import { radius, space, useColors } from '../lib/theme';
import { showAlert } from '../lib/dialog';
import { Button, ErrorText, Row, T } from './ui';

type Enrollment = { student_id: string; track: TrackId };
type ProgressRow = { student_id: string; track: TrackId; slot: number };
type Participant = { user_id: string; full_name: string | null };

const edition = curriculum.version;
const icons: Record<TrackId, keyof typeof Ionicons.glyphMap> = {
  dkv: 'color-palette-outline',
  multimedia: 'layers-outline',
  fotografi: 'camera-outline',
  videografi: 'videocam-outline',
};
const unavailable = 'Progres Academy belum bisa dimuat. Materi tetap bisa dibaca; coba muat ulang atau hubungi mentor.';

function ProgressMeter({ track, slots }: { track: TrackId; slots: number[] }) {
  const c = useColors();
  const p = learningProgress(track, slots);
  return (
    <View style={{ gap: 6 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="small">{p.completed}/{p.total} modul latihan ditandai</T>
        <T color={c.income} style={{ fontWeight: '700' }}>{p.percent}%</T>
      </Row>
      <View style={{ height: 9, backgroundColor: c.field, borderRadius: radius.pill, overflow: 'hidden' }}>
        <View style={{ width: `${p.percent}%`, height: '100%', backgroundColor: c.income }} />
      </View>
    </View>
  );
}

function TrackPicker({ value, onChange, disabled }: { value: TrackId | null; onChange: (t: TrackId) => void; disabled?: boolean }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {curriculum.tracks.map((track) => {
        const active = value === track.id;
        return (
          <Pressable
            key={track.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active, disabled }}
            onPress={() => onChange(track.id)}
            disabled={disabled}
            style={{
              flexGrow: 1, flexBasis: '45%', minWidth: 128, padding: space.md,
              borderWidth: 1, borderColor: active ? c.accent : c.border,
              borderRadius: radius.md, backgroundColor: active ? c.pastelBlue : c.surface,
              gap: 5, opacity: disabled ? 0.65 : 1,
            }}
          >
            <Ionicons name={icons[track.id]} size={20} color={active ? c.accent : c.muted} />
            <T color={active ? c.accent : c.text} style={{ fontSize: 13, fontWeight: '700' }}>{track.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function AcademyLearning({
  teamId, studentId, onTasks, onLogbook,
}: { teamId: string; studentId: string; onTasks: () => void; onLogbook: () => void }) {
  const c = useColors();
  const [assigned, setAssigned] = useState<TrackId | null>(null);
  const [selected, setSelected] = useState<TrackId>('dkv');
  const [completed, setCompleted] = useState<number[]>([]);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const request = useRef(0);
  const writeLock = useRef(false);

  const load = useCallback(async (selectAssigned: boolean) => {
    const seq = ++request.current;
    setLoading(true);
    setReady(false);
    setError(null);
    try {
      const { data, error: planError } = await supabase.from('academy_enrollments').select('track')
        .eq('team_id', teamId).eq('student_id', studentId).eq('edition', edition).maybeSingle();
      if (seq !== request.current) return;
      if (planError) throw planError;
      const plan = academyTrack(data?.track)?.id ?? null;
      if (data && !plan) throw new Error('Unknown track');
      let slots: number[] = [];
      if (plan) {
        const { data: rows, error: progressError } = await supabase.from('academy_progress').select('slot')
          .eq('team_id', teamId).eq('student_id', studentId).eq('edition', edition).eq('track', plan);
        if (seq !== request.current) return;
        if (progressError) throw progressError;
        slots = (rows ?? []).map((row) => row.slot);
      }
      setAssigned(plan);
      setCompleted(slots);
      if (selectAssigned && plan) setSelected(plan);
      setReady(true);
    } catch {
      if (seq !== request.current) return;
      setAssigned(null);
      setCompleted([]);
      setError(unavailable);
    } finally {
      if (seq === request.current) setLoading(false);
    }
  }, [studentId, teamId]);

  const invalidate = useCallback(() => { request.current++; }, []);
  useEffect(() => {
    let live = true;
    void Promise.resolve().then(() => { if (live) void load(true); });
    return () => { live = false; invalidate(); };
  }, [load, invalidate]);

  const track = academyTrack(selected)!;
  const modules = modulesFor(selected);
  const writable = ready && assigned === selected;

  async function toggle(slot: number) {
    if (!writable || writeLock.current) return;
    writeLock.current = true;
    setBusy(true);
    setError(null);
    const seq = request.current;
    const row = { team_id: teamId, student_id: studentId, edition, track: selected, slot };
    try {
      if (completed.includes(slot)) {
        const { data, error: deleteError } = await supabase.from('academy_progress').delete()
          .eq('team_id', teamId).eq('student_id', studentId).eq('edition', edition)
          .eq('track', selected).eq('slot', slot).select('slot');
        if (deleteError || !data?.length) throw deleteError ?? new Error('Not deleted');
      } else {
        const { error: insertError } = await supabase.from('academy_progress').insert(row);
        if (insertError && insertError.code !== '23505') throw insertError;
      }
      if (seq === request.current) await load(false);
    } catch {
      if (seq === request.current) {
        await load(false);
        setError('Perubahan belum tercatat. Periksa peminatan dan coba lagi.');
      }
    } finally {
      writeLock.current = false;
      setBusy(false);
    }
  }

  const progress = learningProgress(selected, writable ? completed : []);
  const phases = [...new Set(curriculum.slots.map((slot) => slot.phase))];

  return (
    <View style={{ gap: space.lg, width: '100%', maxWidth: 920, alignSelf: 'center' }}>
      <View style={{ padding: space.xl, borderRadius: radius.lg + 3, backgroundColor: '#14241D', gap: 10 }}>
        <Row>
          <Ionicons name="school-outline" size={22} color="#CBF36D" />
          <T color="#CBF36D" style={{ fontWeight: '700' }}>STUDIO 8 ACADEMY</T>
        </Row>
        <T variant="title" color="#FFFFFF">Ruang belajar PKL</T>
        <T color="#DBE8DC">Kurikulum {curriculum.edition} · 18 modul per jalur</T>
        <T variant="small" color="#CBD7CB">Baca materi, praktik, cek pemahaman, lalu review karya bersama mentor.</T>
      </View>

      <View style={{ gap: space.sm }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="heading">Peminatan</T>
          <Pressable accessibilityRole="button" onPress={() => void load(true)} disabled={loading || busy}>
            <T color={c.accent} variant="small">Muat ulang</T>
          </Pressable>
        </Row>
        {loading && <ActivityIndicator color={c.accent} />}
        <ErrorText>{error}</ErrorText>
        <T variant="small">
          {assigned ? `Jalur dari mentor: ${academyTrack(assigned)?.label}.` :
            ready ? 'Mentor belum menetapkan jalur. Kamu bisa membaca semua materi sementara.' :
              'Materi tersedia dalam mode baca.'}
        </T>
        <TrackPicker value={selected} onChange={(id) => { setSelected(id); setExpanded(null); }} disabled={busy} />
      </View>

      <View style={{ padding: space.lg, borderWidth: 1, borderColor: c.border, borderRadius: radius.lg, backgroundColor: c.surface, gap: space.sm }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <T variant="heading" style={{ flex: 1 }}>{track.label}</T>
          {!writable && <T color={c.muted} variant="small">Pratinjau</T>}
        </Row>
        <T variant="small">{track.description}</T>
        <T variant="label">Target portofolio</T>
        <T>{track.portfolio}</T>
        <T variant="label">Proyek akhir</T>
        <T>{track.capstone}</T>
        {writable && (
          <>
            <ProgressMeter track={selected} slots={completed} />
            {progress.next !== null ? (
              <T color={c.accent} style={{ fontWeight: '700' }}>Berikutnya: {moduleCode(progress.next)} · {modules.find((m) => m.slot === progress.next)?.title}</T>
            ) : <T color={c.income}>Semua latihan ditandai. Minta mentor memeriksa bukti dan mengevaluasi hasil akhir.</T>}
          </>
        )}
        <T variant="small">
          {writable ? 'Tanda latihan adalah progres mandiri, bukan nilai, bukti hadir, atau persetujuan mentor.' :
            'Progres hanya dapat ditandai pada jalur yang ditetapkan mentor.'}
        </T>
      </View>

      <View style={{ gap: space.md }}>
        <T variant="heading">Materi pembelajaran</T>
        <T variant="small">Tanggal di bawah adalah contoh kalender 2027. Ikuti jadwal efektif bersama mentor.</T>
        {phases.map((phase) => (
          <View key={phase} style={{ gap: space.sm }}>
            <T variant="label" color={c.indigo}>{phase.toUpperCase()}</T>
            {modules.filter((m) => curriculum.slots.find((s) => s.slot === m.slot)?.phase === phase).map((m) => {
              const open = expanded === m.slot;
              const done = writable && completed.includes(m.slot);
              const dates = curriculum.slots.find((s) => s.slot === m.slot)?.date;
              return (
                <View key={m.slot} style={{ borderWidth: 1, borderColor: open ? c.accent : c.border, borderRadius: radius.lg, backgroundColor: c.surface, overflow: 'hidden' }}>
                  <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
                    onPress={() => setExpanded(open ? null : m.slot)} style={{ padding: space.md }}>
                    <Row style={{ alignItems: 'center', gap: space.md }}>
                      <View style={{ width: 41, height: 41, borderRadius: radius.md, backgroundColor: done ? c.incomeSoft : c.field, alignItems: 'center', justifyContent: 'center' }}>
                        {done ? <Ionicons name="checkmark-circle" color={c.income} size={22} /> : <T variant="small" style={{ fontWeight: '700' }}>{moduleCode(m.slot)}</T>}
                      </View>
                      <View style={{ flex: 1, gap: 3 }}>
                        <T style={{ fontWeight: '700' }}>{m.title}</T>
                        <T variant="small">{moduleCode(m.slot)} · {dates} · {curriculum.common.some((x) => x.slot === m.slot) ? 'Bersama' : 'Peminatan'}</T>
                      </View>
                      <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={c.muted} />
                    </Row>
                  </Pressable>
                  {open && (
                    <View style={{ borderTopWidth: 1, borderColor: c.border, padding: space.lg, gap: space.md }}>
                      {([['Materi', m.lesson], ['Praktik', m.practice], ['Bukti yang disiapkan', m.evidence], ['Target keberhasilan', m.criteria], ['Cek pemahaman', m.check]] as const).map(([title, body]) => (
                        <View key={title} style={{ gap: 4 }}>
                          <T variant="label" color={c.accent}>{title}</T>
                          <T>{body}</T>
                        </View>
                      ))}
                      <T variant="small">Gunakan aset latihan atau aset berizin. Jangan membagikan data klien.</T>
                      {writable && (
                        <Button title={done ? 'Batalkan tanda latihan' : 'Saya sudah membaca & berlatih'}
                          variant={done ? 'secondary' : 'accent'} icon={done ? 'refresh-outline' : 'checkmark-circle-outline'}
                          disabled={busy || loading} onPress={() => void toggle(m.slot)} />
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        ))}
      </View>
      <View style={{ padding: space.lg, borderRadius: radius.lg, backgroundColor: c.field, gap: space.sm }}>
        <T variant="heading">Setelah praktik</T>
        <T variant="small">Ikuti penugasan resmi dari mentor. Tulis refleksi di logbook harian, kemudian minta review bukti karya.</T>
        <Button title="Lihat tugas & jadwal" variant="secondary" icon="checkbox-outline" onPress={onTasks} />
        <Button title="Buka logbook harian" variant="secondary" icon="book-outline" onPress={onLogbook} />
      </View>
    </View>
  );
}

// Owner can assign an edition-specific track and monitor self-reported progress only.
export function AcademyAdmin({ teamId, participants }: { teamId: string; participants: Participant[] }) {
  const c = useColors();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [progress, setProgress] = useState<ProgressRow[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [selection, setSelection] = useState<TrackId | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);
  const writeLock = useRef(false);

  const load = useCallback(async () => {
    const seq = ++request.current;
    setReady(false); setLoading(true); setError(null);
    try {
      const [plans, checks] = await Promise.all([
        supabase.from('academy_enrollments').select('student_id, track').eq('team_id', teamId).eq('edition', edition),
        supabase.from('academy_progress').select('student_id, track, slot').eq('team_id', teamId).eq('edition', edition),
      ]);
      if (seq !== request.current) return;
      if (plans.error || checks.error) throw plans.error ?? checks.error;
      setEnrollments((plans.data ?? []).filter((p) => !!academyTrack(p.track)) as Enrollment[]);
      setProgress((checks.data ?? []).filter((p) => !!academyTrack(p.track)) as ProgressRow[]);
      setReady(true);
    } catch {
      if (seq !== request.current) return;
      setEnrollments([]); setProgress([]); setError('Academy belum aktif atau koneksi gagal. Coba muat ulang.');
    } finally {
      if (seq === request.current) setLoading(false);
    }
  }, [teamId]);

  const invalidate = useCallback(() => { request.current++; }, []);
  useEffect(() => {
    let live = true;
    void Promise.resolve().then(() => { if (live) void load(); });
    return () => { live = false; invalidate(); };
  }, [load, invalidate]);

  async function save(studentId: string, newTrack: TrackId) {
    if (writeLock.current || !ready || !participants.some((p) => p.user_id === studentId)) return;
    writeLock.current = true;
    setBusy(true);
    setError(null);
    const seq = request.current;
    try {
      const old = enrollments.find((item) => item.student_id === studentId);
      const operation = old
        ? supabase.from('academy_enrollments').update({ track: newTrack })
          .eq('team_id', teamId).eq('student_id', studentId).eq('edition', edition)
        : supabase.from('academy_enrollments').insert({ team_id: teamId, student_id: studentId, edition, track: newTrack });
      const { data, error: saveError } = await operation.select('student_id').maybeSingle();
      if (saveError || !data) throw saveError ?? new Error('No row saved');
      if (seq === request.current) {
        setEditing(null); setSelection(null);
        await load();
      }
    } catch {
      if (seq === request.current) {
        await load();
        setError('Peminatan belum tersimpan. Periksa status anggota PKL, lalu coba lagi.');
      }
    } finally { writeLock.current = false; setBusy(false); }
  }

  return (
    <View style={{ gap: space.md, borderWidth: 1, borderColor: c.border, borderRadius: radius.lg, padding: space.lg, backgroundColor: c.surface }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="heading" style={{ flex: 1 }}>STUDIO 8 Academy</T>
        <Pressable accessibilityRole="button" onPress={() => void load()} disabled={busy || loading}><T variant="small" color={c.accent}>Muat ulang</T></Pressable>
      </Row>
      <T variant="small">Edisi {edition} · Pilih jalur dari hasil diagnostik dan monitor progres mandiri. Progres ini tidak otomatis menjadi nilai mentor.</T>
      {loading && <ActivityIndicator color={c.accent} />}
      <ErrorText>{error}</ErrorText>
      {!participants.length && <T variant="small">Belum ada anggota dengan peran PKL.</T>}
      {ready && participants.map((student) => {
        const plan = enrollments.find((e) => e.student_id === student.user_id);
        const slots = progress.filter((r) => r.student_id === student.user_id && r.track === plan?.track).map((r) => r.slot);
        return (
          <View key={student.user_id} style={{ borderWidth: 1, borderColor: c.border, borderRadius: radius.md, padding: space.md, gap: space.sm }}>
            <T style={{ fontWeight: '700' }}>{student.full_name || 'Peserta PKL'}</T>
            <T variant="small">{plan ? academyTrack(plan.track)?.label : 'Belum ditetapkan'}</T>
            {plan && <ProgressMeter track={plan.track} slots={slots} />}
            {editing === student.user_id ? (
              <>
                <TrackPicker value={selection} onChange={setSelection} disabled={busy} />
                <Button title="Simpan peminatan" variant="accent" disabled={!selection || busy || plan?.track === selection}
                  onPress={() => {
                    if (!selection) return;
                    const track = selection;
                    if (plan) showAlert('Ganti peminatan?', 'Progres jalur sebelumnya tetap diarsipkan, tetapi tidak dihitung ke jalur baru.', [
                      { text: 'Batal', style: 'cancel' },
                      { text: 'Ganti', onPress: () => void save(student.user_id, track) },
                    ]);
                    else void save(student.user_id, track);
                  }} />
                <Button title="Batal" variant="secondary" disabled={busy} onPress={() => { setEditing(null); setSelection(null); }} />
              </>
            ) : (
              <Button title={plan ? 'Ubah peminatan' : 'Tetapkan peminatan'} variant="secondary" disabled={busy}
                onPress={() => { setEditing(student.user_id); setSelection(plan?.track ?? null); }} />
            )}
          </View>
        );
      })}
    </View>
  );
}
