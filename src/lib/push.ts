import { Platform } from 'react-native';

import { supabase } from './supabase';

// Notifikasi push untuk versi web (termasuk iPhone yang memasang STUDIO 8 di layar utama).
const VAPID = process.env.EXPO_PUBLIC_VAPID_KEY ?? '';

export type PushState = 'aktif' | 'mati' | 'ditolak' | 'pasang-dulu' | 'tidak-didukung' | 'belum-diatur';

const hasApi = () =>
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

// Di iPhone, push hanya bisa setelah app dipasang lewat "Add to Home Screen"
const isIos = () => typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent);
const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as { standalone?: boolean }).standalone === true);

function keyBytes(base64: string) {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(padded), (ch) => ch.charCodeAt(0));
}

async function registration() {
  return (await navigator.serviceWorker.getRegistration('/')) ?? navigator.serviceWorker.register('/sw.js');
}

async function currentSubscription(endpoint: string) {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error('Masuk kembali untuk mengatur notifikasi.');
  const { data, error } = await supabase.from('push_subscriptions')
    .select('endpoint').eq('user_id', user.id).eq('endpoint', endpoint).maybeSingle();
  if (error) throw error;
  return { user, registered: !!data };
}

export async function pushState(): Promise<PushState> {
  if (Platform.OS !== 'web') return 'tidak-didukung';
  if (!VAPID) return 'belum-diatur';
  if (isIos() && !isStandalone()) return 'pasang-dulu';
  if (!hasApi()) return 'tidak-didukung';
  if (Notification.permission === 'denied') return 'ditolak';
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = await reg?.pushManager.getSubscription();
  return sub && (await currentSubscription(sub.endpoint)).registered ? 'aktif' : 'mati';
}

export async function enablePush() {
  if (!VAPID || !hasApi()) throw new Error('Push belum dikonfigurasi atau tidak didukung.');
  const key = keyBytes(VAPID);
  if (key.length !== 65 || key[0] !== 4) throw new Error('Konfigurasi VAPID tidak valid.');
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Izin notifikasi tidak diberikan.');
  await registration();
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  // A browser subscription is not proof that it is registered to the current account.
  if (sub && !(await currentSubscription(sub.endpoint)).registered) {
    if (!(await sub.unsubscribe())) throw new Error('Langganan lama belum bisa dilepas.');
    sub = null;
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const json = sub.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    await sub.unsubscribe();
    throw new Error('Browser tidak memberikan kunci push.');
  }
  const { user } = await currentSubscription(sub.endpoint);
  const { error } = await supabase.from('push_subscriptions')
    .upsert({ user_id: user.id, endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth });
  if (error) {
    await sub.unsubscribe();
    throw error;
  }
}

export async function disablePush() {
  if (!hasApi()) return;
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  if (!(await sub.unsubscribe())) throw new Error('Langganan push belum bisa dinonaktifkan.');
  const { error } = await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
  if (error) throw error;
}


export const pushHint: Record<PushState, string> = {
  aktif: 'Pengingat jam 09.00: shooting dan deadline besok, tugas, invoice, dan hutang yang jatuh tempo.',
  mati: 'Nyalakan untuk menerima pengingat jam 09.00 di HP ini.',
  ditolak: 'Izin notifikasi ditolak. Buka pengaturan browser atau HP untuk mengizinkan STUDIO 8.',
  'pasang-dulu': 'Di iPhone, pasang STUDIO 8 dulu: Safari > Bagikan > Add to Home Screen, lalu buka dari layar utama.',
  'tidak-didukung': 'Browser ini belum mendukung notifikasi push.',
  'belum-diatur': 'Notifikasi belum diatur. Hubungi admin studio untuk mengaktifkan notifikasi.',
};
