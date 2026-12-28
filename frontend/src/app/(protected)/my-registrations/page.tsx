"use client";

import Link from "next/link";
import { useState } from "react";
import ConfirmModal from "@/components/ConfirmModal";
import CountdownTimer from "@/components/CountdownTimer";
import PaginationBar from "@/components/PaginationBar";
import RazorpayCheckoutButton from "@/components/RazorpayCheckoutButton";
import StatusBadge from "@/components/StatusBadge";
import { DEFAULT_PAGE_SIZE, normalizePageResponse } from "@/lib/pagination";
import { useToast } from "@/lib/useToast";
import {
  useCancelRegistrationMutation,
  useGetMyRegistrationsQuery,
} from "@/store/api/registration.api";
import { useAppSelector } from "@/store/hooks";
import { BackendError } from "@/store/types/api.types";
import { RegistrationResponse } from "@/store/types/registration.types";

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
  const resolvedCurrency = currency || "INR";
  if (resolvedCurrency === "INR") {
    return `₹${numeric.toLocaleString("en-IN")}`;
  }
  return `${resolvedCurrency} ${numeric.toLocaleString()}`;
}

export default function MyRegistrationsPage() {
  const { user, isInitialized, accessToken } = useAppSelector(
    (state) => state.auth,
  );
  const { showSuccess, showError } = useToast();

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(DEFAULT_PAGE_SIZE);
  const [cancelTarget, setCancelTarget] = useState<RegistrationResponse | null>(
    null,
  );

  const { data, isLoading, isFetching, error, refetch } =
    useGetMyRegistrationsQuery(
      { page, size },
      { skip: !isInitialized || !accessToken },
    );

  const [cancelRegistration, { isLoading: isCancelling }] =
    useCancelRegistrationMutation();

  const pageData = normalizePageResponse<RegistrationResponse>(data, size);
  const registrations = pageData.content;

  const errorMessage =
    (error as { data?: BackendError } | undefined)?.data?.message ||
    "Failed to load registrations.";

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const eventId = cancelTarget.eventId ?? cancelTarget.event?.id;
    if (!eventId) {
      showError({ message: "Event ID missing for this registration." });
      setCancelTarget(null);
      return;
    }

    try {
      await cancelRegistration(eventId).unwrap();
      showSuccess({
        message:
          "Registration cancelled. Any eligible paid ticket will be refunded automatically.",
      });
      setCancelTarget(null);
    } catch (err: unknown) {
      const msg =
        (err as { data?: BackendError })?.data?.message ||
        "Failed to cancel registration.";
      showError({ message: msg });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Registrations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your event bookings, pending payment holds, and cancellations.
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
            href="/events"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
          >
            Browse Events
          </Link>
        </div>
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
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
            />
          ))}
        </div>
      ) : registrations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            No registrations yet
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Explore upcoming events and reserve your seat.
          </p>
          <Link
            href="/events"
            className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {registrations.map((reg) => {
            const eventId = reg.eventId ?? reg.event?.id;
            const title =
              reg.eventTitle ||
              reg.event?.title ||
              `Event #${eventId ?? reg.id}`;
            const status = String(reg.status || "").toUpperCase();
            const isPendingPayment = status === "PENDING_PAYMENT";
            const canCancel =
              status === "CONFIRMED" || status === "PENDING_PAYMENT";
            const price =
              reg.ticketPrice ?? reg.amount ?? reg.event?.ticketPrice;
            const currency = reg.currency ?? reg.event?.currency;
            const eventStartAt = reg.eventStartAt ?? reg.event?.startAt;

            return (
              <div
                key={reg.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <StatusBadge status={status} />
                    {isPendingPayment && reg.expiresAt && (
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <span>Hold expires:</span>
                        <CountdownTimer expiresAt={reg.expiresAt} />
                      </div>
                    )}
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">
                    {eventId ? (
                      <Link
                        href={`/events/${eventId}`}
                        className="hover:text-indigo-600"
                      >
                        {title}
                      </Link>
                    ) : (
                      title
                    )}
                  </h2>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                    {reg.createdAt && (
                      <span>Registered: {formatDateTime(reg.createdAt)}</span>
                    )}
                    {eventStartAt && (
                      <span>Event: {formatDateTime(eventStartAt)}</span>
                    )}
                    {price !== undefined && price !== null && (
                      <span className="font-semibold text-slate-700">
                        Price: {formatPrice(price, currency)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {isPendingPayment && (
                    <RazorpayCheckoutButton
                      registrationId={reg.id}
                      eventTitle={title}
                      userName={user?.name}
                      userEmail={user?.email}
                      onSuccess={() => refetch()}
                      className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                    />
                  )}

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(reg)}
                      className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
                    >
                      Cancel Registration
                    </button>
                  )}
                </div>
              </div>
            );
          })}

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

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Registration?"
        description={`Are you sure you want to cancel your registration for "${
          cancelTarget?.eventTitle || cancelTarget?.event?.title || "this event"
        }"? Note: Paid confirmed tickets are automatically refunded upon cancellation.`}
        confirmLabel={
          isCancelling ? "Cancelling..." : "Yes, Cancel Registration"
        }
        cancelLabel="Keep Registration"
        variant="danger"
        loading={isCancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
