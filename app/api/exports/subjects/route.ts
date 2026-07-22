import { requireSuperAdmin } from "@/lib/auth";
import {
  addInstitutionHeader,
  createAttendanceWorkbook,
  finishSheet,
  styleBody,
  styleHeader,
  workbookResponse,
} from "@/lib/excel";

export async function GET() {
  const { supabase, profile } = await requireSuperAdmin();
  const { data: subjects = [], error } = await supabase
    .from("subjects")
    .select(
      "year_level,semester,subject_code,subject_name,subject_type,batch_based,is_active",
    )
    .order("year_level")
    .order("semester")
    .order("subject_code");
  if (error) throw error;
  const subjectRows = subjects ?? [];

  const workbook = createAttendanceWorkbook();
  const sheet = workbook.addWorksheet("Subject Master");
  const headerRow = addInstitutionHeader(sheet, 7, "Current Subject Master", [
    `Exported by: ${profile.full_name}`,
  ]);
  sheet.getRow(headerRow).values = [
    "Year",
    "Semester",
    "Subject Code",
    "Subject Name",
    "Subject Type",
    "Batch Based",
    "Status",
  ];
  styleHeader(sheet.getRow(headerRow));
  subjectRows.forEach((subject) => {
    sheet.addRow([
      subject.year_level,
      subject.semester,
      subject.subject_code,
      subject.subject_name,
      subject.subject_type,
      subject.batch_based ? "Yes" : "No",
      subject.is_active ? "Active" : "Inactive",
    ]);
  });
  styleBody(sheet, headerRow + 1, sheet.rowCount, 7);
  finishSheet(sheet, headerRow, 7, [15, 12, 16, 38, 18, 14, 12]);
  return workbookResponse(workbook, "AKGEC_Current_Subject_Master.xlsx");
}
