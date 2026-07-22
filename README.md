# AKGEC Faculty Attendance Manager

A secure, mobile-first, multi-faculty attendance system for **AJAY KUMAR GARG ENGINEERING COLLEGE, GHAZIABAD — Department of Computer Science and Engineering**.

The project replaces the standalone browser/local-storage application with a maintainable Next.js application backed by Supabase Authentication, PostgreSQL, transactional RPCs, and strict Row-Level Security (RLS). The supplied standalone versions remain preserved under `legacy-standalone-app`; student-identifiable originals are intentionally gitignored.

![Public landing page](docs/screenshots/landing.png)

![Faculty registration](docs/screenshots/signup.png)

## Features

- Faculty registration, email verification, secure session handling, password recovery, pending approval, deactivation, and Super Admin authorization.
- Configurable academic sessions, years, semesters, sections, class groups, subject master, and faculty assignments.
- Theory rosters plus automatic `(A+B)` and `(C+D)` laboratory groups with balanced A/B/C/D batch generation and manual preview adjustments.
- `.xlsx`, `.xls`, and `.csv` student import with heading detection, column mapping, validation, duplicate reporting, and atomic upsert.
- Fast P/A/PC attendance, where `P + PC` counts as present; bulk marking, search, filters, remarks, copy previous, draft/final states, editing, duplication, and duplicate-session protection.
- Faculty/admin dashboards, attendance history, student profiles, low-attendance reporting, absent-in-last-two detection, follow-ups, and audit logs.
- Print-ready Excel registers, session sheets, low-attendance and absent-last-two exports, import templates, and versioned JSON backup.
- Consent-based migration of legacy JSON exports through an atomic database transaction.
- PWA manifest/service worker, responsive sidebar/bottom navigation, keyboard focus, semantic labels, print styles, and five tested viewport sizes.

## Architecture

```mermaid
flowchart LR
  Browser["Faculty/Admin browser or installed PWA"] --> Next["Next.js App Router"]
  Next --> Auth["Supabase Auth"]
  Next --> RLS["PostgreSQL + RLS"]
  Next --> RPC["Transactional database RPCs"]
  RPC --> RLS
  Next --> Files["Excel/CSV/JSON import and export"]
  RLS --> Audit["Immutable audit trail"]
```

The browser uses the public Supabase anonymous key. Authorization is enforced again on server routes/actions, then at the database boundary by RLS. Privileged mutations such as attendance saves, student imports, approvals, and legacy restore execute in database functions. The service-role key is only required by local/bootstrap scripts and must never reach client code.

See [DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) for the table, RPC, constraint, index, and policy design.

## Technology

- Next.js 16 App Router, React 19, TypeScript 6, Tailwind CSS 4
- Supabase Auth, PostgreSQL, RLS, SSR session cookies
- React Hook Form + Zod
- ExcelJS + SheetJS
- Recharts, Lucide icons, Sonner notifications
- Vitest and Playwright
- pnpm; Node.js 20.9 or later
- Vercel-ready deployment

Versions are pinned in `package.json` and `pnpm-lock.yaml` to the latest mutually compatible stable set verified for this project.

## Local setup

1. Install Node.js 20.9+ and enable Corepack.
2. Install dependencies:

   ```bash
   corepack enable
   pnpm install --frozen-lockfile
   ```

3. Copy `.env.example` to `.env.local` and fill the Supabase values.
4. Create a Supabase project and apply the migration:

   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   ```

5. Load the supplied, deduplicated subject master:

   ```bash
   pnpm seed:subjects
   ```

6. Start the application:

   ```bash
   pnpm dev
   ```

Open `http://localhost:3000`, register the email configured in `INITIAL_SUPER_ADMIN_EMAIL`, verify it, then run `pnpm bootstrap:admin`.

## Environment configuration

| Variable                        | Exposure             | Purpose                                       |
| ------------------------------- | -------------------- | --------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Browser-safe         | Supabase project URL                          |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser-safe         | Public anonymous key; RLS still applies       |
| `SUPABASE_SERVICE_ROLE_KEY`     | Server/script secret | Subject seed and initial-admin bootstrap only |
| `NEXT_PUBLIC_APP_URL`           | Browser-safe         | Canonical local or Vercel URL                 |
| `INITIAL_SUPER_ADMIN_EMAIL`     | Server/script        | Existing verified profile to promote          |
| `INSTITUTION_NAME`              | Server/public UI     | Institution heading                           |
| `DEPARTMENT_NAME`               | Server/public UI     | Department heading/default                    |
| `DEFAULT_TIMEZONE`              | Server/public UI     | Defaults to `Asia/Kolkata`                    |
| `FACULTY_AUTO_APPROVAL`         | Server/script        | Explicitly enables automatic approval         |

