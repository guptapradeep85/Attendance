import { LegacyMigration } from "@/components/legacy-migration";
import { PageHeader } from "@/components/ui/page-header";
import { requireActiveAccount } from "@/lib/auth";
export default async function MigrationPage() {
  const { supabase } = await requireActiveAccount();
  const db = supabase as any;
  const [{ data: groupRows = [] }, { data: assignmentRows = [] }] =
    await Promise.all([
      db
        .from("class_groups")
        .select("id,year_level,section_name,lab_group_name")
        .eq("group_type", "theory")
        .eq("is_active", true),
      db
        .from("faculty_assignments")
        .select(
          "id,subject:subjects(subject_code,subject_name),class_group:class_groups(section_name,lab_group_name)",
        )
        .eq("is_active", true),
    ]);
  const groups = groupRows.map((row: any) => ({
    id: row.id,
    section: row.section_name,
    label: `${row.year_level} · ${row.lab_group_name || row.section_name}`,
  }));
  const assignments = assignmentRows.map((row: any) => ({
    id: row.id,
    key: `${row.subject?.subject_code}|${row.class_group?.section_name}`,
    label: `${row.subject?.subject_code} · ${row.subject?.subject_name} · ${row.class_group?.lab_group_name || row.class_group?.section_name}`,
  }));
  return (
    <div className="space-y-5">
      <PageHeader
        title="Migrate standalone data"
        description="Preview and map a consented JSON backup from the old browser-only application, then import it in a single database transaction."
      />
      <LegacyMigration groups={groups} assignments={assignments} />
    </div>
  );
}
