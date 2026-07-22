import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import {
  AbsentLastTwoReport,
  type AbsentRow,
} from "@/components/absent-last-two-report";
import { buttonVariants } from "@/components/ui/button";
import { PrintButton } from "@/components/print-button";
import { PageHeader } from "@/components/ui/page-header";
import { requireActiveAccount } from "@/lib/auth";

export const metadata: Metadata = { title: "Absent in last two" };

export default async function AbsentLastTwoPage() {
  const { supabase } = await requireActiveAccount();
  const db = supabase as any;
  const [
    { data: assignments = [] },
    { data: sessions = [] },
    { data: summaries = [] },
    { data: followups = [] },
  ] = await Promise.all([
    db
      .from("faculty_assignments")
      .select(
        "id,subject:subjects(subject_code,subject_name),class_group:class_groups(section_name,lab_group_name)",
      )
      .eq("is_active", true),
    db
      .from("attendance_sessions")
      .select(
        "id,faculty_assignment_id,attendance_date,session_status,attendance_records(attendance_status,enrollment:enrollments(student:students(id,roll_number,name)))",
      )
      .eq("session_status", "final")
      .order("attendance_date", { ascending: false }),
    db
      .from("attendance_summary")
      .select("faculty_assignment_id,student_id,attendance_percentage"),
    db
      .from("followups")
      .select("student_id,faculty_assignment_id,followup_status,remarks"),
  ]);

  const summaryMap = new Map<string, number>(
    summaries.map((row: any) => [
      `${row.faculty_assignment_id}:${row.student_id}`,
      Number(row.attendance_percentage),
    ]),
  );
  const followupMap = new Map<string, any>(
    followups.map((row: any) => [
      `${row.faculty_assignment_id}:${row.student_id}`,
      row,
    ]),
  );
  const rows: AbsentRow[] = [];
  const insufficient: string[] = [];

  assignments.forEach((assignment: any) => {
    const recent = sessions
      .filter((session: any) => session.faculty_assignment_id === assignment.id)
      .slice(0, 2);
    if (recent.length < 2) {
      insufficient.push(
        `${assignment.subject?.subject_code} · ${assignment.class_group?.lab_group_name || assignment.class_group?.section_name}`,
      );
      return;
    }

    const firstByStudent = new Map<string, any>(
      (recent[1].attendance_records || []).map((record: any) => [
        record.enrollment?.student?.id,
        record,
      ]),
    );
    (recent[0].attendance_records || []).forEach((latest: any) => {
      const student = latest.enrollment?.student;
      const previous = firstByStudent.get(student?.id);
      if (
        !student ||
        latest.attendance_status !== "A" ||
        previous?.attendance_status !== "A"
      ) {
        return;
      }

      const allStudentStatuses = sessions
        .filter(
          (session: any) => session.faculty_assignment_id === assignment.id,
        )
        .map(
          (session: any) =>
            (session.attendance_records || []).find(
              (record: any) => record.enrollment?.student?.id === student.id,
            )?.attendance_status,
        );
      let consecutive = 0;
      for (const status of allStudentStatuses) {
        if (status !== "A") break;
        consecutive += 1;
      }

      const followup = followupMap.get(`${assignment.id}:${student.id}`);
      rows.push({
        studentId: student.id,
        assignmentId: assignment.id,
        rollNumber: student.roll_number,
        studentName: student.name,
        group:
          assignment.class_group?.lab_group_name ||
          assignment.class_group?.section_name,
        subjectCode: assignment.subject?.subject_code,
        subjectName: assignment.subject?.subject_name,
        firstDate: recent[1].attendance_date,
        secondDate: recent[0].attendance_date,
        percentage: summaryMap.get(`${assignment.id}:${student.id}`) || 0,
        consecutive,
        followupStatus: followup?.followup_status || "Pending",
        remarks: followup?.remarks || "",
      });
    });
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Absent in last two classes"
        description="Only finalized sessions are considered. PC is present in college and never counts as absent."
        actions={
          <>
            <PrintButton />
            <Link
              href="/api/exports/absent-last-two"
              className={buttonVariants({ variant: "secondary" })}
            >
              <Download className="size-4" />
              Export Excel
            </Link>
          </>
        }
      />
      <AbsentLastTwoReport rows={rows} insufficientAssignments={insufficient} />
    </div>
  );
}
