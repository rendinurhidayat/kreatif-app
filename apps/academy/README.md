# STUDIO 8 Academy (staging pilot)

Independent Expo Router web entry point, using source and dependency lock shared with the existing root app. Root production app routing remains unchanged. The build script creates a disposable Academy-specific workspace from the shared source; do not edit generated files.

Run from repo root after npm ci:
```sh
EXPO_PUBLIC_ACADEMY_STAGING_URL=https://fneckwebimonaxwxzbfl.supabase.co EXPO_PUBLIC_ACADEMY_STAGING_KEY=<publishable-key> node scripts/build-academy.mjs
```
For local fixtures only use http://127.0.0.1:54321 and --local-test. --check typechecks generated Academy project. Production Supabase URL is explicitly rejected. Do not use service role keys. Proposed Vercel separate staging project: root apps/academy, include files outside root, app-specific vercel.json; SPA rewrite /index.html. Do not connect the main production project or promote any deployment. OAuth allowlist needs the new staging origin and /sandi.
Migration 024 adds discovery RPC for existing authorized owner/PKL team contexts only (no new roles). New independent Academy memberships, delegated mentors, general students, per-app data controls, push and separate production configuration are subsequent gated work. Existing role-matrix hardening on staging must be compared with production; do not apply production migrations until explicit owner approval.
