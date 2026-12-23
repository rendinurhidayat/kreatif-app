import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { success, tap } from '../lib/haptic';
import { formatDate, formatDay, formatRange, monthShort, today } from '../lib/keuangan';
import { formatTime, mapsLink } from '../lib/kontak';
import { jobTypeOf, statusLabel, type Kind, type Status } from '../lib/proyek';
import { supabase } from '../lib/supabase';
import { radius, space, useColors } from '../lib/theme';
import { GroupLabel } from './subpage';
import { Empty, ErrorText, Num, Row, T } from './ui';

type MyTask = {
  id: string;
  title: string;
  due_date: string | null;
  done: boolean;
  projects: { title: string; client: string | null } | null;
};

type MyJob = {
  id: string;
  title: string;
  client: string | null;
  kind: Kind;
  job_type: string | null;
  status: Status;
  shoot_date: string | null;
  shoot_until: string | null;
  shoot_time: string | null;
  shoot_end: string | null;
  location: string | null;
  maps_url: string | null;
};

const one = <X,>(v: X | X[] | null): X | null => (Array.isArray(v) ? (v[0] ?? null) : v);

// Tugas dan jadwal job untuk anak PKL: tugas yang diberikan ke dia dan job yang dia ikuti sebagai kru
export function PklTugas({ userId, onCount }: { userId: string; onCount?: (open: number) => void }) {
  const c = useColors();
  const [tasks, setTasks] = useState<MyTask[]>([]);
  const [jobs, setJobs] = useState<MyJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);

  const seq = useRef(0);
  const load = useCallback(() => {
    const request = ++seq.current;
    return Promise.all([
      supabase
        .from('tasks')
        .select('id, title, due_date, done, projects(title, client)')
        .eq('assignee', userId)
        .order('done')
        .order('due_date', { ascending: true, nullsFirst: false }),
      supabase
        .from('project_crew')
        .select(
          'projects(id, title, client, kind, job_type, status, shoot_date, shoot_until, shoot_time, shoot_end, location, maps_url)',
        )
        .eq('user_id', userId),
    ]).then(([t, j]) => {
    if (seq.current !== request) return;
    setError(null);
    if (t.error) setError(t.error.message);
    else {
      const list = (t.data ?? []).map((r: any) => ({ ...r, projects: one(r.projects) })) as MyTask[];
      setTasks(list);
      onCount?.(list.filter((x) => !x.done).length);
    }
    // Kalau tabel kru belum ada (SQL 007), bagian jadwal cukup kosong
    if (!j.error) {
      const now = today();
      const list = (j.data ?? [])
        .map((r: any) => one(r.projects) as MyJob | null)
        .filter((p): p is MyJob => !!p && !!p.shoot_date && (p.shoot_until ?? p.shoot_date)! >= now)
        .sort((a, b) => a.shoot_date!.localeCompare(b.shoot_date!));
      setJobs(list);
    }
    setLoading(false);
    });
  }, [userId, onCount]);

  const invalidate = useCallback(() => { seq.current++; }, []);
  useEffect(() => {
    void load();
    return invalidate;
  }, [load, invalidate]);

  async function toggle(task: MyTask) {
    tap();
    if (!task.done) success();
    const next = tasks.map((x) => (x.id === task.id ? { ...x, done: !x.done } : x));
    setTasks(next);
    onCount?.(next.filter((x) => !x.done).length);
    const { error } = await supabase.from('tasks').update({ done: !task.done }).eq('id', task.id);
    if (error) {
      setError(error.message);
      load();
    }
  }

  if (loading) return <ActivityIndicator color={c.muted} style={{ marginTop: space.xl }} />;

  const open = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);
  const now = today();

  return (
    <View style={{ gap: space.md }}>
      <ErrorText>{error}</ErrorText>

      {/* Tugas */}
      <View style={{ gap: space.sm }}>
        <GroupLabel
          text={`Tugas untukmu · ${open.length}`}
          right={
            done.length > 0 ? (
              <Pressable onPress={() => setShowDone(!showDone)} hitSlop={8}>
                <T variant="small" color={c.accent} style={{ fontWeight: '600' }}>
                  {showDone ? 'Sembunyikan selesai' : `Lihat selesai (${done.length})`}
                </T>
              </Pressable>
            ) : undefined
          }
        />
        {tasks.length === 0 ? (
          <Empty icon="checkbox-outline" text="Belum ada tugas dari owner. Tugas yang diberikan ke kamu muncul di sini." />
        ) : open.length === 0 && !showDone ? (
          <Row style={{ gap: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: c.incomeSoft }}>
            <Ionicons name="sparkles" size={18} color={c.income} />
            <T style={{ flex: 1, fontWeight: '600' }} color={c.income}>
              Semua tugas sudah beres. Mantap!
            </T>
          </Row>
        ) : (
          <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, overflow: 'hidden' }}>
            {(showDone ? [...open, ...done] : open).map((t, i, arr) => {
              const late = !t.done && !!t.due_date && t.due_date < now;
              const dueToday = !t.done && t.due_date === now;
              return (
                <Animated.View key={t.id} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(300)}>
                  <Pressable
                    onPress={() => toggle(t)}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: space.md,
                      padding: space.md,
                      borderBottomWidth: i === arr.length - 1 ? 0 : 0.5,
                      borderBottomColor: c.border,
                      backgroundColor: pressed ? c.surface : 'transparent',
                    })}
                  >
                    <View
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 13,
                        borderWidth: t.done ? 0 : 2,
                        borderColor: late ? c.expense : c.border,
                        backgroundColor: t.done ? c.income : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {t.done && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
                    </View>
                    <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                      <T
                        style={{
                          fontWeight: '600',
                          fontSize: 15,
                          textDecorationLine: t.done ? 'line-through' : 'none',
                        }}
                        color={t.done ? c.muted : c.text}
                        numberOfLines={2}
                      >
                        {t.title}
                      </T>
                      <T variant="small" numberOfLines={1}>
                        {[t.projects?.title, t.projects?.client].filter(Boolean).join(' · ') || 'Tugas'}
                      </T>
                    </View>
                    {t.due_date && (
                      <View
                        style={{
                          paddingHorizontal: 9,
                          paddingVertical: 3,
                          borderRadius: radius.pill,
                          backgroundColor: late ? c.expenseSoft : dueToday ? c.pastelBlue : c.surface,
                        }}
                      >
                        <T
                          variant="small"
                          color={late ? c.expense : dueToday ? c.accent : c.muted}
                          style={{ fontWeight: '700', fontSize: 11.5 }}
                        >
                          {late ? 'Lewat' : dueToday ? 'Hari ini' : formatDate(t.due_date)}
                        </T>
                      </View>
                    )}
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>
        )}
        {open.length > 0 && (
          <T variant="small" style={{ paddingHorizontal: 4 }}>
            Ketuk tugas untuk menandai selesai. Owner langsung melihat perubahannya.
          </T>
        )}
      </View>

      {/* Jadwal job */}
      <View style={{ gap: space.sm }}>
        <GroupLabel text={`Jadwal job kamu · ${jobs.length}`} />
        {jobs.length === 0 ? (
          <Empty icon="calendar-outline" text="Belum ada jadwal job. Job yang mengajak kamu sebagai kru muncul di sini." />
        ) : (
          jobs.map((p, i) => {
            const link = mapsLink(p.location, p.maps_url);
            const time = [formatTime(p.shoot_time), formatTime(p.shoot_end)].filter(Boolean).join(' – ');
            const isToday = p.shoot_date! <= now && (p.shoot_until ?? p.shoot_date)! >= now;
            return (
              <Animated.View
                key={p.id}
                entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(300)}
                style={{
                  flexDirection: 'row',
                  gap: space.md,
                  padding: 12,
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor: isToday ? c.accent : c.border,
                }}
              >
                <View
                  style={{
                    width: 48,
                    alignSelf: 'flex-start',
                    alignItems: 'center',
                    paddingVertical: 7,
                    borderRadius: radius.md,
                    backgroundColor: isToday ? c.accent : c.pastelBlue,
                  }}
                >
                  <Num size={18} weight="bold" color={isToday ? '#FFFFFF' : c.accent}>
                    {String(Number(p.shoot_date!.slice(8, 10)))}
                  </Num>
                  <T variant="small" color={isToday ? '#FFFFFF' : c.muted} style={{ fontSize: 11 }}>
                    {monthShort(p.shoot_date!.slice(0, 7)).split(' ')[0]}
                  </T>
                </View>
                <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
                  <T style={{ fontWeight: '700', fontSize: 15 }} numberOfLines={1}>
                    {p.title}
                  </T>
                  <T variant="small" numberOfLines={1}>
                    {[jobTypeOf(p), p.client, statusLabel(p.status)].filter(Boolean).join(' · ')}
                  </T>
                  <Row style={{ gap: 5 }}>
                    <Ionicons name="calendar-outline" size={13} color={c.muted} />
                    <T variant="small" numberOfLines={1} style={{ flex: 1 }}>
                      {[isToday ? 'Hari ini' : p.shoot_until ? formatRange(p.shoot_date!, p.shoot_until) : formatDay(p.shoot_date!), time]
                        .filter(Boolean)
                        .join(' · ')}
                    </T>
                  </Row>
                  {p.location ? (
                    <Pressable
                      disabled={!link}
                      onPress={() => link && Linking.openURL(link)}
                      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, opacity: pressed ? 0.6 : 1 })}
                    >
                      <Ionicons name="location-outline" size={13} color={c.accent} />
                      <T variant="small" color={c.accent} numberOfLines={1} style={{ flex: 1, fontWeight: '600' }}>
                        {p.location}
                      </T>
                    </Pressable>
                  ) : null}
                </View>
              </Animated.View>
            );
          })
        )}
      </View>
    </View>
  );
}
