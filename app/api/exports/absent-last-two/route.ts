import { requireActiveAccount } from "@/lib/auth";
import {
  addInstitutionHeader,
  createAttendanceWorkbook,
  finishSheet,
  styleBody,
  styleHeader,
  workbookResponse,
} from "@/lib/excel";

export async function GET() {
  const { supabase, profile } = await requireActiveAccount();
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
        "id,faculty_assignment_id,attendance_date,attendance_records(attendance_status,enrollment:enrollments(student:students(id,roll_number,name)))",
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
  const workbook = createAttendanceWorkbook();
  const sheet = workbook.addWorksheet("Absent Last Two");
  const headerRow = addInstitutionHeader(
    sheet,
    12,
    "Absent in Last Two Finalized Classes",
    [
      `Generated for: ${profile.full_name}`,
      "PC is treated as present and never as absent.",
    ],
  );
  sheet.getRow(headerRow).values = [
    "Roll Number",
    "Student Name",
    "Class / Batch",
    "Subject Code",
    "Subject Name",
    "First Date",
    "Second Date",
    "Consecutive Absences",
    "Attendance %",
    "Follow-up Status",
    "Remarks",
    "Evaluation",
  ];
  styleHeader(sheet.getRow(headerRow));

  assignments.forEach((assignment: any) => {
    const recent = sessions
      .filter((session: any) => session.faculty_assignment_id === assignment.id)
      .slice(0, 2);
    if (recent.length < 2) return;
    const previousByStudent = new Map<string, any>(
      (recent[1].attendance_records || []).map((record: any) => [
        record.enrollment?.student?.id,
        record,
      ]),
    );

    (recent[0].attendance_records || []).forEach((latest: any) => {
      const student = latest.enrollment?.student;
      const previous = previousByStudent.get(student?.id);
      if (
        !student ||
        latest.attendance_status !== "A" ||
        previous?.attendance_status !== "A"
      ) {
        return;
      }
      const statuses = sessions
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
      for (const status of statuses) {
        if (status !== "A") break;
        consecutive += 1;
      }
      const followup = followupMap.get(`${assignment.id}:${student.id}`);
      const row = sheet.addRow([
        student.roll_number,
        student.name,
        assignment.class_group?.lab_group_name ||
          assignment.class_group?.section_name,
        assignment.subject?.subject_code,
        assignment.subject?.subject_name,
        recent[1].attendance_date,
        recent[0].attendance_date,
        consecutive,
        (summaryMap.get(`${assignment.id}:${student.id}`) || 0) / 100,
        followup?.followup_status || "Pending",
        followup?.remarks || "",
        "Absent in both latest finalized sessions",
      ]);
      row.getCell(9).numFmt = "0.00%";
    });
  });

  styleBody(sheet, headerRow + 1, sheet.rowCount, 12);
  finishSheet(
    sheet,
    headerRow,
    12,
    [20, 30, 18, 16, 32, 14, 14, 20, 15, 22, 38, 34],
  );
  return workbookResponse(workbook, "AKGEC_Absent_Last_Two.xlsx");
}
