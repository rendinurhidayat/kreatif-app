import { Linking } from 'react-native';

import { formatDate, formatRange, rupiah } from './keuangan';
import { addDays, type Project } from './proyek';

// 0812-3456 7890 menjadi 6281234567890 (format WhatsApp)
export function waNumber(phone: string) {
  const d = phone.replace(/\D/g, '');
  if (d.startsWith('62')) return d;
  if (d.startsWith('0')) return `62${d.slice(1)}`;
  return `62${d}`;
}

export const openWhatsApp = (phone: string, text = '') =>
  Linking.openURL(`https://wa.me/${waNumber(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}`);

export const callPhone = (phone: string) => Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`);

export function mapsLink(location: string | null, mapsUrl?: string | null) {
  if (mapsUrl) return mapsUrl;
  if (!location) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
}

const hhmm = (t: string | null) => (t ? t.slice(0, 5) : '');
export const formatTime = (t: string | null) => hhmm(t).replace(':', '.');

// Tautan "tambah ke Google Calendar". Tanpa jam dibuat sebagai acara seharian.
// Shooting beberapa hari memakai rentang tanggal mulai sampai selesai.
export function calendarLink(p: Project, kind: 'shooting' | 'deadline') {
  const date = kind === 'shooting' ? p.shoot_date : p.deadline;
  if (!date) return null;
  const last = kind === 'shooting' && p.shoot_until && p.shoot_until > date ? p.shoot_until : date;
  const ymd = (iso: string) => iso.replace(/-/g, '');
  let dates: string;
  if (kind === 'shooting' && p.shoot_time) {
    const start = hhmm(p.shoot_time);
    const [h, m] = start.split(':').map(Number);
    let end = p.shoot_end
      ? hhmm(p.shoot_end)
      : `${String(Math.min(h + 2, 23)).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    // Satu hari dan jam selesai lebih awal dari jam mulai: anggap 2 jam
    if (last === date && end <= start)
      end = `${String(Math.min(h + 2, 23)).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    dates = `${ymd(date)}T${start.replace(':', '')}00/${ymd(last)}T${end.replace(':', '')}00`;
  } else {
    // Acara seharian: tanggal akhir di Google Calendar adalah hari setelahnya
    dates = `${ymd(date)}/${ymd(addDays(last, 1))}`;
  }
  const title = `${kind === 'shooting' ? 'Shooting' : 'Deadline'}: ${p.title}`;
  const details = [p.client && `Klien: ${p.client}`, p.client_phone && `No HP: ${p.client_phone}`, p.notes, p.links]
    .filter(Boolean)
    .join('\n');
  const q = new URLSearchParams({ action: 'TEMPLATE', text: title, dates, ctz: 'Asia/Jakarta', details });
  if (p.location) q.set('location', p.location);
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

// Pesan WhatsApp siap kirim ke klien. Bisa diedit lagi di WhatsApp sebelum dikirim.
export function shootReminderText(p: Project, sender: string) {
  const when = p.shoot_date ? formatRange(p.shoot_date, p.shoot_until) : 'jadwal yang disepakati';
  return [
    `Halo ${p.client ?? 'Kak'}, ini ${sender}.`,
    `Mengingatkan jadwal ${p.job_type ?? 'shooting'} "${p.title}" pada ${when}${p.shoot_time ? ` jam ${formatTime(p.shoot_time)} WIB` : ''}${p.location ? ` di ${p.location}` : ''}.`,
    'Kalau ada perubahan, kabari kami ya. Terima kasih!',
  ].join('\n');
}

export function invoiceReminderText(
  inv: { number: string; client: string; due_date: string | null },
  due: number,
  sender: string,
  paymentInfo?: string | null,
) {
  return [
    `Halo ${inv.client}, ini ${sender}.`,
    `Mengingatkan invoice ${inv.number} dengan sisa tagihan ${rupiah(due)}${inv.due_date ? `, jatuh tempo ${formatDate(inv.due_date)}` : ''}.`,
    paymentInfo ? `Pembayaran bisa ke:\n${paymentInfo}` : null,
    'Terima kasih!',
  ]
    .filter(Boolean)
    .join('\n');
}

// Tanpa nomor, WhatsApp meminta memilih kontak sendiri
export const openWhatsAppTo = (phone: string | null | undefined, text: string) =>
  phone ? openWhatsApp(phone, text) : Linking.openURL(`https://wa.me/?text=${encodeURIComponent(text)}`);
