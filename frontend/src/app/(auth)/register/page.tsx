"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { useRegisterMutation } from "@/store/api/auth.api";
import { RegisterRequest } from "@/store/types/auth.types";
import { useFormik } from "formik";
import { RegistrationValidationSchema } from "@/lib/validations";
import { BackendError } from "@/store/types/api.types";
import { CheckCircle2, Mail } from "lucide-react";

const initialValues: RegisterRequest = {
  name: "",
  email: "",
  password: "",
};

export default function RegisterPage() {
  const [registeredEmail, setRegisteredEmail] = useState<string>("");
  const formik = useFormik({
    initialValues,
    validationSchema: RegistrationValidationSchema,
    validateOnBlur: false,
    validateOnChange: false,
    onSubmit: async (values, { resetForm, setStatus }) => {
      try {
        await register(values).unwrap();
        resetForm();
        setRegisteredEmail(values.email.trim());
      } catch (err: unknown) {
        const errorData = (err as { data?: BackendError })?.data;
        setStatus(
          errorData?.message || "Registration failed. Please try again.",
        );
      }
    },
  });

  useEffect(() => {
    setRegisteredEmail("");
  }, []);

  const [register] = useRegisterMutation();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name } = e.target;

    formik.handleChange(e);
    formik.setFieldError(name, undefined);
  };

  if (registeredEmail) {
    return (
      <div className="mx-auto max-w-md py-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center">
          {/* Success Icon */}
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
            <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          </div>

          {/* Success Message */}
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
            Registration Successful!
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Your account has been created successfully.
          </p>

          {/* Email Verification */}
          <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
            <Mail className="mx-auto mb-2 h-6 w-6 text-indigo-600" />

            <h2 className="text-sm font-semibold text-indigo-900">
              Verify your email address
            </h2>

            <p className="mt-2 text-sm leading-6 text-indigo-800">
              A verification link has been sent to:
            </p>

            <p className="mt-1 break-all text-sm font-semibold text-indigo-950">
              {registeredEmail}
            </p>

            <p className="mt-3 text-xs leading-5 text-indigo-700">
              Please check your inbox and click the verification link to
              activate your account.
            </p>
          </div>

          <p className="mt-4 text-xs text-slate-500">
            Can't find the email? Check your spam or junk folder.
          </p>

          {/* Login Button */}
          <Link
            href="/login"
            className="mt-6 flex w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Continue to Sign In
          </Link>

          <p className="mt-3 text-xs text-slate-500">
            You must verify your email before signing in.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Sign up to register for events, join waitlists, and manage tickets.
        </p>
        <form
          onSubmit={formik.handleSubmit}
          noValidate
          className="mt-6 space-y-4"
        >
          {formik.status && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200
               bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {formik.status}
            </div>
          )}

          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-slate-700"
            >
              Full Name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              value={formik.values.name}
              onChange={handleChange}
              onBlur={formik.handleBlur}
              placeholder="Jane Doe"
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
            {formik.touched.name && formik.errors.name && (
              <p className="mt-1 text-xs text-rose-600">{formik.errors.name}</p>
            )}
          </div>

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
            />
            {formik.touched.email && formik.errors.email && (
              <p className="mt-1 text-xs text-rose-600">
                {formik.errors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-slate-700"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={formik.values.password}
              onChange={handleChange}
              onBlur={formik.handleBlur}
              placeholder="At least 8 characters"
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
            {formik.touched.password && formik.errors.password && (
              <p className="mt-1 text-xs text-rose-600">
                {formik.errors.password}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 px-3.5 py-2.5 text-xs leading-5 text-indigo-800">
            After registering, you will need to verify your email address before
            logging in.
          </div>

          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="flex w-full items-center justify-center
             gap-2 rounded-xl bg-indigo-600 px-4 py-2.5
             text-sm font-semibold text-white cursor-pointer
             disabled:opacity-60"
          >
            {formik.isSubmitting && (
              <span
                className="h-4 w-4 animate-spin rounded-full
                     border-2 border-white border-t-transparent"
              />
            )}

            {formik.isSubmitting ? "Creating account..." : "Create Account"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
