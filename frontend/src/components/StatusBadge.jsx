"use client";

const STATUS_STYLES = {
  CONFIRMED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  SUCCEEDED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  PUBLISHED: "bg-emerald-50 text-emerald-700 ring-emerald-200",

  PENDING_PAYMENT: "bg-amber-50 text-amber-800 ring-amber-200",
  INITIATED: "bg-amber-50 text-amber-800 ring-amber-200",
  ONGOING: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  WAITLISTED: "bg-sky-50 text-sky-700 ring-sky-200",

  EXPIRED: "bg-slate-100 text-slate-600 ring-slate-200",
  COMPLETED: "bg-slate-100 text-slate-600 ring-slate-200",
  DRAFT: "bg-slate-100 text-slate-600 ring-slate-200",

  CANCELLED: "bg-rose-50 text-rose-700 ring-rose-200",
  FAILED: "bg-rose-50 text-rose-700 ring-rose-200",
  REFUNDED: "bg-purple-50 text-purple-700 ring-purple-200",
};

export default function StatusBadge({ status }) {
  const normalized = String(status || "UNKNOWN").toUpperCase();
  const style =
    STATUS_STYLES[normalized] || "bg-slate-100 text-slate-700 ring-slate-200";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style}`}
    >
      {normalized.replaceAll("_", " ")}
    </span>
  );
}
