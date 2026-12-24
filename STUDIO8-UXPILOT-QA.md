# STUDIO 8 — UX Pilot refinement

Reference: 16 existing STUDIO 8 UX Pilot mockups inspected (desktop + mobile).

## Implementation
- Dark-first appearance, persisted Dark/Light/System preference.
- Signature orange actions, charcoal cards, mint financial values.
- Responsive dashboard with primary mobile action and nearest agenda.
- Google-first desktop login; mobile email/Google login with password visibility.
- Authenticated desktop sidebar persists on tab and subpage routes; excluded
  from login, password reset, and public client portal. Finance/invoice deep
  links wait for role resolution, PKL route guard preserved.
- Shared touch target, form, chip, card, and tab styles apply across modules.
- Optimistic project status change rolls back on database error.
- Empty financial chart is explicit, not misleading duplicate tick labels.
- Existing business logic, database migrations, authentication configuration,
  app identity, OAuth callback settings and actual account data unchanged.

## Test evidence (local and fixture only)
- Expo lint: pass.
- TypeScript: pass.
- Expo web export: pass using dummy local URL/public test key.
- Node tests: 6 pass (5 unit cases plus invoice atomicity suite: five scenarios).
- Chromium at 390 x 844 and 1440 x 900: 50 passed checks (login controls + 24
  routes each), including finance/invoice deep links, project detail, theme
  persistence, malformed, missing and valid portal routes.
- Extra public portal without session and PKL finance route guard/attendance
  render checks: 2 passed.
- Visual inspection: desktop/mobile login, dashboard and account.
- Fixtures intercept the local test endpoint; no production mutations.

## Reproduce
1. Install the project dependencies with npm ci.
2. Run npm run lint and npm run typecheck.
3. Run node --test tests/studio8.test.mjs.
4. Install @electric-sql/pglite into a separate test dependency directory
   and set PGLITE_MODULE to its dist/index.js to run tests/invoice-atomic.test.mjs.
5. Export local web using EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321,
   EXPO_PUBLIC_SUPABASE_KEY=local-test-public-key,
   EXPO_PUBLIC_WEB_URL=http://127.0.0.1:4173.
6. Serve the web output on 127.0.0.1:4173 with HTTP SPA fallback to index.html.
7. With Python Playwright and Chromium installed, run python tests/web-smoke.py.
   Optionally set CHROMIUM_PATH to a compatible browser executable.

## Deployment gate
Not cleared for production: validate Google OAuth using a registered staging
origin, data create/update/delete operations in a staging database, CSV/PDF/
Excel download contents, push notifications, native device permissions and
camera/geofenced attendance, real portal token lifecycle, concurrent users and
role/RLS behaviour against a real staging instance. Do not deploy the dummy
test build. Release only after staging validation passes; do not use customer records as test fixtures.
