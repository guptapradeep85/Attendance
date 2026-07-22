"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveAccount } from "@/lib/auth";
import { safeErrorMessage } from "@/lib/utils";
const schema = z.object({
  studentId: z.uuid(),
  assignmentId: z.uuid(),
  status: z.enum([
    "Pending",
    "Student Contacted",
    "Parent Contacted",
    "Mentor Informed",
    "HOD Informed",
    "Resolved",
  ]),
  remarks: z.string().trim().max(2000),
});
export async function updateFollowupAction(input: unknown) {
  try {
    const payload = schema.parse(input);
    const { supabase, profile } = await requireActiveAccount();
    const { error } = await supabase.from("followups").upsert(
      {
        student_id: payload.studentId,
        faculty_assignment_id: payload.assignmentId,
        followup_status: payload.status,
        remarks: payload.remarks || null,
        contacted_at:
          payload.status === "Pending" ? null : new Date().toISOString(),
        created_by: profile.id,
      } as any,
      { onConflict: "student_id,faculty_assignment_id" },
    );
    if (error) throw error;
    await supabase.rpc("create_audit_log", {
      p_action: "FOLLOWUP_UPDATED",
      p_entity_type: "followups",
      p_new_values: payload as any,
    });
    revalidatePath("/reports/absent-last-two");
    revalidatePath(`/students/${payload.studentId}`);
    return { ok: true as const };
  } catch (error) {
    return { ok: false as const, error: safeErrorMessage(error) };
  }
}
