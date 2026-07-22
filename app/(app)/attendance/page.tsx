import type { Metadata } from "next";
import {
  AttendanceWorkspace,
  type AssignmentOption,
  type RosterStudent,
} from "@/components/attendance-workspace";
import { PageHeader } from "@/components/ui/page-header";
import { requireActiveAccount } from "@/lib/auth";

export const metadata: Metadata = { title: "Take attendance" };

export default async function AttendancePage() {
  const { supabase } = await requireActiveAccount();
  const db = supabase as any;
  const [
    { data: assignmentRows = [] },
    { data: enrollmentRows = [] },
    { data: sessionRows = [] },
  ] = await Promise.all([
    db
      .from("faculty_assignments")
      .select(
        "id,subject:subjects(subject_code,subject_name,subject_type),class_group:class_groups(id,year_level,semester,section_name,group_type,lab_group_name)",
      )
      .eq("is_active", true),
    db
      .from("enrollments")
      .select(
        "id,class_group_id,serial_number,sub_batch,student:students(id,roll_number,name)",
      )
      .eq("active", true)
      .order("serial_number"),
    db
      .from("attendance_sessions")
      .select(
        "id,faculty_assignment_id,attendance_date,period,lecture_number,start_time,end_time,topic,session_status,attendance_records(enrollment_id,attendance_status,remarks)",
      )
      .order("attendance_date", { ascending: false })
      .limit(80),
  ]);
  const assignments: AssignmentOption[] = assignmentRows.map((row: any) => ({
    id: row.id,
    subjectCode: row.subject?.subject_code,
    subjectName: row.subject?.subject_name,
    subjectType: row.subject?.subject_type,
    classGroupId: row.class_group?.id,
    yearLevel: row.class_group?.year_level,
    semester: row.class_group?.semester,
    sectionName: row.class_group?.section_name,
    displayGroup:
      row.class_group?.lab_group_name || row.class_group?.section_name,
    groupType: row.class_group?.group_type,
  }));
  const rosters: Record<string, RosterStudent[]> = {};
  enrollmentRows.forEach((row: any) => {
    (rosters[row.class_group_id] ??= []).push({
      enrollmentId: row.id,
      studentId: row.student?.id,
      rollNumber: row.student?.roll_number,
      name: row.student?.name,
      serialNumber: row.serial_number,
      subBatch: row.sub_batch,
    });
  });
  const sessions = sessionRows.map((row: any) => ({
    id: row.id,
    facultyAssignmentId: row.faculty_assignment_id,
    attendanceDate: row.attendance_date,
    period: row.period || "",
    lectureNumber: row.lecture_number || "",
    startTime: row.start_time || "",
    endTime: row.end_time || "",
    topic: row.topic || "",
    status: row.session_status,
    records: (row.attendance_records || []).map((record: any) => ({
      enrollmentId: record.enrollment_id,
      status: record.attendance_status,
      remarks: record.remarks || "",
    })),
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Take attendance"
        description="Select an assigned theory section or laboratory group. Save a draft at any point; final sessions require every eligible student to be marked."
      />
      <AttendanceWorkspace
        assignments={assignments}
        rosters={rosters}
        sessions={sessions}
      />
    </div>
  );
}
