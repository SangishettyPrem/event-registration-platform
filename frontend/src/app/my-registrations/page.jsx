"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import StatusBadge from "@/components/StatusBadge";
import CountdownTimer from "@/components/CountdownTimer";
import PaginationControls from "@/components/PaginationControls";
import ConfirmModal from "@/components/ConfirmModal";
import {
  cancelRegistration,
  getMyRegistrations,
} from "@/lib/registrationApi";
import { initiatePayment } from "@/lib/paymentApi";
import {
  formatDateTime,
  formatPrice,
  getApiErrorMessage,
  normalizePageResponse,
} from "@/lib/formatters";
import { useToast } from "@/context/ToastContext";

export default function MyRegistrationsPage() {
  const router = useRouter();
  const toast = useToast();

  const [page, setPage] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);
  const [pageData, setPageData] = useState({
    content: [],
    page: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payingId, setPayingId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getMyRegistrations(page, 10)
      .then((data) => {
        if (!cancelled) {
          setPageData(normalizePageResponse(data));
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getApiErrorMessage(err, "Failed to load registrations."));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, refreshTick]);

  const handlePageChange = useCallback((nextPage) => {
    setLoading(true);
    setError("");
    setPage(nextPage);
  }, []);

  const triggerRefresh = useCallback(() => {
    setLoading(true);
    setError("");
    setRefreshTick((t) => t + 1);
  }, []);

  const handleCompletePayment = async (reg) => {
    setPayingId(reg.id);
    try {
      const payment = await initiatePayment(reg.id);
      const orderId = payment?.providerOrderId;
      if (!orderId) {
        throw new Error("Order ID was not returned by payment service.");
      }
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          `mock_checkout_${orderId}`,
          JSON.stringify({
            providerOrderId: orderId,
            amount: payment.amount ?? reg.amount ?? reg.ticketPrice,
            currency: payment.currency ?? reg.currency ?? "INR",
            expiresAt: reg.expiresAt ?? payment.expiresAt ?? null,
            eventTitle: reg.eventTitle ?? reg.event?.title,
            registrationId: reg.id,
          })
        );
      }
      router.push(`/mock-checkout/${encodeURIComponent(orderId)}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Unable to initiate payment."));
    } finally {
      setPayingId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const eventId = cancelTarget.eventId ?? cancelTarget.event?.id;
    if (!eventId) {
      toast.error("Event ID missing for this registration.");
      setCancelTarget(null);
      return;
    }

    setCancelling(true);
    try {
      await cancelRegistration(eventId);
      toast.success(
        "Registration cancelled. Any eligible paid ticket will be refunded automatically.",
        "Registration Cancelled"
      );
      setCancelTarget(null);
      triggerRefresh();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to cancel registration."));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <ProtectedRoute>
      <div>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              My Registrations
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Track your event bookings, pending payment holds, and cancellations.
            </p>
          </div>
          <Link
            href="/events"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            Browse Events
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={triggerRefresh}
              className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-8 space-y-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
              />
            ))}
          </div>
        ) : pageData.content.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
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
          <>
            <div className="mt-8 space-y-4">
              {pageData.content.map((reg) => {
                const eventId = reg.eventId ?? reg.event?.id;
                const title =
                  reg.eventTitle || reg.event?.title || `Event #${eventId}`;
                const status = String(reg.status || "").toUpperCase();
                const isPendingPayment = status === "PENDING_PAYMENT";
                const canCancel =
                  status === "CONFIRMED" || status === "PENDING_PAYMENT";
                const price = reg.ticketPrice ?? reg.amount;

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
                          <span>
                            Registered: {formatDateTime(reg.createdAt)}
                          </span>
                        )}
                        {(reg.eventStartAt || reg.event?.startAt) && (
                          <span>
                            Event:{" "}
                            {formatDateTime(
                              reg.eventStartAt || reg.event?.startAt
                            )}
                          </span>
                        )}
                        {price !== undefined && price !== null && (
                          <span className="font-semibold text-slate-700">
                            Price: {formatPrice(price, reg.currency)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {isPendingPayment && (
                        <button
                          type="button"
                          disabled={payingId === reg.id}
                          onClick={() => handleCompletePayment(reg)}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                        >
                          {payingId === reg.id && (
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          )}
                          Complete Payment
                        </button>
                      )}

                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(reg)}
                          className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
                        >
                          Cancel Registration
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <PaginationControls
              page={pageData.page}
              totalPages={pageData.totalPages}
              totalElements={pageData.totalElements}
              loading={loading}
              onPageChange={handlePageChange}
            />
          </>
        )}

        <ConfirmModal
          open={Boolean(cancelTarget)}
          title="Cancel Registration?"
          description={`Are you sure you want to cancel your registration for "${
            cancelTarget?.eventTitle || cancelTarget?.event?.title || "this event"
          }"? Note: Paid confirmed tickets are automatically refunded upon cancellation.`}
          confirmLabel={cancelling ? "Cancelling..." : "Yes, Cancel Registration"}
          cancelLabel="Keep Registration"
          variant="danger"
          loading={cancelling}
          onConfirm={handleConfirmCancel}
          onCancel={() => setCancelTarget(null)}
        />
      </div>
    </ProtectedRoute>
  );
}
