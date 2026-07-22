"use client";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileUp,
  GraduationCap,
  School,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { completeOnboardingAction } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/button";
type Props = {
  profile: {
    full_name: string;
    email: string;
    phone: string | null;
    department: string;
  };
  sessions: string[];
  assignments: string[];
};
export function OnboardingWizard({ profile, sessions, assignments }: Props) {
  const [step, setStep] = useState(0);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const steps = [
    { title: "Faculty profile", icon: UserRound },
    { title: "Academic session", icon: School },
    { title: "Teaching assignments", icon: GraduationCap },
    { title: "Student lists", icon: FileUp },
  ];
  function finish() {
    startTransition(async () => {
      await completeOnboardingAction();
      toast.success("Faculty setup completed");
      router.replace("/dashboard");
      router.refresh();
    });
  }
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <ol className="grid grid-cols-4 gap-2" aria-label="Onboarding progress">
        {steps.map(({ title, icon: Icon }, index) => (
          <li
            key={title}
            className={`rounded-xl border p-3 text-center ${index === step ? "border-blue-500 bg-blue-50 text-blue-900" : index < step ? "border-green-200 bg-green-50 text-green-900" : "border-slate-200 bg-white text-slate-500"}`}
          >
            <Icon className="mx-auto size-5" />
            <span className="mt-1 hidden text-xs font-bold sm:block">
              {title}
            </span>
          </li>
        ))}
      </ol>
      <section className="card-surface min-h-[24rem] p-6 sm:p-8">
        {step === 0 ? (
          <div>
            <h2 className="text-xl font-bold text-[#102a4c]">
              Confirm your faculty profile
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              You can update these details later in Settings.
            </p>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                ["Name", profile.full_name],
                ["Email", profile.email],
                ["Phone", profile.phone || "Not provided"],
                ["Department", profile.department],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-4">
                  <dt className="text-xs font-bold text-slate-500 uppercase">
                    {label}
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
        {step === 1 ? (
          <div>
            <h2 className="text-xl font-bold text-[#102a4c]">
              Academic session
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Active sessions are managed centrally so all faculty use the same
              dates and curriculum context.
            </p>
            <div className="mt-6 space-y-2">
              {sessions.length ? (
                sessions.map((session) => (
                  <div
                    key={session}
                    className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 font-semibold text-green-900"
                  >
                    <CheckCircle2 className="size-5" />
                    {session}
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                  No active academic session is available. Ask the Super Admin
                  to create one.
                </div>
              )}
            </div>
          </div>
        ) : null}
        {step === 2 ? (
          <div>
            <h2 className="text-xl font-bold text-[#102a4c]">
              Teaching assignments
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Subjects are filtered by the configured year and semester. A Super
              Admin can assign the same subject to multiple sections or lab
              groups.
            </p>
            <div className="mt-6 space-y-2">
              {assignments.length ? (
                assignments.map((assignment) => (
                  <div
                    key={assignment}
                    className="rounded-xl border border-slate-200 p-4 text-sm font-semibold"
                  >
                    {assignment}
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                  No assignments yet. Ask the Super Admin to assign your
                  classes.
                </div>
              )}
            </div>
          </div>
        ) : null}
        {step === 3 ? (
          <div>
            <h2 className="text-xl font-bold text-[#102a4c]">
              Upload student lists
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Import section rosters from Excel or CSV. The preview validates
              duplicates and automatically creates balanced A/B/C/D batches
              before saving.
            </p>
            <Link
              href="/imports"
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white"
            >
              <FileUp className="size-4" />
              Open student import
            </Link>
            <p className="mt-4 text-xs text-slate-500">
              You may finish setup now and import rosters later.
            </p>
          </div>
        ) : null}
      </section>
      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          onClick={() => setStep((value) => Math.max(0, value - 1))}
          disabled={step === 0}
        >
          <ArrowLeft className="size-4" />
          Back
        </Button>
        <button
          onClick={finish}
          disabled={pending}
          className="text-sm font-semibold text-slate-500 hover:text-blue-700"
        >
          Skip and complete later
        </button>
        {step < steps.length - 1 ? (
          <Button onClick={() => setStep((value) => value + 1)}>
            Continue <ArrowRight className="size-4" />
          </Button>
        ) : (
          <Button onClick={finish} disabled={pending}>
            <CheckCircle2 className="size-4" />
            Finish setup
          </Button>
        )}
      </div>
    </div>
  );
}
