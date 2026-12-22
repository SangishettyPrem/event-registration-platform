"use client";

import {
  getPageRange,
  getVisiblePages,
  hasNextPage,
  hasPreviousPage,
} from "@/lib/pagination";
import { PageResponse } from "@/store/types/api.types";

interface PaginationBarProps<T> {
  pageData: PageResponse<T>;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  pageSizeOptions?: number[];
  loading?: boolean;
}

export default function PaginationBar<T>({
  pageData,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20, 50],
  loading = false,
}: PaginationBarProps<T>) {
  const pageRange = getPageRange(pageData);
  const canGoPrev = hasPreviousPage(pageData);
  const canGoNext = hasNextPage(pageData);
  const visiblePages = getVisiblePages(pageData.page, pageData.totalPages);

  return (
    <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-2xs sm:flex-row">
      <div className="flex flex-wrap items-center gap-3 text-slate-600">
        <span>
          Showing{" "}
          <span className="font-semibold text-slate-900">
            {pageRange.start}–{pageRange.end}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-900">
            {pageRange.total}
          </span>
        </span>

        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <span>Rows:</span>
            <select
              value={pageData.size}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={!canGoPrev || loading}
          onClick={() => onPageChange(Math.max(0, pageData.page - 1))}
          className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Previous
        </button>

        {visiblePages.map((pageIndex) => (
          <button
            key={pageIndex}
            type="button"
            disabled={loading}
            onClick={() => onPageChange(pageIndex)}
            aria-current={pageIndex === pageData.page ? "page" : undefined}
            className={`min-w-8 cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              pageIndex === pageData.page
                ? "bg-indigo-600 text-white shadow-2xs"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {pageIndex + 1}
          </button>
        ))}

        <button
          type="button"
          disabled={!canGoNext || loading}
          onClick={() => onPageChange(pageData.page + 1)}
          className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Next
        </button>
      </div>
    </div>
  );
}
