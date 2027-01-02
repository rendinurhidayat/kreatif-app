# STUDIO 8 — Shared Design System

Both Work and Academy use `src/lib/design-tokens.ts` through the existing `src/lib/theme.ts` API. The Academy build copies shared source; edit the root files rather than generated copies.

| Layer | Shared | Product-specific |
|---|---|---|
| Identity | Plus Jakarta Sans, spacing and radius | Work: dark-first orange/green; Academy: light-first violet/peach |
| Controls | 44 minimum touch target, 48 baseline button/input height, contrast-aware action ink | Each product retains its own palette |
| Layout | 1000 desktop breakpoint | Work sidebar vs Academy learning navigation |
| Preferences | Existing appearance provider | Separate persisted settings and existing defaults |

Phase 1 audit: remove the shared button's background-color equality check, fixed orange FAB and fixed white avatar initials; keep all existing component props, routes and callbacks. Secondary buttons receive a themed border and labels can wrap. Academy round controls and learner layout use shared dimensions while retaining the current learner-dashboard visual language.

Regression commands:
- `node --experimental-strip-types --test tests/design-tokens.test.mjs`
- `npm run typecheck` and `npm run lint`
- Academy build/config check and both web exports using **local fixture only**.

Next phases: authentication layout, navigation, then dashboard and feature screens. Keep changes in staging until user approves production. No database/Auth migrations required for phase 1.

## Phase 2 — Authentication UI

Both login routes and the shared password recovery route use `src/components/auth-ui.tsx`. The product theme, original desktop brand motifs, labeled inputs, Google control, password visibility/strength, notifications and responsive shell are shared; registration remains Work-only. Existing OAuth/email/reset callbacks and Academy access checks are unchanged. The shell reads and writes each product's existing independent appearance preference.

Offline regression: build both exports against the loopback fixture, then run `CHROMIUM_PATH=/path/to/chromium python tests/auth-ui-web.py` (320, 390, 1000, 1440 px; theme, password, recovery request, responsive and disabled save without recovery session). Real Google and email delivery are not covered by the fixture.

## Phase 3 — Navigation

`src/components/navigation-ui.tsx` shares the responsive sidebar frame, branding, active indicators, icon actions and theme control. Work uses role-aware groups from `src/lib/work-navigation.ts`; Academy retains its learner and mentor navigation. Desktop sidebars collapse to an icon rail; smaller screens retain product-specific tab navigation. Existing route destinations, auth, role guards and data access are unchanged.

Regression: `tests/work-navigation.test.mjs`, `tests/work-nav-web.py`, `tests/web-smoke.py` and `tests/academy-app-web.py` using loopback fixtures only.

## Phase 4 — Dashboard

Work and Academy share themed dashboard panels, metric cards, section headings and accessible progress bars in `src/components/dashboard-ui.tsx`. Work moves shortcuts and real operational counts above agenda/finance; wide layouts pair revenue and latest transactions. Academy learner overview shows approved-module progress, available/locked classes and current next-module status. Mentor overview adds counts for the selected program (participants, published modules, pending latest submissions), while retaining the selected learner's progress, full curriculum and existing portal. No API, permission, schema, or auth changes. Dashboard regression assertions extend the existing offline role/navigation tests.
