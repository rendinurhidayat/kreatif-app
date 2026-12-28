# STUDIO 8 hosted migration history

This repository uses manually ordered SQL in `supabase/`. The production database already contains the following migrations; **do not replay them on production**.

| SQL file | Hosted version |
|---|---|
| 012_invoice_atomic.sql | 20261224041342 |
| 013_studio8_project_post_rls.sql | 20261224041529 |
| 014_studio8_restore_project_and_team_scopes.sql | 20261224041839 |
| 015_studio8_attendance_remove_unrestricted_read.sql | 20261224041923 |
| 016_project_identity_guard.sql | 20261224043416 |
| 017_rpc_and_storage_hardening.sql | 20261224044040 |
| 018_attendance_proof.sql | Applied manually in SQL Editor on 2026-12-24 |

012–016 were recovered from hosted migration history and 017 was applied after a rollback-only authorization regression test. A second rollback-only run passed after application. Apply only missing migrations after validating the target schema and policies, including the independently provisioned post-production tables.

`tests/security-hardening.sql` uses generated synthetic users and rows. Execute within an explicitly rolled-back transaction; never commit test data.

## 018 deployment verification

Applied after the compatible production frontend was READY. Validated first against the isolated SQL regression and with a rollback-only run on the hosted schema. The trigger is enabled, direct execution is denied to authenticated/anon roles, and the attendance row count was unchanged. The migration does not rewrite historical rows. Device location and photos remain client-supplied evidence, not anti-spoof attestation.

## Reconciliation audit, 28 Dec 2026 (read-only)
Production migration list still records 012–017; the database also contains active attendance proof trigger and Booking V2 objects (019–020, including reschedule columns and private reference bucket). Reconcile exact definitions and manual history rather than replaying filenames. The separate studio8-academy-staging project reports consolidated migrations through 022; 023 and 024 are QA proposals not applied by this integration. 024 requires 021/022 but not 023; review existing enrollments and attempts before activating it.
