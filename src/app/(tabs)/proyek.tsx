import { isActiveProject, isOverdueProject } from '../../lib/production-status';
import { refreshLater } from '../../lib/pengingat';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActionSheetIOS,
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
} from 'react-native';

import { CrewWeek } from '../../components/crew-week';
import { MonthCalendar, type DayMark } from '../../components/calendar';
import {
  Avatar,
  Button,
  Card,
  Chips,
  Empty,
  ErrorText,
  Fab,
  FadeIn,
  Field,
  IconButton,
  Num,
  Page,
  Row,
  Section,
  Segmented,
  T,
} from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { success, tap } from '../../lib/haptic';
import { formatDate, formatDay, monthName, monthShort, today } from '../../lib/keuangan';
import { formatTime } from '../../lib/kontak';
import {
  addDays,
  durationLabel,
  getMyTeam,
  jobTypeOf,
  loadMembers,
  shootDays,
  statuses,
  statusLabel,
  type Member,
  type Project,
  type Status,
  type Team,
} from '../../lib/proyek';
import { supabase } from '../../lib/supabase';
import { fonts, radius, space, useColors, type Colors } from '../../lib/theme';
import { showAlert } from '../../lib/dialog';

type Agenda = {
  key: string;
  date: string;
  until: string; // hari terakhir (sama dengan date kalau sehari)
  label: string;
  time: string | null;
  project: Project;
};
type TimeFilter = 'semua' | 'minggu' | 'bulan' | 'telat';

function statusColor(c: Colors, s: Status) {
  const map: Record<Status, string> = {
    brief: c.muted,
    praproduksi: c.plum,
    shooting: c.accent,
    editing: c.indigo,
    revisi: c.warning,
    selesai: c.teal,
    lunas: c.income,
  };
  return map[s];
}

