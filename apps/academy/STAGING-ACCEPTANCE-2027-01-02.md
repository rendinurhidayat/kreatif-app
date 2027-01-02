# Additional staging acceptance — 2027-01-02

- 46/46 Node tests (including profile isolation and production build target guard), root lint/typecheck, Academy typecheck/export.
- 55 Work UI regression checks under isolated mocked backend, 8 Academy base UI cases, standalone LMS SQL fixture workflow, 5 standalone PKL attendance browser fixture checks: GPS outside/inside radius, file picker, failed upload blocks insert, successful fixture insert includes expected evidence. No real location/camera/provider calls.
- Live shared identity: two active sessions corresponded to one auth UUID; nine auth users remained. Academy local logout left the Work session active. The existing Work preview used the same staging DB and did not contain production Supabase ref.
- Owner created an isolated QA Shared Identity - STAGING ONLY workspace from Work preview and opened the same team as mentor from Academy. Seeded four programs / 72 modules through Academy UI. Staging enrollment/project count unchanged (2/1). Production had no QA team and retains 125 projects, 24 transactions, 8 auth users, 72 modules, 7 enrollments.
- Live project RLS/RPC: 9 account/project combinations, 2 authorized, 7 refused. Profile 81 pairs (17 allowed, 64 denied).
- Academy deployment dpl_CUH7ZNifft8ZdjAYYjgtxDCCiDM8 READY, target staging, SHA d1044e10dfabaf1c4e836473a873c02f7853e5b5; live mentor rendered on stable branch alias. Test-only follow-up does not require deploy.
- JARVIS status READY but Docker NOT READY; fresh data/Storage backup and actual restore drill not completed.
- NO-GO production: remaining backup/restore, actual live PKL account and physical device GPS/camera, real email recovery, Classroom/Tutor provider, complete Work session-scope rollout test, dual-role entitlement decisions and final security review. No production mutation or paid upgrade. No promotion until owner approval.
