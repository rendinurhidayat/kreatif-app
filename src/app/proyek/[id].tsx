import { refreshLater } from '../../lib/pengingat';
import { Pesan } from '../../components/pesan';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native';

import { Group, GroupLabel, Hero, IconTile, RoundButton, SubPage } from '../../components/subpage';
import { Avatar, Button, Chips, Empty, ErrorText, FadeIn, Row, SwipeRow, T } from '../../components/ui';
import { tap, warn } from '../../lib/haptic';
import { formatDate, formatRange, today } from '../../lib/keuangan';
import { calendarLink, callPhone, formatTime, mapsLink, openWhatsApp, shootReminderText } from '../../lib/kontak';
import {
  durationLabel,
  jobTypeOf,
  kindLabel,
  loadMembers,
  shootDays,
  statusLabel,
  statuses,
  type Member,
  type Project,
  type Status,
  type Task,
} from '../../lib/proyek';
import { supabase } from '../../lib/supabase';
import { fonts, radius, space, useColors } from '../../lib/theme';
import { showAlert } from '../../lib/dialog';
import { GearList, JobMoney, PortalCard } from '../../components/job';
import { displayName, useAuth } from '../../lib/auth';

export default function ProyekDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const { session } = useAuth();
  const me = session?.user.id;

  const load = useCallback(async () => {
    const { data: p, error } = await supabase
      .from('projects')
      .select('*, project_crew(user_id)')
      .eq('id', id)
      .maybeSingle();
    if (error || !p) {
      setError(error?.message ?? 'Proyek tidak ditemukan.');
      return;
    }
    setProject(p as Project);
    const [{ data: t }, m, team] = await Promise.all([
      supabase.from('tasks').select('*').eq('project_id', id).order('done').order('due_date', { nullsFirst: false }),
      loadMembers(p.team_id),
      supabase.from('teams').select('owner_id').eq('id', p.team_id).maybeSingle(),
    ]);
    setTasks((t as Task[]) ?? []);
    setMembers(m);
    setOwnerId(team.data?.owner_id ?? null);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!project) {
    return (
      <SubPage title="Detail job" fallback="/proyek">
        {error ? <ErrorText>{error}</ErrorText> : <ActivityIndicator color={c.muted} style={{ marginTop: space.xl }} />}
      </SubPage>
    );
  }

  // Pemilik tim atau pembuat job: boleh melihat uang job dan membuat link klien
  const canManage = !!me && (me === ownerId || me === project.created_by);
  const crew = members.filter((m) => project?.project_crew?.some((k) => k.user_id === m.user_id));
  const memberName = (uid: string | null) => members.find((m) => m.user_id === uid)?.full_name || null;

  async function setStatus(value: Status) {
    setProject({ ...project!, status: value });
    await supabase.from('projects').update({ status: value }).eq('id', id);
    refreshLater();
  }

  async function toggle(t: Task) {
    tap();
    setTasks(tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)));
    await supabase.from('tasks').update({ done: !t.done }).eq('id', t.id);
    refreshLater();
  }

  function removeTask(t: Task) {
    warn();
    showAlert('Hapus tugas?', t.title, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          setTasks(tasks.filter((x) => x.id !== t.id));
          await supabase.from('tasks').delete().eq('id', t.id);
          refreshLater();
        },
      },
    ]);
  }

  const links = (project.links ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const doneCount = tasks.filter((t) => t.done).length;
  const now = today();

  const maps = mapsLink(project.location, project.maps_url);

  const lateDeadline = !!project.deadline && project.deadline < now && project.status !== 'lunas';
  const stageIndex = statuses.findIndex((x) => x.value === project.status);
  const statusTone =
    project.status === 'lunas' || project.status === 'selesai'
      ? { color: c.income, tone: c.incomeSoft }
      : project.status === 'brief'
        ? { color: c.muted, tone: c.surface }
        : { color: c.accent, tone: c.pastelBlue };

  return (
    <SubPage
      title={project.title}
      subtitle={[project.client, jobTypeOf(project), project.job_type ? kindLabel(project.kind) : null]
        .filter(Boolean)
        .join(' · ')}
      fallback="/proyek"
      onRefresh={load}
      badge={{
        icon: 'flag-outline',
        label: statusLabel(project.status),
        color: statusTone.color,
        tone: statusTone.tone,
      }}
      right={
        <RoundButton
          icon="create-outline"
          label="Edit"
          onPress={() => router.push({ pathname: '/proyek/form', params: { id } })}
        />
      }
    >
      {/* Jadwal: kartu ungu seperti Beranda */}
      {(project.shoot_date || project.deadline) && (
        <Hero style={{ gap: 10 }}>
          {project.shoot_date && (
            <View style={{ gap: 2 }}>
              <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.text, fontSize: 13 }}>
                {shootDays(project) > 1 ? `Shooting · ${durationLabel(shootDays(project))}` : 'Shooting'}
              </Text>
              <Text style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 24 }}>
                {formatRange(project.shoot_date, project.shoot_until)}
              </Text>
              {project.shoot_time && (
                <Text style={{ color: 'rgba(255,255,255,0.9)', fontFamily: fonts.text, fontSize: 14 }}>
                  {`${formatTime(project.shoot_time)}${project.shoot_end ? ` – ${formatTime(project.shoot_end)}` : ''} WIB`}
                </Text>
              )}
            </View>
          )}
          {project.deadline && (
            <Row
              style={{
                justifyContent: 'space-between',
                backgroundColor: 'rgba(255,255,255,0.12)',
                borderRadius: radius.md,
                paddingVertical: 10,
                paddingHorizontal: space.md,
              }}
            >
              <Row style={{ gap: 6 }}>
                <Ionicons name="flag-outline" size={15} color="#FFFFFF" />
                <Text style={{ color: 'rgba(255,255,255,0.85)', fontFamily: fonts.text, fontSize: 13 }}>Deadline</Text>
              </Row>
              <Text style={{ color: lateDeadline ? '#FECACA' : '#FFFFFF', fontFamily: fonts.numBold, fontSize: 15 }}>
                {lateDeadline ? `${formatDate(project.deadline)} · lewat` : formatDate(project.deadline)}
              </Text>
            </Row>
          )}
          <Row style={{ gap: space.sm, flexWrap: 'wrap' }}>
            <CalendarLink url={calendarLink(project, 'shooting')} label="Shooting ke Kalender" />
            <CalendarLink url={calendarLink(project, 'deadline')} label="Deadline ke Kalender" />
          </Row>
        </Hero>
      )}

      {/* Tahapan */}
      <View style={{ gap: space.sm }}>
        <GroupLabel text="Tahapan" right={<T variant="small">{`${stageIndex + 1} dari ${statuses.length}`}</T>} />
        <Row style={{ gap: 4 }}>
          {statuses.map((x, i) => (
            <View
              key={x.value}
              style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= stageIndex ? c.accent : c.surface }}
            />
          ))}
        </Row>
        <Chips scroll options={statuses} value={project.status} onChange={setStatus} />
      </View>

      {/* Klien dan lokasi */}
      <Pesan key={project.id} phone={project.client_phone ?? ''} templates={[
        { label: 'Konfirmasi jadwal', text: shootReminderText(project, 'STUDIO 8') },
        { label: 'Kabar progres', text: 'Halo ' + (project.client || 'Kak') + ', job ' + project.title + ' saat ini berada di tahap ' + statusLabel(project.status) + '. Salam, STUDIO 8.' },
      ]} />
      {(project.client || project.client_phone || maps) && (
        <View style={{ gap: space.sm }}>
          <GroupLabel text="Klien dan lokasi" />
          <Group>
            {(project.client || project.client_phone) && (
              <View
                style={{
                  padding: space.md,
                  gap: space.md,
                  borderBottomWidth: maps ? 0.5 : 0,
                  borderBottomColor: c.border,
                }}
              >
                <Row style={{ gap: space.md }}>
                  <IconTile icon="person-outline" tone={c.pastelIndigo} color={c.indigo} />
                  <View style={{ flex: 1 }}>
                    <T style={{ fontWeight: '600', fontSize: 15 }}>{project.client || 'Klien'}</T>
                    <T variant="small">{project.client_phone || 'Nomor belum diisi'}</T>
                  </View>
                </Row>
                {project.client_phone && (
                  <Row>
                    <View style={{ flex: 1 }}>
                      <Button
                        title="Telepon"
                        variant="secondary"
                        icon="call-outline"
                        onPress={() => callPhone(project.client_phone!)}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button
                        title="WhatsApp"
                        variant="accent"
                        icon="logo-whatsapp"
                        onPress={() =>
                          openWhatsApp(
                            project.client_phone!,
                            `Halo ${project.client ?? ''}, terkait ${project.title}: `,
                          )
                        }
                      />
                    </View>
                  </Row>
                )}
                {project.client_phone && project.shoot_date && project.shoot_date >= now && (
                  <Pressable
                    onPress={() =>
                      openWhatsApp(project.client_phone!, shootReminderText(project, displayName(session?.user)))
                    }
                    hitSlop={6}
                  >
                    <Row style={{ gap: 6 }}>
                      <Ionicons name="notifications-outline" size={16} color={c.accent} />
                      <T variant="small" color={c.accent} style={{ fontWeight: '600' }}>
                        Kirim pengingat jadwal ke klien
                      </T>
                    </Row>
                  </Pressable>
                )}
              </View>
            )}
            {maps && (
              <Pressable
                onPress={() => Linking.openURL(maps)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  padding: space.md,
                  backgroundColor: pressed ? c.surface : 'transparent',
                })}
              >
                <IconTile icon="location-outline" tone={c.pastelTeal} color={c.teal} />
                <View style={{ flex: 1 }}>
                  <T style={{ fontWeight: '600', fontSize: 15 }} numberOfLines={2}>
                    {project.location || 'Lokasi'}
                  </T>
                  <T variant="small">Buka di Google Maps</T>
                </View>
                <Ionicons name="open-outline" size={17} color={c.muted} />
              </Pressable>
            )}
          </Group>
        </View>
      )}

      {/* Kru */}
      {crew.length > 0 && (
        <View style={{ gap: space.sm }}>
          <GroupLabel text={`Kru · ${crew.length}`} />
          <Group style={{ padding: space.md }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
              {crew.map((m) => (
                <Row key={m.user_id} style={{ gap: 8 }}>
                  <Avatar name={m.full_name || '?'} uri={m.avatar_url} size={30} />
                  <T>{m.full_name || 'Tanpa nama'}</T>
                </Row>
              ))}
            </View>
          </Group>
        </View>
      )}

      {/* Tugas */}
      <View style={{ gap: space.sm }}>
        <GroupLabel
          text={tasks.length ? `Tugas · ${doneCount}/${tasks.length} selesai` : 'Tugas'}
          right={
            <Pressable
              hitSlop={8}
              onPress={() =>
                router.push({
                  pathname: '/proyek/tugas',
                  params: { project: id, team: project.team_id },
                })
              }
            >
              <Row style={{ gap: 2 }}>
                <Ionicons name="add" size={16} color={c.accent} />
                <T variant="small" color={c.accent} style={{ fontWeight: '700' }}>
                  Tugas
                </T>
              </Row>
            </Pressable>
          }
        />
        {tasks.length === 0 ? (
          <Empty icon="checkbox-outline" text="Belum ada tugas." />
        ) : (
          <>
            <View style={{ height: 6, backgroundColor: c.surface, borderRadius: 3, overflow: 'hidden' }}>
              <View
                style={{
                  width: `${(doneCount / tasks.length) * 100}%`,
                  height: '100%',
                  backgroundColor: c.income,
                  borderRadius: 3,
                }}
              />
            </View>
            <Group>
              {tasks.map((t, i) => {
                const late = !t.done && t.due_date !== null && t.due_date < now;
                return (
                  <FadeIn key={t.id} index={i}>
                    <SwipeRow
                      left={{
                        label: t.done ? 'Buka' : 'Selesai',
                        icon: t.done ? 'arrow-undo-outline' : 'checkmark',
                        color: c.income,
                        onPress: () => toggle(t),
                      }}
                      right={{
                        label: 'Hapus',
                        icon: 'trash-outline',
                        color: c.expense,
                        onPress: () => removeTask(t),
                      }}
                    >
                      <Row
                        style={{
                          gap: space.md,
                          padding: space.md,
                          backgroundColor: c.bg,
                          borderBottomWidth: i === tasks.length - 1 ? 0 : 0.5,
                          borderBottomColor: c.border,
                        }}
                      >
                        <Pressable onPress={() => toggle(t)} hitSlop={10}>
                          <Ionicons
                            name={t.done ? 'checkmark-circle' : 'ellipse-outline'}
                            size={26}
                            color={t.done ? c.income : late ? c.expense : c.muted}
                          />
                        </Pressable>
                        <Pressable
                          style={{ flex: 1 }}
                          onPress={() =>
                            router.push({
                              pathname: '/proyek/tugas',
                              params: { id: t.id, project: id, team: project.team_id },
                            })
                          }
                        >
                          <T
                            style={[
                              { fontWeight: '600' },
                              t.done ? { textDecorationLine: 'line-through', color: c.muted } : null,
                            ]}
                          >
                            {t.title}
                          </T>
                          {(t.assignee || t.due_date) && (
                            <T variant="small" color={late ? c.expense : undefined}>
                              {[memberName(t.assignee), t.due_date && formatDate(t.due_date)]
                                .filter(Boolean)
                                .join(' · ')}
                            </T>
                          )}
                        </Pressable>
                      </Row>
                    </SwipeRow>
                  </FadeIn>
                );
              })}
            </Group>
          </>
        )}
      </View>

      {/* File dan catatan */}
      {(links.length > 0 || project.notes) && (
        <View style={{ gap: space.sm }}>
          <GroupLabel text="File dan catatan" />
          <Group>
            {links.map((l, i) => (
              <Pressable
                key={l}
                onPress={() => Linking.openURL(l.startsWith('http') ? l : `https://${l}`)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  padding: space.md,
                  borderBottomWidth: i === links.length - 1 && !project.notes ? 0 : 0.5,
                  borderBottomColor: c.border,
                  backgroundColor: pressed ? c.surface : 'transparent',
                })}
              >
                <IconTile icon="link-outline" tone={c.pastelBlue} color={c.accent} size={34} />
                <T numberOfLines={1} style={{ flex: 1 }}>
                  {l.replace(/^https?:\/\//, '')}
                </T>
                <Ionicons name="open-outline" size={17} color={c.muted} />
              </Pressable>
            ))}
            {project.notes ? (
              <Row style={{ gap: space.md, padding: space.md, alignItems: 'flex-start' }}>
                <IconTile icon="document-text-outline" tone={c.pastelPlum} color={c.plum} size={34} />
                <T style={{ flex: 1, lineHeight: 22 }}>{project.notes}</T>
              </Row>
            ) : null}
          </Group>
        </View>
      )}

      <GearList projectId={project.id} />

      {canManage && (
        <>
          <PortalCard project={project} onChange={(token) => setProject({ ...project, portal_token: token })} />
          <JobMoney project={project} members={members} />
        </>
      )}

      <Button
        title="Buat invoice dari job ini"
        icon="document-text-outline"
        variant="accent"
        onPress={() => router.push({ pathname: '/invoice/form', params: { project: id } })}
      />
    </SubPage>
  );
}

// Tombol kecil di kartu jadwal untuk menambah ke Google Calendar
function CalendarLink({ url, label }: { url: string | null; label: string }) {
  if (!url) return null;
  return (
    <Pressable
      onPress={() => Linking.openURL(url)}
      hitSlop={6}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(255,255,255,0.18)',
        borderRadius: radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 5,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Ionicons name="add-circle-outline" size={14} color="#FFFFFF" />
      <Text style={{ color: '#FFFFFF', fontFamily: fonts.text, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}
