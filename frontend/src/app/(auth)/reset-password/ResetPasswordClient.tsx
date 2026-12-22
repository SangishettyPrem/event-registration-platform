"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React, { useState } from "react";
import { useFormik } from "formik";
import { useResetPasswordMutation } from "@/store/api/auth.api";
import { ResetPasswordFormValues } from "@/store/types/auth.types";
import { BackendError } from "@/store/types/api.types";
import { ResetPasswordValidationSchema } from "@/lib/validations";

const initialValues: ResetPasswordFormValues = {
  newPassword: "",
  confirmPassword: "",
};

export default function ResetPasswordClient() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() || "";

  const [resetPassword] = useResetPasswordMutation();

  const [isResetSuccess, setIsResetSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const formik = useFormik<ResetPasswordFormValues>({
    initialValues,
    validationSchema: ResetPasswordValidationSchema,
    validateOnBlur: false,
    validateOnChange: false,
    onSubmit: async (values, { resetForm, setStatus }) => {
      setStatus(undefined);

      try {
        const res = await resetPassword({
          token,
          newPassword: values.newPassword.trim(),
        }).unwrap();

        const message =
          res?.message ||
          "Your password has been reset successfully. You can now sign in with your new password.";
        setSuccessMessage(message);
        setIsResetSuccess(true);
        resetForm();
      } catch (error: unknown) {
        const errorData = (error as { data?: BackendError })?.data;
        const message =
          errorData?.message ||
          "Unable to reset password. Your reset link may have expired.";
        setStatus(message);
      }
    },
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name } = e.target;
    formik.handleChange(e);
    formik.setFieldError(name, undefined);
    if (formik.status) {
      formik.setStatus(undefined);
    }
  };

  if (!token && !isResetSuccess) {
    return (
      <div className="mx-auto max-w-md py-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
              />
            </svg>
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Reset Link Incomplete
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            No password reset token was found in the URL. Please open the reset
            link from your email or request a new one.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href="/forgot-password"
              className="inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Request New Reset Link
            </Link>
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        {isResetSuccess ? (
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4.5 12.75l6 6 9-13.5"
                />
              </svg>
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              Password Reset Complete
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {successMessage}
            </p>
            <div className="mt-6">
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                Continue to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Set a new password
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Enter and confirm your new password to regain access to your
              account.
            </p>

            <form
              onSubmit={formik.handleSubmit}
              noValidate
              className="mt-6 space-y-4"
            >
              {formik.status && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                >
                  <p>{formik.status}</p>
                </div>
              )}

              <div>
                <label
                  htmlFor="newPassword"
                  className="block text-sm font-medium text-slate-700"
                >
                  New Password
                </label>
                <input
                  id="newPassword"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  value={formik.values.newPassword}
                  onChange={handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="Enter your new password"
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  required
                />
                {formik.touched.newPassword && formik.errors.newPassword && (
                  <p className="mt-1 text-xs text-rose-600">
                    {formik.errors.newPassword}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-medium text-slate-700"
                >
                  Confirm New Password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  value={formik.values.confirmPassword}
                  onChange={handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="Re-enter your new password"
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  required
                />
                {formik.touched.confirmPassword &&
                  formik.errors.confirmPassword && (
                    <p className="mt-1 text-xs text-rose-600">
                      {formik.errors.confirmPassword}
                    </p>
                  )}
              </div>

              <button
                type="submit"
                disabled={formik.isSubmitting}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {formik.isSubmitting && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                )}
                {formik.isSubmitting
                  ? "Resetting password..."
                  : "Reset Password"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Remembered your password?{" "}
              <Link
                href="/login"
                className="font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Back to Sign In
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
