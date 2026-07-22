import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <section className="card-surface max-w-lg p-8 text-center">
        <p className="font-mono-data text-sm font-semibold text-blue-700">
          404
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-950">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The page may have moved or is not available to your account.
        </p>
        <Link
          href="/dashboard"
          className="mt-5 inline-flex rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white"
        >
          Return to dashboard
        </Link>
      </section>
    </main>
  );
}
