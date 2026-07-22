"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/auth";
import { safeErrorMessage } from "@/lib/utils";
export type AdminActionState = { ok?: boolean; error?: string };
function refreshAdmin() {
  revalidatePath("/admin");
  revalidatePath("/attendance");
  revalidatePath("/imports");
}
export async function setFacultyStatusAction(
  profileId: string,
  status: "active" | "pending" | "deactivated",
) {
  const { supabase } = await requireSuperAdmin();
  const { error } = await supabase.rpc("approve_faculty", {
    p_profile_id: profileId,
    p_status: status,
  });
  if (error) throw new Error(safeErrorMessage(error));
  refreshAdmin();
}
export async function createAcademicSessionAction(formData: FormData) {
  const schema = z
    .object({
      name: z.string().trim().min(4).max(30),
      start_date: z.iso.date(),
      end_date: z.iso.date(),
    })
    .refine((v) => v.end_date > v.start_date, {
      message: "End date must be after start date",
    });
  const input = schema.parse(Object.fromEntries(formData));
  const { supabase, profile } = await requireSuperAdmin();
  const { data, error } = await supabase
    .from("academic_sessions")
    .insert({ ...input, is_active: true } as any)
    .select("id")
    .single();
  if (error) throw new Error(safeErrorMessage(error));
  await supabase.rpc("create_audit_log", {
    p_action: "ACADEMIC_SESSION_CREATED",
    p_entity_type: "academic_sessions",
    p_entity_id: data.id,
    p_new_values: { ...input, created_by: profile.id } as any,
  });
  refreshAdmin();
}
export async function createClassGroupAction(formData: FormData) {
  const schema = z.object({
    academic_session_id: z.uuid(),
    year_level: z.enum(["2nd Year", "3rd Year", "4th Year"]),
    semester: z.enum(["III", "IV", "V", "VI", "VII", "VIII"]),
    programme: z.string().trim().min(1).max(60),
    section_name: z.string().trim().min(1).max(40),
  });
  const input = schema.parse(Object.fromEntries(formData));
  const { supabase, profile } = await requireSuperAdmin();
  const { data, error } = await supabase
    .from("class_groups")
    .insert({
      ...input,
      group_type: "theory",
      lab_group_name: null,
      created_by: profile.id,
      is_active: true,
    } as any)
    .select("id")
    .single();
  if (error) throw new Error(safeErrorMessage(error));
  await supabase.rpc("create_audit_log", {
    p_action: "CLASS_GROUP_CREATED",
    p_entity_type: "class_groups",
    p_entity_id: data.id,
    p_new_values: input as any,
  });
  refreshAdmin();
}
export async function createSubjectAction(formData: FormData) {
  const schema = z.object({
    year_level: z.enum(["2nd Year", "3rd Year", "4th Year"]),
    semester: z.enum(["III", "IV", "V", "VI", "VII", "VIII"]),
    subject_code: z.string().trim().min(1).max(30),
    subject_name: z.string().trim().min(2).max(180),
    subject_type: z.enum([
      "Theory",
      "Lab",
      "Elective",
      "Audit",
      "Internship",
      "Project",
    ]),
    batch_based: z.string().optional(),
  });
  const raw = schema.parse(Object.fromEntries(formData));
  const { batch_based, ...rest } = raw;
  const { supabase } = await requireSuperAdmin();
  const { data, error } = await supabase
    .from("subjects")
    .insert({
      ...rest,
      batch_based: batch_based === "on",
      is_active: true,
    } as any)
    .select("id")
    .single();
  if (error) throw new Error(safeErrorMessage(error));
  await supabase.rpc("create_audit_log", {
    p_action: "SUBJECT_CREATED",
    p_entity_type: "subjects",
    p_entity_id: data.id,
    p_new_values: rest as any,
  });
  refreshAdmin();
}
export async function toggleSubjectAction(id: string, active: boolean) {
  const { supabase } = await requireSuperAdmin();
  const { error } = await supabase
    .from("subjects")
    .update({ is_active: active })
    .eq("id", id);
  if (error) throw new Error(safeErrorMessage(error));
  await supabase.rpc("create_audit_log", {
    p_action: "SUBJECT_STATUS_CHANGED",
    p_entity_type: "subjects",
    p_entity_id: id,
    p_new_values: { is_active: active } as any,
  });
  refreshAdmin();
}
export async function updateSubjectAction(id: string, formData: FormData) {
  const schema = z.object({
    subject_name: z.string().trim().min(2).max(180),
    subject_type: z.enum([
      "Theory",
      "Lab",
      "Elective",
      "Audit",
      "Internship",
      "Project",
    ]),
    batch_based: z.string().optional(),
  });
  const raw = schema.parse(Object.fromEntries(formData));
  const { batch_based, ...rest } = raw;
  const values = { ...rest, batch_based: batch_based === "on" };
  const { supabase } = await requireSuperAdmin();
  const { data: oldValues } = await supabase
    .from("subjects")
    .select("subject_name,subject_type,batch_based")
    .eq("id", id)
    .single();
  const { error } = await supabase.from("subjects").update(values).eq("id", id);
  if (error) throw new Error(safeErrorMessage(error));
  await supabase.rpc("create_audit_log", {
    p_action: "SUBJECT_UPDATED",
    p_entity_type: "subjects",
    p_entity_id: id,
    p_old_values: oldValues as any,
    p_new_values: values as any,
  });
  refreshAdmin();
}
export async function createAssignmentAction(formData: FormData) {
  const schema = z.object({
    faculty_id: z.uuid(),
    subject_id: z.uuid(),
    class_group_id: z.uuid(),
  });
  const input = schema.parse(Object.fromEntries(formData));
  const { supabase, profile } = await requireSuperAdmin();
  const { data, error } = await supabase
    .from("faculty_assignments")
    .insert({ ...input, assigned_by: profile.id, is_active: true } as any)
    .select("id")
    .single();
  if (error) throw new Error(safeErrorMessage(error));
  await supabase.rpc("create_audit_log", {
    p_action: "FACULTY_ASSIGNMENT_CREATED",
    p_entity_type: "faculty_assignments",
    p_entity_id: data.id,
    p_new_values: input as any,
  });
  refreshAdmin();
}
const subjectImportSchema = z
  .array(
    z.object({
      year_level: z.enum(["2nd Year", "3rd Year", "4th Year"]),
      semester: z.enum(["III", "IV", "V", "VI", "VII", "VIII"]),
      subject_code: z.string().min(1),
      subject_name: z.string().min(1),
      subject_type: z.enum([
        "Theory",
        "Lab",
        "Elective",
        "Audit",
        "Internship",
        "Project",
      ]),
    }),
  )
  .max(500);
export async function importSubjectsAction(input: unknown) {
  try {
    const rows = subjectImportSchema.parse(input);
    const unique = [
      ...new Map(
        rows.map((row) => [
          `${row.year_level}|${row.semester}|${row.subject_code.toUpperCase()}|${row.subject_name}|${row.subject_type}`,
          row,
        ]),
      ).values(),
    ];
    const { supabase } = await requireSuperAdmin();
    const { error } = await supabase.from("subjects").upsert(
      unique.map((row) => ({
        ...row,
        batch_based: row.subject_type === "Lab",
        is_active: true,
      })) as any,
      { onConflict: "year_level,semester,subject_code" },
    );
    if (error) throw error;
    await supabase.rpc("create_audit_log", {
      p_action: "SUBJECT_MASTER_IMPORTED",
      p_entity_type: "subjects",
      p_new_values: {
        source_rows: rows.length,
        unique_rows: unique.length,
      } as any,
    });
    refreshAdmin();
    return { ok: true as const, source: rows.length, unique: unique.length };
  } catch (error) {
    return {
      ok: false as const,
      error: safeErrorMessage(
        error,
        error instanceof Error ? error.message : undefined,
      ),
    };
  }
}
