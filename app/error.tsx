"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <section className="card-surface max-w-lg p-7 text-center">
        <AlertTriangle
          className="mx-auto size-10 text-red-600"
          aria-hidden="true"
        />
        <h1 className="mt-4 text-2xl font-bold text-slate-950">
          We couldn’t load this page
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          The request may have been interrupted. Your saved attendance has not
          been changed.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 font-semibold text-white hover:bg-blue-800"
        >
          <RotateCcw className="size-4" aria-hidden="true" /> Try again
        </button>
      </section>
    </main>
  );
}
