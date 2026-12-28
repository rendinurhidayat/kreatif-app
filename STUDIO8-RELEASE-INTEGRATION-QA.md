# STUDIO 8 Release Integration QA · 28 Dec 2026

**Status:** isolated QA candidate; not a production release. Based on 830933ec (Kanae candidate), descendant of production 6dabc675. Booking, project/finance/attendance writes, existing Asisten and notifikasi remain unchanged. No hosted database data/migration or production alias changed.

## 1. Release guard and feature isolation

- `vercel.json` builds only through `node scripts/build-web.cjs --vercel-build`. Unknown Vercel environment, an implicit/invalid production mode, staging in a production environment, production in a preview environment, mismatched database URL, absent publishable key or contradictory feature flags fail before Expo.
- `EXPO_PUBLIC_ACADEMY_MODE=demo` is an offline QA hub. Open only `/academy-preview` for the LMS demo; production/live routes do not expose switching demo roles. Both database URLs/keys and provider client ID are blanked for demo bundles; dotenv reload is disabled in this build wrapper. It cannot connect to either database.
- Staging must use the verified **studio8-academy-staging** project (or explicit local loopback fixtures when not on Vercel/EAS). Production must use the verified **manajemen-app** project. Unused project credentials are stripped before the web bundler. EAS production and preview have an additional app.config.js guard. Do not share project credentials between environments or enable the feature by merely promoting a preview.
- All five switches default **false** in staging and production: `EXPO_PUBLIC_ACADEMY_ENABLED`, `EXPO_PUBLIC_KANAE_ENABLED`, `EXPO_PUBLIC_CLASSROOM_ENABLED`, `EXPO_PUBLIC_ACADEMY_TUTOR_ENABLED`, `EXPO_PUBLIC_KANAE_AI_ENABLED`. Child provider switches imply their parent feature and Classroom requires a client ID. Direct Academy/Kanae URLs redirect when their flag is off; app's original auth and stack continue working. Production mode and feature flags need deliberate branch/environment-specific configuration at release time.
- Server AI Tutor also requires `ACADEMY_TUTOR_ENABLED=true` on the deployed **new** Edge Function; Kanae summary already requires `KANAE_AI_ENABLED=true`. Leave off until explicit authorized real provider test and data, cost, retention policy are approved. UI flags are not a substitute for server permissions.

## 2. Single user workflow

- Default PKL tab is **Absen**: GPS/selfie, operational Tugas, Logbook, Riwayat unchanged. New Belajar tab is shown only if Academy is enabled. Owner obtains Academy from Tim; one canonical route /academy-live, old /academy-mentor redirects and uses server role. Live Academy reuses main desktop workspace and shared UI, no nested sidebar. Demo UI archived through Git history: unused src/components/academy.tsx removed; one workspace is shared by offline and authorized live.
- Kanae is gated separately; only actual team owners see entry in Account/Desktop; backend owner check remains. No automatic action, payments, outreach or connector scheduling.
- Classroom links and Tutor remain separate, off by default; tutor reference search remains useful offline.
- File picker uses local asset size (fallback if provider omits size), web blob URLs, and ignores late selection for a different tab/learner. Existing server checks three proof categories, private paths, size/sha/signature. Actual original file formats beyond JPG/PNG/PDF, approved source links, full malware scanning, partial upload cleanup/cost limits and retention are still rollout tasks, not implied by this patch.

## 3. Assessment version fix, 024 (proposal only)

