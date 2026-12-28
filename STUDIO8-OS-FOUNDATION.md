# STUDIO 8 OS — Powered by Kanae | Foundation 0.1 (QA)

> **Release Integration QA update (28 Dec):** see [STUDIO8-RELEASE-INTEGRATION-QA.md](STUDIO8-RELEASE-INTEGRATION-QA.md) for the superseding build guard, feature flags, canonical Academy route and proposed 024 grade-plan migration. Earlier steps and results below remain historical context, not a release authorization.
**28 Desember 2026 · Status: kandidat QA, jangan merge/deploy production.**

## Audit baseline
The latest visible stable main was `044ce0bed7cfc71693f736d411fce3135b8e8819` (24 Dec). The newest Studio QA candidate found is `studio8-academy-live-qa-20261228` at `891a284d3f944f27e612c8eccddee80e4526934b` (28 Dec, 12:11 WIB). This integration is based on the latter, NOT a claim that Academy is already released. It includes the recent Booking V2 and Academy SQL 020–022. Do not replay hosted migrations. Existing preview-only Academy default is retained: explicit staging configuration is mandatory for interactive OS QA.
- Stack: Expo SDK 58 / RN 0.88 / React 19 / Expo Router / Supabase Auth, Postgres RLS and Edge Functions. No new runtime dependency, no source or config replacement of existing AI providers.
- Existing screens: login, dashboard, projects, tasks, crew, finance (business/personal), invoice, debts, client directory and portal, pricing, public booking & owner inbox, PKL GPS/selfie and Academy LMS. Existing `asisten` uses Gemini/Claude and draft review. Existing scheduled reminders stay unchanged.
- Audit findings: the current assistant queries multiple RLS-scoped datasets, including personal ledger, before provider call for general questions. Avoid broad data sharing in Kanae; separate aggregate-only optional provider. Existing role hook treats solo accounts as owner and picks first visible team; new UI requires an actual owned team, backend rechecks ownership regardless of client role. Multi-team selector is future work.
- Booking/Academy candidate migrations may not be installed in production. No hosted schema read, SQL execution, production credentials or live provider call was necessary for this source audit.

## Architecture (hybrid)
```
Expo / Command Center (owner, explicit actual team)
  -> authenticated narrow RPC (no service key)
  -> private Kanae coordinator (deterministic, scoped SQL snapshot)
       Project / Finance / Operations specialists: read counts
       -> immutable run records -> suggested reviews
       -> approvals: human decision only; manual existing module
  -> optional authenticated Edge /kanae-summary
       -> atomic quota + scoped snapshot -> allowlisted 5 integers
       -> OpenAI Responses API -> advisory text (not an action)
Existing Asisten AI and all business routes remain separate.
Future: adapters Gmail, Calendar, Drive / external worker, disabled until scoped authorization.
```

| Agent | Foundation | Future scope |
|---|---|---|
| Kanae | Orchestrates 3 deterministic monitors; optional LLM briefing | Tool orchestration, policy-aware job queue |
| Project | Active / late / due in 7 days, excludes completed | Draft scheduling / resource matching |
| Finance | Count of owner's overdue sent invoices linked to team projects | Cash flow, invoice drafts, reconciliations (explicit owner opt-in) |
| Operations | Overdue open tasks on active team projects | Workload and schedule |
| Client, Creative, Marketing, Asset, Analytics, Quality | Directory only, not active | CRM, brief, content, asset metadata, metrics, QC |

Dates use WIB. No model is needed for core monitoring. AI summary is optional, explicit click consent; five numeric counts only. It cannot submit approval or invoke business tools. Model responses are untrusted advisory text. No free-form prompts, names, customer notes, files, IDs, contact or financial amounts go to OpenAI. `store:false` requests no stored response; provider data retention policy still applies.

