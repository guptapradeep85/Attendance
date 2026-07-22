import type { LucideIcon } from "lucide-react";
import Link from "next/link";

export function AccountState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <main
      id="main-content"
      className="flex min-h-screen items-center justify-center bg-slate-100 p-5"
    >
      <section className="card-surface w-full max-w-lg p-7 text-center sm:p-9">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
          <Icon className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-[#102a4c]">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link
            href="/"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800"
          >
            Public home
          </Link>
          <form action="/auth/signout" method="post">
            <button className="rounded-lg bg-[#102a4c] px-4 py-2.5 text-sm font-semibold text-white">
              Sign out
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
