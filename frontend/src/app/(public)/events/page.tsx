"use client";

import Link from "next/link";
import { useState } from "react";
import PaginationBar from "@/components/PaginationBar";
import { normalizePageResponse } from "@/lib/pagination";
import { useGetPublicEventsQuery } from "@/store/api/event.api";
import { useAppSelector } from "@/store/hooks";
import {
  EVENT_CATEGORIES,
  EventCateogry,
  PublicEventsQueryParams,
} from "@/store/types/event.types";
import { getRegisteredCount } from "@/lib/registeredCount";
import { BackendError } from "@/store/types/api.types";

const DEFAULT_EVENTS_PAGE_SIZE = 9;

const STATUS_BADGE_MAP = {
  DRAFT: "bg-slate-100 text-slate-700 ring-slate-200",
  PUBLISHED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  ONGOING: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  COMPLETED: "bg-slate-100 text-slate-600 ring-slate-200",
  CANCELLED: "bg-rose-50 text-rose-700 ring-rose-200",
};

function formatCategoryLabel(category: EventCateogry) {
  if (!category) return "—";
  return category.charAt(0) + category.slice(1).toLowerCase();
}

function formatDateTime(iso: string | null) {
  if (!iso) return "TBA";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatPrice(amount: number, currency = "INR") {
  const numeric = Number(amount ?? 0);
  if (!Number.isFinite(numeric) || numeric <= 0) return "Free";
  if (currency === "INR") return `₹${numeric.toLocaleString("en-IN")}`;
  return `${currency} ${numeric.toLocaleString()}`;
}

export default function EventsPage() {
  const { user } = useAppSelector((state) => state.auth);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(DEFAULT_EVENTS_PAGE_SIZE);
  const [selectedCategory, setSelectedCategory] =
    useState<EventCateogry | null>(null);

  const queryArgs: PublicEventsQueryParams = {
    page,
    size,
    ...(selectedCategory ? { category: selectedCategory } : {}),
  };

  const { data, isLoading, isFetching, error, refetch } =
    useGetPublicEventsQuery(queryArgs);

  const pageData = normalizePageResponse(data, size);
  const events = pageData.content;

  const isOrganizer = user?.role === "ORGANIZER";
  let errorMessage = null;
  if (error) {
    errorMessage =
      (error as { data?: BackendError } | undefined)?.data?.message ||
      "This event could not be found or failed to load.";
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Explore Events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse upcoming workshops, conferences, and meetups with live seat
            availability.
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
          {isOrganizer && (
            <Link
              href="/organizer/events/new"
              className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              + Create Event
            </Link>
          )}
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <label
            htmlFor="category-filter"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            Category
          </label>
          <select
            id="category-filter"
            value={selectedCategory ?? ""}
            onChange={(e) => {
              const value = e.target.value;
              setSelectedCategory(
                value === "" ? null : (value as EventCateogry),
              );
              setPage(0);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 focus:outline-none"
          >
            <option value={""}>All Categories</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {formatCategoryLabel(category)}
              </option>
            ))}
          </select>
        </div>

        {selectedCategory && (
          <button
            type="button"
            onClick={() => {
              setSelectedCategory(null);
              setPage(0);
            }}
            className="cursor-pointer text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Clear filter
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center"
        >
          <span>{errorMessage}</span>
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
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="flex justify-between">
                <div className="h-5 w-20 rounded-full bg-slate-200" />
                <div className="h-6 w-14 rounded-lg bg-slate-200" />
              </div>
              <div className="mt-4 h-6 w-3/4 rounded bg-slate-200" />
              <div className="mt-3 h-4 w-1/2 rounded bg-slate-100" />
              <div className="mt-3 h-4 w-full rounded bg-slate-100" />
              <div className="mt-2 h-4 w-2/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            No events found
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {selectedCategory
              ? `There are no events available in ${formatCategoryLabel(selectedCategory)} right now.`
              : "There are no public events available right now."}
          </p>
          {selectedCategory && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory(null);
                setPage(0);
              }}
              className="mt-4 cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Show All Events
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => {
              const {
                registered,
                capacity,
                isFull,
                capacityPct: pct,
              } = getRegisteredCount(event);

              return (
                <article
                  key={event.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                            STATUS_BADGE_MAP[event.status] ||
                            "bg-slate-100 text-slate-700 ring-slate-200"
                          }`}
                        >
                          {event.status}
                        </span>
                        {event.category && (
                          <span className="inline-flex items-center rounded-full bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
                            {formatCategoryLabel(event.category)}
                          </span>
                        )}
                      </div>
                      <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                        {formatPrice(event.ticketPrice, event.currency)}
                      </span>
                    </div>

                    <h2 className="mt-4 line-clamp-2 text-lg font-bold text-slate-900">
                      <Link
                        href={`/events/${event.id}`}
                        className="hover:text-indigo-600"
                      >
                        {event.title}
                      </Link>
                    </h2>

                    <div className="mt-2 space-y-1 text-xs text-slate-500">
                      <p className="font-medium text-slate-700">
                        {formatDateTime(event.startAt)}
                      </p>
                      {event.venue && <p className="truncate">{event.venue}</p>}
                      {event.organizer?.name && (
                        <p className="truncate">
                          By{" "}
                          <span className="font-medium text-slate-700">
                            {event.organizer.name}
                          </span>
                        </p>
                      )}
                    </div>

                    {event.description && (
                      <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">
                        {event.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-6 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-500">Seat Availability</span>
                      <span
                        className={
                          isFull
                            ? "font-semibold text-rose-600"
                            : "font-semibold text-slate-800"
                        }
                      >
                        {registered} / {capacity} {isFull ? "(Full)" : "filled"}
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isFull ? "bg-rose-500" : "bg-indigo-600"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-semibold ${
                          event.registrationOpen
                            ? "text-emerald-700"
                            : "text-slate-400"
                        }`}
                      >
                        {event.registrationOpen
                          ? "Registration Open"
                          : "Registration Closed"}
                      </span>

                      <Link
                        href={`/events/${event.id}`}
                        className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-600"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <PaginationBar
            pageData={pageData}
            loading={isFetching}
            pageSizeOptions={[6, 9, 12, 24]}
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
