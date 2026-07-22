# Migration from the standalone application

The original app stored students, sessions, attendance records, follow-ups, and audit data locally in the browser. Migration is opt-in; the cloud application never reads local storage automatically.

## Procedure

1. In the old app, create a JSON backup and store it securely.
2. Create the required academic session, class groups, subjects, and faculty assignments in the cloud system.
3. Sign in as an authorized administrator and open `/settings/migration`.
4. Select the backup. The browser validates the version/shape and displays student/session/record/follow-up counts without uploading automatically.
5. Map legacy sections and subjects to cloud records.
6. Review duplicate and invalid-item warnings; download the error report when needed.
7. Confirm import. `import_legacy_backup` stages and writes the mapped payload in one database transaction, preserving P/A/PC, dates, periods, remarks, and follow-ups.
8. Compare counts and sample records, then keep the original backup encrypted until institutional retention requirements are satisfied.

Duplicate identities use academic session + roll number. Duplicate sessions use assignment + date + normalized period. A failed item rolls back the transaction. Successful restore creates a migration audit event.

Never commit legacy exports or the supplied student-attendance workbook. The repository intentionally excludes those PII-bearing originals.