export default function Proyek() {
  const c = useColors();
  const [team, setTeam] = useState<Team | null | undefined>(undefined);
  const [projects, setProjects] = useState<Project[]>([]);
  const [view, setView] = useState<'daftar' | 'kalender' | 'jadwal' | 'kru'>('daftar');
  // Daftar job per tahapan. "aktif" = semua yang belum selesai produksi.
  const [stage, setStage] = useState<Status | 'aktif'>('aktif');
  const [members, setMembers] = useState<Record<string, Member>>({});
  const [query, setQuery] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [kindFilter, setKindFilter] = useState<string>('semua');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('semua');
  const [selected, setSelected] = useState(today());
  const calMonth = selected.slice(0, 7);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [teamName, setTeamName] = useState('');
  // Pemilik tim bisa memilih melihat semua job atau hanya job yang melibatkan dirinya
  const [whose, setWhose] = useState<'semua' | 'saya'>('semua');
  const [myTaskProjects, setMyTaskProjects] = useState<Set<string>>(new Set());
  const me = useAuth().session?.user.id;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const t = await getMyTeam();
      setTeam(t);
      if (t) {
        const [{ data, error }, mine] = await Promise.all([
          supabase
            .from('projects')
            .select('*, project_crew(user_id)')
            .eq('team_id', t.id)
            .order('deadline', { ascending: true, nullsFirst: false }),
          me ? supabase.from('tasks').select('project_id').eq('assignee', me) : Promise.resolve({ data: [] }),
        ]);
        if (error) throw error;
        setProjects(data as Project[]);
        setMyTaskProjects(new Set(((mine.data ?? []) as { project_id: string }[]).map((r) => r.project_id)));
        // Foto kru di kartu job. Kalau gagal, kartu tetap tampil tanpa foto.
        loadMembers(t.id).then(
          (list) => setMembers(Object.fromEntries(list.map((m) => [m.user_id, m]))),
          () => {},
        );
      }
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [me]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function createTeam() {
    const { error } = await supabase.from('teams').insert({ name: teamName.trim() });
    if (error) setError(error.message);
    else load();
  }

  async function move(p: Project, status: Status) {
    setProjects(previous => previous.map(x => x.id === p.id ? { ...x, status } : x));
    const { error } = await supabase.from('projects').update({ status }).eq('id', p.id);
    if (error) {
      setProjects(previous => previous.map(x => x.id === p.id && x.status === status ? { ...x, status: p.status } : x));
      setError(error.message);
      return;
    }
    success();
    refreshLater();
  }

  // Tekan lama kartu untuk memindahkan tahapan
  function chooseStatus(p: Project) {
    const options = statuses.filter((s) => s.value !== p.status);
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: `Pindahkan "${p.title}"`,
          options: [...options.map((o) => o.label), 'Batal'],
          cancelButtonIndex: options.length,
        },
        (i) => i < options.length && move(p, options[i].value),
      );
    } else {
      showAlert(`Pindahkan "${p.title}"`, undefined, [
        ...options.map((o) => ({
          text: o.label,
          onPress: () => move(p, o.value),
        })),
        { text: 'Batal', style: 'cancel' as const },
      ]);
    }
  }

  if (team === undefined) {
    return (
      <Page title="Produksi">
        {error ? (
          <>
            <ErrorText>{error}</ErrorText>
            <Button title="Coba lagi" variant="secondary" onPress={load} />
          </>
        ) : (
          <ActivityIndicator color={c.accent} style={{ marginTop: 48 }} />
        )}
      </Page>
    );
  }

  if (team === null) {
    return (
      <Page title="Produksi">
        <Card style={{ gap: space.md }} tone={c.pastelBlue}>
          <T variant="heading">Buat tim dulu</T>
          <T variant="muted">Job disimpan di dalam tim. Anggota bisa diundang lewat email kapan saja.</T>
          <Field label="Nama tim" placeholder="Misal: Ongstoree Studio" value={teamName} onChangeText={setTeamName} />
          <ErrorText>{error}</ErrorText>
          <Button title="Buat tim" onPress={createTeam} disabled={teamName.trim() === ''} />
        </Card>
      </Page>
    );
  }

  const now = today();
  const weekEnd = addDays(now, 7);
  const thisMonth = now.slice(0, 7);
  const q = query.trim().toLowerCase();
  const late = (p: Project) => isOverdueProject(p.status, p.deadline, now);
  // Semua tanggal penting job, termasuk setiap hari shooting yang lebih dari sehari
  const dates = (p: Project) => {
    const list = p.deadline ? [p.deadline] : [];
    if (p.shoot_date) for (let i = 0; i < shootDays(p); i++) list.push(addDays(p.shoot_date, i));
    return list;
  };
  const typeOptions = [...new Set(projects.map(jobTypeOf))].sort();
  const isOwner = !!me && team.owner_id === me;
  // Job saya: masuk kru job atau punya tugas di job itu
  const isMine = (p: Project) => !!p.project_crew?.some((m) => m.user_id === me) || myTaskProjects.has(p.id);
  const shown = projects.filter((p) => {
    if (q && ![p.title, p.client, p.location, ...(p.project_crew ?? []).map(x => members[x.user_id]?.full_name)].some((t) => t?.toLowerCase().includes(q))) return false;
    if (kindFilter !== 'semua' && jobTypeOf(p) !== kindFilter) return false;
    if (whose === 'saya' && !isMine(p)) return false;
    if (timeFilter === 'minggu' && !dates(p).some((d) => d >= now && d <= weekEnd)) return false;
    if (timeFilter === 'bulan' && !dates(p).some((d) => d.startsWith(thisMonth))) return false;
    if (timeFilter === 'telat' && !late(p)) return false;
    return true;
  });
  const activeFilters =
    (kindFilter !== 'semua' ? 1 : 0) + (timeFilter !== 'semua' ? 1 : 0) + (whose !== 'semua' ? 1 : 0);

  const agendaOf = (list: Project[]): Agenda[] =>
    list
      .flatMap((p) => [
        p.shoot_date
          ? {
              key: `${p.id}-s`,
              date: p.shoot_date,
              until: addDays(p.shoot_date, shootDays(p) - 1),
              label: 'Shooting',
              time: p.shoot_time,
              project: p,
            }
          : null,
        p.deadline
          ? {
              key: `${p.id}-d`,
              date: p.deadline,
              until: p.deadline,
              label: 'Deadline',
              time: null,
              project: p,
            }
          : null,
      ])
      .filter((a): a is Agenda => a !== null)
      .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''));

  const allAgenda = agendaOf(shown);
  const upcoming = allAgenda.filter((a) => a.until >= now && isActiveProject(a.project.status));
  const marks: Record<string, DayMark> = {};
  for (const a of allAgenda) {
    if (a.label === 'Shooting') {
      for (let d = a.date; d <= a.until; d = addDays(d, 1)) (marks[d] ??= {}).shoot = true;
      continue;
    }
    const m = (marks[a.date] ??= {});
    m.deadline = true;
    if (late(a.project)) m.late = true;
  }
  const dayItems = allAgenda.filter((a) => a.date <= selected && a.until >= selected);
  const monthItems = allAgenda.filter((a) => a.date.slice(0, 7) <= calMonth && a.until.slice(0, 7) >= calMonth);

  const refresh = <RefreshControl refreshing={loading} onRefresh={load} tintColor={c.muted} />;

  // Tanggal yang paling relevan untuk kartu: shooting yang belum lewat, lalu deadline
  const keyDate = (p: Project): { date: string; kind: 'shoot' | 'deadline' } | null => {
    if (p.shoot_date && addDays(p.shoot_date, shootDays(p) - 1) >= now) return { date: p.shoot_date, kind: 'shoot' };
    if (p.deadline && !['selesai', 'lunas'].includes(p.status)) return { date: p.deadline, kind: 'deadline' };
    if (p.shoot_date) return { date: p.shoot_date, kind: 'shoot' };
    if (p.deadline) return { date: p.deadline, kind: 'deadline' };
    return null;
  };
  const stageCount = (s: Status | 'aktif') =>
    shown.filter((p) => (s === 'aktif' ? isActiveProject(p.status) : p.status === s)).length;
  const list = shown
    .filter((p) => (stage === 'aktif' ? isActiveProject(p.status) : p.status === stage))
    .sort((a, b) => {
      // Yang terlambat paling atas, lalu urut tanggal terdekat, yang belum ada tanggal di bawah
      if (late(a) !== late(b)) return late(a) ? -1 : 1;
      const da = keyDate(a)?.date ?? '9999';
      const db = keyDate(b)?.date ?? '9999';
      return da.localeCompare(db);
    });

  const badge = (date: string | null, kind: 'shoot' | 'deadline', isLate: boolean) => {
    const tone = isLate ? c.expense : kind === 'deadline' ? c.plum : c.accent;
    const bg = isLate ? c.expenseSoft : kind === 'deadline' ? c.pastelPlum : c.pastelBlue;
    return (
      <View
        style={{
          width: 48,
          alignSelf: 'flex-start',
          alignItems: 'center',
          paddingVertical: 7,
          borderRadius: radius.md,
          backgroundColor: date ? bg : c.surface,
        }}
      >
        {date ? (
          <>
            <Num size={18} weight="bold" color={tone}>
              {String(Number(date.slice(8)))}
            </Num>
            <T variant="small" style={{ fontSize: 11 }}>
              {monthShort(date.slice(0, 7)).split(' ')[0]}
            </T>
          </>
        ) : (
          <Ionicons name="calendar-clear-outline" size={20} color={c.muted} style={{ paddingVertical: 8 }} />
        )}
      </View>
    );
  };

  const crew = (p: Project) => {
    const ids = (p.project_crew ?? []).map((m) => m.user_id);
    if (ids.length === 0) return null;
    return (
      <View style={{ flexDirection: 'row' }}>
        {ids.slice(0, 3).map((id, i) => (
          <View
            key={id}
            style={{ marginLeft: i === 0 ? 0 : -7, borderRadius: 12, borderWidth: 1.5, borderColor: c.bg }}
          >
            <Avatar name={members[id]?.full_name || '?'} uri={members[id]?.avatar_url} size={21} />
          </View>
        ))}
        {ids.length > 3 && (
          <T variant="small" style={{ marginLeft: 4, fontSize: 11 }}>
            +{ids.length - 3}
          </T>
        )}
      </View>
    );
  };

  const jobCard = (p: Project, i: number) => {
    const k = keyDate(p);
    const isLate = late(p);
    const color = statusColor(c, p.status);
    const when =
      k?.kind === 'shoot'
        ? [
            shootDays(p) > 1 ? durationLabel(shootDays(p)) : null,
            p.shoot_time ? formatTime(p.shoot_time) : null,
          ].filter(Boolean)
        : [];
    return (
      <FadeIn key={p.id} index={i}>
        <Pressable
          onPress={() => router.push(`/proyek/${p.id}`)}
          onLongPress={() => chooseStatus(p)}
          style={({ pressed }) => ({
            flexDirection: 'row',
            gap: space.md,
            padding: 12,
            borderRadius: radius.lg,
            backgroundColor: c.surface,
            borderWidth: 1,
            borderColor: c.border,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          {badge(k?.date ?? null, k?.kind ?? 'shoot', isLate)}
          <View style={{ flex: 1, gap: 3, minWidth: 0 }}>
            <Row style={{ gap: space.sm, alignItems: 'flex-start' }}>
              <T numberOfLines={1} style={{ flex: 1, fontWeight: '600', fontSize: 16 }}>
                {p.title}
              </T>
              <Row style={{ gap: 5, marginTop: 3 }}>
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: isLate ? c.expense : color }} />
                <T variant="small" style={{ fontSize: 12 }} color={isLate ? c.expense : c.muted}>
                  {isLate ? 'Telat' : statusLabel(p.status)}
                </T>
              </Row>
            </Row>
            <T variant="small" numberOfLines={1}>
              {[jobTypeOf(p), p.client].filter(Boolean).join(' · ')}
            </T>
            <Row style={{ gap: space.sm, marginTop: 2 }}>
              <Row style={{ flex: 1, gap: 10, minWidth: 0 }}>
                {k?.kind === 'shoot' && when.length > 0 && (
                  <Row style={{ gap: 3 }}>
                    <Ionicons name="time-outline" size={13} color={c.muted} />
                    <T variant="small" style={{ fontSize: 12 }}>
                      {when.join(' · ')}
                    </T>
                  </Row>
                )}
                {k?.kind === 'shoot' && p.deadline && (
                  <Row style={{ gap: 3 }}>
                    <Ionicons name="flag-outline" size={13} color={isLate ? c.expense : c.muted} />
                    <T variant="small" style={{ fontSize: 12 }} color={isLate ? c.expense : undefined}>
                      {formatDate(p.deadline).replace(/ \d{4}$/, '')}
                    </T>
                  </Row>
                )}
                {k?.kind === 'deadline' && (
                  <Row style={{ gap: 3 }}>
                    <Ionicons name="flag-outline" size={13} color={isLate ? c.expense : c.plum} />
                    <T variant="small" style={{ fontSize: 12 }} color={isLate ? c.expense : c.plum}>
                      Deadline
                    </T>
                  </Row>
                )}
                {p.location && (
                  <Row style={{ gap: 3, flex: 1, minWidth: 0 }}>
                    <Ionicons name="location-outline" size={13} color={c.muted} />
                    <T variant="small" numberOfLines={1} style={{ flex: 1, fontSize: 12 }}>
                      {p.location}
                    </T>
                  </Row>
                )}
              </Row>
              {crew(p)}
            </Row>
          </View>
        </Pressable>
      </FadeIn>
    );
  };

  const agendaCard = (item: Agenda, index: number) => {
    const isDeadline = item.label === 'Deadline';
    return (
      <FadeIn key={item.key} index={index}>
        <Pressable
          onPress={() => router.push(`/proyek/${item.project.id}`)}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.md,
            padding: 12,
            borderRadius: radius.lg,
            backgroundColor: c.surface,
            borderWidth: 1,
            borderColor: c.border,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          {badge(item.date, isDeadline ? 'deadline' : 'shoot', isDeadline && late(item.project))}
          <View style={{ flex: 1, gap: 3, minWidth: 0 }}>
            <T numberOfLines={1} style={{ fontWeight: '600', fontSize: 16 }}>
              {item.project.title}
            </T>
            <T variant="small" numberOfLines={1}>
              {[
                item.label,
                item.until !== item.date ? durationLabel(shootDays(item.project)) : null,
                item.time ? `${formatTime(item.time)} WIB` : null,
                item.project.location,
              ]
                .filter(Boolean)
                .join(' · ')}
            </T>
          </View>
          <Ionicons name="chevron-forward" size={16} color={c.muted} />
        </Pressable>
      </FadeIn>
    );
  };

  const stageTabs: { value: Status | 'aktif'; label: string }[] = [{ value: 'aktif', label: 'Aktif' }, ...statuses];

  return (
    <Page
      title="Produksi"
      subtitle={team.name + ' · ' + projects.filter(p => isActiveProject(p.status)).length + ' job aktif'}
      scroll={false}
      action={
        <Row style={{ gap: 4 }}>
          <IconButton
            name="cloud-upload-outline"
            onPress={() =>
              router.push({
                pathname: '/proyek/impor',
                params: { team: team.id },
              })
            }
          />
          <IconButton name="people-outline" onPress={() => router.push('/tim')} />
        </Row>
      }
    >
      <View style={{ paddingHorizontal: space.lg, gap: space.md, paddingBottom: space.sm }}>
        <Row>
          <View
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              backgroundColor: c.surface,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: c.border,
              paddingHorizontal: 14,
            }}
          >
            <Ionicons name="search" size={17} color={c.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              accessibilityLabel="Cari job, klien, atau kru"
              placeholder="Cari job, klien, atau kru"
              placeholderTextColor={c.muted}
              style={{
                flex: 1,
                minWidth: 0,
                paddingVertical: 10,
                fontFamily: fonts.text,
                fontSize: 16,
                color: c.text,
              }}
            />
            {query !== '' && (
              <Pressable onPress={() => setQuery('')} hitSlop={10}>
                <Ionicons name="close-circle" size={18} color={c.muted} />
              </Pressable>
            )}
          </View>
          <Pressable
            onPress={() => {
              tap();
              setShowFilter(!showFilter);
            }}
            style={{
              width: 44,
              height: 44,
              borderRadius: 21,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: showFilter || activeFilters ? c.primary : c.surface,
            }}
          >
            <Ionicons name="options-outline" size={19} color={showFilter || activeFilters ? c.onPrimary : c.text} />
            {activeFilters > 0 && (
              <View
                style={{
                  position: 'absolute',
                  top: 2,
                  right: 2,
                  width: 15,
                  height: 15,
                  borderRadius: 8,
                  backgroundColor: c.accent,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Num size={9} color="#FFFFFF">
                  {activeFilters}
                </Num>
              </View>
            )}
          </Pressable>
        </Row>
        {showFilter && (
          <View style={{ gap: space.sm }}>
            {isOwner && (
              <Chips
                scroll
                options={[
                  { value: 'semua', label: 'Semua job tim' },
                  { value: 'saya', label: 'Job saya' },
                ]}
                value={whose}
                onChange={setWhose}
              />
            )}
            <Chips
              scroll
              options={[{ value: 'semua', label: 'Semua jenis' }, ...typeOptions.map((t) => ({ value: t, label: t }))]}
              value={kindFilter}
              onChange={setKindFilter}
            />
            <Chips
              scroll
              options={[
                { value: 'semua', label: 'Semua waktu' },
                { value: 'minggu', label: '7 hari ke depan' },
                { value: 'bulan', label: 'Bulan ini' },
                { value: 'telat', label: 'Terlambat' },
              ]}
              value={timeFilter}
              onChange={setTimeFilter}
            />
          </View>
        )}
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: 'daftar', label: 'Daftar' },
            { value: 'kalender', label: 'Kalender' },
            { value: 'jadwal', label: 'Jadwal' },
            { value: 'kru', label: 'Kru' },
          ]}
        />
        <ErrorText>{error}</ErrorText>
      </View>

      {view === 'kru' ? <CrewWeek projects={shown} members={members} /> : view === 'daftar' ? (
        <>
          <View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: space.lg, gap: 6, paddingBottom: space.sm }}
            >
              {stageTabs.map((s) => {
                const active = stage === s.value;
                const n = stageCount(s.value);
                // Tahap yang kosong disembunyikan supaya baris tetap ringkas
                if (n === 0 && !active && s.value !== 'aktif') return null;
                return (
                  <Pressable
                    key={s.value}
                    onPress={() => {
                      tap();
                      setStage(s.value);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: radius.pill,
                      backgroundColor: active ? c.primary : 'transparent',
                      borderWidth: 1,
                      borderColor: active ? c.primary : c.border,
                    }}
                  >
                    {s.value !== 'aktif' && (
                      <View
                        style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: statusColor(c, s.value) }}
                      />
                    )}
                    <T variant="small" color={active ? c.onPrimary : c.text} style={{ fontWeight: '600' }}>
                      {s.label}
                    </T>
                    <Num size={12} color={active ? c.onPrimary : c.muted}>
                      {n}
                    </Num>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
          <FlatList
            data={list}
            keyExtractor={(p) => p.id}
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: 4, paddingBottom: 120, gap: space.sm }}
            refreshControl={refresh}
            ListEmptyComponent={
              loading ? undefined : projects.length === 0 ? (
                <Empty
                  icon="folder-open-outline"
                  text="Belum ada job. Tekan + untuk membuat, atau ikon awan untuk impor dari CSV."
                />
              ) : (
                <Empty
                  icon="checkmark-done-outline"
                  text={
                    q || activeFilters > 0
                      ? 'Tidak ada job yang cocok dengan pencarian atau filter.'
                      : 'Tidak ada job di tahap ini.'
                  }
                />
              )
            }
            ListFooterComponent={
              list.length > 0 ? (
                <T variant="small" style={{ textAlign: 'center', marginTop: space.md, fontSize: 12 }}>
                  Tekan lama kartu untuk pindah tahap
                </T>
              ) : undefined
            }
            renderItem={({ item, index }) => jobCard(item, index)}
          />
        </>
      ) : view === 'kalender' ? (
        <ScrollView
          refreshControl={refresh}
          contentContainerStyle={{
            paddingHorizontal: space.lg,
            paddingBottom: 120,
            gap: space.sm,
          }}
        >
          <MonthCalendar
            month={calMonth}
            onMonth={(month) => setSelected(month + '-01')}
            selected={selected}
            onSelect={setSelected}
            marks={marks}
          />
          <Section title={formatDay(selected)} />
          {dayItems.length === 0 ? (
            <T variant="muted">Tidak ada jadwal di tanggal ini.</T>
          ) : (
            dayItems.map((a, i) => agendaCard(a, i))
          )}
          {monthItems.length > 0 && (
            <>
              <Section title={`Semua jadwal ${monthName(calMonth)}`} />
              {monthItems.map((a, i) => agendaCard(a, i))}
            </>
          )}
        </ScrollView>
      ) : (
        <FlatList
          data={upcoming}
          keyExtractor={(a) => a.key}
          contentContainerStyle={{
            paddingHorizontal: space.lg,
            paddingBottom: 120,
            gap: space.sm,
          }}
          refreshControl={refresh}
          ListEmptyComponent={loading ? undefined : <Empty icon="calendar-outline" text="Tidak ada jadwal ke depan." />}
          renderItem={({ item, index }) => agendaCard(item, index)}
        />
      )}
      <Fab label="Job baru" onPress={() => router.push({ pathname: '/proyek/form', params: { team: team.id } })} />
    </Page>
  );
}
