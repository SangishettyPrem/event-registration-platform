"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import PaginationBar from "@/components/PaginationBar";
import StatusBadge from "@/components/StatusBadge";
import { DEFAULT_PAGE_SIZE, normalizePageResponse } from "@/lib/pagination";
import {
  useGetEventByIdQuery,
  useGetOrganizerEventPaymentsQuery,
  useGetOrganizerEventRegistrationsQuery,
  useGetOrganizerEventWaitlistQuery,
} from "@/store/api/event.api";
import { useAppSelector } from "@/store/hooks";
import { BackendError } from "@/store/types/api.types";
import {
  EventCateogry,
  OrganizerEventPayments,
  OrganizerEventRegistrations,
  OrganizerEventWaitlists,
} from "@/store/types/event.types";

type DetailTab = "overview" | "registrations" | "waitlist" | "payments";

const TABS: { value: DetailTab; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "registrations", label: "Registrations" },
  { value: "waitlist", label: "Waitlist" },
  { value: "payments", label: "Payments" },
];

const REG_STATUS_FILTERS = [
  "ALL",
  "CONFIRMED",
  "PENDING_PAYMENT",
  "EXPIRED",
  "CANCELLED",
  "WAITLISTED",
] as const;

const WAITLIST_STATUS_FILTERS = [
  "ALL",
  "WAITING",
  "PROMOTED",
  "CANCELLED",
] as const;

const PAYMENT_STATUS_FILTERS = [
  "ALL",
  "INITIATED",
  "SUCCEEDED",
  "FAILED",
  "REFUNDED",
] as const;

