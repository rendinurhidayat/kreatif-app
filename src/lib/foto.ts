import * as ImagePicker from 'expo-image-picker';

import { supabase } from './supabase';

// Pilih foto dari galeri, potong persegi, unggah ke Storage, lalu simpan alamatnya di profil
export async function changeAvatar(userId: string): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });
  if (res.canceled) return null;
  const asset = res.assets[0];
  const type = asset.mimeType ?? 'image/jpeg';
  const ext = type.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg';
  const body = await (await fetch(asset.uri)).arrayBuffer();
  const path = `${userId}/${Date.now()}.${ext}`;
  const bucket = supabase.storage.from('avatars');
  const { data: profile, error: readError } = await supabase.from('profiles')
    .select('avatar_url').eq('id', userId).single();
  if (readError) throw readError;
  const previous = profile.avatar_url;
  const { error } = await bucket.upload(path, body, { contentType: type, upsert: false });
  if (error) throw error;
  const url = bucket.getPublicUrl(path).data.publicUrl;

  async function removePhoto(key: string) {
    try {
      const result = await bucket.remove([key]);
      if (result.error) throw result.error;
    } catch (err) {
      console.warn('Gagal membersihkan foto profil', err);
    }
  }

  // Jangan timpa perubahan dari perangkat lain.
  const update = supabase.from('profiles').update({ avatar_url: url }).eq('id', userId);
  const guarded = previous == null ? update.is('avatar_url', null) : update.eq('avatar_url', previous);
  const saved = await guarded.select('id').maybeSingle();
  if (saved.error || !saved.data) {
    // Jika koneksi terputus, perubahan mungkin sudah tersimpan.
    if (saved.status > 0 && saved.status < 500) await removePhoto(path);
    throw saved.error ?? new Error('Profil berubah. Muat ulang lalu coba lagi.');
  }

  const auth = await supabase.auth.updateUser({ data: { avatar_url: url } });
  if (auth.error) {
    const restored = await supabase.from('profiles').update({ avatar_url: previous })
      .eq('id', userId).eq('avatar_url', url).select('id').maybeSingle();
    if (restored.data && auth.error.status && auth.error.status < 500) await removePhoto(path);
    throw auth.error;
  }

  // Hapus hanya file buatan aplikasi di folder pengguna ini.
  const prefix = bucket.getPublicUrl(userId + '/').data.publicUrl;
  if (typeof previous === 'string' && previous.startsWith(prefix)) {
    const name = previous.slice(prefix.length);
    if (/^\d+\.[a-z0-9]+$/i.test(name)) await removePhoto(userId + '/' + name);
  }
  return url;
}
