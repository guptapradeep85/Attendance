"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveAccount } from "@/lib/auth";
import { safeErrorMessage } from "@/lib/utils";

const attendancePayload = z.object({
  id: z.uuid().optional(),
  faculty_assignment_id: z.uuid(),
  attendance_date: z.iso.date(),
  period: z.string().trim().max(30).default(""),
  lecture_number: z.string().trim().max(30).optional(),
  start_time: z.string().optional(),
  end_time: z.string().optional(),
  topic: z.string().trim().max(500).optional(),
  session_status: z.enum(["draft", "final"]),
  records: z
    .array(
      z.object({
        enrollment_id: z.uuid(),
        attendance_status: z.enum(["P", "A", "PC"]).nullable(),
        remarks: z.string().trim().max(500).optional(),
      }),
    )
    .max(250),
});

export async function saveAttendanceAction(input: unknown) {
  try {
    const payload = attendancePayload.parse(input);
    const { supabase } = await requireActiveAccount();
    const { records, ...session } = payload;
    const { data, error } = await supabase.rpc("save_attendance_session", {
      p_session: session,
      p_records: records,
    });
    if (error) throw error;
    revalidatePath("/attendance");
    revalidatePath("/dashboard");
    revalidatePath("/history");
    return { ok: true as const, id: data };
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
