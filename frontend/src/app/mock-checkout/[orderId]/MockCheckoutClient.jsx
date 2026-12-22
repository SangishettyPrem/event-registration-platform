"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import CountdownTimer from "@/components/CountdownTimer";
import { getMyPayments, sendMockWebhook } from "@/lib/paymentApi";
import { getMyRegistrations } from "@/lib/registrationApi";
import {
  formatPrice,
  getApiErrorMessage,
  normalizePageResponse,
} from "@/lib/formatters";
import { useToast } from "@/context/ToastContext";

async function computeHmacSha256Hex(secret, rawBody) {
  const encoder = new TextEncoder();
  const cryptoKey = await window.crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signatureBuffer = await window.crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    encoder.encode(rawBody)
  );
  return Array.from(new Uint8Array(signatureBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export default function MockCheckoutClient() {
  const params = useParams();
  const router = useRouter();
  const toast = useToast();

  const orderId = decodeURIComponent(String(params?.orderId || ""));

  const [orderDetails, setOrderDetails] = useState({
    amount: null,
    currency: "INR",
    expiresAt: null,
    eventTitle: "",
  });
  const [submittingAction, setSubmittingAction] = useState("");
  const [webhookLog, setWebhookLog] = useState(null);

  useEffect(() => {
    if (!orderId || typeof window === "undefined") return;

    let cancelled = false;

    const loadContext = async () => {
      const cachedRaw = window.sessionStorage.getItem(
        `mock_checkout_${orderId}`
      );
      if (cachedRaw) {
        try {
          const parsed = JSON.parse(cachedRaw);
          if (!cancelled) {
            setOrderDetails({
              amount: parsed.amount ?? null,
              currency: parsed.currency ?? "INR",
              expiresAt: parsed.expiresAt ?? null,
              eventTitle: parsed.eventTitle ?? "",
            });
          }
          if (parsed.amount != null && parsed.expiresAt) {
            return;
          }
        } catch {
          // Fallback to API lookup below
        }
      }

      try {
        const paymentsPage = normalizePageResponse(await getMyPayments(0, 50));
        const matchedPayment = paymentsPage.content.find(
          (p) => p.providerOrderId === orderId
        );
        let matchedExpiresAt = matchedPayment?.expiresAt || null;

        if (!matchedExpiresAt && matchedPayment?.registrationId) {
          const regsPage = normalizePageResponse(
            await getMyRegistrations(0, 50)
          );
          const matchedReg = regsPage.content.find(
            (r) => r.id === matchedPayment.registrationId
          );
          matchedExpiresAt = matchedReg?.expiresAt || null;
        }

        if (!cancelled && matchedPayment) {
          setOrderDetails((prev) => ({
            amount: matchedPayment.amount ?? prev.amount,
            currency: matchedPayment.currency ?? prev.currency,
            expiresAt: matchedExpiresAt ?? prev.expiresAt,
            eventTitle: matchedPayment.eventTitle ?? prev.eventTitle,
          }));
        }
      } catch {
        // Non-blocking fallback
      }
    };

    loadContext();

    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const executeWebhook = async (mode) => {
    const secret = process.env.NEXT_PUBLIC_MOCK_WEBHOOK_SECRET || "";
    const randomSuffix = Math.random().toString(36).slice(2, 10);
    const eventType =
      mode === "failed" ? "payment.failed" : "payment.succeeded";

    const rawBodyString = JSON.stringify({
      eventType,
      providerOrderId: orderId,
      providerPaymentId: `mock_pay_${randomSuffix}`,
    });

    setSubmittingAction(mode);
    setWebhookLog(null);

    try {
      let signatureHex = "";
      if (mode === "invalid_sig") {
        signatureHex = "0000invalid_tampered_hmac_signature_401_test";
      } else {
        if (!secret) {
          throw new Error(
            "NEXT_PUBLIC_MOCK_WEBHOOK_SECRET is not configured in .env.local."
          );
        }
        signatureHex = await computeHmacSha256Hex(secret, rawBodyString);
      }

      const responseData = await sendMockWebhook(rawBodyString, signatureHex);

      setWebhookLog({
        ok: true,
        status: 200,
        eventType,
        rawBodyString,
        signatureHex,
        response: responseData,
      });

      if (mode === "success") {
        toast.success(
          "Payment succeeded! Redirecting to your registrations...",
          "Payment Confirmed"
        );
        setTimeout(() => {
          router.push("/my-registrations");
        }, 900);
      } else if (mode === "failed") {
        toast.warning(
          "Payment failure webhook processed by backend.",
          "Payment Failed Simulated"
        );
      }
    } catch (err) {
      const status = err?.response?.status || "Error";
      const message = getApiErrorMessage(err, "Webhook request rejected.");

      setWebhookLog({
        ok: false,
        status,
        eventType,
        rawBodyString,
        signatureHex:
          mode === "invalid_sig"
            ? "0000invalid_tampered_hmac_signature_401_test"
            : "(computed)",
        errorMessage: message,
      });

      if (mode === "invalid_sig" && status === 401) {
        toast.info(
          `Backend rejected tampered signature with HTTP 401: ${message}`,
          "401 Verification Passed"
        );
      } else {
        toast.error(message);
      }
    } finally {
      setSubmittingAction("");
    }
  };

  return (
    <ProtectedRoute>
      <div className="mx-auto max-w-2xl">
        <Link
          href="/my-registrations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-indigo-600"
        >
          &larr; Back to My Registrations
        </Link>

        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-900 px-6 py-6 text-white sm:px-8">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200 ring-1 ring-indigo-400/30">
                Local Payment Simulator
              </span>
              <span className="font-mono text-xs text-slate-300">
                HMAC-SHA256
              </span>
            </div>
            <h1 className="mt-3 text-xl font-bold sm:text-2xl">
              {orderDetails.eventTitle || "Mock Checkout Gateway"}
            </h1>
            <p className="mt-1 font-mono text-xs text-slate-300 break-all">
              Order ID: {orderId}
            </p>
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Amount Due
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {orderDetails.amount != null
                    ? formatPrice(orderDetails.amount, orderDetails.currency)
                    : "Pending lookup"}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Reservation Expiry
                </p>
                <div className="mt-2">
                  {orderDetails.expiresAt ? (
                    <CountdownTimer expiresAt={orderDetails.expiresAt} />
                  ) : (
                    <span className="text-xs text-slate-500">
                      Check My Registrations for hold timer
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900">
                Webhook Simulation Actions
              </h2>
              <p className="text-xs leading-5 text-slate-600">
                Each button signs the raw JSON payload in your browser using{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
                  window.crypto.subtle
                </code>{" "}
                and posts directly to{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
                  POST /webhooks/payments
                </code>
                .
              </p>

              <div className="grid gap-3 pt-1">
                <button
                  type="button"
                  disabled={Boolean(submittingAction)}
                  onClick={() => executeWebhook("success")}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {submittingAction === "success" && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  )}
                  Simulate Payment Success
                </button>

                <button
                  type="button"
                  disabled={Boolean(submittingAction)}
                  onClick={() => executeWebhook("failed")}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700 disabled:opacity-60"
                >
                  {submittingAction === "failed" && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  )}
                  Simulate Payment Failed
                </button>

                <button
                  type="button"
                  disabled={Boolean(submittingAction)}
                  onClick={() => executeWebhook("invalid_sig")}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                >
                  {submittingAction === "invalid_sig" && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-rose-700 border-t-transparent" />
                  )}
                  Simulate Invalid Signature (401 Test)
                </button>
              </div>
            </div>

            {webhookLog && (
              <div
                className={`rounded-xl border p-4 text-xs ${
                  webhookLog.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                    : "border-rose-200 bg-rose-50 text-rose-950"
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>
                    Webhook Result ({webhookLog.eventType})
                  </span>
                  <span className="rounded bg-white/80 px-2 py-0.5 font-mono">
                    HTTP {webhookLog.status}
                  </span>
                </div>
                {webhookLog.errorMessage && (
                  <p className="mt-2 font-medium text-rose-800">
                    Response Message: {webhookLog.errorMessage}
                  </p>
                )}
                <div className="mt-3 space-y-2 font-mono text-[11px] opacity-90">
                  <div>
                    <span className="font-semibold">X-Webhook-Signature:</span>{" "}
                    <span className="break-all">{webhookLog.signatureHex}</span>
                  </div>
                  <div>
                    <span className="font-semibold">Raw Body:</span>{" "}
                    <span className="break-all">{webhookLog.rawBodyString}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
