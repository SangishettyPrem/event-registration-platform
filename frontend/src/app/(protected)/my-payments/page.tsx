"use client";

import Link from "next/link";
import { useState } from "react";
import ConfirmModal from "@/components/ConfirmModal";
import PaginationBar from "@/components/PaginationBar";
import StatusBadge from "@/components/StatusBadge";
import { DEFAULT_PAGE_SIZE, normalizePageResponse } from "@/lib/pagination";
import { useToast } from "@/lib/useToast";
import {
  useAdminRefundPaymentMutation,
  useGetMyPaymentsQuery,
} from "@/store/api/payment.api";
import { useAppSelector } from "@/store/hooks";
import { BackendError } from "@/store/types/api.types";
import {
  PaymentResponse,
  PaymentStatus,
} from "@/store/types/registration.types";

type StatusFilter = "ALL" | PaymentStatus;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "INITIATED", label: "Initiated" },
  { value: "SUCCEEDED", label: "Succeeded" },
  { value: "FAILED", label: "Failed" },
  { value: "REFUNDED", label: "Refunded" },
];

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

export default function MyPaymentsPage() {
  const { user, isInitialized, accessToken } = useAppSelector(
    (state) => state.auth,
  );
  const { showSuccess, showError } = useToast();

  const [activeTab, setActiveTab] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(DEFAULT_PAGE_SIZE);
  const [refundTarget, setRefundTarget] = useState<PaymentResponse | null>(
    null,
  );

  const queryArgs = {
    page,
    size,
    ...(activeTab === "ALL" ? {} : { status: activeTab }),
  };

  const { data, isLoading, isFetching, error, refetch } = useGetMyPaymentsQuery(
    queryArgs,
    {
      skip: !isInitialized || !accessToken,
    },
  );

  const [adminRefundPayment, { isLoading: isRefunding }] =
    useAdminRefundPaymentMutation();

  const pageData = normalizePageResponse<PaymentResponse>(data, size);
  const payments = pageData.content;
  const isAdmin = user?.role === "ADMIN";

  const errorMessage =
    (error as { data?: BackendError } | undefined)?.data?.message ||
    "Failed to load payment history.";

  const handleConfirmRefund = async () => {
    if (!refundTarget?.id) return;
    try {
      await adminRefundPayment(refundTarget.id).unwrap();
      showSuccess({ message: "Payment refunded successfully." });
      setRefundTarget(null);
    } catch (err: unknown) {
      const msg =
        (err as { data?: BackendError })?.data?.message ||
        "Failed to refund payment.";
      showError({ message: msg });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Payments
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review your initiated, completed, failed, and refunded transactions.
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
            href="/my-registrations"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
          >
            My Registrations
          </Link>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter payments by status"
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
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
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
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : payments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            No {activeTab === "ALL" ? "" : `${activeTab.toLowerCase()} `}
            payment records
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {activeTab === "ALL"
              ? "Payments you initiate for paid events will appear here."
              : `You don't have any payments with status ${activeTab}.`}
          </p>
          {activeTab === "ALL" && (
            <Link
              href="/events"
              className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Browse Events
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
                    <th className="px-5 py-3.5">Order ID</th>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-5 py-3.5">Amount</th>
                    <th className="px-5 py-3.5">Currency</th>
                    <th className="px-5 py-3.5">Provider</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Created At</th>
                    {isAdmin && (
                      <th className="px-5 py-3.5 text-right">Action</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {payments.map((payment) => (
                    <tr
                      key={payment.id ?? payment.providerOrderId}
                      className="hover:bg-slate-50/60"
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-mono text-xs font-medium text-slate-800">
                        {payment.providerOrderId || "—"}
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-900">
                        {payment.eventTitle || "Event Ticket"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                        {formatPrice(payment.amount, payment.currency)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {payment.currency || "INR"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {payment.provider || "RAZORPAY"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <StatusBadge status={payment.status} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                        {formatDateTime(payment.createdAt)}
                      </td>
                      {isAdmin && (
                        <td className="whitespace-nowrap px-5 py-4 text-right">
                          {payment.status === "SUCCEEDED" && payment.id && (
                            <button
                              type="button"
                              disabled={isRefunding}
                              onClick={() => setRefundTarget(payment)}
                              className="cursor-pointer rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700 transition hover:bg-purple-100 disabled:opacity-50"
                            >
                              Refund
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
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

      <ConfirmModal
        open={Boolean(refundTarget)}
        title="Refund Payment?"
        description={`Issue a refund for order "${refundTarget?.providerOrderId || ""}" (${formatPrice(
          refundTarget?.amount,
          refundTarget?.currency,
        )})?`}
        confirmLabel={isRefunding ? "Refunding..." : "Confirm Refund"}
        cancelLabel="Cancel"
        variant="danger"
        loading={isRefunding}
        onConfirm={handleConfirmRefund}
        onCancel={() => setRefundTarget(null)}
      />
    </div>
  );
}
