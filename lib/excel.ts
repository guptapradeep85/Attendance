import ExcelJS from "exceljs";
import { DEPARTMENT_NAME, INSTITUTION_NAME } from "@/lib/constants";

export const excelColors = {
  navy: "FF102A4C",
  blue: "FF2563EB",
  line: "FFD9E2EF",
  green: "FFDCFCE7",
  greenText: "FF166534",
  red: "FFFEE2E2",
  redText: "FF991B1B",
  amber: "FFFEF3C7",
  amberText: "FF92400E",
};

export function createAttendanceWorkbook() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "AKGEC Faculty Attendance Manager";
  workbook.company = INSTITUTION_NAME;
  workbook.created = new Date();
  return workbook;
}
export function addInstitutionHeader(
  sheet: ExcelJS.Worksheet,
  columns: number,
  title: string,
  details: string[] = [],
) {
  const end = sheet.getColumn(columns).letter;
  const lines = [INSTITUTION_NAME, DEPARTMENT_NAME, title, ...details];
  lines.forEach((line, index) => {
    const row = index + 1;
    sheet.mergeCells(`A${row}:${end}${row}`);
    const cell = sheet.getCell(row, 1);
    cell.value = line;
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.font = {
      bold: index < 3,
      size: index === 0 ? 14 : index === 2 ? 12 : 10,
      color: { argb: index === 2 ? excelColors.blue : excelColors.navy },
    };
    sheet.getRow(row).height = index === 0 ? 24 : 20;
  });
  return lines.length + 1;
}
export function styleHeader(row: ExcelJS.Row) {
  row.height = 28;
  row.eachCell((cell) => {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: excelColors.navy },
    };
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true,
    };
    cell.border = border();
  });
}
export function border(): Partial<ExcelJS.Borders> {
  const edge = { style: "thin" as const, color: { argb: excelColors.line } };
  return { top: edge, left: edge, bottom: edge, right: edge };
}
export function styleBody(
  sheet: ExcelJS.Worksheet,
  startRow: number,
  endRow: number,
  endColumn: number,
) {
  if (endRow < startRow) return;
  for (let row = startRow; row <= endRow; row += 1) {
    for (let column = 1; column <= endColumn; column += 1) {
      const cell = sheet.getCell(row, column);
      cell.border = border();
      cell.font = { size: 9 };
      cell.alignment = {
        vertical: "middle",
        wrapText: column === 3 || column === 4,
      };
    }
  }
}
export function styleStatus(cell: ExcelJS.Cell, status: string) {
  const palette =
    status === "P"
      ? [excelColors.green, excelColors.greenText]
      : status === "A"
        ? [excelColors.red, excelColors.redText]
        : [excelColors.amber, excelColors.amberText];
  cell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: palette[0] },
  };
  cell.font = { bold: true, color: { argb: palette[1] } };
  cell.alignment = { horizontal: "center", vertical: "middle" };
}
export function finishSheet(
  sheet: ExcelJS.Worksheet,
  headerRow: number,
  lastColumn: number,
  widths: number[],
) {
  sheet.views = [
    { state: "frozen", ySplit: headerRow, xSplit: Math.min(2, lastColumn) },
  ];
  sheet.autoFilter = {
    from: { row: headerRow, column: 1 },
    to: { row: headerRow, column: lastColumn },
  };
  widths.forEach((width, index) => {
    sheet.getColumn(index + 1).width = Math.min(42, width);
  });
  sheet.pageSetup = {
    orientation: lastColumn > 8 ? "landscape" : "portrait",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    paperSize: 9,
    margins: {
      left: 0.25,
      right: 0.25,
      top: 0.4,
      bottom: 0.4,
      header: 0.2,
      footer: 0.2,
    },
  };
  sheet.pageSetup.printTitlesRow = `${headerRow}:${headerRow}`;
}
export async function workbookResponse(
  workbook: ExcelJS.Workbook,
  fileName: string,
) {
  const buffer = await workbook.xlsx.writeBuffer();
  return new Response(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName.replace(/[^a-zA-Z0-9_.-]/g, "_")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