- DKV required positions 1–18 are tracked with invariant 50/30/10/10, even when new draf or enrichment modules are appended; missing core keeps final incomplete. Demo cohort stores plan at enrollment. 18 sample approved scores produced 88 before and after draft/public enrichment (old code regressed to 82.22).
- `024_academy_grade_plan_qa.sql` independently requires 021 and 022, not 023. Add grade_plan JSONB to enrollments, freeze policy/required module IDs/version, reuse cohort's plan for new participants, prevent editing planned modules, compute numeric final on server inside private schema and expose only via existing authorized snapshot; no direct table grants. New submissions and reviews require a frozen plan. Existing enrollments with no attempts can be locked by actual owner explicitly; no automatic backfill/regrade of historical attempts. Historic cohorts with attempts and no plan require an agreed reviewed migration, not a silent fallback. DKV optional additions do not alter prior results; any new required syllabus needs a separately versioned program/cohort. Internal numeric result is not a school report.
- Fresh catalog only: Week 10 holiday buffer explicitly moves revision to agreed workdays; Week 17 adds short studio-service analysis to the case study using training figures. Existing seeded catalogs are not overwritten. School acceptance and mentor/teacher roles still required. Current official CP: [2025 DKV](https://kurikulum.kemendikdasmen.go.id/file/1753929861_manage_file.pdf#page=1106), [2025 PKL](https://kurikulum.kemendikdasmen.go.id/file/1753929861_manage_file.pdf#page=1189).

## 4. Hosted reconciliation and rollout

At audit time production (manajemen-app) contains 012–017 in migration history and actual 018–020 objects (attendance trigger, booking reschedule columns/RPC/bucket); no Academy/Kanae. Do not replay these. Staging studio8-academy-staging lists consolidated 001–011, 012–018, 019–022, with academy-submit and academy-tutor deployed. No 023, 024 or kanae-summary verified there. This branch does not apply any hosted migrations, modify secrets, or promote a deployment.

**Academy first:** confirm staging project/schema and current test enrollments/attempts, backup/export needed state, apply only separate reviewed 024 (021/022 already installed) and tutor Edge switch, validate owner/student/cross-team and actual Storage with authorized dummy accounts. Keep production feature switches false until complete. If staging already contains historical work, preserve it; agree cohort plan before grading. Test real Android GPS/camera/notifications, Google OAuth, mobile/browser keyboard, school calendar and evidence/report export. Staging provider and Classroom can remain off while the core LMS is tested.

**Kanae second:** apply only 023 to authorized staging after isolation check, validate actual owner/metrics, private schema not exposed, no project/finance writes, approval history. No 6 planned agents or automatic actions enabled. Provider summary default off with independent consent/budget. Existing Asisten keeps its workflow; minimizing its broad data context must be separately reviewed to avoid regressing production.

**Release only after explicit sign-off:** recheck production SHA and branch head, backups, migration ledger & missing objects, staging results, new Edge source, all features off for first production build; re-enable one approved feature at a time. No promote demo; if release fails roll back deployment alias, don't drop additive data.

## 5. Verification commands

```sh
npm ci
npm run typecheck
npm run lint
PGLITE_MODULE=/path/to/pglite/dist/index.js node --experimental-strip-types --test tests/*.test.mjs
# locally only, flags are explicit, services use loopback:
EXPO_PUBLIC_ACADEMY_MODE=staging EXPO_PUBLIC_ACADEMY_STAGING_URL=http://127.0.0.1:54321 EXPO_PUBLIC_ACADEMY_STAGING_KEY=local-test-public-key EXPO_PUBLIC_ACADEMY_ENABLED=true EXPO_PUBLIC_KANAE_ENABLED=true EXPO_PUBLIC_CLASSROOM_ENABLED=true EXPO_PUBLIC_CLASSROOM_CLIENT_ID=fixture-client-id EXPO_PUBLIC_ACADEMY_TUTOR_ENABLED=true EXPO_PUBLIC_KANAE_AI_ENABLED=true npm run build:web
# serve dist using SPA fallback on 4173/4191, run local Academy backend fixture and browser tests.
# Off-mode acceptance: omit all feature flags with staging mode and loopback fixture;
# run tests/release-flags-web.py. Demo acceptance: mode demo and tests/academy-lms-web.py.
```

Test reports below are local synthetic tests, not claims of hosted/provider/phone readiness.

### Local verification, integration candidate
- Typecheck and lint passed. 54/54 Node/SQL tests passed, including the new release config, exact score regression, cohort inheritance, immutable plans and server-side summary in 024.
- Verified four modes/flag combinations: production with missing/invalid mode is rejected before build; unknown Vercel environment rejected; local staging build with explicit all-feature test flags; staging with all features off; offline demo Vercel-mode export. Inspected demo output: production hostname and synthetic key absent.
- Browser fixtures passed 55 existing smoke checks (390/1440), five Booking V2 groups, five attendance proof checks on unmodified production business logic with corrected navigation, two Kanae owner views and PKL deny, Academy live synthetic SQL+three-file upload/review/reload with server score, offline Academy on mobile/desktop, and feature-off direct routes on owner and PKL with zero Academy/Kanae RPC. Live Academy test repeated after the final grade-plan guard.
- Provider replies/Classroom consent and Auth/Storage transport remain mocked; no claims of hosted migration acceptance or physical phone testing.
