# STUDIO 8 Academy (staging pilot)

Independent Expo Router web entry point, using source and dependency lock shared with the existing root app. Root production app routing remains unchanged. The build script creates a disposable Academy-specific workspace from the shared source; do not edit generated files.

Run from repo root after npm ci:
```sh
EXPO_PUBLIC_ACADEMY_STAGING_URL=https://fneckwebimonaxwxzbfl.supabase.co EXPO_PUBLIC_ACADEMY_STAGING_KEY=<publishable-key> node scripts/build-academy.mjs
```
For local fixtures only use http://127.0.0.1:54321 and --local-test. --check typechecks generated Academy project. Production Supabase URL is explicitly rejected. Do not use service role keys. Proposed Vercel separate staging project: root apps/academy, include files outside root, app-specific vercel.json; SPA rewrite /index.html. Do not connect the main production project or promote any deployment. OAuth allowlist needs the new staging origin and /sandi.
Migration 024 adds discovery RPC for existing authorized owner/PKL team contexts only (no new roles). New independent Academy memberships, delegated mentors, general students, per-app data controls, push and separate production configuration are subsequent gated work. Existing role-matrix hardening on staging must be compared with production; do not apply production migrations until explicit owner approval.

2027-01-02 staging: migration 025 canonicalizes evidence UUID path components; alternate paths and null are denied. Install and audit the shared lockfile before deployment. The Academy staging origin and its /sandi route must be explicitly added to the STAGING Supabase Auth redirect allowlist for each new deployment hostname. Preserve the existing work-app Site URL and callbacks, do not use wildcard callbacks, and do not change production auth configuration. Google OAuth was verified with an account without Academy membership; the app correctly denied access. Full role UI, real backup restore and storage backup remain release gates.

## Academy learner design
The standalone Academy app opts into its own light-first violet/peach theme and independent appearance preference. PKL learners receive the new Beranda, Kelas, Progres, Karya and Tutor navigation. The existing live module, quiz, evidence, tutor, mentor and attendance workflows are reused; locked modules remain locked and only approved competencies count toward progress. Mentor access uses the existing owner role, not a new privilege. The root Work app does not opt into the new student presentation or Academy theme.

Run the learner regression with `node --experimental-strip-types --test tests/academy-learning-summary.test.mjs` and the standalone browser fixture with `tests/academy-app-web.py` after the local test build. Do not promote to production until existing release gates are satisfied. No database migration is required for this visual update.