function formatCategoryLabel(category?: EventCateogry): string {
  if (!category) return "—";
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

function formatPrice(amount?: number | null, currency?: string | null): string {
  const numeric = Number(amount ?? 0);
  if (!Number.isFinite(numeric) || numeric <= 0) return "Free";
  const resolved = currency || "INR";
  if (resolved === "INR") return `₹${numeric.toLocaleString("en-IN")}`;
  return `${resolved} ${numeric.toLocaleString()}`;
}

export default function OrganizerEventDetailClient() {
  const params = useParams<{ id: string }>();
  const eventId = params?.id ? String(params.id) : "";
  const { user, isInitialized, accessToken } = useAppSelector(
    (state) => state.auth,
  );

  const [activeTab, setActiveTab] = useState<DetailTab>("overview");

  const [regPage, setRegPage] = useState(0);
  const [regSize, setRegSize] = useState(DEFAULT_PAGE_SIZE);
  const [regStatus, setRegStatus] = useState<string>("ALL");

  const [waitlistPage, setWaitlistPage] = useState(0);
  const [waitlistSize, setWaitlistSize] = useState(DEFAULT_PAGE_SIZE);
  const [waitlistStatus, setWaitlistStatus] = useState<string>("ALL");

  const [payPage, setPayPage] = useState(0);
  const [paySize, setPaySize] = useState(DEFAULT_PAGE_SIZE);
  const [payStatus, setPayStatus] = useState<string>("ALL");

  const canFetch = Boolean(eventId && isInitialized && accessToken);

  const {
    data: event,
    isLoading: eventLoading,
    isFetching: eventFetching,
    error: eventError,
    refetch: refetchEvent,
  } = useGetEventByIdQuery(eventId, {
    skip: !canFetch,
  });

  const isOwner = Boolean(user && event && event.organizer?.id === user.id);

  const {
    data: regData,
    isLoading: regLoading,
    isFetching: regFetching,
    error: regError,
    refetch: refetchRegs,
  } = useGetOrganizerEventRegistrationsQuery(
    {
      eventId,
      page: regPage,
      size: regSize,
      ...(regStatus === "ALL" ? {} : { status: regStatus }),
    },
    { skip: !canFetch || !isOwner || activeTab !== "registrations" },
  );

  const {
    data: waitlistData,
    isLoading: waitlistLoading,
    isFetching: waitlistFetching,
    error: waitlistError,
    refetch: refetchWaitlist,
  } = useGetOrganizerEventWaitlistQuery(
    {
      eventId,
      page: waitlistPage,
      size: waitlistSize,
      ...(waitlistStatus === "ALL" ? {} : { status: waitlistStatus }),
    },
    { skip: !canFetch || !isOwner || activeTab !== "waitlist" },
  );

  const {
    data: payData,
    isLoading: payLoading,
    isFetching: payFetching,
    error: payError,
    refetch: refetchPayments,
  } = useGetOrganizerEventPaymentsQuery(
    {
      eventId,
      page: payPage,
      size: paySize,
      ...(payStatus === "ALL" ? {} : { status: payStatus }),
    },
    { skip: !canFetch || !isOwner || activeTab !== "payments" },
  );

  if (eventLoading || !isInitialized) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white p-8" />
      </div>
    );
  }

  if (eventError || !event) {
    const errMsg =
      (eventError as { data?: BackendError } | undefined)?.data?.message ||
      "Unable to load event details.";

    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Event Unavailable</h1>
        <p className="mt-2 text-sm text-rose-700">{errMsg}</p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => refetchEvent()}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Retry
          </button>
          <Link
            href="/organizer/events"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Back to My Events
          </Link>
        </div>
      </div>
    );
  }

  if (user && !isOwner) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Access Restricted</h1>
        <p className="mt-2 text-sm text-slate-600">
          You can only manage registrations, waitlist, and payments for events
          you created.
        </p>
        <Link
          href="/organizer/events"
          className="mt-6 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Back to My Events
        </Link>
      </div>
    );
  }

  const registered = Number(event.registeredCount ?? 0);
  const capacity = Number(event.maxCapacity ?? 0);
  const remainingSeats = Math.max(0, capacity - registered);
  const capacityPct =
    capacity > 0 ? Math.min(100, Math.round((registered / capacity) * 100)) : 0;
  const isEditable = event.status === "DRAFT" || event.status === "PUBLISHED";

  const regPageData = normalizePageResponse<OrganizerEventRegistrations>(
    regData,
    regSize,
  );
  const waitlistPageData = normalizePageResponse<OrganizerEventWaitlists>(
    waitlistData,
    waitlistSize,
  );
  const payPageData = normalizePageResponse<OrganizerEventPayments>(
    payData,
    paySize,
  );

  const handleRefreshActive = () => {
    refetchEvent();
    if (activeTab === "registrations") refetchRegs();
    if (activeTab === "waitlist") refetchWaitlist();
    if (activeTab === "payments") refetchPayments();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <Link
            href="/organizer/events"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-indigo-600"
          >
            &larr; Back to My Events
          </Link>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <StatusBadge status={event.status} />
            <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
              {formatCategoryLabel(event.category)}
            </span>
            <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">
              {formatPrice(event.ticketPrice, event.currency)}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {event.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {event.venue} &middot; {formatDateTime(event.startAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={
              eventFetching || regFetching || waitlistFetching || payFetching
            }
            onClick={handleRefreshActive}
            className="inline-flex cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-60"
          >
            Refresh
          </button>
          <Link
            href={`/events/${event.id}`}
            className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
          >
            Public View
          </Link>
          {isEditable && (
            <Link
              href={`/organizer/events/${event.id}/edit`}
              className="inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              Edit Event
            </Link>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Event management sections"
        className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs"
      >
        {TABS.map((tab) => {
          const isSelected = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.value)}
              className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold transition ${
                isSelected
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Seats Filled</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {registered} / {capacity}
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600"
                  style={{ width: `${capacityPct}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">
                Remaining Seats
              </p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {remainingSeats}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {capacityPct}% capacity utilized
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Ticket Price</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {formatPrice(event.ticketPrice, event.currency)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Currency: {event.currency || "INR"}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">
                Registration Window
              </p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {event.registrationOpen ? "Open" : "Closed"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Closes {formatDateTime(event.registrationEndAt)}
              </p>
            </div>
          </div>

          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            {event.status === "CANCELLED" && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
              >
                <p className="font-semibold">This event is cancelled.</p>
                {event.cancellationReason && (
                  <p className="mt-1 text-rose-800">
                    Reason: {event.cancellationReason}
                  </p>
                )}
              </div>
            )}

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Description
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-700">
                {event.description}
              </p>
            </div>

            <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Event Starts
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {formatDateTime(event.startAt)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Event Ends</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {formatDateTime(event.endAt)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Registration Opens
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {formatDateTime(event.registrationStartAt)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Registration Closes
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {formatDateTime(event.registrationEndAt)}
                </p>
              </div>
            </div>

            <dl className="flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <div>
                <dt className="inline font-medium">Event ID:</dt>{" "}
                <dd className="inline font-mono">#{event.id}</dd>
              </div>
              <div>
                <dt className="inline font-medium">Version:</dt>{" "}
                <dd className="inline font-mono">v{event.version}</dd>
              </div>
              {event.publishedAt && (
                <div>
                  <dt className="inline font-medium">Published:</dt>{" "}
                  <dd className="inline">
                    {formatDateTime(event.publishedAt)}
                  </dd>
                </div>
              )}
              <div>
                <dt className="inline font-medium">Created:</dt>{" "}
                <dd className="inline">{formatDateTime(event.createdAt)}</dd>
              </div>
              <div>
                <dt className="inline font-medium">Updated:</dt>{" "}
                <dd className="inline">{formatDateTime(event.updatedAt)}</dd>
              </div>
            </dl>
          </section>
        </div>
      )}

      {/* REGISTRATIONS TAB */}
      {activeTab === "registrations" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs">
            {REG_STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setRegStatus(status);
                  setRegPage(0);
                }}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  regStatus === status
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {status.replaceAll("_", " ")}
              </button>
            ))}
          </div>

          {regError && (
            <div
              role="alert"
              className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <span>
                {(regError as { data?: BackendError })?.data?.message ||
                  "Failed to load event registrations."}
              </span>
              <button
                type="button"
                onClick={() => refetchRegs()}
                className="cursor-pointer rounded-lg bg-white px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200"
              >
                Retry
              </button>
            </div>
          )}

          {regLoading ? (
            <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ) : regPageData.content.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-base font-semibold text-slate-900">
                No registrations found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {regStatus === "ALL"
                  ? "No attendees have registered for this event yet."
                  : `No registrations with status ${regStatus}.`}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-3.5">ID</th>
                        <th className="px-5 py-3.5">Attendee</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Registered At</th>
                        <th className="px-5 py-3.5">Hold Expires</th>
                        <th className="px-5 py-3.5">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {regPageData.content.map((reg) => {
                        const name = reg.attendeeName;
                        const email = reg.attendeeEmail;
                        const amount = reg.amountPaid;

                        return (
                          <tr
                            key={reg.registrationId}
                            className="hover:bg-slate-50/60"
                          >
                            <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-slate-500">
                              #{reg.registrationId}
                            </td>
                            <td className="px-5 py-4">
                              <p className="font-semibold text-slate-900">
                                {name}
                              </p>
                              {email && (
                                <p className="text-xs text-slate-500">
                                  {email}
                                </p>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-5 py-4">
                              <StatusBadge status={reg.status} />
                            </td>
                            <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                              {formatDateTime(reg.registeredAt)}
                            </td>
                            <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                              {formatDateTime(reg.expiresAt)}
                            </td>
                            <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                              {formatPrice(amount, event.currency)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <PaginationBar
                pageData={regPageData}
                loading={regFetching}
                onPageChange={(nextPage) => setRegPage(nextPage)}
                onPageSizeChange={(nextSize) => {
                  setRegSize(nextSize);
                  setRegPage(0);
                }}
              />
            </>
          )}
        </div>
      )}

      {/* WAITLIST TAB */}
      {activeTab === "waitlist" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs">
            {WAITLIST_STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setWaitlistStatus(status);
                  setWaitlistPage(0);
                }}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  waitlistStatus === status
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {waitlistError && (
            <div
              role="alert"
              className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <span>
                {(waitlistError as { data?: BackendError })?.data?.message ||
                  "Failed to load event waitlist."}
              </span>
              <button
                type="button"
                onClick={() => refetchWaitlist()}
                className="cursor-pointer rounded-lg bg-white px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200"
              >
                Retry
              </button>
            </div>
          )}

          {waitlistLoading ? (
            <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ) : waitlistPageData.content.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-base font-semibold text-slate-900">
                No waitlist entries found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {waitlistStatus === "ALL"
                  ? "No attendees are on the waitlist for this event."
                  : `No waitlist entries with status ${waitlistStatus}.`}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-3.5">Waitlist ID</th>
                        <th className="px-5 py-3.5">Attendee</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Joined / Promoted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {waitlistPageData.content.map((item, index) => {
                        return (
                          <tr key={index} className="hover:bg-slate-50/60">
                            <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-slate-500">
                              #{item.waitlistId}
                            </td>
                            <td className="px-5 py-4">
                              <p className="font-semibold text-slate-900">
                                {item.attendeeName}
                              </p>
                              {item.attendeeEmail && (
                                <p className="text-xs text-slate-500">
                                  {item.attendeeEmail}
                                </p>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-5 py-4">
                              <StatusBadge status={item.status} />
                            </td>
                            <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                              {formatDateTime(item.promotedAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <PaginationBar
                pageData={waitlistPageData}
                loading={waitlistFetching}
                onPageChange={(nextPage) => setWaitlistPage(nextPage)}
                onPageSizeChange={(nextSize) => {
                  setWaitlistSize(nextSize);
                  setWaitlistPage(0);
                }}
              />
            </>
          )}
        </div>
      )}

      {/* PAYMENTS TAB */}
      {activeTab === "payments" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs">
            {PAYMENT_STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setPayStatus(status);
                  setPayPage(0);
                }}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  payStatus === status
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {payError && (
            <div
              role="alert"
              className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <span>
                {(payError as { data?: BackendError })?.data?.message ||
                  "Failed to load event payments."}
              </span>
              <button
                type="button"
                onClick={() => refetchPayments()}
                className="cursor-pointer rounded-lg bg-white px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200"
              >
                Retry
              </button>
            </div>
          )}

          {payLoading ? (
            <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ) : payPageData.content.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-base font-semibold text-slate-900">
                No payment records found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {payStatus === "ALL"
                  ? "No payment transactions have been recorded for this event yet."
                  : `No payments with status ${payStatus}.`}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-3.5">Order ID</th>
                        <th className="px-5 py-3.5">Attendee</th>
                        <th className="px-5 py-3.5">Amount</th>
                        <th className="px-5 py-3.5">Provider</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Created At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {payPageData.content.map((payment) => {
                        const name = payment.attendeeName;
                        const email = payment.attendeeEmail;

                        return (
                          <tr
                            key={payment.providerOrderId}
                            className="hover:bg-slate-50/60"
                          >
                            <td className="whitespace-nowrap px-5 py-4 font-mono text-xs font-medium text-slate-800">
                              {payment.providerOrderId}
                            </td>
                            <td className="px-5 py-4">
                              <p className="font-semibold text-slate-900">
                                {name}
                              </p>
                              {email && (
                                <p className="text-xs text-slate-500">
                                  {email}
                                </p>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                              {formatPrice(
                                payment.amount,
                                payment.currency || event.currency,
                              )}
                            </td>
                            <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                              {payment.provider || "RAZORPAY"}
                            </td>
                            <td className="whitespace-nowrap px-5 py-4">
                              <StatusBadge status={payment.status} />
                            </td>
                            <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                              {formatDateTime(payment.paidAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <PaginationBar
                pageData={payPageData}
                loading={payFetching}
                onPageChange={(nextPage) => setPayPage(nextPage)}
                onPageSizeChange={(nextSize) => {
                  setPaySize(nextSize);
                  setPayPage(0);
                }}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
