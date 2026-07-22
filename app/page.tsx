import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileSpreadsheet,
  LockKeyhole,
  Smartphone,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { DEPARTMENT_NAME, INSTITUTION_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

const features = [
  {
    icon: CheckCircle2,
    title: "Fast P / A / PC marking",
    text: "Touch-ready controls, drafts, finalization, remarks, bulk marking, and duplicate protection.",
  },
  {
    icon: LockKeyhole,
    title: "Faculty-isolated records",
    text: "Supabase authentication, server authorization, and Row-Level Security protect institutional data.",
  },
  {
    icon: FileSpreadsheet,
    title: "Professional registers",
    text: "Date-wise, session-wise, low-attendance, follow-up, and combined Excel workbooks.",
  },
  {
    icon: BarChart3,
    title: "Actionable reports",
    text: "Attendance trends, below-threshold students, and absence-in-last-two detection.",
  },
];

export default function HomePage() {
  return (
    <main id="main-content" className="min-h-screen bg-[#07192f] text-white">
      <div className="mx-auto max-w-7xl px-5 pt-5 pb-16 sm:px-8 lg:px-10">
        <nav
          className="flex items-center justify-between border-b border-white/15 pb-5"
          aria-label="Public navigation"
        >
          <Link href="/" className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-blue-600 font-bold">
              A
            </span>
            <span>
              <span className="block text-sm font-bold">AKGEC Attendance</span>
              <span className="hidden text-xs text-blue-100 sm:block">
                Faculty workspace
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "text-white hover:bg-white/10 hover:text-white",
              )}
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className={cn(
                buttonVariants({ variant: "primary" }),
                "bg-white text-[#102a4c] hover:bg-blue-50",
              )}
            >
              Create account
            </Link>
          </div>
        </nav>

        <section className="grid items-center gap-12 py-16 lg:grid-cols-[1.07fr_.93fr] lg:py-24">
          <div>
            <p className="text-sm font-semibold tracking-[0.16em] text-blue-300 uppercase">
              {DEPARTMENT_NAME}
            </p>
            <h1 className="mt-5 max-w-4xl text-4xl leading-[1.08] font-bold tracking-[-0.04em] sm:text-5xl lg:text-6xl">
              Attendance that is ready before the next class begins.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
              A secure, mobile-first faculty system for theory sections,
              laboratory batches, student follow-ups, and institutional
              reporting.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/signup"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-blue-500 hover:bg-blue-400",
                )}
              >
                Register as faculty{" "}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "secondary", size: "lg" }),
                  "border-white/25 bg-white/5 text-white hover:bg-white/10",
                )}
              >
                Faculty sign in
              </Link>
            </div>
            <p className="mt-5 flex items-center gap-2 text-sm text-slate-400">
              <Smartphone className="size-4" aria-hidden="true" /> Installable
              on phone, tablet, laptop, and desktop
            </p>
          </div>

          <div className="rounded-[1.75rem] border border-white/15 bg-white/[.07] p-4 shadow-2xl shadow-black/30 backdrop-blur sm:p-6">
            <div className="rounded-2xl bg-slate-50 p-5 text-slate-950 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                    Today · Section CS-1
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-[#102a4c]">
                    Data Structures
                  </h2>
                </div>
                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
                  Theory
                </span>
              </div>
              <div className="mt-5 grid grid-cols-4 gap-2 text-center">
                {["P 42", "PC 3", "A 7", "Open 8"].map((item, index) => (
                  <div
                    key={item}
                    className={cn(
                      "rounded-xl px-2 py-3 text-xs font-bold",
                      index === 0
                        ? "bg-green-100 text-green-800"
                        : index === 1
                          ? "bg-amber-100 text-amber-900"
                          : index === 2
                            ? "bg-red-100 text-red-800"
                            : "bg-slate-200 text-slate-700",
                    )}
                  >
                    {item}
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-2">
                {[
                  "2300270120061 · Aditi Sharma",
                  "2300270120062 · Aditya Singh",
                  "2300270120063 · Akanksha Jain",
                ].map((student, index) => (
                  <div
                    key={student}
                    className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="font-mono-data text-xs font-semibold text-slate-700">
                      {student}
                    </span>
                    <div
                      className="grid grid-cols-3 gap-1"
                      aria-label={`Attendance controls preview ${index + 1}`}
                    >
                      <span
                        className={cn(
                          "rounded-md px-3 py-2 text-center text-xs font-bold",
                          index !== 2
                            ? "bg-green-700 text-white"
                            : "bg-green-100 text-green-800",
                        )}
                      >
                        P
                      </span>
                      <span
                        className={cn(
                          "rounded-md px-3 py-2 text-center text-xs font-bold",
                          index === 2
                            ? "bg-red-700 text-white"
                            : "bg-red-100 text-red-800",
                        )}
                      >
                        A
                      </span>
                      <span className="rounded-md bg-amber-100 px-3 py-2 text-center text-xs font-bold text-amber-900">
                        PC
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
          aria-label="Product capabilities"
        >
          {features.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="rounded-2xl border border-white/12 bg-white/[.055] p-5"
            >
              <Icon className="size-6 text-blue-300" aria-hidden="true" />
              <h2 className="mt-4 font-bold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">{text}</p>
            </article>
          ))}
        </section>

        <footer className="mt-16 border-t border-white/15 pt-6 text-xs leading-5 text-slate-400">
          <p>{INSTITUTION_NAME}</p>
          <p>
            Student attendance and contact information is visible only to
            authorized institutional users.
          </p>
        </footer>
      </div>
    </main>
  );
}
