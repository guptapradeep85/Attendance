export default function Loading() {
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-slate-100 px-6"
      role="status"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <span className="size-5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
        <span className="font-semibold text-slate-700">
          Loading attendance workspace…
        </span>
      </div>
    </div>
  );
}
