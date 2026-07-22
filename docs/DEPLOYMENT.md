# Vercel and Supabase deployment

## 1. Supabase

1. Create a production project in the appropriate region.
2. Save the project URL, anonymous key, service-role key, and project reference securely.
3. Apply migrations with `npx supabase link --project-ref ...` and `npx supabase db push`.
4. Run `pnpm validate:migrations` and `npx supabase db lint`.
5. Set local script secrets, then run `pnpm seed:subjects`.
6. In Authentication URL configuration, add the final Vercel site URL and `/auth/callback`; keep localhost for development.
7. Configure an institutional SMTP provider for production email verification/reset.

## 2. Vercel

Import `guptapradeep85/Attendance` and select branch `codex/cloud-attendance-manager`. Vercel detects Next.js; use pnpm and the committed lockfile.

Set production and preview variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_APP_URL`
- `INITIAL_SUPER_ADMIN_EMAIL`
- `INSTITUTION_NAME`
- `DEPARTMENT_NAME`
- `DEFAULT_TIMEZONE=Asia/Kolkata`
- `FACULTY_AUTO_APPROVAL=false`

The service-role key is not required by the running application. Keep it out of Vercel unless a reviewed server-only operation is later introduced.

## 3. Bootstrap and smoke test

Register/verify the configured admin, run `pnpm bootstrap:admin` from a trusted machine, then verify: pending-account block, admin approval, one test class/assignment/import, theory and lab rosters, P/A/PC draft/final save, history edit, both reports, Excel download, JSON backup, and logout.

## CI and release

`docs/ci-workflow.yml.example` is the ready-to-install GitHub Actions definition for lint, type checking, unit tests, migration validation, public responsive E2E tests, and production build. Copy it to `.github/workflows/ci.yml` using a GitHub credential with `workflow` scope. Protected E2E tests additionally require disposable-project secrets.

## Rollback

1. Revert the application deployment to the previous Vercel deployment.
2. Prefer additive, backward-compatible database migrations. Never delete production columns in the same release that stops using them.
3. For a database rollback, restore a verified Supabase point-in-time backup to a new project, validate counts and RLS, then switch Vercel variables during a controlled maintenance window.
4. Preserve audit logs and export a JSON backup before high-risk data corrections.

No production URL is included until deployment credentials are available and the smoke test succeeds.
