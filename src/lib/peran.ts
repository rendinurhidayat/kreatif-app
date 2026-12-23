import { useEffect, useState } from 'react';

import { useAuth } from './auth';
import { getMyTeam, type Team } from './proyek';
import { supabase } from './supabase';

// owner = pemilik tim (atau belum punya tim), anggota = kru biasa, pkl = anak magang
export type Role = 'owner' | 'anggota' | 'pkl';
type RoleState = { uid: string; team: Team | null; role: Role };

let cache: RoleState | null = null;
const listeners = new Set<() => void>();

export async function loadRole(uid: string): Promise<RoleState> {
  const team = await getMyTeam();
  let role: Role = 'owner';
  if (team && team.owner_id !== uid) {
    const { data, error } = await supabase
      .from('team_members')
      .select('role')
      .eq('team_id', team.id)
      .eq('user_id', uid)
      .maybeSingle();
    // Di tabel team_members isinya 'pkl' atau 'member'. Selain 'pkl' dianggap anggota biasa.
    if (error) throw error;
    role = data?.role === 'pkl' ? 'pkl' : 'anggota';
  }
  cache = { uid, team, role };
  listeners.forEach((f) => f());
  return cache;
}

// Peran pengguna di timnya. Dimuat sekali, lalu dipakai bersama oleh semua layar.
export function useRole() {
  const uid = useAuth().session?.user.id;
  const pick = () => (cache && cache.uid === uid ? cache : null);
  const [failure, setFailure] = useState(false);
  const [state, setState] = useState<RoleState | null>(pick);

  useEffect(() => {
    const update = () => setState(pick());
    listeners.add(update);
    update();
    if (uid && !pick()) loadRole(uid).catch(() => setFailure(true));
    return () => {
      listeners.delete(update);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  return {
    failure,
    retry: () => { setFailure(false); if (uid) loadRole(uid).catch(() => setFailure(true)); },
    ready: !!state && state.uid === uid,
    role: state?.role ?? null,
    team: state?.team ?? null,
    isPkl: state?.role === 'pkl',
    isOwner: state?.role === 'owner',
    refresh: () => (uid ? loadRole(uid) : Promise.resolve(null)),
  };
}

export const roleLabel = (r: Role) => ({ owner: 'Pemilik', anggota: 'Anggota', pkl: 'PKL' })[r];

// Peran semua anggota tim (user_id -> peran). Kosong kalau kolom role belum ada.
export async function loadRoles(teamId: string): Promise<Record<string, 'anggota' | 'pkl'>> {
  const { data, error } = await supabase.from('team_members').select('user_id, role').eq('team_id', teamId);
  if (error) return {};
  return Object.fromEntries(
    (data ?? []).map((m: { user_id: string; role: string | null }) => [m.user_id, m.role === 'pkl' ? 'pkl' : 'anggota']),
  );
}
