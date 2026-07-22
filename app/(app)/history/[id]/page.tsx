import { notFound } from "next/navigation";
import Link from "next/link";
import { Download, Pencil } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { requireActiveAccount } from "@/lib/auth";
import { formatIndiaDate } from "@/lib/constants";
export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireActiveAccount();
  const db = supabase as any;
  const { data: session } = await db
    .from("attendance_sessions")
    .select(
      "id,attendance_date,period,lecture_number,start_time,end_time,topic,session_status,created_at,updated_at,faculty_assignment:faculty_assignments(subject:subjects(subject_code,subject_name),class_group:class_groups(year_level,semester,section_name,lab_group_name),faculty:profiles(full_name)),attendance_records(attendance_status,remarks,enrollment:enrollments(serial_number,sub_batch,student:students(roll_number,name)))",
    )
    .eq("id", id)
    .maybeSingle();
  if (!session) notFound();
  const records = [...(session.attendance_records || [])].sort(
    (a: any, b: any) =>
      (a.enrollment?.serial_number || 9999) -
      (b.enrollment?.serial_number || 9999),
  );
  const counts = {
    P: records.filter((r: any) => r.attendance_status === "P").length,
    PC: records.filter((r: any) => r.attendance_status === "PC").length,
    A: records.filter((r: any) => r.attendance_status === "A").length,
  };
  const total = counts.P + counts.PC + counts.A;
  return (
    <div className="space-y-5">
      <PageHeader
        title={`${session.faculty_assignment?.subject?.subject_name} attendance`}
        description={`${formatIndiaDate(`${session.attendance_date}T00:00:00+05:30`)} · ${session.faculty_assignment?.class_group?.lab_group_name || session.faculty_assignment?.class_group?.section_name}`}
        actions={
          <>
            <Link
              href={`/attendance?session=${session.id}`}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold"
            >
              <Pencil className="size-4" />
              Edit
            </Link>
            <Link
              href={`/api/exports/session?id=${session.id}`}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white"
            >
              <Download className="size-4" />
              Excel
            </Link>
            <PrintButton />
          </>
        }
      />
      <section className="card-surface p-5">
        <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4 lg:grid-cols-8">
          <Info
            label="Subject code"
            value={session.faculty_assignment?.subject?.subject_code}
          />
          <Info
            label="Year / semester"
            value={`${session.faculty_assignment?.class_group?.year_level} · ${session.faculty_assignment?.class_group?.semester}`}
          />
          <Info label="Period" value={session.period || "—"} />
          <Info label="Lecture" value={session.lecture_number || "—"} />
          <Info
            label="Faculty"
            value={session.faculty_assignment?.faculty?.full_name}
          />
          <Info
            label="Status"
            value={
              <Badge
                tone={session.session_status === "final" ? "green" : "amber"}
              >
                {session.session_status}
              </Badge>
            }
          />
          <Info
            label="Time"
            value={
              session.start_time
                ? `${session.start_time.slice(0, 5)}–${session.end_time?.slice(0, 5) || ""}`
                : "—"
            }
          />
          <Info label="Topic" value={session.topic || "—"} />
        </div>
      </section>
      <section className="grid grid-cols-4 gap-3">
        {[
          ["P", counts.P, "text-green-700"],
          ["PC", counts.PC, "text-amber-700"],
          ["A", counts.A, "text-red-700"],
          [
            "Attendance",
            `${total ? (((counts.P + counts.PC) / total) * 100).toFixed(1) : "0.0"}%`,
            "text-blue-800",
          ],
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
        <div className="overflow-x-auto">
          <table className="data-grid min-w-[42rem]">
            <thead>
              <tr>
                <th>Sl.</th>
                <th>Roll number</th>
                <th>Student</th>
                <th>Batch</th>
                <th>Status</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record: any, index: number) => (
                <tr key={record.enrollment?.student?.roll_number}>
                  <td>{record.enrollment?.serial_number || index + 1}</td>
                  <td className="font-mono-data text-xs font-semibold">
                    {record.enrollment?.student?.roll_number}
                  </td>
                  <td>{record.enrollment?.student?.name}</td>
                  <td>{record.enrollment?.sub_batch || "—"}</td>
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
    </div>
  );
}
function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[.65rem] font-bold tracking-wide text-slate-500 uppercase">
        {label}
      </p>
      <div className="mt-1 font-semibold text-slate-900">{value}</div>
    </div>
  );
}
