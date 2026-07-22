import ExcelJS from "exceljs";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireActiveAccount } from "@/lib/auth";
import { DEPARTMENT_NAME, INSTITUTION_NAME } from "@/lib/constants";

const rosterHeaders = [
  "Serial Number",
  "Roll Number",
  "Student Name",
  "University Roll Number",
  "Admission Number",
  "Year",
  "Semester",
  "Branch",
  "Section",
  "Batch",
  "Admission Type",
  "Email",
  "Phone",
  "Active Status",
];

export async function GET(request: NextRequest) {
  await requireActiveAccount();
  const requestedKind = request.nextUrl.searchParams.get("kind") || "student";
  const kind = ["student", "section", "lab", "subject"].includes(requestedKind)
    ? requestedKind
    : "student";
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "AKGEC Faculty Attendance Manager";
  const isSubject = kind === "subject";
  const headers = isSubject
    ? ["Year", "Sem", "Sub Code", "Subject Name", "Type"]
    : rosterHeaders;
  const title = isSubject
    ? "Subject Master Import Template"
    : kind === "lab"
      ? "Laboratory Batch Roster Import Template"
      : kind === "section"
        ? "Section Roster Import Template"
        : "Student Master Import Template";
  const sheet = workbook.addWorksheet(
    isSubject ? "Subject Master" : "Section Roster",
    {
      views: [
        { state: "frozen", ySplit: 5, xSplit: Math.min(2, headers.length) },
      ],
    },
  );
  const finalColumn = sheet.getColumn(headers.length).letter;
  for (const [row, value] of [
    [1, INSTITUTION_NAME],
    [2, DEPARTMENT_NAME],
    [3, title],
  ] as const) {
    sheet.mergeCells(`A${row}:${finalColumn}${row}`);
    const cell = sheet.getCell(row, 1);
    cell.value = value;
    cell.font = {
      bold: true,
      size: row === 1 ? 14 : 11,
      color: { argb: "FF102A4C" },
    };
    cell.alignment = { horizontal: "center" };
  }
  sheet.getRow(5).values = headers;
  sheet.getRow(5).eachCell((cell) => {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF102A4C" },
    };
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true,
    };
  });

  if (isSubject) {
    sheet.addRow(["2nd Year", "III", "BCS-301", "Data Structure", "Theory"]);
    for (let row = 6; row <= 250; row += 1) {
      sheet.getCell(row, 5).dataValidation = {
        type: "list",
        allowBlank: false,
        formulae: ['"Theory,Lab,Elective,Audit,Internship,Project"'],
      };
    }
    [15, 12, 16, 38, 18].forEach((width, index) => {
      sheet.getColumn(index + 1).width = width;
    });
  } else {
    sheet.addRow([
      1,
      "2300270120001",
      "Sample Student",
      "2300270120001",
      "ADM-001",
      "4th Year",
      "VII",
      "CS",
      "CS-1",
      kind === "lab" ? "A" : "",
      "Regular",
      "student@example.edu",
      "+919876543210",
      "Active",
    ]);
    for (let row = 6; row <= 500; row += 1) {
      sheet.getCell(row, 10).dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: ['"A,B,C,D"'],
      };
      sheet.getCell(row, 14).dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: ['"Active,Inactive"'],
      };
    }
    [14, 20, 28, 22, 18, 13, 12, 14, 16, 10, 17, 27, 18, 15].forEach(
      (width, index) => {
        sheet.getColumn(index + 1).width = width;
      },
    );
  }

  sheet.autoFilter = {
    from: { row: 5, column: 1 },
    to: { row: 5, column: headers.length },
  };
  sheet.pageSetup = {
    orientation: "landscape",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    paperSize: 9,
  };
  const fileNames: Record<string, string> = {
    student: "AKGEC_Student_Master_Template.xlsx",
    section: "AKGEC_Section_Roster_Template.xlsx",
    lab: "AKGEC_Lab_Batch_Roster_Template.xlsx",
    subject: "AKGEC_Subject_Master_Template.xlsx",
  };
  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(buffer as BodyInit, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileNames[kind]}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
