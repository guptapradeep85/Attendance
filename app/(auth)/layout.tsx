import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { DEPARTMENT_NAME, INSTITUTION_NAME } from "@/lib/constants";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main
      id="main-content"
      className="grid min-h-screen bg-slate-100 lg:grid-cols-[.9fr_1.1fr]"
    >
      <aside className="hidden flex-col justify-between bg-[#07192f] p-10 text-white lg:flex">
        <Link href="/" className="flex items-center gap-3 font-bold">
          <span className="flex size-11 items-center justify-center rounded-xl bg-blue-600 text-lg">
            A
          </span>
          AKGEC Attendance
        </Link>
        <div className="max-w-xl">
          <p className="text-sm font-semibold tracking-[.16em] text-blue-300 uppercase">
            Faculty portal
          </p>
          <h1 className="mt-4 text-4xl leading-tight font-bold">
            Secure attendance, clear academic action.
          </h1>
          <p className="mt-5 text-base leading-7 text-slate-300">
            {DEPARTMENT_NAME}
          </p>
          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-white/15 bg-white/[.06] p-5">
            <ShieldCheck
              className="mt-0.5 size-6 shrink-0 text-blue-300"
              aria-hidden="true"
            />
            <p className="text-sm leading-6 text-slate-300">
              Faculty accounts require email verification and administrator
              approval before institutional records become available.
            </p>
          </div>
        </div>
        <p className="text-xs leading-5 text-slate-500">{INSTITUTION_NAME}</p>
      </aside>
      <section className="flex items-center justify-center p-5 sm:p-8">
        {children}
      </section>
    </main>
  );
}
