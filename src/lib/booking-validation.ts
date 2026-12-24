/** WIB calendar values are strings, not the device's local timezone. */
export const wibToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
export const validTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
export const isUuid = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function phoneDigits(phone: string) {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('0') ? '62' + digits.slice(1) : digits;
}
export function scheduleError(day: string, last: string, start: string, end: string) {
  if (!validDate(day) || !validDate(last) || !validTime(start) || !validTime(end)) return 'Lengkapi tanggal dan jam acara.';
  const duration = (Date.parse(last)-Date.parse(day))/86400000;
  if (day < wibToday() || duration < 0 || duration > 13 || (day === last && end <= start)) return 'Jadwal harus berurutan, maksimal 14 hari dan bukan tanggal lampau.';
  return '';
}
export function contactError(name: string, phone: string, email: string, location: string) {
  if (name.trim().length < 2) return 'Isi nama lengkap.';
  if (!/^[1-9]\d{8,14}$/.test(phoneDigits(phone))) return 'Nomor WhatsApp tidak valid.';
  if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Alamat email tidak valid.';
  if (location.trim().length < 2) return 'Isi lokasi acara.';
  return '';
}
export const dpAmount = (price: number, percent: number) => Math.ceil(price * percent / 100);
// Idempotency keys also protect receipt recovery. Never use Math.random.
export function newSubmissionId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  if (typeof globalThis.crypto?.getRandomValues !== 'function') throw new Error('Buka formulir dari browser HTTPS terbaru.');
  const b=globalThis.crypto.getRandomValues(new Uint8Array(16));
  b[6]=(b[6]&15)|64; b[8]=(b[8]&63)|128;
  const h=Array.from(b,n=>n.toString(16).padStart(2,'0')).join('');
  return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join('-');
}
