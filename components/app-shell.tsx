"use client";

import {
  BarChart3,
  BookOpenCheck,
  ClipboardCheck,
  FileClock,
  FileDown,
  FileUp,
  GraduationCap,
  History,
  Menu,
  Settings,
  ShieldCheck,
  TriangleAlert,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { AppProfile } from "@/lib/auth";
import { initials } from "@/lib/utils";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/attendance", label: "Take attendance", icon: ClipboardCheck },
  { href: "/history", label: "Attendance history", icon: History },
  { href: "/students", label: "Students", icon: Users },
  { href: "/reports", label: "Student reports", icon: GraduationCap },
  {
    href: "/reports/absent-last-two",
    label: "Absent · last two",
    icon: FileClock,
  },
  {
    href: "/reports/low-attendance",
    label: "Low attendance",
    icon: TriangleAlert,
  },
  { href: "/imports", label: "Import students", icon: FileUp },
  { href: "/exports", label: "Exports & backup", icon: FileDown },
  { href: "/settings", label: "Settings", icon: Settings },
];

const mobileNavigation = navigation.slice(0, 5);

export function AppShell({
  profile,
  children,
}: {
  profile: AppProfile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const isActive = (href: string) =>
    pathname === href ||
    (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="no-print fixed inset-y-0 left-0 z-50 hidden w-68 flex-col bg-[#07192f] text-white lg:flex">
        <Link
          href="/dashboard"
          className="flex h-20 items-center gap-3 border-b border-white/10 px-5"
        >
          <span className="flex size-10 items-center justify-center rounded-xl bg-blue-600 font-bold">
            A
          </span>
          <span>
            <span className="block text-sm font-bold">AKGEC Attendance</span>
            <span className="text-xs text-slate-400">CSE Faculty Portal</span>
          </span>
        </Link>
        <nav
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
          aria-label="Primary navigation"
        >
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors ${isActive(href) ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-white/8 hover:text-white"}`}
            >
              <Icon className="size-4.5" aria-hidden="true" /> {label}
            </Link>
          ))}
          {profile.role === "super_admin" ? (
            <>
              <p className="px-3 pt-5 pb-1 text-[.65rem] font-bold tracking-[.15em] text-slate-500 uppercase">
                Administration
              </p>
              <Link
                href="/admin"
                className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold ${isActive("/admin") ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-white/8 hover:text-white"}`}
              >
                <ShieldCheck className="size-4.5" /> Super Admin
              </Link>
            </>
          ) : null}
        </nav>
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold">
              {initials(profile.full_name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {profile.full_name}
              </p>
              <p className="truncate text-xs text-slate-400">
                {profile.role === "super_admin" ? "Super Admin" : "Faculty"}
              </p>
            </div>
          </div>
          <form action="/auth/signout" method="post" className="mt-3">
            <button className="w-full rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/5">
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0 lg:col-start-2">
        <header className="no-print sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex size-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </button>
          <div className="hidden items-center gap-2 text-sm text-slate-600 lg:flex">
            <BookOpenCheck className="size-4 text-blue-700" />
            <span>Department of Computer Science and Engineering</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-sm font-semibold text-slate-700 sm:block">
              {profile.full_name}
            </span>
            <span className="flex size-9 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-800">
              {initials(profile.full_name)}
            </span>
          </div>
        </header>

        {profile.onboarding_completed_at ? null : (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-950 sm:px-6 lg:px-8">
            <Link
              href="/onboarding"
              className="font-semibold underline underline-offset-2"
            >
              Complete faculty setup
            </Link>{" "}
            to add your session, teaching assignments, and student lists.
          </div>
        )}
        <main
          id="main-content"
          className="mx-auto w-full max-w-[96rem] px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:pb-10"
        >
          {children}
        </main>
      </div>

      {menuOpen ? (
        <div
          className="no-print fixed inset-0 z-[60] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <button
            className="absolute inset-0 bg-slate-950/55"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation"
          />
          <aside className="absolute inset-y-0 left-0 flex w-[min(85vw,20rem)] flex-col bg-[#07192f] p-4 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="font-bold">AKGEC Attendance</span>
              <button
                onClick={() => setMenuOpen(false)}
                className="flex size-10 items-center justify-center rounded-lg bg-white/10"
                aria-label="Close navigation"
              >
                <X className="size-5" />
              </button>
            </div>
            <nav className="mt-5 flex-1 space-y-1 overflow-y-auto">
              {navigation.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold ${isActive(href) ? "bg-blue-600" : "text-slate-300"}`}
                >
                  <Icon className="size-4.5" />
                  {label}
                </Link>
              ))}
              {profile.role === "super_admin" ? (
                <Link
                  href="/admin"
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-slate-300"
                >
                  <ShieldCheck className="size-4.5" />
                  Super Admin
                </Link>
              ) : null}
            </nav>
            <form action="/auth/signout" method="post">
              <button className="w-full rounded-lg border border-white/15 py-3 text-sm font-semibold">
                Sign out
              </button>
            </form>
          </aside>
        </div>
      ) : null}

      <nav
        className="no-print safe-bottom fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 pt-1 backdrop-blur lg:hidden"
        aria-label="Mobile navigation"
      >
        {mobileNavigation.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg text-[.66rem] font-bold ${isActive(href) ? "text-blue-700" : "text-slate-500"}`}
          >
            <Icon className="size-5" aria-hidden="true" />
            <span>{label.split(" ")[0]}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
