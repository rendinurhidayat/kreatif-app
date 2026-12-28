# STUDIO 8 Portal PKL + Academy — ATM UI/UX QA (28 December 2026)

Baseline: release integration QA commit `46b5fbe6dc6115aef009343cfe91e5b1c7f0f5cd`.
The production baseline was verified separately as Booking V2 `6dabc675`. This is a non-production candidate; no production/staging database migration, enrollment, credentials, or data has been changed.

## Integration

- The existing PKL route owns the five shared tabs: Absen, Belajar, Tugas, Logbook, Riwayat. Belajar embeds the authorized Academy component instead of a launcher card leading to a separate student page.
- A legacy student deep link to `/academy-live` resolves to `/absensi-pkl?view=academy`; the owner keeps the existing mentor route and role checks. Student tab changes use the same portal route. The Academy mounts only on demand and retains in-session drafts while switching operational tabs. The same account, Auth and server-side role/grade plan remain mandatory.
- Feature-off keeps the previous attendance-first UI and routes. The existing GPS/selfie, attendance window, operational tasks, logbook and history code remains intact. Academic evidence and grade are not substituted for operational work/attendance.
- The approved ATM design is adapted using Plus Jakarta Sans, original STUDIO 8 logo, native light/dark tokens, illustrated dynamic next-module card, course schedule derived from catalog dates, topic cards, and compact secondary action tabs. Demo settings are collapsed initially so the learner's content is prominent. No second login or second learning database.
- Offline `/academy-preview` shares the actual PKL navigation and full in-session Academy LMS. Its other four tabs are clearly labelled read-only explanatory views, not live operational functionality. Programme, role and learner switches remain available in the demo settings.
- There are no new migrations or dependencies. Existing 024 grade-plan staging and provider acceptance remain separate release gates.

## Testing scope

Automated local validation: 54 code/SQL tests, typecheck, lint; demo, all-feature fixture and feature-off web exports. Local browser regression: original application smoke, attendance (mock GPS and file chooser), feature-off role/deep-link behavior, Academy demo student/mentor and persistent SQL-backed local Academy fixtures. The new tests explicitly exercise portal transitions, the legacy student route, and retention of an unsubmitted note when switching to Logbook and back. Classroom and Tutor providers in the fixture are mocked. No physical device, hosted authentication, production or hosted staging write is represented by these tests.
