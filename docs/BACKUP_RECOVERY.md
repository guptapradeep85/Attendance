# Backup and recovery

## Application backup

Authorized users can download a versioned JSON backup from `/exports`. Faculty receives only RLS-authorized data; Super Admin can export institution-level data. Store exports in an approved encrypted location.

## Platform backup

Enable Supabase automated backups/point-in-time recovery appropriate to the plan. Record project references, migration versions, and restore-test results. Source code and migrations are recovered from GitHub/Vercel, not from database backups.

## Recovery rehearsal

1. Restore to a new non-production Supabase project.
2. Apply any migrations newer than the backup.
3. Validate profile, assignment, enrollment, session, record, follow-up, and audit counts.
4. Run migration validation and targeted RLS tests with faculty/admin accounts.
5. Generate a session register and verify P/PC/A totals.
6. Only then redirect application variables to the restored project.

Never overwrite the only production copy during a rehearsal. Document who approved the recovery and preserve the audit trail.
