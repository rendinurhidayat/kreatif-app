import { supabase } from './supabase';

// Selfie absen disimpan di bucket privat 'absen' (dibuat oleh supabase/011_portal_pkl.sql).
// Hanya pemilik foto dan owner timnya yang bisa melihat.
const BUCKET = 'absen';

export async function uploadSelfie(userId: string, date: string, uri: string): Promise<string | null> {
  try {
    const blob = await (await fetch(uri)).arrayBuffer();
    const path = `${userId}/${date}-${Date.now()}.jpg`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: true });
    // Kalau SQL 011 belum dijalankan, absen tetap jalan tanpa foto
    return error ? null : path;
  } catch {
    return null;
  }
}

const cache = new Map<string, string>();

export async function selfieUrl(path: string): Promise<string | null> {
  const hit = cache.get(path);
  if (hit) return hit;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60);
  if (error || !data) return null;
  cache.set(path, data.signedUrl);
  return data.signedUrl;
}
