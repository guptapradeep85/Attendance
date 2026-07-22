"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveAccount } from "@/lib/auth";
import { safeErrorMessage } from "@/lib/utils";

const importedStudent = z.object({
  rollNumber: z.string().trim().min(1).max(50),
  name: z.string().trim().min(1).max(160),
  serialNumber: z.number().int().positive().nullable().optional(),
  universityRollNumber: z.string().nullable().optional(),
  admissionNumber: z.string().nullable().optional(),
  admissionType: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  subBatch: z.enum(["A", "B", "C", "D"]).nullable().optional(),
  active: z.boolean().default(true),
});

const payloadSchema = z.object({
  classGroupId: z.uuid(),
  fileName: z.string().trim().min(1).max(240),
  students: z.array(importedStudent).min(1).max(300),
});

export async function importStudentsAction(input: unknown) {
  try {
    const payload = payloadSchema.parse(input);
    const { supabase } = await requireActiveAccount();
    const { data, error } = await supabase.rpc("import_students", {
      p_class_group_id: payload.classGroupId,
      p_file_name: payload.fileName,
      p_students: payload.students,
    });
    if (error) throw error;
    revalidatePath("/imports");
    revalidatePath("/students");
    revalidatePath("/attendance");
    revalidatePath("/dashboard");
    return {
      ok: true as const,
      summary: data as {
        added: number;
        updated: number;
        skipped: number;
        total: number;
      },
    };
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
