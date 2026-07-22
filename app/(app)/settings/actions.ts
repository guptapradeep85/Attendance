"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveAccount } from "@/lib/auth";
import { safeErrorMessage } from "@/lib/utils";
export async function updateProfileAction(formData: FormData) {
  const input = z
    .object({
      full_name: z.string().trim().min(2).max(120),
      phone: z
        .string()
        .trim()
        .regex(/^\+?[0-9]{10,15}$/),
      department: z.string().trim().min(2).max(180),
    })
    .parse(Object.fromEntries(formData));
  const { supabase, profile } = await requireActiveAccount();
  const { error } = await supabase
    .from("profiles")
    .update(input)
    .eq("id", profile.id);
  if (error) throw new Error(safeErrorMessage(error));
  revalidatePath("/settings");
}
export async function completeOnboardingAction() {
  const { supabase, profile } = await requireActiveAccount();
  const { error } = await supabase
    .from("profiles")
    .update({ onboarding_completed_at: new Date().toISOString() })
    .eq("id", profile.id);
  if (error) throw new Error(safeErrorMessage(error));
  revalidatePath("/dashboard");
  revalidatePath("/onboarding");
}
const legacySchema = z.object({
  students: z.array(z.record(z.string(), z.unknown())).max(10000),
  sessions: z.array(z.record(z.string(), z.unknown())).max(10000),
  records: z.array(z.record(z.string(), z.unknown())).max(100000),
  followups: z.array(z.record(z.string(), z.unknown())).optional(),
  audit: z.array(z.record(z.string(), z.unknown())).optional(),
});
export async function migrateLegacyAction(input: unknown, mapping: unknown) {
  try {
    const backup = legacySchema.parse(input);
    const mappings = z
      .object({
        classGroups: z.record(z.string(), z.uuid()),
        assignments: z.record(z.string(), z.uuid()),
      })
      .parse(mapping);
    const { supabase } = await requireActiveAccount();
    const { data, error } = await supabase.rpc("import_legacy_backup", {
      p_backup: backup as any,
      p_mapping: mappings as any,
    });
    if (error) throw error;
    revalidatePath("/dashboard");
    revalidatePath("/students");
    revalidatePath("/history");
    return { ok: true as const, summary: data as any };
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
