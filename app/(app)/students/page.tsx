import type { Metadata } from "next";
import Link from "next/link";
import { FileUp } from "lucide-react";
import {
  StudentManagement,
  type StudentRow,
} from "@/components/student-management";
import { PageHeader } from "@/components/ui/page-header";
import { requireActiveAccount } from "@/lib/auth";
export const metadata: Metadata = { title: "Students" };
export default async function StudentsPage() {
  const { supabase } = await requireActiveAccount();
  const db = supabase as any;
  const [{ data: enrollments = [] }, { data: groupRows = [] }] =
    await Promise.all([
      db
        .from("enrollments")
        .select(
          "id,class_group_id,serial_number,sub_batch,active,student:students(id,roll_number,name,admission_type,email,phone),class_group:class_groups(year_level,section_name,lab_group_name)",
        )
        .order("serial_number"),
      db
        .from("class_groups")
        .select("id,year_level,semester,section_name,lab_group_name")
        .eq("is_active", true)
        .order("section_name"),
    ]);
  const groups = groupRows.map((group: any) => ({
    id: group.id,
    label: `${group.year_level} · ${group.lab_group_name || group.section_name}`,
  }));
  const rows: StudentRow[] = enrollments.map((row: any) => ({
    enrollmentId: row.id,
    studentId: row.student?.id,
    rollNumber: row.student?.roll_number,
    name: row.student?.name,
    groupId: row.class_group_id,
    group: row.class_group?.lab_group_name || row.class_group?.section_name,
    yearLevel: row.class_group?.year_level,
    subBatch: row.sub_batch,
    serialNumber: row.serial_number,
    admissionType: row.student?.admission_type || "",
    active: row.active,
    email: row.student?.email || "",
    phone: row.student?.phone || "",
  }));
  return (
    <div className="space-y-5">
      <PageHeader
        title="Student management"
        description="Add, update, search, and deactivate student enrollments without deleting historical attendance."
        actions={
          <Link
            href="/imports"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white"
          >
            <FileUp className="size-4" />
            Import workbook
          </Link>
        }
      />
      <StudentManagement rows={rows} groups={groups} />
    </div>
  );
}
