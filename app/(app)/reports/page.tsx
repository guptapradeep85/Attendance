import type { Metadata } from "next";
import Link from "next/link";
import { ClockAlert, TriangleAlert, UserRoundSearch } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireActiveAccount } from "@/lib/auth";
export const metadata: Metadata = { title: "Student reports" };
export default async function ReportsPage() {
  const { supabase } = await requireActiveAccount();
  const db = supabase as any;
  const { data: summaries = [] } = await db
    .from("attendance_summary")
    .select(
      "student_id,p_count,pc_count,a_count,conducted,present_count,attendance_percentage",
    );
  const studentIds = [...new Set(summaries.map((row: any) => row.student_id))];
  const { data: students = [] } = studentIds.length
    ? await db
        .from("students")
        .select("id,roll_number,name")
        .in("id", studentIds)
    : { data: [] };
  const aggregates = new Map<string, any>();
  summaries.forEach((row: any) => {
    const item = aggregates.get(row.student_id) || {
      P: 0,
      PC: 0,
      A: 0,
      conducted: 0,
    };
    item.P += Number(row.p_count);
    item.PC += Number(row.pc_count);
    item.A += Number(row.a_count);
    item.conducted += Number(row.conducted);
    aggregates.set(row.student_id, item);
  });
  return (
    <div className="space-y-5">
      <PageHeader
        title="Student reports"
        description="Open a student profile for subject-wise totals, date history, consecutive absences, and follow-up history."
      />
      <section className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/reports/low-attendance"
          className="card-surface flex items-start gap-4 p-5 hover:border-blue-300"
        >
          <span className="rounded-xl bg-red-50 p-3 text-red-700">
            <TriangleAlert className="size-5" />
          </span>
          <div>
            <h2 className="font-bold text-[#102a4c]">Low-attendance report</h2>
            <p className="mt-1 text-sm text-slate-600">
              Configurable threshold with CSV, Excel, and print.
            </p>
          </div>
        </Link>
        <Link
          href="/reports/absent-last-two"
          className="card-surface flex items-start gap-4 p-5 hover:border-blue-300"
        >
          <span className="rounded-xl bg-amber-50 p-3 text-amber-800">
            <ClockAlert className="size-5" />
          </span>
          <div>
            <h2 className="font-bold text-[#102a4c]">Absent in last two</h2>
            <p className="mt-1 text-sm text-slate-600">
              Consecutive finalized-class absence and follow-ups.
            </p>
          </div>
        </Link>
      </section>
      <section className="card-surface overflow-hidden">
        <div className="border-b border-slate-200 p-5">
          <h2 className="font-bold text-[#102a4c]">
            Student attendance summary
          </h2>
        </div>
        {students.length ? (
          <div className="overflow-x-auto">
            <table className="data-grid min-w-[44rem]">
              <thead>
                <tr>
                  <th>Roll number</th>
                  <th>Student</th>
                  <th>Conducted</th>
                  <th>P</th>
                  <th>PC</th>
                  <th>A</th>
                  <th>Overall</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {students.map((student: any) => {
                  const item = aggregates.get(student.id) || {
                    P: 0,
                    PC: 0,
                    A: 0,
                    conducted: 0,
                  };
                  const percentage = item.conducted
                    ? ((item.P + item.PC) / item.conducted) * 100
                    : 0;
                  return (
                    <tr key={student.id}>
                      <td className="font-mono-data text-xs font-semibold">
                        {student.roll_number}
                      </td>
                      <td>{student.name}</td>
                      <td>{item.conducted}</td>
                      <td className="text-green-700">{item.P}</td>
                      <td className="text-amber-700">{item.PC}</td>
                      <td className="text-red-700">{item.A}</td>
                      <td className="font-mono-data font-bold">
                        {percentage.toFixed(1)}%
                      </td>
                      <td className="text-right">
                        <Link
                          href={`/students/${student.id}`}
                          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700"
                        >
                          <UserRoundSearch className="size-4" />
                          View profile
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={UserRoundSearch}
            title="No finalized attendance"
            description="Student summary rows appear after at least one attendance session is finalized."
          />
        )}
      </section>
    </div>
  );
}
