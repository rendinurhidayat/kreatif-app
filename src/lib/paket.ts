import { supabase } from './supabase';

export type Package = {
  id: string;
  name: string;
  job_type: string | null;
  price: number;
  description: string | null;
};

export async function loadPackages(): Promise<Package[]> {
  const { data, error } = await supabase.from('packages').select('*').order('job_type').order('price');
  if (error) throw error;
  return data as Package[];
}

export async function savePackage(p: Omit<Package, 'id'> & { id?: string }) {
  const { id, ...row } = p;
  const res = id
    ? await supabase.from('packages').update(row).eq('id', id)
    : await supabase.from('packages').insert(row);
  if (res.error) throw res.error;
}

export async function removePackage(id: string) {
  const { error } = await supabase.from('packages').delete().eq('id', id);
  if (error) throw error;
}

// Baris invoice dari paket: nama paket dan rinciannya
export const packageItem = (p: Package) => ({
  desc: p.description ? `${p.name} (${p.description})` : p.name,
  qty: 1,
  price: p.price,
});
