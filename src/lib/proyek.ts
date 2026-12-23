import { supabase } from './supabase';

export type Status = 'brief' | 'praproduksi' | 'shooting' | 'editing' | 'revisi' | 'selesai' | 'lunas';
export type Kind = 'video' | 'foto' | 'editing' | 'lainnya';

export const statuses: { value: Status; label: string }[] = [
  { value: 'brief', label: 'Brief' },
  { value: 'praproduksi', label: 'Pra-produksi' },
  { value: 'shooting', label: 'Shooting' },
  { value: 'editing', label: 'Editing' },
  { value: 'revisi', label: 'Revisi' },
  { value: 'selesai', label: 'Selesai' },
  { value: 'lunas', label: 'Lunas' },
];

export const kinds: { value: Kind; label: string }[] = [
  { value: 'video', label: 'Video' },
  { value: 'foto', label: 'Foto' },
  { value: 'editing', label: 'Editing' },
  { value: 'lainnya', label: 'Lainnya' },
];

// Jenis job bawaan beserta lama shooting biasanya (hari). Pengguna juga bisa menulis jenis sendiri.
export const jobTypes: { label: string; days: number }[] = [
  { label: 'Wedding', days: 1 },
  { label: 'Prewedding', days: 1 },
  { label: 'Engagement', days: 1 },
  { label: 'Wisuda', days: 1 },
  { label: 'Event documentation', days: 1 },
  { label: 'Travel documentation', days: 2 },
  { label: 'Company profile', days: 1 },
  { label: 'Foto produk', days: 1 },
];

export const defaultDays = (jobType: string) =>
  jobTypes.find((t) => t.label.toLowerCase() === jobType.trim().toLowerCase())?.days ?? 1;

export function addDays(iso: string, n: number) {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(y, m - 1, d + n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

export function daysBetween(from: string, to: string) {
  const [a, b] = [from, to].map((iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  });
  return Math.round((b - a) / 86400000);
}

// 1 hari, 2 hari 1 malam, 3 hari 2 malam, ...
export const durationLabel = (days: number) => (days <= 1 ? '1 hari' : `${days} hari ${days - 1} malam`);

// Lama shooting dalam hari (minimal 1)
export const shootDays = (p: Pick<Project, 'shoot_date' | 'shoot_until'>) =>
  p.shoot_date && p.shoot_until ? Math.max(1, daysBetween(p.shoot_date, p.shoot_until) + 1) : 1;

export const jobTypeOf = (p: Pick<Project, 'job_type' | 'kind'>) => p.job_type || kindLabel(p.kind);

export const statusLabel = (s: Status) => statuses.find((x) => x.value === s)?.label ?? s;
export const kindLabel = (k: Kind) => kinds.find((x) => x.value === k)?.label ?? k;

export type Team = { id: string; name: string; owner_id: string };

export type Project = {
  id: string;
  team_id: string;
  title: string;
  client: string | null;
  kind: Kind;
  status: Status;
  shoot_date: string | null;
  deadline: string | null;
  links: string | null;
  notes: string | null;
  client_phone: string | null;
  location: string | null;
  maps_url: string | null;
  shoot_time: string | null;
  shoot_end: string | null;
  job_type: string | null;
  shoot_until: string | null;
  project_crew?: { user_id: string }[];
  portal_token?: string | null;
  created_by?: string | null;
};

export type Task = {
  id: string;
  project_id: string;
  title: string;
  assignee: string | null;
  due_date: string | null;
  done: boolean;
};

// Simpan kru job: hapus yang tidak dipilih, tambah yang baru
export async function saveCrew(projectId: string, userIds: string[]) {
  const { data, error } = await supabase.from('project_crew').select('user_id').eq('project_id', projectId);
  if (error) throw error;
  const now = (data ?? []).map((r) => r.user_id as string);
  const removed = now.filter((u) => !userIds.includes(u));
  const added = userIds.filter((u) => !now.includes(u));
  if (removed.length) {
    const res = await supabase.from('project_crew').delete().eq('project_id', projectId).in('user_id', removed);
    if (res.error) throw res.error;
  }
  if (added.length) {
    const res = await supabase
      .from('project_crew')
      .insert(added.map((user_id) => ({ project_id: projectId, user_id })));
    if (res.error) throw res.error;
  }
}

export type Member = { user_id: string; full_name: string | null; avatar_url: string | null };

// Untuk sekarang satu pengguna memakai satu tim (tim pertama yang diikuti)
export async function getMyTeam(): Promise<Team | null> {
  const { data, error } = await supabase.from('teams').select('*').order('created_at').limit(1);
  if (error) throw error;
  return (data?.[0] as Team) ?? null;
}

export async function loadMembers(teamId: string): Promise<Member[]> {
  const { data, error } = await supabase
    .from('team_members')
    .select('user_id, profiles(full_name, avatar_url)')
    .eq('team_id', teamId)
    .order('created_at');
  if (error) throw error;
  return (data ?? []).map((m: any) => {
    const p = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
    return { user_id: m.user_id, full_name: p?.full_name ?? null, avatar_url: p?.avatar_url ?? null };
  });
}
