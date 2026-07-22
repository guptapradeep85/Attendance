"use server";

import { revalidatePath } from "next/cache";
import { requireActiveAccount } from "@/lib/auth";
import { safeErrorMessage } from "@/lib/utils";

export async function deleteAttendanceSessionAction(id: string) {
  try {
    const { supabase } = await requireActiveAccount();
    const { error } = await supabase.rpc("delete_attendance_session", {
      p_session_id: id,
    });
    if (error) throw error;
    revalidatePath("/history");
    revalidatePath("/dashboard");
    revalidatePath("/reports");
    return { ok: true as const };
  } catch (error) {
    return { ok: false as const, error: safeErrorMessage(error) };
  }
}
