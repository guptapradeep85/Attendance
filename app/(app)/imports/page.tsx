import type { Metadata } from "next";
import { ImportWizard } from "@/components/import-wizard";
import { PageHeader } from "@/components/ui/page-header";
import { requireActiveAccount } from "@/lib/auth";
export const metadata: Metadata = { title: "Import students" };
export default async function ImportsPage() {
  const { supabase } = await requireActiveAccount();
  const { data = [] } = await supabase
    .from("class_groups")
    .select("id,year_level,semester,section_name,group_type,lab_group_name")
    .eq("is_active", true)
    .order("year_level")
    .order("section_name");
  const groups = (data ?? []).map((group) => ({
    id: group.id,
    groupType: group.group_type as "theory" | "lab",
    label: `${group.year_level} · Sem ${group.semester} · ${group.lab_group_name || group.section_name}${group.group_type === "theory" ? " · Full section" : ""}`,
  }));
  return (
    <div className="space-y-5">
      <PageHeader
        title="Import student lists"
        description="Map common workbook headings, preview validation issues, adjust lab batches, then save through a protected database transaction."
      />
      <ImportWizard groups={groups} />
    </div>
  );
}
