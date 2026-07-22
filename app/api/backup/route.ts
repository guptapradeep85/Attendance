import { requireActiveAccount } from "@/lib/auth";
export async function GET() {
  const { supabase, profile } = await requireActiveAccount();
  const tables = [
    "academic_sessions",
    "class_groups",
    "subjects",
    "faculty_assignments",
    "students",
    "enrollments",
    "attendance_sessions",
    "attendance_records",
    "followups",
    "imports",
  ] as const;
  const backup: Record<string, unknown> = {
    format: "akgec-cloud-attendance-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    scope: profile.role === "super_admin" ? "institution" : "faculty",
    exportedBy: { id: profile.id, email: profile.email },
  };
  await Promise.all(
    tables.map(async (table) => {
      const { data, error } = await (supabase.from(table) as any).select("*");
      if (error) throw new Error("Backup could not be created");
      backup[table] = data;
    }),
  );
  await supabase.rpc("create_audit_log", {
    p_action: "BACKUP_EXPORTED",
    p_entity_type: "backup",
    p_new_values: { scope: backup.scope } as any,
  });
  return Response.json(backup, {
    headers: {
      "Content-Disposition": `attachment; filename="AKGEC_Attendance_Backup_${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
