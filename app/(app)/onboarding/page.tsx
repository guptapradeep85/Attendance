import { redirect } from "next/navigation";
import { OnboardingWizard } from "@/components/onboarding-wizard";
import { PageHeader } from "@/components/ui/page-header";
import { requireActiveAccount } from "@/lib/auth";
export default async function OnboardingPage() {
  const { supabase, profile } = await requireActiveAccount();
  if (profile.onboarding_completed_at) redirect("/dashboard");
  const db = supabase as any;
  const [{ data: sessions = [] }, { data: assignments = [] }] =
    await Promise.all([
      db
        .from("academic_sessions")
        .select("name")
        .eq("is_active", true)
        .order("start_date", { ascending: false }),
      db
        .from("faculty_assignments")
        .select(
          "subject:subjects(subject_code,subject_name),class_group:class_groups(year_level,semester,section_name,lab_group_name)",
        )
        .eq("is_active", true),
    ]);
  return (
    <div className="space-y-5">
      <PageHeader
        title="Faculty setup"
        description="Confirm the essentials for accurate attendance and reporting. You can skip and return later."
      />
      <OnboardingWizard
        profile={profile}
        sessions={sessions.map((item: any) => item.name)}
        assignments={assignments.map(
          (item: any) =>
            `${item.subject?.subject_code} · ${item.subject?.subject_name} · ${item.class_group?.year_level} Sem ${item.class_group?.semester} · ${item.class_group?.lab_group_name || item.class_group?.section_name}`,
        )}
      />
    </div>
  );
}
