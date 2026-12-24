# STUDIO 8 — security and feature QA (2026-12-24)

Base: `5f3dd7f` (hosted migration sync). This revision is a QA candidate; do not merge to production until the gates below are cleared.

## Changes
- Attendance: WIB date/window; explicit GPS permission, bounded lookup and fresh recheck at submission (web uses maximumAge: 0 to avoid Expo cached positions); reject inaccurate/out-of-radius location. Failed image upload blocks check-in without a fallback that omits evidence. Signed image URLs are short-lived and not cached across sessions.
- Pending SQL 018 validates the uploaded same-user, same-day photo path and server-computed distance; locks evidence on subsequent updates. Existing rows are not rewritten. Client-supplied GPS/photo is not cryptographic attestation or face recognition.
- Assistant: validated screenshot payload for both existing provider integrations, bounded request/history, recover attachment on failure; drafts only, validated allowed fields and dates, open the normal job form without automatic inserts or contact information in URLs. Draft-only screenshot/WA flow does not load studio finance data.
- Push: require backend registration for the current account, unsubscribe on logout, validate VAPID configuration and restrict notification click URLs to this origin. Server sender checks recognized push hosts and uses generic lock-screen messages.
- Existing visual identity, navigation, production data and OAuth settings retained.

## Local checks
- Expo typecheck, lint and fixture-config web export passed.
- 10 unit cases (existing plus attendance and AI draft) passed; service-worker navigation test passed.
- 2 SQL suites passed in isolated PGlite: invoice atomicity and attendance evidence regression.
- Edge source checked with Deno in isolated workspace.
- 55/55 web fixture checks passed again on the final revision on 390×844 and 1440×900, including mobile/desktop routes, AI draft review without insert, public portal and PKL finance redirect. Five further fixture checks passed after the final GPS cache correction: outside/inside radius, synthetic camera file, failed storage blocks insert, successful insert includes expected proof. `tests/attendance-web.py` covers these. Final typecheck/lint/export passed after the GPS change. All 60 browser checks used a dummy API and synthetic file/location; no production data was written and no physical camera/GPS or remote provider was exercised.

## Original QA deployment gates (historical checklist)
1. Do not reapply already-hosted migrations 012–017; migration 018 is still pending.
2. Use staging with synthetic accounts for role matrix, positive/negative attendance camera + GPS, missing photo, checkout/logbook, and job CRUD. Test on physical Android/iOS and browser. Verify exact hosted Edge Function source before replacing it.
3. Configure the existing AI provider's staging secrets, test model response (text and screenshot) and malformed/bounded requests. Deploy compatible AI function before production frontend.
4. Push is not live: as of this audit there was no deployed `notifikasi` Edge Function and production reported VAPID missing. Generate and store a VAPID key pair and CRON secret securely in staging; use only the public key in Vercel `EXPO_PUBLIC_VAPID_KEY`. Test one subscribed test device, expiry/unsubscribe, and account switching; configure the authorized daily job at 09.00 WIB only after verifying `due_reminders` and email/contact configuration. Never expose private keys, cron secrets, service-role keys, or production customer records in GitHub.
5. Verify Vercel preview and OAuth; deploy compatible frontend first, then apply 018 only after staging succeeds. Keep rollback deployment available. Do not use production customer records as fixtures.

## Production release verification — 2026-12-24

- Frontend commit `369ac83` deployed READY to the production domain after a READY preview, a clean build, typecheck, lint, unit/isolated SQL tests and a repeat of 60/60 fixture browser checks.
- The hosted Asisten source was backed up privately, updated to the QA revision and compared exactly after normalizing line endings. Live Gemini synthetic text returned a job draft; the preview opened the prefilled review form without saving. Physical image upload to the real provider remains to be tested.
- `notifikasi` deployed from QA, custom `CRON_SECRET` auth verified: GET 405, POST missing/invalid secret 401, authorized call 200 with no subscribed devices. Production `EXPO_PUBLIC_VAPID_KEY` and Vault/Edge secrets are configured. `pengingat-pagi` is active at 02:00 UTC (09:00 WIB). Production shows browser notification permission denied, not missing VAPID configuration. Actual device delivery, unsubscribe/account switching on a real device and first scheduled run remain to be verified.
- 018 applied after a hosted rollback-only dry run, compatible production frontend, and isolated SQL tests; existing attendance record count remained unchanged. A separate real Supabase staging project and physical Android/iOS GPS/camera checks were not available. Do not treat fixture tests as device/remote end-to-end verification.
