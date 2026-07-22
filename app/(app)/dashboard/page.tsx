import type { Metadata } from "next";
import {
  BookOpenCheck,
  CalendarCheck2,
  ClipboardList,
  Clock3,
  TriangleAlert,
  UserRoundX,
  Users,
} from "lucide-react";
import Link from "next/link";
import { DashboardCharts } from "@/components/dashboard-charts";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireActiveAccount } from "@/lib/auth";
import { formatIndiaDate } from "@/lib/constants";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { supabase, profile } = await requireActiveAccount();
  const db = supabase as any;
  const [
    { data: assignments = [] },
    { data: sessions = [] },
    { data: records = [] },
    { data: summaries = [] },
    { data: recent = [] },
    { count: studentCount = 0 },
  ] = await Promise.all([
    db
      .from("faculty_assignments")
      .select(
        "id, subject:subjects(subject_code,subject_name), class_group:class_groups(section_name,lab_group_name)",
      )
      .eq("is_active", true),
    db
      .from("attendance_sessions")
      .select("id,attendance_date,session_status,faculty_assignment_id")
      .order("attendance_date", { ascending: true }),
    db
      .from("attendance_records")
      .select(
        "attendance_status,attendance_session:attendance_sessions!inner(faculty_assignment_id,attendance_date,session_status)",
      ),
    db
      .from("attendance_summary")
      .select(
        "faculty_assignment_id,enrollment_id,student_id,p_count,pc_count,a_count,conducted,present_count,attendance_percentage",
      ),
    db
      .from("attendance_sessions")
      .select(
        "id,attendance_date,period,session_status,faculty_assignment:faculty_assignments(subject:subjects(subject_code,subject_name),class_group:class_groups(section_name,lab_group_name))",
      )
      .order("attendance_date", { ascending: false })
      .limit(6),
    db
      .from("enrollments")
      .select("id", { count: "exact", head: true })
      .eq("active", true),
  ]);

  const finalSessions = sessions.filter(
    (session: any) => session.session_status === "final",
  );
  const draftSessions = sessions.filter(
    (session: any) => session.session_status === "draft",
  );
  const presentRecords = records.filter(
    (record: any) =>
      record.attendance_session?.session_status === "final" &&
      ["P", "PC"].includes(record.attendance_status),
  ).length;
  const absentRecords = records.filter(
    (record: any) =>
      record.attendance_session?.session_status === "final" &&
      record.attendance_status === "A",
  ).length;
  const average =
    presentRecords + absentRecords
      ? (presentRecords / (presentRecords + absentRecords)) * 100
      : 0;
  const lowStudents = summaries.filter(
    (row: any) => Number(row.attendance_percentage) < 75,
  ).length;

  const assignmentMap = new Map(
    assignments.map((assignment: any) => [assignment.id, assignment]),
  );
  const aggregate = (key: "section" | "subject") => {
    const map = new Map<string, { present: number; total: number }>();
    summaries.forEach((row: any) => {
      const assignment: any = assignmentMap.get(row.faculty_assignment_id);
      const label =
        key === "section"
          ? assignment?.class_group?.lab_group_name ||
            assignment?.class_group?.section_name
          : assignment?.subject?.subject_code;
      if (!label) return;
      const current = map.get(label) || { present: 0, total: 0 };
      current.present += Number(row.present_count || 0);
      current.total += Number(row.conducted || 0);
      map.set(label, current);
    });
    return [...map.entries()].map(([name, item]) => ({
      name,
      value: item.total ? (item.present / item.total) * 100 : 0,
    }));
  };
  const trendMap = new Map<string, { present: number; total: number }>();
  records.forEach((record: any) => {
    if (record.attendance_session?.session_status !== "final") return;
    const date = record.attendance_session.attendance_date;
    const item = trendMap.get(date) || { present: 0, total: 0 };
    item.total += 1;
    if (["P", "PC"].includes(record.attendance_status)) item.present += 1;
    trendMap.set(date, item);
  });
  const trend = [...trendMap.entries()].slice(-14).map(([date, item]) => ({
    date: new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
    }).format(new Date(`${date}T00:00:00+05:30`)),
    percentage: item.total ? (item.present / item.total) * 100 : 0,
  }));

  const metrics = [
    {
      label: "Assigned students",
      value: studentCount || 0,
      detail: `${assignments.length} teaching assignment${assignments.length === 1 ? "" : "s"}`,
      icon: Users,
      tone: "blue",
    },
    {
      label: "Completed sessions",
      value: finalSessions.length,
      detail: "Final attendance",
      icon: CalendarCheck2,
      tone: "green",
    },
    {
      label: "Draft sessions",
      value: draftSessions.length,
      detail: "Need finalization",
      icon: Clock3,
      tone: "amber",
    },
    {
      label: "Average attendance",
      value: `${average.toFixed(1)}%`,
      detail: "P + PC count as present",
      icon: ClipboardList,
      tone: "blue",
    },
    {
      label: "Below 75%",
      value: lowStudents,
      detail: "Students needing attention",
      icon: TriangleAlert,
      tone: "red",
    },
    {
      label: "Pending follow-ups",
      value: 0,
      detail: "Open student follow-ups",
      icon: UserRoundX,
      tone: "amber",
    },
  ] as const;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Good day, ${profile.full_name.split(" ")[0]}`}
        description="Your current faculty workload and attendance signals. PC is included with P in every percentage."
        actions={
          <Link
            href="/attendance"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white"
          >
            <BookOpenCheck className="size-4" />
            Take attendance
          </Link>
        }
      />
      <section
        className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6"
        aria-label="Attendance summary"
      >
        {metrics.map(({ label, value, detail, icon: Icon, tone }) => (
          <article key={label} className="card-surface min-w-0 p-4">
            <div
              className={`flex size-9 items-center justify-center rounded-xl ${tone === "green" ? "bg-green-100 text-green-800" : tone === "red" ? "bg-red-100 text-red-800" : tone === "amber" ? "bg-amber-100 text-amber-900" : "bg-blue-100 text-blue-800"}`}
            >
              <Icon className="size-4.5" />
            </div>
            <p className="font-mono-data mt-4 text-2xl font-bold text-[#102a4c]">
              {value}
            </p>
            <h2 className="mt-1 text-xs font-bold text-slate-800 sm:text-sm">
              {label}
            </h2>
            <p className="mt-1 hidden text-xs leading-5 text-slate-500 sm:block">
              {detail}
            </p>
          </article>
        ))}
      </section>

      <DashboardCharts
        sections={aggregate("section")}
        subjects={aggregate("subject")}
        distribution={[
          { name: "Present (P + PC)", value: presentRecords },
          { name: "Absent", value: absentRecords },
        ]}
        trend={trend}
      />

      <section className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4 sm:px-5">
          <div>
            <h2 className="font-bold text-[#102a4c]">Recent attendance</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Latest saved sessions across your assignments
            </p>
          </div>
          <Link href="/history" className="text-sm font-semibold text-blue-700">
            View all
          </Link>
        </div>
        {recent.length ? (
          <div className="overflow-x-auto">
            <table className="data-grid min-w-[44rem]">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Subject</th>
                  <th>Class</th>
                  <th>Period</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((session: any) => (
                  <tr key={session.id}>
                    <td className="font-mono-data text-xs">
                      {formatIndiaDate(
                        `${session.attendance_date}T00:00:00+05:30`,
                      )}
                    </td>
                    <td>
                      <span className="font-semibold text-slate-900">
                        {session.faculty_assignment?.subject?.subject_name}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        {session.faculty_assignment?.subject?.subject_code}
                      </span>
                    </td>
                    <td>
                      {session.faculty_assignment?.class_group
                        ?.lab_group_name ||
                        session.faculty_assignment?.class_group?.section_name}
                    </td>
                    <td>{session.period || "—"}</td>
                    <td>
                      <Badge
                        tone={
                          session.session_status === "final" ? "green" : "amber"
                        }
                      >
                        {session.session_status === "final" ? "Final" : "Draft"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={CalendarCheck2}
            title="No attendance sessions yet"
            description="Select an assignment and save your first class attendance. Drafts remain editable until you finalize them."
          />
        )}
      </section>
    </div>
  );
}
