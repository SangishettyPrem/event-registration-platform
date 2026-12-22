"use client";

import { useCallback, useEffect, useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import StatusBadge from "@/components/StatusBadge";
import PaginationControls from "@/components/PaginationControls";
import { adminRefundPayment, getMyPayments } from "@/lib/paymentApi";
import {
  formatDateTime,
  formatPrice,
  getApiErrorMessage,
  normalizePageResponse,
} from "@/lib/formatters";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export default function MyPaymentsPage() {
  const { user } = useAuth();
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
  const [refundingId, setRefundingId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getMyPayments(page, 10)
      .then((data) => {
        if (!cancelled) {
          setPageData(normalizePageResponse(data));
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getApiErrorMessage(err, "Failed to load payment history."));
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

  const handleAdminRefund = async (paymentId) => {
    setRefundingId(paymentId);
    try {
      await adminRefundPayment(paymentId);
      toast.success("Payment refunded successfully.");
      triggerRefresh();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to refund payment."));
    } finally {
      setRefundingId(null);
    }
  };

  const isAdmin = user?.role === "ADMIN";

  return (
    <ProtectedRoute>
      <div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Payments
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review your initiated, completed, failed, and refunded transactions.
          </p>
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
          <div className="mt-8 h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ) : pageData.content.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <h2 className="text-lg font-semibold text-slate-900">
              No payment records
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Payments you initiate for paid events will appear here.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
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
                      {isAdmin && <th className="px-5 py-3.5">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {pageData.content.map((payment) => (
                      <tr key={payment.id || payment.providerOrderId}>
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
                          {payment.provider || "MOCK"}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          <StatusBadge status={payment.status} />
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                          {formatDateTime(payment.createdAt)}
                        </td>
                        {isAdmin && (
                          <td className="whitespace-nowrap px-5 py-4">
                            {payment.status === "SUCCEEDED" && payment.id && (
                              <button
                                type="button"
                                disabled={refundingId === payment.id}
                                onClick={() => handleAdminRefund(payment.id)}
                                className="rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700 hover:bg-purple-100 disabled:opacity-50"
                              >
                                {refundingId === payment.id
                                  ? "Refunding..."
                                  : "Refund"}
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

            <PaginationControls
              page={pageData.page}
              totalPages={pageData.totalPages}
              totalElements={pageData.totalElements}
              loading={loading}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </div>
    </ProtectedRoute>
  );
}
