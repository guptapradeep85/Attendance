import type { Metadata } from "next";
import {
  Activity,
  BookOpen,
  CalendarRange,
  GraduationCap,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AdminSubjectImport } from "@/components/admin-subject-import";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import {
  createAcademicSessionAction,
  createAssignmentAction,
  createClassGroupAction,
  createSubjectAction,
  setFacultyStatusAction,
  toggleSubjectAction,
  updateSubjectAction,
} from "@/app/(app)/admin/actions";
import { requireSuperAdmin } from "@/lib/auth";
import {
  SECTION_NAMES,
  SEMESTERS,
  SUBJECT_TYPES,
  YEAR_LEVELS,
  formatIndiaDate,
} from "@/lib/constants";
export const metadata: Metadata = { title: "Super Admin" };
export default async function AdminPage() {
  const { supabase } = await requireSuperAdmin();
  const db = supabase as any;
  const [
    { data: faculty = [] },
    { data: sessions = [] },
    { data: groups = [] },
    { data: subjects = [] },
    { data: assignments = [] },
    { data: audit = [] },
    { count: students = 0 },
    { count: attendance = 0 },
  ] = await Promise.all([
    db
      .from("profiles")
      .select("id,full_name,email,phone,role,account_status,created_at")
      .order("created_at", { ascending: false }),
    db
      .from("academic_sessions")
      .select("id,name,start_date,end_date,is_active")
      .order("start_date", { ascending: false }),
    db
      .from("class_groups")
      .select(
        "id,year_level,semester,programme,section_name,group_type,lab_group_name,is_active,academic_session:academic_sessions(name)",
      )
      .order("section_name"),
    db
      .from("subjects")
      .select(
        "id,year_level,semester,subject_code,subject_name,subject_type,batch_based,is_active",
      )
      .order("year_level")
      .order("subject_code"),
    db
      .from("faculty_assignments")
      .select(
        "id,is_active,faculty:profiles(full_name),subject:subjects(subject_code),class_group:class_groups(section_name,lab_group_name)",
      )
      .order("created_at", { ascending: false }),
    db
      .from("audit_logs")
      .select("id,action,entity_type,timestamp,user:profiles(full_name)")
      .order("timestamp", { ascending: false })
      .limit(20),
    db.from("students").select("id", { count: "exact", head: true }),
    db.from("attendance_sessions").select("id", { count: "exact", head: true }),
  ]);
  const pending = faculty.filter(
    (item: any) => item.account_status === "pending",
  );
  const cards = [
    ["Faculty", faculty.length, Users, "blue"],
    ["Pending approvals", pending.length, ShieldCheck, "amber"],
    ["Students", students || 0, GraduationCap, "blue"],
    ["Class groups", groups.length, CalendarRange, "green"],
    ["Attendance sessions", attendance || 0, BookOpen, "green"],
    ["Recent audit events", audit.length, Activity, "blue"],
  ] as const;
  return (
    <div className="space-y-6">
      <PageHeader
        title="Super Admin"
        description="Institution-wide account approval, academic structure, subject master, assignments, and audit oversight."
      />
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map(([label, value, Icon, tone]) => (
          <article key={label} className="card-surface p-4">
            <span
              className={`flex size-9 items-center justify-center rounded-xl ${tone === "green" ? "bg-green-100 text-green-800" : tone === "amber" ? "bg-amber-100 text-amber-900" : "bg-blue-100 text-blue-800"}`}
            >
              <Icon className="size-4.5" />
            </span>
            <p className="font-mono-data mt-3 text-2xl font-bold text-[#102a4c]">
              {value}
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-600">{label}</p>
          </article>
        ))}
      </section>
      <AdminSection title={`Faculty accounts · ${pending.length} pending`}>
        <div className="overflow-x-auto">
          <table className="data-grid min-w-[54rem]">
            <thead>
              <tr>
                <th>Faculty</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Status</th>
                <th>Registered</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {faculty.map((item: any) => (
                <tr key={item.id}>
                  <td className="font-semibold">{item.full_name}</td>
                  <td>{item.email}</td>
                  <td>{item.phone || "—"}</td>
                  <td>{item.role}</td>
                  <td>
                    <Badge
                      tone={
                        item.account_status === "active"
                          ? "green"
                          : item.account_status === "pending"
                            ? "amber"
                            : "red"
                      }
                    >
                      {item.account_status}
                    </Badge>
                  </td>
                  <td>{formatIndiaDate(item.created_at)}</td>
                  <td>
                    <div className="flex justify-end gap-2">
                      {item.account_status !== "active" ? (
                        <form
                          action={setFacultyStatusAction.bind(
                            null,
                            item.id,
                            "active",
                          )}
                        >
                          <button className="rounded-lg bg-green-700 px-3 py-2 text-xs font-semibold text-white">
                            Approve
                          </button>
                        </form>
                      ) : null}
                      {item.account_status !== "deactivated" ? (
                        <form
                          action={setFacultyStatusAction.bind(
                            null,
                            item.id,
                            "deactivated",
                          )}
                        >
                          <button className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
                            Deactivate
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminSection>
      <div className="grid gap-5 xl:grid-cols-2">
        <AdminSection title="Academic sessions">
          <SimpleForm action={createAcademicSessionAction}>
            <InputField
              name="name"
              label="Session name"
              placeholder="2026-27"
            />
            <InputField name="start_date" label="Start date" type="date" />
            <InputField name="end_date" label="End date" type="date" />
            <Submit>Create session</Submit>
          </SimpleForm>
          <div className="mt-4 space-y-2">
            {sessions.map((item: any) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm"
              >
                <span className="font-semibold">{item.name}</span>
                <span className="text-slate-500">
                  {item.start_date} – {item.end_date}
                </span>
              </div>
            ))}
          </div>
        </AdminSection>
        <AdminSection title="Create theory class group">
          <form
            action={createClassGroupAction}
            className="grid gap-3 sm:grid-cols-2"
          >
            <SelectField
              name="academic_session_id"
              label="Academic session"
              options={sessions.map((item: any) => [item.id, item.name])}
            />
            <SelectField
              name="year_level"
              label="Year"
              options={YEAR_LEVELS.map((item) => [item, item])}
            />
            <SelectField
              name="semester"
              label="Semester"
              options={SEMESTERS.map((item) => [item, item])}
            />
            <InputField name="programme" label="Programme" placeholder="CSE" />
            <SelectField
              name="section_name"
              label="Section"
              options={SECTION_NAMES.map((item) => [item, item])}
            />
            <Submit>Create class group</Submit>
          </form>
          <p className="mt-3 text-xs text-slate-500">
            Lab groups are generated automatically when a roster with A/B/C/D
            batches is imported.
          </p>
        </AdminSection>
      </div>
      <AdminSection title="Subject master" actions={<AdminSubjectImport />}>
        <form
          action={createSubjectAction}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6"
        >
          <SelectField
            name="year_level"
            label="Year"
            options={YEAR_LEVELS.map((item) => [item, item])}
          />
          <SelectField
            name="semester"
            label="Semester"
            options={SEMESTERS.map((item) => [item, item])}
          />
          <InputField name="subject_code" label="Code" />
          <InputField name="subject_name" label="Subject name" />
          <SelectField
            name="subject_type"
            label="Type"
            options={SUBJECT_TYPES.map((item) => [item, item])}
          />
          <Submit>Add subject</Submit>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input type="checkbox" name="batch_based" />
            Batch-based when assigned
          </label>
        </form>
        <div className="mt-5 max-h-[32rem] overflow-auto">
          <table className="data-grid min-w-[48rem]">
            <thead>
              <tr>
                <th>Year</th>
                <th>Sem</th>
                <th>Code</th>
                <th>Subject</th>
                <th>Type</th>
                <th>Batch</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((item: any) => (
                <tr key={item.id}>
                  <td>{item.year_level}</td>
                  <td>{item.semester}</td>
                  <td className="font-mono-data text-xs font-semibold">
                    {item.subject_code}
                  </td>
                  <td>{item.subject_name}</td>
                  <td>{item.subject_type}</td>
                  <td>{item.batch_based ? "Yes" : "No"}</td>
                  <td>
                    <Badge tone={item.is_active ? "green" : "neutral"}>
                      {item.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="text-right">
                    <div className="flex items-start justify-end gap-3">
                      <details className="text-left">
                        <summary className="cursor-pointer text-xs font-semibold text-blue-700">
                          Edit
                        </summary>
                        <form
                          action={updateSubjectAction.bind(null, item.id)}
                          className="mt-2 grid min-w-72 gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-lg"
                        >
                          <input
                            required
                            name="subject_name"
                            defaultValue={item.subject_name}
                            aria-label="Subject name"
                            className="min-h-9 rounded-lg border border-slate-300 px-2 text-xs"
                          />
                          <select
                            name="subject_type"
                            defaultValue={item.subject_type}
                            aria-label="Subject type"
                            className="min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-xs"
                          >
                            {SUBJECT_TYPES.map((type) => (
                              <option key={type}>{type}</option>
                            ))}
                          </select>
                          <label className="flex items-center gap-2 text-xs font-semibold">
                            <input
                              type="checkbox"
                              name="batch_based"
                              defaultChecked={item.batch_based}
                            />
                            Batch based
                          </label>
                          <button className="min-h-9 rounded-lg bg-blue-700 px-3 text-xs font-semibold text-white">
                            Save changes
                          </button>
                        </form>
                      </details>
                      <form
                        action={toggleSubjectAction.bind(
                          null,
                          item.id,
                          !item.is_active,
                        )}
                      >
                        <button className="text-xs font-semibold text-blue-700">
                          {item.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminSection>
      <AdminSection title="Faculty assignments">
        <form
          action={createAssignmentAction}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <SelectField
            name="faculty_id"
            label="Faculty"
            options={faculty
              .filter((item: any) => item.account_status === "active")
              .map((item: any) => [item.id, item.full_name])}
          />
          <SelectField
            name="subject_id"
            label="Subject"
            options={subjects
              .filter((item: any) => item.is_active)
              .map((item: any) => [
                item.id,
                `${item.subject_code} · ${item.subject_name}`,
              ])}
          />
          <SelectField
            name="class_group_id"
            label="Class / lab group"
            options={groups
              .filter((item: any) => item.is_active)
              .map((item: any) => [
                item.id,
                `${item.year_level} · ${item.lab_group_name || item.section_name}`,
              ])}
          />
          <Submit>Assign</Submit>
        </form>
        <div className="mt-4 grid gap-2 md:grid-cols-2">
          {assignments.map((item: any) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 p-3 text-sm"
            >
              <p className="font-semibold">{item.faculty?.full_name}</p>
              <p className="mt-1 text-slate-600">
                {item.subject?.subject_code} ·{" "}
                {item.class_group?.lab_group_name ||
                  item.class_group?.section_name}
              </p>
            </div>
          ))}
        </div>
      </AdminSection>
      <AdminSection title="Recent audit activity">
        <div className="divide-y divide-slate-100">
          {audit.map((item: any) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center gap-2 py-3 text-sm"
            >
              <Badge tone="blue">{item.action}</Badge>
              <span>{item.entity_type}</span>
              <span className="text-slate-500">
                by {item.user?.full_name || "System"}
              </span>
              <time className="ml-auto text-xs text-slate-500">
                {formatIndiaDate(item.timestamp, {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
            </div>
          ))}
        </div>
      </AdminSection>
    </div>
  );
}
function AdminSection({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="card-surface overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <h2 className="font-bold text-[#102a4c]">{title}</h2>
        {actions}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}
function SimpleForm({
  action,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  children: React.ReactNode;
}) {
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      {children}
    </form>
  );
}
function InputField({
  name,
  label,
  type = "text",
  placeholder,
}: {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="text-xs font-bold text-slate-700">
      {label}
      <input
        required
        name={name}
        type={type}
        placeholder={placeholder}
        className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
      />
    </label>
  );
}
function SelectField({
  name,
  label,
  options,
}: {
  name: string;
  label: string;
  options: readonly (readonly [string, string])[];
}) {
  return (
    <label className="text-xs font-bold text-slate-700">
      {label}
      <select
        required
        name={name}
        className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
      >
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
function Submit({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="submit"
      className="min-h-10 self-end rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white"
    >
      {children}
    </button>
  );
}
