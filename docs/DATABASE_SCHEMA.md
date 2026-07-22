# Database schema and security

## Core relationships

- `profiles` maps one Supabase Auth user to an institutional role and approval state.
- `academic_sessions` owns `class_groups` and scopes student identity uniqueness.
- `subjects` joins to class groups and faculty through `faculty_assignments`.
- `students` are session-scoped identities; `enrollments` attach them to full-section or lab class groups and store A/B/C/D.
- `attendance_sessions` belongs to one faculty assignment; `attendance_records` belongs to one session and enrollment.
- `followups`, `imports`, `audit_logs`, and `app_settings` provide operational governance.

## Integrity rules

- Subject uniqueness: `(year_level, semester, subject_code)`.
- Class-group uniqueness includes academic session, year, semester, programme, section, group type, and lab group.
- Student uniqueness: `(academic_session_id, roll_number)`.
- Enrollment uniqueness: `(student_id, class_group_id)`.
- Session uniqueness: `(faculty_assignment_id, attendance_date, normalized period)`.
- Record uniqueness: `(attendance_session_id, enrollment_id)`.
- Status constraints accept only P, A, and PC; PC is counted as present by the summary view.
- Foreign-key deletion rules preserve audit/attendance history or cascade only within a tightly owned aggregate.

Indexes cover profile status/role, assignments by faculty/group, student roll/name, active enrollments, session history, attendance-record joins, follow-ups, imports, and audit timestamps.

## Transactional functions

- `save_attendance_session`: validates ownership/date/status, upserts a session and its entire roster atomically, prevents incomplete finalization, and writes an audit event.
- `import_students`: upserts students/enrollments, creates A+B/C+D groups, copies matching rosters, records import statistics, and blocks unsafe batch replacement after attendance exists.
- `import_legacy_backup`: validates mapped payloads, stages data, imports sessions/records/follow-ups in one transaction, and audits restoration.
- `approve_faculty`, `delete_attendance_session`, `update_student_profile`, and `set_enrollment_active`: privileged changes with authorization and audit logging.
- `create_audit_log`: authenticated, server-checked audit entry helper.

## RLS model

All 13 sensitive tables have RLS enabled. Active faculty can read their own profile, assignments, assigned rosters, owned attendance, related follow-ups, and imports. Faculty writes are limited to their assignment graph. Super Admins can operate institution-wide. Sensitive mutations also pass through server guards and security-definer functions with explicit `search_path` values.

Column grants prevent faculty from changing protected profile role/status fields. The service-role key is never used by browser code.

## Summary semantics

`attendance_summary` includes only finalized sessions and exposes separate P, PC, and A counts. `present_count = P + PC`; percentage is `100 × (P + PC) / conducted`.

Run `pnpm validate:migrations` before deployment. For full database parsing, additionally run `npx supabase db lint` against the linked project.