Never commit `.env.local`, service-role keys, access tokens, database passwords, or student exports.

## Supabase and initial administrator

1. Apply `supabase/migrations/202607220001_initial_schema.sql`.
2. Configure Auth site URL and redirects for `http://localhost:3000/auth/callback` and the production `/auth/callback` URL.
3. Run `pnpm seed:subjects`; it reads `SUBJECT LIST.xlsx`, validates all required cells, removes the supplied exact duplicate, and upserts 32 unique subjects.
4. Register and verify the email named by `INITIAL_SUPER_ADMIN_EMAIL`.
5. Run `pnpm bootstrap:admin`. No private password is hardcoded.

## Student import format and batch logic

Only **Roll Number** and **Student Name** are required. Common aliases such as `Roll No.`, `University Roll No.`, `Student`, `Name`, `Sec`, and `Section` are detected. Optional columns include serial number, university roll, admission number/type, year, semester, branch, section, batch, email, phone, and active status.

Without a valid Batch column, the import sorts by serial number and natural roll-number order, then divides the roster as evenly as possible into A, B, C, and D. A+B and C+D lab groups are created automatically. Existing batch assignments are not silently changed after attendance exists.

Download templates from `/exports`. Full rules are in [IMPORT_FORMATS.md](docs/IMPORT_FORMATS.md).

## Tests and verification

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm validate:migrations
pnpm test:e2e
pnpm build
```

The authenticated Playwright suite requires `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` for a disposable Supabase test project. Without those values, protected workflow tests skip explicitly; public/auth validation and all five responsive projects still run.

## Deployment

The application is prepared for Vercel + Supabase but no deployment URL is fabricated when credentials are unavailable. Use [DEPLOYMENT.md](docs/DEPLOYMENT.md) for exact project creation, secrets, redirects, migrations, smoke tests, rollback, and recovery steps.

## Backup, restore, and legacy migration

- `/api/backup` exports a versioned JSON payload limited by the caller’s RLS permissions.
- `/settings/migration` accepts an explicitly selected legacy JSON backup, validates and previews counts/mappings, then imports it transactionally while preserving P/A/PC, dates, periods, remarks, and follow-ups.
- Existing standalone originals with student-identifiable data remain local and gitignored. Safe source-only legacy files and the subject workbook are preserved in `legacy-standalone-app`.

See [BACKUP_RECOVERY.md](docs/BACKUP_RECOVERY.md) and [MIGRATION_FROM_STANDALONE.md](docs/MIGRATION_FROM_STANDALONE.md).

## Documentation

- [Legacy feature inventory](docs/LEGACY_FEATURE_INVENTORY.md)
- [Database schema and security](docs/DATABASE_SCHEMA.md)
- [Faculty user guide](docs/USER_GUIDE.md)
- [Super Admin guide](docs/ADMIN_GUIDE.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Import formats](docs/IMPORT_FORMATS.md)
- [Standalone migration](docs/MIGRATION_FROM_STANDALONE.md)
- [Backup and recovery](docs/BACKUP_RECOVERY.md)
- [GitHub Actions CI workflow template](docs/ci-workflow.yml.example)

## Known limitations

- A live Supabase project is required for authenticated data workflows; the repository contains no shared test credentials or real student data.
- Email deliverability and rate limits depend on the Supabase Auth mail provider configured by the deployer.
- Full authenticated E2E tests must run against an isolated disposable project because they intentionally create and mutate institutional test records.
- PWA offline behavior caches only the safe application shell; attendance mutations intentionally require a network connection to avoid divergent records.

## Troubleshooting

- **Account stays pending:** approve it in `/admin`, or intentionally enable `FACULTY_AUTO_APPROVAL` before signup.
- **Supabase is not configured:** verify both `NEXT_PUBLIC_` variables and restart Next.js.
- **RLS/permission error:** confirm the profile is active and the faculty assignment links the subject to the correct full class/lab group.
- **Import rejected:** download a template, confirm required headings and unique roll numbers, and check that Batch is A/B/C/D.
- **Duplicate session:** change the assignment/date/period or edit the existing session from History.
- **Build differs from development:** remove generated `.next` output, reinstall from the lockfile, and rerun `pnpm verify`.
