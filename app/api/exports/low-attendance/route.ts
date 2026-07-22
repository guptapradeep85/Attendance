import type { NextRequest } from "next/server";
import { requireActiveAccount } from "@/lib/auth";
import {
  addInstitutionHeader,
  createAttendanceWorkbook,
  finishSheet,
  styleBody,
  styleHeader,
  workbookResponse,
} from "@/lib/excel";
export async function GET(request: NextRequest) {
  const threshold = Math.min(
    100,
    Math.max(1, Number(request.nextUrl.searchParams.get("threshold") || 75)),
  );
  const { supabase, profile } = await requireActiveAccount();
  const db = supabase as any;
  const { data: summaries = [] } = await db
    .from("attendance_summary")
    .select(
      "faculty_assignment_id,enrollment_id,p_count,pc_count,a_count,conducted,attendance_percentage",
    )
    .lt("attendance_percentage", threshold);
  const assignmentIds = [
    ...new Set(summaries.map((r: any) => r.faculty_assignment_id)),
  ];
  const enrollmentIds = [
    ...new Set(summaries.map((r: any) => r.enrollment_id)),
  ];
  const [{ data: assignments = [] }, { data: enrollments = [] }] =
    await Promise.all([
      assignmentIds.length
        ? db
            .from("faculty_assignments")
            .select(
              "id,subject:subjects(subject_code,subject_name),class_group:class_groups(year_level,section_name,lab_group_name,academic_session:academic_sessions(name))",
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
  const aMap = new Map(assignments.map((a: any) => [a.id, a]));
  const eMap = new Map(enrollments.map((e: any) => [e.id, e]));
  const workbook = createAttendanceWorkbook();
  const sheet = workbook.addWorksheet("Low Attendance");
  const h = addInstitutionHeader(
    sheet,
    13,
    `Low-Attendance Report (below ${threshold}%)`,
    [`Faculty: ${profile.full_name}`],
  );
  sheet.getRow(h).values = [
    "Roll Number",
    "Student Name",
    "Year",
    "Class",
    "Subject Code",
    "Subject Name",
    "Conducted",
    "P",
    "PC",
    "Present",
    "A",
    "Attendance %",
    "Shortage %",
  ];
  styleHeader(sheet.getRow(h));
  summaries
    .sort(
      (a: any, b: any) =>
        Number(a.attendance_percentage) - Number(b.attendance_percentage),
    )
    .forEach((row: any) => {
      const a: any = aMap.get(row.faculty_assignment_id);
      const e: any = eMap.get(row.enrollment_id);
      const out = sheet.addRow([
        e?.student?.roll_number,
        e?.student?.name,
        a?.class_group?.year_level,
        a?.class_group?.lab_group_name || a?.class_group?.section_name,
        a?.subject?.subject_code,
        a?.subject?.subject_name,
        row.conducted,
        row.p_count,
        row.pc_count,
        Number(row.p_count) + Number(row.pc_count),
        row.a_count,
        Number(row.attendance_percentage) / 100,
        (threshold - Number(row.attendance_percentage)) / 100,
      ]);
      out.getCell(12).numFmt = "0.00%";
      out.getCell(13).numFmt = "0.00%";
    });
  styleBody(sheet, h + 1, sheet.rowCount, 13);
  finishSheet(sheet, h, 13, [20, 30, 13, 18, 16, 30, 12, 8, 8, 10, 8, 15, 13]);
  return workbookResponse(
    workbook,
    `AKGEC_Low_Attendance_below_${threshold}.xlsx`,
  );
}
