"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLoginMutation } from "@/store/api/auth.api";
import { LoginRequest } from "@/store/types/auth.types";
import { useFormik } from "formik";
import { LoginValidationSchema } from "@/lib/validations";

const initialValues: LoginRequest = {
  email: "",
  password: "",
};

export default function LoginPage() {
  const formik = useFormik({
    initialValues,
    validationSchema: LoginValidationSchema,
    validateOnBlur: false,
    validateOnChange: false,
    onSubmit: async (values, { resetForm, setStatus }) => {
      try {
        setStatus(undefined);
        await login(values).unwrap();
        resetForm();
        const params = new URLSearchParams(window.location.search);
        const redirectTo = params.get("redirect") || "/events";
        const isSafeRedirect =
          redirectTo.startsWith("/") && !redirectTo.startsWith("//");

        router.replace(isSafeRedirect ? redirectTo : "/events");
      } catch (error) {
        setStatus("Login failed. Please check your credentials.");
      }
    },
  });

  const [login] = useLoginMutation();
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name } = e.target;

    formik.handleChange(e);
    formik.setFieldError(name, undefined);
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Sign in to EventPulse
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Access your event registrations, waitlist spots, and payment history.
        </p>

        {formik.status && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200
               bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {formik.status}
          </div>
        )}

        <form
          onSubmit={formik.handleSubmit}
          noValidate
          className="mt-6 space-y-4"
        >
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
              autoComplete="current-password"
              value={formik.values.password}
              onChange={handleChange}
              onBlur={formik.handleBlur}
              placeholder="Enter your password"
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
            {formik.touched.password && formik.errors.password && (
              <p className="mt-1 text-xs text-rose-600">
                {formik.errors.password}
              </p>
            )}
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

            {formik.isSubmitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 flex justify-between items-center">
          <p className="text-center text-sm text-slate-600">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Create one
            </Link>
          </p>

          <p className="text-sm font-semibold cursor-pointer text-indigo-600 hover:text-indigo-700 hover:underline">
            <Link href={"/forgot-password"}>Forgot Password?</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
