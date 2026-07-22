import type { Metadata } from "next";
import Link from "next/link";
import { DatabaseBackup, FileJson, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { updateProfileAction } from "@/app/(app)/settings/actions";
import { requireActiveAccount } from "@/lib/auth";
import {
  DEFAULT_TIMEZONE,
  DEPARTMENT_NAME,
  INSTITUTION_NAME,
} from "@/lib/constants";
export const metadata: Metadata = { title: "Settings" };
export default async function SettingsPage() {
  const { profile } = await requireActiveAccount();
  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings & data"
        description="Manage your profile, privacy-sensitive exports, and migration from the standalone application."
      />
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="card-surface p-5">
          <h2 className="font-bold text-[#102a4c]">Faculty profile</h2>
          <form
            action={updateProfileAction}
            className="mt-4 grid gap-4 sm:grid-cols-2"
          >
            <Field
              name="full_name"
              label="Full name"
              defaultValue={profile.full_name}
            />
            <Field
              name="phone"
              label="Mobile phone"
              defaultValue={profile.phone || ""}
            />
            <label className="text-sm font-semibold sm:col-span-2">
              Department
              <input
                name="department"
                defaultValue={profile.department}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3"
              />
            </label>
            <div className="sm:col-span-2">
              <button className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white">
                Save profile
              </button>
            </div>
          </form>
        </section>
        <section className="card-surface p-5">
          <h2 className="font-bold text-[#102a4c]">Institution</h2>
          <dl className="mt-4 space-y-4 text-sm">
            <Info label="College" value={INSTITUTION_NAME} />
            <Info label="Department" value={DEPARTMENT_NAME} />
            <Info label="Display timezone" value={DEFAULT_TIMEZONE} />
            <Info
              label="Account role"
              value={profile.role === "super_admin" ? "Super Admin" : "Faculty"}
            />
            <Info label="Account status" value={profile.account_status} />
          </dl>
        </section>
      </div>
      <section className="grid gap-4 md:grid-cols-3">
        <Link
          href="/api/backup"
          className="card-surface p-5 hover:border-blue-300"
        >
          <DatabaseBackup className="size-6 text-blue-700" />
          <h2 className="mt-4 font-bold text-[#102a4c]">
            Download JSON backup
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Export only data your account is authorized to access.
          </p>
        </Link>
        <Link
          href="/settings/migration"
          className="card-surface p-5 hover:border-blue-300"
        >
          <FileJson className="size-6 text-blue-700" />
          <h2 className="mt-4 font-bold text-[#102a4c]">
            Migrate standalone backup
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Validate, preview, map, and import old JSON data transactionally.
          </p>
        </Link>
        <article className="card-surface p-5">
          <ShieldCheck className="size-6 text-blue-700" />
          <h2 className="mt-4 font-bold text-[#102a4c]">Privacy controls</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Database policies restrict faculty to assigned class groups.
            Sensitive originals are not stored in public source control.
          </p>
        </article>
      </section>
    </div>
  );
}
function Field({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue: string;
}) {
  return (
    <label className="text-sm font-semibold">
      {label}
      <input
        required
        name={name}
        defaultValue={defaultValue}
        className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3"
      />
    </label>
  );
}
function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-bold tracking-wide text-slate-500 uppercase">
        {label}
      </dt>
      <dd className="mt-1 font-semibold text-slate-900">{value}</dd>
    </div>
  );
}
