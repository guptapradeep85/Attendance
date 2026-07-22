import type { Metadata } from "next";
import { ExportCenter } from "@/components/export-center";
import { PageHeader } from "@/components/ui/page-header";
import { requireActiveAccount } from "@/lib/auth";
export const metadata: Metadata = { title: "Exports & backup" };
export default async function ExportsPage() {
  const { supabase } = await requireActiveAccount();
  const db = supabase as any;
  const { data = [] } = await db
    .from("faculty_assignments")
    .select(
      "id,subject:subjects(subject_code,subject_name),class_group:class_groups(section_name,lab_group_name)",
    )
    .eq("is_active", true);
  const assignments = data.map((row: any) => ({
    id: row.id,
    label: `${row.subject?.subject_code} · ${row.subject?.subject_name} · ${row.class_group?.lab_group_name || row.class_group?.section_name}`,
  }));
  return (
    <div className="space-y-5">
      <PageHeader
        title="Exports & backup"
        description="Generate print-ready institutional Excel workbooks or a structured backup of data your account is authorized to access."
      />
      <ExportCenter assignments={assignments} />
    </div>
  );
}
