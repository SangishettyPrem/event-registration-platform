"use client";

import Link from "next/link";
import React, { useState } from "react";
import { useFormik } from "formik";
import { useForgotPasswordMutation } from "@/store/api/auth.api";
import { ForgotPasswordRequest } from "@/store/types/auth.types";
import { BackendError } from "@/store/types/api.types";
import { ForgotPasswordValidationSchema } from "@/lib/validations";

const initialValues: ForgotPasswordRequest = {
  email: "",
};

export default function ForgotPasswordPage() {
  const [forgotPassword] = useForgotPasswordMutation();
  const [submittedEmail, setSubmittedEmail] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");

  const formik = useFormik<ForgotPasswordRequest>({
    initialValues,
    validationSchema: ForgotPasswordValidationSchema,
    validateOnBlur: false,
    validateOnChange: false,
    onSubmit: async (values, { resetForm, setStatus }) => {
      const trimmedEmail = values.email.trim();
      setStatus(undefined);

      try {
        const res = await forgotPassword({ email: trimmedEmail }).unwrap();
        const message =
          res?.message ||
          `If an account exists for ${trimmedEmail}, we've sent a password reset link to your inbox.`;
        setSubmittedEmail(trimmedEmail);
        setSuccessMessage(message);
        resetForm();
      } catch (error: unknown) {
        const errorData = (error as { data?: BackendError })?.data;
        const message =
          errorData?.message ||
          "Unable to send password reset email. Please try again.";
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

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Reset your password
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Enter the email address associated with your account and we&apos;ll
          send you a link to reset your password.
        </p>

        {submittedEmail ? (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950">
            <h2 className="text-sm font-bold text-emerald-900">
              Check your inbox
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-emerald-800">
              {successMessage}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                Back to Sign In
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSubmittedEmail("");
                  setSuccessMessage("");
                }}
                className="rounded-lg px-3 py-2 text-sm font-medium text-emerald-800 transition hover:bg-emerald-100"
              >
                Use another email
              </button>
            </div>
          </div>
        ) : (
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
                {formik.status}
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700"
              >
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={formik.values.email}
                onChange={handleChange}
                onBlur={formik.handleBlur}
                placeholder="jane@example.com"
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
              {formik.touched.email && formik.errors.email && (
                <p className="mt-1 text-xs text-rose-600">
                  {formik.errors.email}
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
                ? "Sending reset link..."
                : "Send Reset Link"}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
