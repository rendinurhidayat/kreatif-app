// Notifikasi push STUDIO 8. Dijalankan setiap pagi oleh Cron di Supabase.
// Secrets yang dibutuhkan: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, CRON_SECRET.
// SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY sudah otomatis tersedia di Edge Functions.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

type Reminder = { user_id: string; title: string; body: string; url: string };
type Subscription = { endpoint: string; user_id: string; p256dh: string; auth: string };

Deno.serve(async (req) => {
  // Hanya Cron yang tahu kata rahasia ini
  const secret = Deno.env.get('CRON_SECRET');
  if (!secret || req.headers.get('x-cron-secret') !== secret) {
    return new Response('Tidak diizinkan', { status: 401 });
  }
  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY');
  if (!publicKey || !privateKey)
    return new Response('VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY belum diisi', { status: 500 });
  webpush.setVapidDetails('mailto:admin@jobsly.app', publicKey, privateKey);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const [{ data: reminders, error }, { data: subs, error: subError }] = await Promise.all([
    db.rpc('due_reminders'),
    db.from('push_subscriptions').select('*'),
  ]);
  if (error || subError) return new Response((error ?? subError)!.message, { status: 500 });

  // Gabungkan per orang supaya HP tidak penuh notifikasi
  const byUser = new Map<string, Reminder[]>();
  for (const r of (reminders ?? []) as Reminder[]) byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), r]);

  let sent = 0;
  const dead: string[] = [];
  for (const sub of (subs ?? []) as Subscription[]) {
    const list = byUser.get(sub.user_id);
    if (!list?.length) continue;
    const payload =
      list.length === 1
        ? { title: list[0].title, body: list[0].body, url: list[0].url }
        : {
            title: `${list.length} pengingat hari ini`,
            body: list.map((r) => `${r.title}: ${r.body}`).join('\n'),
            url: '/',
          };
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify(payload),
        { TTL: 60 * 60 * 12 },
      );
      sent++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      // HP sudah mencabut izin atau langganan kedaluwarsa
      if (status === 404 || status === 410) dead.push(sub.endpoint);
      else console.error('push gagal', status, (e as Error).message);
    }
  }
  if (dead.length) await db.from('push_subscriptions').delete().in('endpoint', dead);

  return Response.json({ sent, removed: dead.length });
});
