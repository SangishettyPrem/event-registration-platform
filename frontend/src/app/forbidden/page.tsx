import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-lg font-bold text-rose-600">
          403
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Access Forbidden
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          You don&apos;t have permission to view this page or the requested
          redirect is not allowed.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            href="/events"
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Back to Events
          </Link>
        </div>
      </div>
    </main>
  );
}
