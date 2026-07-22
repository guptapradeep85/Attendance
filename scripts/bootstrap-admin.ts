import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.INITIAL_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
if (!url || !serviceKey || !email) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and INITIAL_SUPER_ADMIN_EMAIL are required.",
  );
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const { data: profile, error: profileError } = await supabase
  .from("profiles")
  .select("id,email")
  .ilike("email", email)
  .maybeSingle();
if (profileError) throw profileError;
if (!profile) {
  throw new Error(
    `No profile exists for ${email}. Sign up with that address first, then rerun this command.`,
  );
}

const { error: updateError } = await supabase
  .from("profiles")
  .update({ role: "super_admin", account_status: "active" })
  .eq("id", profile.id);
if (updateError) throw updateError;

const autoApproval =
  process.env.FACULTY_AUTO_APPROVAL?.toLowerCase() === "true";
const { error: settingError } = await supabase.from("app_settings").upsert({
  key: "faculty_auto_approval",
  value: autoApproval,
  updated_by: profile.id,
});
if (settingError) throw settingError;

console.log(
  `Activated ${email} as super admin. Faculty auto-approval is ${autoApproval ? "enabled" : "disabled"}.`,
);
