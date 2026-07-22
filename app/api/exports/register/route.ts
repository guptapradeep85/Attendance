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
export async function GET(request: NextRequest) {
  const assignmentFilter = request.nextUrl.searchParams.get("assignment");
  const { supabase, profile } = await requireActiveAccount();
  const db = supabase as any;
  let assignmentQuery = db
    .from("faculty_assignments")
    .select(
      "id,subject:subjects(subject_code,subject_name),class_group:class_groups(id,year_level,semester,section_name,lab_group_name,academic_session:academic_sessions(name))",
    )
    .eq("is_active", true);
  if (assignmentFilter)
    assignmentQuery = assignmentQuery.eq("id", assignmentFilter);
  const { data: assignments = [] } = await assignmentQuery;
  if (!assignments.length)
    return new Response("No assignments available", { status: 404 });
  const workbook = createAttendanceWorkbook();
  for (const assignment of assignments) {
    const [
      { data: sessions = [] },
      { data: enrollments = [] },
      { data: followups = [] },
    ] = await Promise.all([
      db
        .from("attendance_sessions")
        .select(
          "id,attendance_date,period,session_status,attendance_records(enrollment_id,attendance_status)",
        )
        .eq("faculty_assignment_id", assignment.id)
        .eq("session_status", "final")
        .order("attendance_date"),
      db
        .from("enrollments")
        .select(
          "id,serial_number,sub_batch,student:students(id,roll_number,name,admission_type)",
        )
        .eq("class_group_id", assignment.class_group?.id)
        .eq("active", true)
        .order("serial_number"),
      db
        .from("followups")
        .select("student_id,followup_status,remarks,contacted_at")
        .eq("faculty_assignment_id", assignment.id),
    ]);
    const suffix =
      assignments.length > 1
        ? ` ${assignment.subject?.subject_code} ${(assignment.class_group?.lab_group_name || assignment.class_group?.section_name || "").slice(0, 8)}`
        : "";
    const register = workbook.addWorksheet(
      `Attendance Register${suffix}`.slice(0, 31),
    );
    const details = [
      `Faculty: ${profile.full_name} · Academic Session: ${assignment.class_group?.academic_session?.name || "—"}`,
      `Subject: ${assignment.subject?.subject_name} (${assignment.subject?.subject_code}) · Class: ${assignment.class_group?.lab_group_name || assignment.class_group?.section_name}`,
    ];
    const headerRow = addInstitutionHeader(
      register,
      7 + sessions.length,
      "Complete Subject Attendance Register",
      details,
    );
    const headers = [
      "Sl.",
      "Roll Number",
      "Student Name",
      "Batch",
      ...sessions.map(
        (session: any) =>
          `${session.attendance_date}${session.period ? ` ${session.period}` : ""}`,
      ),
      "P",
      "PC",
      "A",
      "Present",
      "Conducted",
      "%",
    ];
    register.getRow(headerRow).values = headers;
    styleHeader(register.getRow(headerRow));
    enrollments.forEach((enrollment: any, index: number) => {
      const rowIndex = headerRow + 1 + index;
      const row = register.getRow(rowIndex);
      const statuses = sessions.map(
        (session: any) =>
          (session.attendance_records || []).find(
            (record: any) => record.enrollment_id === enrollment.id,
          )?.attendance_status || "",
      );
      row.values = [
        enrollment.serial_number || index + 1,
        enrollment.student?.roll_number,
        enrollment.student?.name,
        enrollment.sub_batch || "",
        ...statuses,
      ];
      statuses.forEach((status: string, statusIndex: number) => {
        if (status) styleStatus(row.getCell(5 + statusIndex), status);
      });
      const firstStatusCol = 5;
      const lastStatusCol = 4 + sessions.length;
      const pCol = lastStatusCol + 1;
      row.getCell(pCol).value = {
        formula: `COUNTIF(${register.getCell(rowIndex, firstStatusCol).address}:${register.getCell(rowIndex, lastStatusCol).address},"P")`,
      };
      row.getCell(pCol + 1).value = {
        formula: `COUNTIF(${register.getCell(rowIndex, firstStatusCol).address}:${register.getCell(rowIndex, lastStatusCol).address},"PC")`,
      };
      row.getCell(pCol + 2).value = {
        formula: `COUNTIF(${register.getCell(rowIndex, firstStatusCol).address}:${register.getCell(rowIndex, lastStatusCol).address},"A")`,
      };
      row.getCell(pCol + 3).value = {
        formula: `${register.getCell(rowIndex, pCol).address}+${register.getCell(rowIndex, pCol + 1).address}`,
      };
      row.getCell(pCol + 4).value = {
        formula: `COUNTA(${register.getCell(rowIndex, firstStatusCol).address}:${register.getCell(rowIndex, lastStatusCol).address})`,
      };
      row.getCell(pCol + 5).value = {
        formula: `IFERROR(${register.getCell(rowIndex, pCol + 3).address}/${register.getCell(rowIndex, pCol + 4).address},0)`,
      };
      row.getCell(pCol + 5).numFmt = "0.00%";
    });
    styleBody(
      register,
      headerRow + 1,
      headerRow + enrollments.length,
      headers.length,
    );
    finishSheet(register, headerRow, headers.length, [
      8,
      20,
      30,
      9,
      ...sessions.map(() => 13),
      8,
      8,
      8,
      10,
      11,
      12,
    ]);
    const summary = workbook.addWorksheet(
      `Student Summary${suffix}`.slice(0, 31),
    );
    const sh = addInstitutionHeader(
      summary,
      10,
      "Student Attendance Summary",
      details,
    );
    summary.getRow(sh).values = [
      "Roll Number",
      "Student Name",
      "Batch",
      "Conducted",
      "P",
      "PC",
      "Present",
      "A",
      "Attendance %",
      "Shortage %",
    ];
    styleHeader(summary.getRow(sh));
    const statusMap = new Map<string, string[]>();
    sessions.forEach((session: any) =>
      (session.attendance_records || []).forEach((record: any) => {
        const list = statusMap.get(record.enrollment_id) || [];
        list.push(record.attendance_status);
        statusMap.set(record.enrollment_id, list);
      }),
    );
    enrollments.forEach((enrollment: any, index: number) => {
      const statuses = statusMap.get(enrollment.id) || [];
      const P = statuses.filter((s) => s === "P").length;
      const PC = statuses.filter((s) => s === "PC").length;
      const A = statuses.filter((s) => s === "A").length;
      const row = summary.addRow([
        enrollment.student?.roll_number,
        enrollment.student?.name,
        enrollment.sub_batch || "",
        statuses.length,
        P,
        PC,
        P + PC,
        A,
        statuses.length ? (P + PC) / statuses.length : 0,
        statuses.length ? Math.max(0, 0.75 - (P + PC) / statuses.length) : 0,
      ]);
      row.getCell(9).numFmt = "0.00%";
      row.getCell(10).numFmt = "0.00%";
    });
    styleBody(summary, sh + 1, sh + enrollments.length, 10);
    finishSheet(summary, sh, 10, [20, 30, 9, 12, 8, 8, 10, 8, 15, 13]);
    const below = workbook.addWorksheet(`Below 75${suffix}`.slice(0, 31));
    const bh = addInstitutionHeader(below, 9, "Students Below 75%", details);
    below.getRow(bh).values = [
      "Roll Number",
      "Student Name",
      "Conducted",
      "P",
      "PC",
      "Present",
      "A",
      "Attendance %",
      "Shortage %",
    ];
    styleHeader(below.getRow(bh));
    enrollments.forEach((enrollment: any) => {
      const statuses = statusMap.get(enrollment.id) || [];
      const P = statuses.filter((s) => s === "P").length;
      const PC = statuses.filter((s) => s === "PC").length;
      const A = statuses.filter((s) => s === "A").length;
      const pct = statuses.length ? (P + PC) / statuses.length : 0;
      if (statuses.length && pct < 0.75) {
        const row = below.addRow([
          enrollment.student?.roll_number,
          enrollment.student?.name,
          statuses.length,
          P,
          PC,
          P + PC,
          A,
          pct,
          0.75 - pct,
        ]);
        row.getCell(8).numFmt = "0.00%";
        row.getCell(9).numFmt = "0.00%";
      }
    });
    styleBody(below, bh + 1, below.rowCount, 9);
    finishSheet(below, bh, 9, [20, 30, 12, 8, 8, 10, 8, 15, 13]);
    const absent = workbook.addWorksheet(`Absent Last 2${suffix}`.slice(0, 31));
    const ah = addInstitutionHeader(
      absent,
      6,
      "Absent in Last Two Finalized Classes",
      details,
    );
    absent.getRow(ah).values = [
      "Roll Number",
      "Student Name",
      "First Date",
      "Second Date",
      "Consecutive Absences",
      "Follow-up Status",
    ];
    styleHeader(absent.getRow(ah));
    const lastTwo = sessions.slice(-2);
    if (lastTwo.length === 2)
      enrollments.forEach((enrollment: any) => {
        const states = lastTwo.map(
          (session: any) =>
            (session.attendance_records || []).find(
              (r: any) => r.enrollment_id === enrollment.id,
            )?.attendance_status,
        );
        if (states[0] === "A" && states[1] === "A") {
          const followup = followups.find(
            (item: any) => item.student_id === enrollment.student?.id,
          );
          absent.addRow([
            enrollment.student?.roll_number,
            enrollment.student?.name,
            lastTwo[0].attendance_date,
            lastTwo[1].attendance_date,
            2,
            followup?.followup_status || "Pending",
          ]);
        }
      });
    styleBody(absent, ah + 1, absent.rowCount, 6);
    finishSheet(absent, ah, 6, [20, 30, 16, 16, 20, 22]);
    const master = workbook.addWorksheet(
      `Student Master${suffix}`.slice(0, 31),
    );
    const mh = addInstitutionHeader(master, 6, "Student Master", details);
    master.getRow(mh).values = [
      "Sl.",
      "Roll Number",
      "Student Name",
      "Batch",
      "Admission Type",
      "Active",
    ];
    styleHeader(master.getRow(mh));
    enrollments.forEach((enrollment: any, index: number) =>
      master.addRow([
        enrollment.serial_number || index + 1,
        enrollment.student?.roll_number,
        enrollment.student?.name,
        enrollment.sub_batch || "",
        enrollment.student?.admission_type || "Regular",
        "Yes",
      ]),
    );
    styleBody(master, mh + 1, master.rowCount, 6);
    finishSheet(master, mh, 6, [8, 20, 30, 10, 18, 10]);
    const follow = workbook.addWorksheet(
      `Follow-up Report${suffix}`.slice(0, 31),
    );
    const fh = addInstitutionHeader(follow, 5, "Follow-up Report", details);
    follow.getRow(fh).values = [
      "Roll Number",
      "Student Name",
      "Status",
      "Remarks",
      "Contacted At",
    ];
    styleHeader(follow.getRow(fh));
    followups.forEach((item: any) => {
      const enrollment = enrollments.find(
        (e: any) => e.student?.id === item.student_id,
      );
      follow.addRow([
        enrollment?.student?.roll_number,
        enrollment?.student?.name,
        item.followup_status,
        item.remarks || "",
        item.contacted_at || "",
      ]);
    });
    styleBody(follow, fh + 1, follow.rowCount, 5);
    finishSheet(follow, fh, 5, [20, 30, 22, 40, 20]);
  }
  return workbookResponse(
    workbook,
    assignmentFilter
      ? "AKGEC_Complete_Subject_Register.xlsx"
      : "AKGEC_Combined_Attendance_Workbook.xlsx",
  );
}
