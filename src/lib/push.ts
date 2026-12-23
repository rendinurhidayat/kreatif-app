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

export async function pushState(): Promise<PushState> {
  if (Platform.OS !== 'web') return 'tidak-didukung';
  if (!VAPID) return 'belum-diatur';
  if (isIos() && !isStandalone()) return 'pasang-dulu';
  if (!hasApi()) return 'tidak-didukung';
  if (Notification.permission === 'denied') return 'ditolak';
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = await reg?.pushManager.getSubscription();
  return sub ? 'aktif' : 'mati';
}

export async function enablePush() {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Izin notifikasi tidak diberikan.');
  const reg = await registration();
  await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID) }));
  const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  const { error } = await supabase
    .from('push_subscriptions')
    .upsert({ endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth });
  if (error) throw error;
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.getRegistration('/');
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe();
}

export const pushHint: Record<PushState, string> = {
  aktif: 'Pengingat jam 09.00: shooting dan deadline besok, tugas, invoice, dan hutang yang jatuh tempo.',
  mati: 'Nyalakan untuk menerima pengingat jam 09.00 di HP ini.',
  ditolak: 'Izin notifikasi ditolak. Buka pengaturan browser atau HP untuk mengizinkan STUDIO 8.',
  'pasang-dulu': 'Di iPhone, pasang STUDIO 8 dulu: Safari > Bagikan > Add to Home Screen, lalu buka dari layar utama.',
  'tidak-didukung': 'Browser ini belum mendukung notifikasi push.',
  'belum-diatur': 'Notifikasi belum diatur. Isi EXPO_PUBLIC_VAPID_KEY (lihat README).',
};
