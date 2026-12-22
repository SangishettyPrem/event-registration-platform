"use client";

export default function PaginationControls({
  page,
  totalPages,
  totalElements,
  onPageChange,
  loading = false,
}) {
  if (!totalPages || totalPages <= 1) {
    return null;
  }

  const isFirst = page <= 0;
  const isLast = page >= totalPages - 1;

  return (
    <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs sm:flex-row">
      <p className="text-sm text-slate-600">
        Page <span className="font-semibold text-slate-900">{page + 1}</span>{" "}
        of <span className="font-semibold text-slate-900">{totalPages}</span>
        {typeof totalElements === "number" && (
          <span className="text-slate-400">
            {" "}
            ({totalElements} total {totalElements === 1 ? "item" : "items"})
          </span>
        )}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={isFirst || loading}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={isLast || loading}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Next
        </button>
      </div>
    </div>
  );
}
