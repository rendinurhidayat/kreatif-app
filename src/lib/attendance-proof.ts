// Pure validation shared by the attendance UI and its regression tests.
// Device GPS is evidence, not a tamper-proof identity or location attestation.
export const STUDIO_LOCATION = {
  latitude: -7.376939,
  longitude: 108.457123,
  maxRadiusMeters: 150,
};
export type AbsenWindow = 'belum-buka' | 'buka' | 'tutup';

export function jakartaDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  return ['year', 'month', 'day'].map(type => parts.find(p => p.type === type)?.value).join('-');
}

export function absenWindow(now: Date): { state: AbsenWindow; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const value = (type: string) => Number(parts.find(p => p.type === type)?.value);
  const seconds = value('hour') * 3600 + value('minute') * 60 + value('second');
  const start = 9 * 3600, end = 10 * 3600 + 30 * 60;
  if (seconds < start) return { state: 'belum-buka', minutes: Math.ceil((start - seconds) / 60) };
  if (seconds > end || (seconds === end && now.getMilliseconds() > 0)) return { state: 'tutup', minutes: 0 };
  return { state: 'buka', minutes: Math.ceil((end - seconds) / 60) };
}

export type GpsPoint = { lat: number; lng: number; distance: number };
export function validateGps(latitude: number, longitude: number, accuracy: number | null): { point: GpsPoint | null; message: string } {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180 ||
      accuracy == null || !Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100) {
    return { point: null, message: 'Akurasi GPS belum cukup. Aktifkan lokasi presisi, lalu coba lagi.' };
  }
  const rad = Math.PI / 180;
  const dLat = (STUDIO_LOCATION.latitude - latitude) * rad;
  const dLng = (STUDIO_LOCATION.longitude - longitude) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(latitude * rad) * Math.cos(STUDIO_LOCATION.latitude * rad) * Math.sin(dLng / 2) ** 2;
  const distance = 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, a))));
  if (distance > STUDIO_LOCATION.maxRadiusMeters) return { point: null, message: `Di luar radius studio (${Math.round(distance)}m). Maks ${STUDIO_LOCATION.maxRadiusMeters}m.` };
  return { point: { lat: latitude, lng: longitude, distance: Math.round(distance) }, message: `Dalam radius studio (${Math.round(distance)}m)` };
}

export async function withDeadline<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([promise, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Waktu tunggu lokasi habis.')), ms); })]);
  } finally { if (timer !== undefined) clearTimeout(timer); }
}
