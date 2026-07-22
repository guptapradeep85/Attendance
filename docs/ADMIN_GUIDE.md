# Super Admin guide

## Initial bootstrap

Set `INITIAL_SUPER_ADMIN_EMAIL`, register and verify that address, then run `pnpm bootstrap:admin` with the service-role key available only in the local shell. The command promotes the existing profile; it never creates or stores a password.

## Routine administration

- Approve, return to pending, or deactivate faculty accounts.
- Create academic sessions and complete theory class groups.
- Add, edit, activate/deactivate, re-import, and export the subject master.
- Assign active faculty to subjects and complete section/lab groups.
- Import shared rosters. Lab group records are produced automatically after valid A/B/C/D allocation.
- Review institution-wide dashboard metrics and recent audit activity.

Subject selectors are filtered by year/semester in assignment/onboarding workflows; existing subject codes are selected rather than retyped.

## Governance

- Leave automatic faculty approval off unless institutional policy explicitly permits it.
- Prefer student deactivation to deletion; attendance and audit history must remain intact.
- Use an isolated test project for migration rehearsals and authenticated E2E tests.
- Review audit events after subject/assignment changes, imports, attendance corrections, follow-ups, backup, or restore.
- Rotate service-role credentials after suspected exposure and never place them in client-visible variables.

## Academic rollover

1. Create the new academic session.
2. Confirm subject curriculum and re-import if needed.
3. Create class groups for the new session.
4. Import rosters and verify lab allocations.
5. Create faculty assignments.
6. Retain the previous session for historical reporting; do not rewrite old enrollments.
