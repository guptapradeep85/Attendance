import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { requireActiveAccount } from "@/lib/auth";
import { formatIndiaDate } from "@/lib/constants";
export default async function StudentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireActiveAccount();
  const db = supabase as any;
  const [
    { data: student },
    { data: enrollments = [] },
    { data: summaries = [] },
    { data: records = [] },
    { data: followups = [] },
  ] = await Promise.all([
    db
      .from("students")
      .select(
        "id,roll_number,university_roll_number,name,admission_type,email,phone,active",
      )
      .eq("id", id)
      .maybeSingle(),
    db
      .from("enrollments")
      .select(
        "id,sub_batch,active,class_group:class_groups(id,year_level,semester,section_name,lab_group_name,academic_session:academic_sessions(name))",
      )
      .eq("student_id", id),
    db
      .from("attendance_summary")
      .select(
        "faculty_assignment_id,enrollment_id,p_count,pc_count,a_count,conducted,present_count,attendance_percentage",
      )
      .eq("student_id", id),
    db
      .from("attendance_records")
      .select(
        "attendance_status,remarks,attendance_session:attendance_sessions(attendance_date,period,session_status,faculty_assignment:faculty_assignments(subject:subjects(subject_code,subject_name))) , enrollment:enrollments!inner(student_id)",
      )
      .eq("enrollment.student_id", id)
      .order("created_at", { ascending: false }),
    db
      .from("followups")
      .select(
        "followup_status,remarks,contacted_at,updated_at,faculty_assignment:faculty_assignments(subject:subjects(subject_code,subject_name))",
      )
      .eq("student_id", id)
      .order("updated_at", { ascending: false }),
  ]);
  if (!student) notFound();
  const assignmentIds = summaries.map((row: any) => row.faculty_assignment_id);
  const { data: assignmentRows = [] } = assignmentIds.length
    ? await db
        .from("faculty_assignments")
        .select("id,subject:subjects(subject_code,subject_name)")
        .in("id", assignmentIds)
    : { data: [] };
  const assignmentMap = new Map(
    assignmentRows.map((row: any) => [row.id, row.subject]),
  );
  const total = summaries.reduce(
    (acc: any, row: any) => ({
      P: acc.P + Number(row.p_count),
      PC: acc.PC + Number(row.pc_count),
      A: acc.A + Number(row.a_count),
      conducted: acc.conducted + Number(row.conducted),
    }),
    { P: 0, PC: 0, A: 0, conducted: 0 },
  );
  const overall = total.conducted
    ? ((total.P + total.PC) / total.conducted) * 100
    : 0;
  const primaryEnrollment = enrollments[0];
  return (
    <div className="space-y-5">
      <PageHeader
        title={student.name}
        description={`${student.roll_number} · ${primaryEnrollment?.class_group?.year_level || ""} ${primaryEnrollment?.class_group?.lab_group_name || primaryEnrollment?.class_group?.section_name || ""}`}
      />
      <section className="card-surface p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Info
            label="University roll"
            value={student.university_roll_number || student.roll_number}
          />
          <Info
            label="Academic session"
            value={
              primaryEnrollment?.class_group?.academic_session?.name || "—"
            }
          />
          <Info
            label="Year / semester"
            value={`${primaryEnrollment?.class_group?.year_level || "—"} · ${primaryEnrollment?.class_group?.semester || "—"}`}
          />
          <Info
            label="Lab sub-batch"
            value={primaryEnrollment?.sub_batch || "—"}
          />
          <Info
            label="Admission type"
            value={student.admission_type || "Regular"}
          />
          <Info label="Email" value={student.email || "—"} />
          <Info label="Phone" value={student.phone || "—"} />
          <Info
            label="Status"
            value={
              <Badge tone={student.active ? "green" : "neutral"}>
                {student.active ? "Active" : "Inactive"}
              </Badge>
            }
          />
        </div>
      </section>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {[
          ["Conducted", total.conducted, "text-slate-900"],
          ["P", total.P, "text-green-700"],
          ["PC", total.PC, "text-amber-700"],
          ["A", total.A, "text-red-700"],
          ["Present", total.P + total.PC, "text-blue-800"],
          ["Overall", `${overall.toFixed(1)}%`, "text-blue-800"],
        ].map(([label, value, color]) => (
          <article key={label} className="card-surface p-4 text-center">
            <p className={`font-mono-data text-xl font-bold ${color}`}>
              {value}
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-500">{label}</p>
          </article>
        ))}
      </section>
      <section className="card-surface overflow-hidden">
        <div className="border-b border-slate-200 p-5">
          <h2 className="font-bold text-[#102a4c]">Subject-wise attendance</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="data-grid min-w-[44rem]">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Conducted</th>
                <th>P</th>
                <th>PC</th>
                <th>A</th>
                <th>Present</th>
                <th>Attendance</th>
              </tr>
            </thead>
            <tbody>
              {summaries.map((row: any) => {
                const subject: any = assignmentMap.get(
                  row.faculty_assignment_id,
                );
                return (
                  <tr key={`${row.faculty_assignment_id}-${row.enrollment_id}`}>
                    <td>
                      <p className="font-semibold">{subject?.subject_name}</p>
                      <p className="text-xs text-slate-500">
                        {subject?.subject_code}
                      </p>
                    </td>
                    <td>{row.conducted}</td>
                    <td className="text-green-700">{row.p_count}</td>
                    <td className="text-amber-700">{row.pc_count}</td>
                    <td className="text-red-700">{row.a_count}</td>
                    <td>{row.present_count}</td>
                    <td className="font-mono-data font-bold">
                      {Number(row.attendance_percentage).toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!summaries.length ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No finalized attendance is available for this student.
          </div>
        ) : null}
      </section>
      <section className="card-surface overflow-hidden">
        <div className="border-b border-slate-200 p-5">
          <h2 className="font-bold text-[#102a4c]">
            Date-wise attendance history
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="data-grid min-w-[46rem]">
            <thead>
              <tr>
                <th>Date</th>
                <th>Subject</th>
                <th>Period</th>
                <th>Status</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {records
                .filter(
                  (record: any) =>
                    record.attendance_session?.session_status === "final",
                )
                .map((record: any, index: number) => (
                  <tr key={index}>
                    <td>
                      {formatIndiaDate(
                        `${record.attendance_session?.attendance_date}T00:00:00+05:30`,
                      )}
                    </td>
                    <td>
                      {
                        record.attendance_session?.faculty_assignment?.subject
                          ?.subject_name
                      }
                    </td>
                    <td>{record.attendance_session?.period || "—"}</td>
                    <td>
                      <Badge
                        tone={
                          record.attendance_status === "P"
                            ? "green"
                            : record.attendance_status === "A"
                              ? "red"
                              : "amber"
                        }
                      >
                        {record.attendance_status}
                      </Badge>
                    </td>
                    <td>{record.remarks || "—"}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card-surface overflow-hidden">
        <div className="border-b border-slate-200 p-5">
          <h2 className="font-bold text-[#102a4c]">Follow-up history</h2>
        </div>
        {followups.length ? (
          <div className="divide-y divide-slate-100">
            {followups.map((item: any, index: number) => (
              <article key={index} className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={
                      item.followup_status === "Resolved" ? "green" : "amber"
                    }
                  >
                    {item.followup_status}
                  </Badge>
                  <span className="text-sm font-semibold">
                    {item.faculty_assignment?.subject?.subject_name}
                  </span>
                  <span className="ml-auto text-xs text-slate-500">
                    {formatIndiaDate(item.updated_at)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  {item.remarks || "No remarks"}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-slate-500">
            No follow-up history.
          </div>
        )}
      </section>
    </div>
  );
}
function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[.65rem] font-bold tracking-wide text-slate-500 uppercase">
        {label}
      </p>
      <div className="mt-1 text-sm font-semibold text-slate-900">{value}</div>
    </div>
  );
}
