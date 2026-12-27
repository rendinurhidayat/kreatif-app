# STUDIO 8 Academy — branch preview only

Base: deployed source revision 6dabc675b5e5f0c5f822a594b35f86a0e26d1810 (booking v2 QA).
This is a separate, review-only build. Do not promote to production or merge the hardcoded preview-only flag.

- 18 dated curriculum modules (4 January–4 May 2027), based on the agreed photography/editing and DKV project scope.
- Student dashboard, module detail, demo submission/revision and journal; mentor can review, score, request revision, or approve. Local temporary memory only (reset on page reload), no uploads, login, real names, or live records.
- Existing attendance, GPS, selfie, check-in/out, leave, logbook, history and job tasks remain unchanged. The existing student portal now has a curriculum tab and the mentor attendance page has a link; the root preview renders the simulated student/mentor experience rather than mounting live routes.
- Preview mode hardcodes a reserved .invalid URL and a rejecting Supabase fetch, disables session persistence/refresh, and skips the real auth/workspace shell. Do not disable this safeguard in an unverified preview.
- Production completion requires an isolated staging database, team-scoped RLS and storage policies, real authentication and upload/review persistence, curriculum/holiday validation, and real attendance regression tests. Neither production nor staging migrations are applied here.

Try: select student, open week 4, enter a demo task note, submit; switch to mentor, review the task, enter feedback and score, approve; switch to student to see progress move from 17% to 22%. Test theme and journal. Demo data is not saved after reload.
