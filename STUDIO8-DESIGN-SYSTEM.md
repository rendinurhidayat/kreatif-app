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
