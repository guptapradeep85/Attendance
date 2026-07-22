import type { NextRequest } from "next/server";
import { requireActiveAccount } from "@/lib/auth";
import {
  addInstitutionHeader,
  createAttendanceWorkbook,
  finishSheet,
  styleBody,
  styleHeader,
  styleStatus,
  workbookResponse,
} from "@/lib/excel";
import { formatIndiaDate } from "@/lib/constants";
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return new Response("Session id is required", { status: 400 });
  const { supabase, profile } = await requireActiveAccount();
  const db = supabase as any;
  const { data: session } = await db
    .from("attendance_sessions")
    .select(
      "id,attendance_date,period,lecture_number,start_time,end_time,topic,session_status,faculty_assignment:faculty_assignments(subject:subjects(subject_code,subject_name),class_group:class_groups(year_level,semester,section_name,lab_group_name,academic_session:academic_sessions(name)),faculty:profiles(full_name)),attendance_records(attendance_status,remarks,enrollment:enrollments(serial_number,sub_batch,student:students(roll_number,name)))",
    )
    .eq("id", id)
    .maybeSingle();
  if (!session) return new Response("Session not found", { status: 404 });
  const records = [...(session.attendance_records || [])].sort(
    (a: any, b: any) =>
      (a.enrollment?.serial_number || 9999) -
      (b.enrollment?.serial_number || 9999),
  );
  const workbook = createAttendanceWorkbook();
  const sheet = workbook.addWorksheet("Session Attendance");
  const group = session.faculty_assignment?.class_group;
  const headerRow = addInstitutionHeader(
    sheet,
    7,
    "Session-wise Attendance Sheet",
    [
      `Academic Session: ${group?.academic_session?.name || "—"} · ${group?.year_level || "—"} · Semester ${group?.semester || "—"}`,
      `Subject: ${session.faculty_assignment?.subject?.subject_name} (${session.faculty_assignment?.subject?.subject_code}) · Class: ${group?.lab_group_name || group?.section_name}`,
      `Date: ${formatIndiaDate(`${session.attendance_date}T00:00:00+05:30`)} · Period: ${session.period || "—"} · Faculty: ${session.faculty_assignment?.faculty?.full_name || profile.full_name}`,
    ],
  );
  sheet.getRow(headerRow).values = [
    "Sl. No.",
    "Roll Number",
    "Student Name",
    "Batch",
    "Status",
    "Remarks",
    "Signature",
  ];
  styleHeader(sheet.getRow(headerRow));
  records.forEach((record: any, index: number) => {
    const row = sheet.getRow(headerRow + 1 + index);
    row.values = [
      record.enrollment?.serial_number || index + 1,
      record.enrollment?.student?.roll_number,
      record.enrollment?.student?.name,
      record.enrollment?.sub_batch || "",
      record.attendance_status,
      record.remarks || "",
      "",
    ];
    styleStatus(row.getCell(5), record.attendance_status);
  });
  styleBody(sheet, headerRow + 1, headerRow + records.length, 7);
  const summaryRow = headerRow + records.length + 2;
  const P = records.filter((r: any) => r.attendance_status === "P").length;
  const PC = records.filter((r: any) => r.attendance_status === "PC").length;
  const A = records.filter((r: any) => r.attendance_status === "A").length;
  sheet.mergeCells(`A${summaryRow}:C${summaryRow}`);
  sheet.getCell(summaryRow, 1).value =
    `P: ${P}    PC: ${PC}    A: ${A}    Total: ${records.length}    Attendance: ${records.length ? (((P + PC) / records.length) * 100).toFixed(2) : "0.00"}%`;
  sheet.getCell(summaryRow, 1).font = {
    bold: true,
    color: { argb: "FF102A4C" },
  };
  sheet.mergeCells(`E${summaryRow + 3}:G${summaryRow + 3}`);
  sheet.getCell(summaryRow + 3, 5).value = "Faculty Signature";
  sheet.getCell(summaryRow + 3, 5).alignment = { horizontal: "center" };
  finishSheet(sheet, headerRow, 7, [10, 20, 32, 10, 12, 28, 18]);
  return workbookResponse(
    workbook,
    `AKGEC_${session.faculty_assignment?.subject?.subject_code}_${group?.lab_group_name || group?.section_name}_${session.attendance_date}.xlsx`,
  );
}
