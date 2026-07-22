"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveAccount } from "@/lib/auth";
import { safeErrorMessage } from "@/lib/utils";

const studentSchema = z.object({
  id: z.uuid().optional(),
  classGroupId: z.uuid(),
  rollNumber: z.string().trim().min(1).max(50),
  name: z.string().trim().min(2).max(160),
  universityRollNumber: z.string().trim().max(50).optional(),
  admissionNumber: z.string().trim().max(50).optional(),
  admissionType: z.string().trim().max(50).optional(),
  email: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  serialNumber: z.number().int().positive().nullable().optional(),
  subBatch: z.enum(["A", "B", "C", "D"]).nullable().optional(),
});
export async function saveStudentAction(input: unknown) {
  try {
    const payload = studentSchema.parse(input);
    const { supabase } = await requireActiveAccount();
    if (payload.id) {
      const { error } = await supabase.rpc("update_student_profile", {
        p_student_id: payload.id,
        p_values: {
          roll_number: payload.rollNumber,
          name: payload.name,
          university_roll_number: payload.universityRollNumber || "",
          admission_number: payload.admissionNumber || "",
          admission_type: payload.admissionType || "",
          email: payload.email || "",
          phone: payload.phone || "",
        },
      });
      if (error) throw error;
    } else {
      const { error } = await supabase.rpc("import_students", {
        p_class_group_id: payload.classGroupId,
        p_file_name: "Manual entry",
        p_students: [
          {
            rollNumber: payload.rollNumber,
            name: payload.name,
            universityRollNumber: payload.universityRollNumber || null,
            admissionNumber: payload.admissionNumber || null,
            admissionType: payload.admissionType || null,
            email: payload.email || null,
            phone: payload.phone || null,
            serialNumber: payload.serialNumber ?? null,
            subBatch: payload.subBatch ?? null,
            active: true,
          },
        ],
      });
      if (error) throw error;
    }
    revalidatePath("/students");
    revalidatePath("/attendance");
    return { ok: true as const };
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
export async function setEnrollmentActiveAction(
  enrollmentId: string,
  active: boolean,
) {
  try {
    const { supabase } = await requireActiveAccount();
    const { error } = await supabase.rpc("set_enrollment_active", {
      p_enrollment_id: enrollmentId,
      p_active: active,
    });
    if (error) throw error;
    revalidatePath("/students");
    revalidatePath("/attendance");
    return { ok: true as const };
  } catch (error) {
    return { ok: false as const, error: safeErrorMessage(error) };
  }
}
