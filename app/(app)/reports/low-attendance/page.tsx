import type { Metadata } from "next";
import {
  LowAttendanceReport,
  type LowRow,
} from "@/components/low-attendance-report";
import { PageHeader } from "@/components/ui/page-header";
import { requireActiveAccount } from "@/lib/auth";
export const metadata: Metadata = { title: "Low attendance" };
export default async function LowAttendancePage() {
  const { supabase } = await requireActiveAccount();
  const db = supabase as any;
  const { data: summaries = [] } = await db
    .from("attendance_summary")
    .select(
      "faculty_assignment_id,enrollment_id,p_count,pc_count,a_count,conducted,attendance_percentage",
    );
  const assignmentIds = [
    ...new Set(summaries.map((row: any) => row.faculty_assignment_id)),
  ];
  const enrollmentIds = [
    ...new Set(summaries.map((row: any) => row.enrollment_id)),
  ];
  const [{ data: assignments = [] }, { data: enrollments = [] }] =
    await Promise.all([
      assignmentIds.length
        ? db
            .from("faculty_assignments")
            .select(
              "id,subject:subjects(subject_code,subject_name),class_group:class_groups(year_level,section_name,lab_group_name)",
            )
            .in("id", assignmentIds)
        : { data: [] },
      enrollmentIds.length
        ? db
            .from("enrollments")
            .select("id,student:students(roll_number,name)")
            .in("id", enrollmentIds)
        : { data: [] },
    ]);
  const assignmentsById = new Map(
    assignments.map((item: any) => [item.id, item]),
  );
  const enrollmentsById = new Map(
    enrollments.map((item: any) => [item.id, item]),
  );
  const rows: LowRow[] = summaries.map((row: any) => {
    const assignment: any = assignmentsById.get(row.faculty_assignment_id);
    const enrollment: any = enrollmentsById.get(row.enrollment_id);
    return {
      rollNumber: enrollment?.student?.roll_number || "",
      studentName: enrollment?.student?.name || "",
      yearLevel: assignment?.class_group?.year_level || "",
      group:
        assignment?.class_group?.lab_group_name ||
        assignment?.class_group?.section_name ||
        "",
      subjectCode: assignment?.subject?.subject_code || "",
      subjectName: assignment?.subject?.subject_name || "",
      conducted: Number(row.conducted),
      P: Number(row.p_count),
      PC: Number(row.pc_count),
      A: Number(row.a_count),
      percentage: Number(row.attendance_percentage),
    };
  });
  return (
    <div className="space-y-5">
      <PageHeader
        title="Low-attendance report"
        description="The default threshold is 75%. Present equals P + PC; shortage is threshold minus attendance percentage."
      />
      <LowAttendanceReport rows={rows} />
    </div>
  );
}
