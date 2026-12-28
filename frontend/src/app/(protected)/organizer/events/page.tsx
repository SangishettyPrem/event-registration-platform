"use client";

import Link from "next/link";
import { useState } from "react";
import PaginationBar from "@/components/PaginationBar";
import { DEFAULT_PAGE_SIZE, normalizePageResponse } from "@/lib/pagination";
import { useGetOrganizerEventsQuery } from "@/store/api/event.api";
import { useAppSelector } from "@/store/hooks";
import { BackendError } from "@/store/types/api.types";
import {
  EventCateogry,
  EventResponse,
  EventStatus,
} from "@/store/types/event.types";

type StatusFilter = "ALL" | EventStatus;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "DRAFT", label: "Draft" },
  { value: "PUBLISHED", label: "Published" },
  { value: "ONGOING", label: "Ongoing" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const STATUS_BADGE_MAP: Record<EventStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700 ring-slate-200",
  PUBLISHED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  ONGOING: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  COMPLETED: "bg-slate-100 text-slate-600 ring-slate-200",
  CANCELLED: "bg-rose-50 text-rose-700 ring-rose-200",
};

function formatCategoryLabel(category: EventCateogry): string {
  return category.charAt(0) + category.slice(1).toLowerCase();
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatPrice(amount: number, currency = "INR"): string {
  if (!Number.isFinite(amount) || amount <= 0) return "Free";
  if (currency === "INR") return `₹${amount.toLocaleString("en-IN")}`;
  return `${currency} ${amount.toLocaleString()}`;
}

export default function OrganizerEventsPage() {
  const { isInitialized, accessToken } = useAppSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(DEFAULT_PAGE_SIZE);

  const queryArgs = {
    page,
    size,
    ...(activeTab === "ALL" ? {} : { status: activeTab }),
  };

  const { data, isLoading, isFetching, error, refetch } =
    useGetOrganizerEventsQuery(queryArgs, {
      skip: !isInitialized || !accessToken,
    });

  const pageData = normalizePageResponse<EventResponse>(data, size);
  const events = pageData.content;

  const loadErrorMessage =
    (error as { data?: BackendError } | undefined)?.data?.message ||
    "Unable to load your events.";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            View and track all events you have created across every status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isFetching}
            onClick={() => refetch()}
            className="inline-flex cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-60"
          >
            {isFetching ? "Refreshing..." : "Refresh"}
          </button>
          <Link
            href="/organizer/events/new"
            className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            + Create Event
          </Link>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter events by status"
        className="inline-flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs"
      >
        {STATUS_TABS.map((tab) => {
          const isSelected = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveTab(tab.value);
                setPage(0);
              }}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${isSelected
                ? "bg-indigo-600 text-white shadow-2xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center"
        >
          <span>{loadErrorMessage}</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer self-start rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            No {activeTab === "ALL" ? "" : `${activeTab.toLowerCase()} `}events
            found
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {activeTab === "ALL"
              ? "Get started by creating your first event."
              : `You don't have any events with status ${activeTab} right now.`}
          </p>
          {activeTab === "ALL" && (
            <Link
              href="/organizer/events/new"
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              + Create Event
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-5 py-3.5">Schedule</th>
                    <th className="px-5 py-3.5">Capacity</th>
                    <th className="px-5 py-3.5">Price</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white align-top">
                  {events.map((event) => {
                    const registered = Number(event.registeredCount ?? 0);
                    const capacity = Number(event.maxCapacity ?? 0);
                    const isFull = capacity > 0 && registered >= capacity;
                    const pct =
                      capacity > 0
                        ? Math.min(
                          100,
                          Math.round((registered / capacity) * 100),
                        )
                        : 0;

                    return (
                      <tr key={event.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-4">
                          <Link
                            href={`/organizer/events/${event.id}`}
                            className="font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {event.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {formatCategoryLabel(event.category)} &middot;{" "}
                            {event.venue}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-600">
                          <p className="font-medium text-slate-800">
                            {formatDateTime(event.startAt)}
                          </p>
                          <p className="mt-0.5 text-slate-400">
                            to {formatDateTime(event.endAt)}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <div className="w-28">
                            <div className="flex items-center justify-between text-xs font-medium">
                              <span
                                className={
                                  isFull
                                    ? "font-semibold text-rose-600"
                                    : "text-slate-700"
                                }
                              >
                                {registered} / {capacity}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {pct}%
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${isFull ? "bg-rose-500" : "bg-indigo-600"
                                  }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                          {formatPrice(event.ticketPrice, event.currency)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_BADGE_MAP[event.status] ||
                                "bg-slate-100 text-slate-700 ring-slate-200"
                                }`}
                            >
                              {event.status}
                            </span>
                            {event.registrationOpen && (
                              <span className="text-[11px] font-medium text-sky-700">
                                Reg. Open
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-right">
                          <div className="inline-flex items-center justify-end gap-2 w-full">
                            {(event.status === "DRAFT" ||
                              event.status === "PUBLISHED") && (
                                <Link
                                  href={`/organizer/events/${event.id}/edit`}
                                  className="inline-flex items-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 w-full text-center"
                                >
                                  Edit
                                </Link>
                              )}
                            <Link
                              href={`/events/${event.id}`}
                              className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 w-full"
                            >
                              View Event
                            </Link>
                          </div>
                          <div className="mt-2">
                            <Link
                              href={`/organizer/events/${event.id}`}
                              className="inline-flex w-full items-center justify-center rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                            >
                              Manage Event
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <PaginationBar
            pageData={pageData}
            loading={isFetching}
            onPageChange={(nextPage) => setPage(nextPage)}
            onPageSizeChange={(nextSize) => {
              setSize(nextSize);
              setPage(0);
            }}
          />
        </div>
      )}
    </div>
  );
}
