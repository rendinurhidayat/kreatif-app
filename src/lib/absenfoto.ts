import { supabase } from './supabase';

// Bucket privat; kegagalan upload harus terlihat dan tidak boleh menghasilkan absen tanpa bukti.
const BUCKET = 'absen';

export async function uploadSelfie(userId: string, date: string, uri: string): Promise<string | null> {
  try {
    const res = await fetch(uri);
    const blob = await res.arrayBuffer();
    if (!blob.byteLength || blob.byteLength > 10 * 1024 * 1024) return null;
    const header = new Uint8Array(blob.slice(0, 12));
    const png = header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47;
    const jpeg = header[0] === 0xff && header[1] === 0xd8;
    const webp = String.fromCharCode(...header.slice(0, 4)) === 'RIFF' && String.fromCharCode(...header.slice(8, 12)) === 'WEBP';
    if (!jpeg && !png && !webp) return null;
    const ext = png ? 'png' : webp ? 'webp' : 'jpg';
    const contentType = jpeg ? 'image/jpeg' : 'image/' + ext;
    const path = `${userId}/${date}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType, upsert: false });
    return error ? null : path;
  } catch {
    return null;
  }
}

// Do not share signed links across sessions or keep expired URLs in a module cache.
export async function selfieUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 5 * 60);
  return error || !data ? null : data.signedUrl;
}
