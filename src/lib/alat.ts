import { supabase } from './supabase';

export type Gear = { id: string; project_id: string; name: string; done: boolean };

// Alat yang sering dibawa, tinggal ketuk untuk menambah
export const gearPresets = [
  'Kamera',
  'Lensa',
  'Drone',
  'Gimbal',
  'Tripod',
  'Baterai',
  'Memory card',
  'Lighting',
  'Mic / clip-on',
  'Charger',
];

export async function loadGear(projectId: string): Promise<Gear[]> {
  const { data, error } = await supabase
    .from('project_gear')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at');
  if (error) throw error;
  return data as Gear[];
}

export async function addGear(projectId: string, names: string[]) {
  const rows = names.map((name) => ({ project_id: projectId, name: name.trim() })).filter((r) => r.name);
  if (!rows.length) return;
  const { error } = await supabase.from('project_gear').insert(rows);
  if (error) throw error;
}

export async function setGearDone(id: string, done: boolean) {
  const { error } = await supabase.from('project_gear').update({ done }).eq('id', id);
  if (error) throw error;
}

export async function removeGear(id: string) {
  const { error } = await supabase.from('project_gear').delete().eq('id', id);
  if (error) throw error;
}
