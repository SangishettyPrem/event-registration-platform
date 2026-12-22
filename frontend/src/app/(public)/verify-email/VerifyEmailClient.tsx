"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useVerifyEmailMutation } from "@/store/api/auth.api";
import { BackendError } from "@/store/types/api.types";

export default function VerifyEmailClient() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [verifyEmail, { isLoading }] = useVerifyEmailMutation();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  // Prevents React Strict Mode from calling the single-use token endpoint twice in dev
  const hasCalledRef = useRef(false);

  useEffect(() => {
    if (!token || hasCalledRef.current) return;
    hasCalledRef.current = true;

    async function verify() {
      try {
        const data = await verifyEmail({ token: token! }).unwrap();
        setIsError(false);
        setStatusMessage(
          data?.message || "Your email has been verified successfully!",
        );
      } catch (err: unknown) {
        const errorData = (err as { data?: BackendError })?.data;
        setIsError(true);
        setStatusMessage(
          errorData?.message ||
            "This verification link is invalid or has expired.",
        );
      }
    }

    verify();
  }, [token, verifyEmail]);

  if (!token) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Invalid Link</h1>
        <p className="mt-2 text-sm text-rose-600">
          Missing verification token in the URL.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto mt-16 max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
      {isLoading || !statusMessage ? (
        <div className="space-y-3">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
          <h1 className="text-lg font-semibold text-slate-900">
            Verifying your email...
          </h1>
          <p className="text-sm text-slate-500">
            Please wait a moment while we confirm your account.
          </p>
        </div>
      ) : isError ? (
        <div className="space-y-4">
          <h1 className="text-xl font-bold text-rose-700">
            Verification Failed
          </h1>
          <p className="text-sm text-slate-600">{statusMessage}</p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Back to Login
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <h1 className="text-xl font-bold text-emerald-700">
            Email Verified!
          </h1>
          <p className="text-sm text-slate-600">{statusMessage}</p>
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Proceed to Login
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
