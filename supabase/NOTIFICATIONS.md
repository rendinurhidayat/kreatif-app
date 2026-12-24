# STUDIO 8 Web Push configuration

Production was configured on 2026-12-24. For an independent environment, keep all keys separate; do not commit secrets.

1. Generate a VAPID pair locally with `npx web-push generate-vapid-keys`. Keep the private key out of source code and frontend builds.
2. Vercel: set only the public key as `EXPO_PUBLIC_VAPID_KEY` for the target environment and rebuild. Supabase Edge Function Secrets: set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and a strong random `CRON_SECRET`.
3. Create the same Cron secret in Supabase Vault under `studio8_notification_cron_secret`. Deploy the repository's `supabase/functions/notifikasi/index.ts`. Disable legacy JWT verification only for this function after verifying that its custom secret guard is present and rejects unauthenticated calls.
4. Ensure `push_subscriptions` has RLS and `due_reminders()` is service-role-only. Install `pg_cron` and `http` in the standard `pg_catalog` and `extensions` schemas. Keep `extensions` outside Data API exposed schemas. Do not route the sensitive header via pg_net's request queue, which can expose queued headers to database roles.
5. A daily scheduler can use the SQL below (replace the project URL). Verify the Cron timezone is GMT/UTC before scheduling. Never print the decrypted Vault secret; test with a single authorized device or no subscribers first.

```sql
select cron.schedule(
 'pengingat-pagi', '0 2 * * *',
 $job$
 do $body$
 declare response_status int;
 begin
   perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS','20000');
   select status into response_status
   from extensions.http((
     'POST',
     'https://<project-ref>.supabase.co/functions/v1/notifikasi',
     array[extensions.http_header('x-cron-secret',(
       select decrypted_secret from vault.decrypted_secrets
       where name='studio8_notification_cron_secret'
     ))],
     'application/json', '{}'
   )::extensions.http_request);
   if response_status is distinct from 200 then
     raise exception 'STUDIO 8 notifikasi HTTP %', response_status;
   end if;
 end $body$;
 $job$
);
```

6. Inspect Cron runs and Edge Function logs without copying secrets or customer data. Open the app from the installed Home Screen web app on iOS 16.4+ or compatible Android/desktop browser. Allow notifications in site settings before enabling the switch.

Actual device delivery depends on browser support, permission, the registered subscription and the presence of due reminders.
