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

012–016 were recovered from hosted migration history and 017 was applied after a rollback-only authorization regression test. A second rollback-only run passed after application. Apply only missing migrations after validating the target schema and policies, including the independently provisioned post-production tables.

`tests/security-hardening.sql` uses generated synthetic users and rows. Execute within an explicitly rolled-back transaction; never commit test data.

## Pending (not applied to production)

- `018_attendance_proof.sql`: requires existing user-owned selfie, server-calculated in-radius coordinates for new check-ins, and immutable evidence. Validate in a separate staging database before applying. Deploy the compatible frontend first. Existing historical rows are unchanged. Device location and images remain client-supplied; this is not anti-spoof attestation.
