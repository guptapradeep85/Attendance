import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AppProfile = {
  id: string;
  auth_user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  department: string;
  role: "super_admin" | "faculty";
  account_status: "pending" | "active" | "deactivated";
  onboarding_completed_at: string | null;
};

export const getCurrentAccount = cache(async () => {
  const supabase = await createClient();
  if (!supabase) return { supabase: null, user: null, profile: null };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null };
  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "id,auth_user_id,full_name,email,phone,department,role,account_status,onboarding_completed_at",
    )
    .eq("auth_user_id", user.id)
    .maybeSingle();
  return { supabase, user, profile: profile as AppProfile | null };
});

export async function requireActiveAccount() {
  const account = await getCurrentAccount();
  if (!account.user) redirect("/login?next=/dashboard");
  if (!account.profile) redirect("/account/setup");
  if (account.profile.account_status === "pending")
    redirect("/account/pending");
  if (account.profile.account_status === "deactivated")
    redirect("/account/deactivated");
  return account as typeof account & {
    profile: AppProfile;
    user: NonNullable<typeof account.user>;
  };
}

export async function requireSuperAdmin() {
  const account = await requireActiveAccount();
  if (account.profile.role !== "super_admin") redirect("/dashboard");
  return account;
}