## Database, permissions and approval
`supabase/023_kanae_core.sql` is additive and transactional. Private schema **must not be exposed** in API settings. Authenticated gets no table privileges; RLS on all private tables. Public invoker RPCs call restricted private definer implementations; every request checks `auth.uid()` + actual ownership of requested team. Team/actor scope on history, approval and AI context. No use of mutable user metadata; no service-role key.
- `runs`: actor, team, timestamp, typed metric JSON; 20 scans/hour per team-owner, 10 last shown.
- `approvals`: composite run/team FK, actor, agent/action allowlist, decision + actor/timestamps, expiration (24h). One pending per action/team/actor until decided or expired; run writes are serialized by advisory lock. Display original metric snapshot. Pending -> approved/rejected only; expiry is read-time state. No procedure executes business mutations. No double decision or arbitrary action name. A separate reviewed execution architecture is required before adding any write tools.
- `ai_attempts`: timestamp, run, actor; 10 attempts per account per rolling 24h including failures, serialized. No stored model output. For real deployment add global per-studio budget, revoke/rotate provider keys, alerts and retention/purge policy; rate quota alone is not a billing limit.
- Owner (with team): access to monitoring, history, review, and opt-in summary. Crew/PKL/anonymous: no access to Kanae private data or RPC operations; existing roles and features untouched. No automatic email, calendar write, invoice settlement, deletion, or funds transfer.
- Approval states: pending -> approved/rejected; expired is terminal from API, decision rejects stale entries. Approved = owner acknowledged review; manual module button never writes automatically. Decisions cannot be changed through API. A new run may regenerate suggestions if underlying condition persists. Audit records contain only counts and decisions with timestamps; team/user removal cascading deletes is documented, so not compliance-grade immutable audit.

## Test / release gates
1. Confirm latest QA branch, inspect current staging migration history, backup staging, run 023 in disposable staging only after 020–022 if using full Academy candidate. Do not expose kanae_private. Validate grants/RLS with physical sessions; run database advisors.
2. Use explicit `EXPO_PUBLIC_ACADEMY_MODE=staging`, staging URL/key, never production data. Existing Academy default preview-only intentionally blocks live OS routes.
3. Optional AI: deploy only to authorized staging `kanae-summary` with JWT checks left on. Set server-only `KANAE_AI_ENABLED=true`, `KANAE_OPENAI_API_KEY`, and `KANAE_OPENAI_MODEL` to enabled account model; configure budget. No frontend key. Keep false/unset until approved. Confirm owner/role/invalid request, 429, provider failure, no leaked identifiers, timeout and response parsing. API usage billed separately from ChatGPT.
4. Run `npm ci`, `npm run typecheck`, `npm run lint`; `PGLITE_MODULE=/path/to/@electric-sql/pglite/dist/index.js node --experimental-strip-types --test tests/*.test.mjs`. PGlite is test-only pinned outside the repo.
5. Export local web fixture with `EXPO_PUBLIC_ACADEMY_MODE=staging EXPO_PUBLIC_ACADEMY_STAGING_URL=http://127.0.0.1:54321 EXPO_PUBLIC_ACADEMY_STAGING_KEY=local-test-public-key EXPO_PUBLIC_CLASSROOM_CLIENT_ID=fixture-client-id npx expo export --platform web`; serve dist at loopback 4173 with SPA fallback; run `python tests/kanae-web.py`. Existing production screens remain unchanged; the legacy PKL smoke test now expects the Academy portal title and selects the Absen tab. Validate real iOS/Android devices and all existing features against staging accounts. 
6. Review data retention, connectors and SOP. No production merge, migration, Edge Function deployment, preview promotion or schedule until explicit owner release sign-off. Rollback UI by reverting this commit; private tables may safely remain until retention/export policy is agreed (do not drop historical records automatically).

## Next phases
- Phase 2: dedicated provider/connector adapters (read-only scopes first), job queue, idempotency keys, tool-specific approval and execution with re-authorization, retries and audit; team role delegation and configurable SOP, persistent consent and spend controls.
- Phase 3: Client/Creative/Marketing/Asset/Analytics/Quality actual implementations; external apps and scheduled read-only briefing with explicit opt-in; write adapters only after staging test and explicit action-specific approval.

## Local verification, 28 Dec
- Latest Academy candidate dependency lock installed; Expo typecheck and lint passed; web export with loopback staging fixture passed.
- 48/48 Node tests passed, covering existing suites plus Kanae module and real SQL on PGlite 0.6.4 (disposable fixture).
- Deno check passed for the optional kanae-summary Edge source.
- Chromium mock: owner flow 390×844 and 1440×900 passed (missing migration error/retry, initial run, metrics, cancellation and acceptance of numeric-only AI consent, approval cancel/accept and navigation); PKL direct link denied before any Kanae RPC. Actual OpenAI, hosted Supabase, device and scheduled workflows are not tested.

- Existing browser regression: 52 owner UI checks (mobile/desktop), plus 3 public portal and PKL guard/GPS checks passed. Old PKL smoke assertion expected the pre-Academy "Portal magang" title and GPS on initial tab; updated test to current QA base (Portal PKL and Absen tab), then reran access checks. No business UI was changed for that adjustment.
