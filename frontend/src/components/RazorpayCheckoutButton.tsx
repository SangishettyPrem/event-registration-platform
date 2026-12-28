"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/lib/useToast";
import {
  useInitiatePaymentMutation,
  useVerifyRazorpayPaymentMutation,
} from "@/store/api/payment.api";
import { BackendError } from "@/store/types/api.types";
import { clearIdempotencyKey, getOrCreateAttemptKey } from "@/lib/idempotency";

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    code?: string;
    description?: string;
    reason?: string;
  };
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description?: string;
  prefill?: {
    name?: string;
    email?: string;
  };
  theme?: {
    color?: string;
  };
  handler: (response: RazorpaySuccessResponse) => void | Promise<void>;
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: "payment.failed",
    callback: (response: RazorpayFailureResponse) => void,
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

interface RazorpayCheckoutButtonProps {
  registrationId: number | string;
  eventTitle?: string;
  userName?: string;
  userEmail?: string;
  className?: string;
  onSuccess?: () => void;
}

export default function RazorpayCheckoutButton({
  registrationId,
  eventTitle,
  userName,
  userEmail,
  className,
  onSuccess,
}: RazorpayCheckoutButtonProps) {
  const router = useRouter();
  const { showSuccess, showError } = useToast();
  const [initiatePayment] = useInitiatePaymentMutation();
  const [verifyRazorpayPayment] = useVerifyRazorpayPaymentMutation();

  const [scriptReady, setScriptReady] = useState(
    () =>
      typeof window !== "undefined" && typeof window.Razorpay === "function",
  );
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePay() {
    setError(null);

    if (
      (!scriptReady &&
        typeof window !== "undefined" &&
        typeof window.Razorpay !== "function") ||
      typeof window === "undefined" ||
      typeof window.Razorpay !== "function"
    ) {
      setError("Razorpay checkout is still loading. Please try again.");
      return;
    }

    setLoading(true);
    try {
      const idempotencyKey = getOrCreateAttemptKey(registrationId);
      const order = await initiatePayment(registrationId).unwrap();
      const key = order.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
      const amountPaise =
        order.amountPaise ??
        (order.amount != null ? Math.round(Number(order.amount) * 100) : 0);

      if (!key) {
        throw new Error(
          "Razorpay key is missing. Set NEXT_PUBLIC_RAZORPAY_KEY_ID or return keyId from the backend.",
        );
      }

      if (!order.providerOrderId) {
        throw new Error("Payment order ID was not returned by the server.");
      }

      const rzp = new window.Razorpay({
        key,
        amount: amountPaise,
        currency: order.currency || "INR",
        order_id: order.providerOrderId,
        name: "EventPulse",
        description: eventTitle || "Event Registration Ticket",
        prefill: {
          name: userName || "",
          email: userEmail || "",
        },
        theme: {
          color: "#4f46e5",
        },
        handler: async (response) => {
          setVerifying(true);
          try {
            await verifyRazorpayPayment({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }).unwrap();

            showSuccess({
              message: "Payment verified! Your registration is confirmed.",
            });
            clearIdempotencyKey(registrationId);
            onSuccess?.();
            router.push("/my-registrations");
            router.refresh();
          } catch (verifyErr: unknown) {
            const msg =
              (verifyErr as { data?: BackendError })?.data?.message ||
              "Payment verification failed. Please contact support if the amount was deducted.";
            setError(msg);
            showError({ message: msg });
          } finally {
            setVerifying(false);
            setLoading(false);
          }
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
            setVerifying(false);
          },
        },
      });

      rzp.on("payment.failed", (failure) => {
        const msg =
          failure?.error?.description ||
          "Payment failed. You can retry before your reservation expires.";
        setError(msg);
        showError({ message: msg });
        setLoading(false);
      });

      rzp.open();
    } catch (err: unknown) {
      const msg =
        (err as { data?: BackendError })?.data?.message ||
        (err instanceof Error
          ? err.message
          : "Could not start Razorpay checkout.");
      setError(msg);
      showError({ message: msg });
      setLoading(false);
    }
  }

  const isBusy = loading || verifying;

  return (
    <div className="space-y-2">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
        onError={() =>
          setError(
            "Failed to load Razorpay checkout script. Refresh and retry.",
          )
        }
      />
      <button
        type="button"
        disabled={isBusy}
        onClick={handlePay}
        className={
          className ||
          "flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
        }
      >
        {isBusy && (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
        )}
        {verifying
          ? "Verifying Payment..."
          : loading
            ? "Opening Razorpay..."
            : "Pay with Razorpay"}
      </button>
      {error && (
        <p role="alert" className="text-xs leading-5 text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
