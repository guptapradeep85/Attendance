import type { Metadata } from "next";
import { HistoryTable, type HistoryRow } from "@/components/history-table";
import { PageHeader } from "@/components/ui/page-header";
import { requireActiveAccount } from "@/lib/auth";
export const metadata: Metadata = { title: "Attendance history" };
export default async function HistoryPage() {
  const { supabase } = await requireActiveAccount();
  const db = supabase as any;
  const { data = [] } = await db
    .from("attendance_sessions")
    .select(
      "id,faculty_assignment_id,attendance_date,period,session_status,faculty_assignment:faculty_assignments(subject:subjects(subject_code,subject_name),class_group:class_groups(section_name,lab_group_name),faculty:profiles(full_name)),attendance_records(attendance_status)",
    )
    .order("attendance_date", { ascending: false })
    .limit(500);
  const rows: HistoryRow[] = data.map((session: any) => {
    const statuses = session.attendance_records || [];
    const P = statuses.filter(
      (record: any) => record.attendance_status === "P",
    ).length;
    const PC = statuses.filter(
      (record: any) => record.attendance_status === "PC",
    ).length;
    const A = statuses.filter(
      (record: any) => record.attendance_status === "A",
    ).length;
    const total = P + PC + A;
    return {
      id: session.id,
      assignmentId: session.faculty_assignment_id,
      date: session.attendance_date,
      subjectCode: session.faculty_assignment?.subject?.subject_code || "",
      subjectName: session.faculty_assignment?.subject?.subject_name || "",
      group:
        session.faculty_assignment?.class_group?.lab_group_name ||
        session.faculty_assignment?.class_group?.section_name ||
        "",
      period: session.period || "",
      faculty: session.faculty_assignment?.faculty?.full_name || "",
      P,
      PC,
      A,
      total,
      percentage: total ? ((P + PC) / total) * 100 : 0,
      status: session.session_status,
    };
  });
  return (
    <div className="space-y-5">
      <PageHeader
        title="Attendance history"
        description="Search, review, edit, duplicate, export, or remove authorized attendance sessions. Deletions are confirmed and audited."
      />
      <HistoryTable rows={rows} />
    </div>
  );
}
