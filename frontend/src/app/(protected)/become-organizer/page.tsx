"use client";

import Link from "next/link";
import React, { useEffect, useRef } from "react";
import { useFormik } from "formik";
import { useRefreshSessionMutation } from "@/store/api/auth.api";
import {
  useGetMyApplicationQuery,
  useSubmitOrganizerApplicationMutation,
} from "@/store/api/organizer.api";
import { useAppSelector } from "@/store/hooks";
import { BackendError } from "@/store/types/api.types";
import {
  ApplicationStatus,
  OrganizerApplicationFormValues,
} from "@/store/types/organizer.types";
import { OrganizerApplicationValidationSchema } from "@/lib/validations";
import { useToast } from "@/lib/useToast";
import Loader from "@/components/Loader";

const initialValues: OrganizerApplicationFormValues = {
  organizationName: "",
  description: "",
  mobileNumber: "",
  websiteUrl: "",
};

const STATUS_BADGE_MAP: Record<ApplicationStatus, string> = {
  PENDING: "bg-amber-50 text-amber-800 ring-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  REJECTED: "bg-rose-50 text-rose-700 ring-rose-200",
};

function formatDate(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function BecomeOrganizerPage() {
  const { user, isInitialized, accessToken } = useAppSelector(
    (state) => state.auth,
  );
  const { showSuccess } = useToast();

  const {
    data: application,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetMyApplicationQuery(undefined, {
    skip: !isInitialized || !accessToken,
  });

  const [submitApplication] = useSubmitOrganizerApplicationMutation();
  const [refreshSession, { isLoading: isRefreshingSession }] =
    useRefreshSessionMutation();

  const formik = useFormik<OrganizerApplicationFormValues>({
    initialValues,
    validationSchema: OrganizerApplicationValidationSchema,
    validateOnBlur: false,
    validateOnChange: false,
    onSubmit: async (values, { resetForm, setStatus }) => {
      setStatus(undefined);

      const trimmedWebsite = values.websiteUrl.trim();

      try {
        await submitApplication({
          organizationName: values.organizationName.trim(),
          description: values.description.trim(),
          mobileNumber: values.mobileNumber.trim(),
          websiteUrl: trimmedWebsite || undefined,
        }).unwrap();

        showSuccess({
          message: "Organizer application submitted successfully!",
        });
        resetForm();
      } catch (err: unknown) {
        const errorData = (err as { data?: BackendError })?.data;
        const message =
          errorData?.message ||
          "Unable to submit your application. Please try again.";
        setStatus(message);
      }
    },
  });

  const handleFieldChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name } = e.target;
    formik.handleChange(e);
    formik.setFieldError(name, undefined);
    if (formik.status) {
      formik.setStatus(undefined);
    }
  };

  const errorStatus = (error as { status?: number } | undefined)?.status;
  const isNotFoundError = errorStatus === 404;
  const hasLoadError = Boolean(error) && !isNotFoundError;

  if (isLoading) {
    return <Loader />;
  }

  if (hasLoadError) {
    const errMsg =
      (error as { data?: BackendError } | undefined)?.data?.message ||
      "Unable to load your organizer application status.";

    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">
          Could not load application status
        </h1>
        <p className="mt-2 text-sm text-rose-700">{errMsg}</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-5 inline-flex cursor-pointer items-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Become an Organizer
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Apply for organizer privileges to publish and manage your own
            events.
          </p>
        </div>
        {application && (
          <button
            type="button"
            disabled={isFetching}
            onClick={() => refetch()}
            className="inline-flex cursor-pointer items-center self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-60"
          >
            {isFetching ? "Refreshing..." : "Refresh Status"}
          </button>
        )}
      </div>

      {application ? (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-5 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Application Status
              </span>
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset ${
                  STATUS_BADGE_MAP[application.status] ||
                  "bg-slate-100 text-slate-700 ring-slate-200"
                }`}
              >
                {application.status}
              </span>
            </div>
            <h2 className="mt-2 text-xl font-bold text-slate-900">
              {application.organizationName}
            </h2>
          </div>

          <div className="space-y-5 p-6 sm:p-8">
            {application.status === "PENDING" && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3.5 text-sm leading-6 text-amber-900">
                Your application is currently under review by an administrator.
                Once approved, your account will automatically be upgraded to{" "}
                <span className="font-semibold">ORGANIZER</span>.
              </div>
            )}

            {application.status === "APPROVED" && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm leading-6 text-emerald-900">
                <p className="font-semibold">
                  Congratulations! Your organizer application has been approved.
                </p>
                <p className="mt-1 text-emerald-800">
                  {isRefreshingSession || user?.role === "ATTENDEE"
                    ? "Syncing your session permissions to activate organizer access..."
                    : "Your organizer role is active. You can now publish and manage events."}
                </p>
              </div>
            )}

            {application.status === "REJECTED" && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm leading-6 text-rose-900">
                <p className="font-semibold">
                  Your organizer application was not approved.
                </p>
                {application.rejectionReason && (
                  <p className="mt-1.5 text-rose-800">
                    <span className="font-medium">Reason:</span>{" "}
                    {application.rejectionReason}
                  </p>
                )}
              </div>
            )}

            <dl className="divide-y divide-slate-100 text-sm">
              <div className="py-3">
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Description
                </dt>
                <dd className="mt-1 whitespace-pre-line leading-6 text-slate-700">
                  {application.description}
                </dd>
              </div>

              {application.website && (
                <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                  <dt className="text-slate-500">Website</dt>
                  <dd className="font-medium text-indigo-600 break-all">
                    <a
                      href={application.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      {application.website}
                    </a>
                  </dd>
                </div>
              )}

              <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                <dt className="text-slate-500">Submitted</dt>
                <dd className="font-medium text-slate-800">
                  {formatDate(application.createdAt)}
                </dd>
              </div>

              <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                <dt className="text-slate-500">Last Updated</dt>
                <dd className="font-medium text-slate-800">
                  {formatDate(application.updatedAt)}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-3 pt-2">
              {application.status === "APPROVED" &&
                user?.role !== "ATTENDEE" && (
                  <Link
                    href="/organizer/events/new"
                    className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                  >
                    Create Your First Event
                  </Link>
                )}
              <Link
                href="/events"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Browse Events
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-base font-bold text-slate-900">
            Organizer Application Form
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Tell us about your organization and the events you plan to host.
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
                {formik.status}
              </div>
            )}

            <div>
              <label
                htmlFor="organizationName"
                className="block text-sm font-medium text-slate-700"
              >
                Organization Name
              </label>
              <input
                id="organizationName"
                name="organizationName"
                type="text"
                value={formik.values.organizationName}
                onChange={handleFieldChange}
                onBlur={formik.handleBlur}
                placeholder="TechPulse Community"
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
              {formik.touched.organizationName &&
                formik.errors.organizationName && (
                  <p className="mt-1 text-xs text-rose-600">
                    {formik.errors.organizationName}
                  </p>
                )}
            </div>

            <div>
              <label
                htmlFor="description"
                className="block text-sm font-medium text-slate-700"
              >
                About Your Organization &amp; Events
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                value={formik.values.description}
                onChange={handleFieldChange}
                onBlur={formik.handleBlur}
                placeholder="Describe the type of workshops, meetups, or conferences you plan to host..."
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
              {formik.touched.description && formik.errors.description && (
                <p className="mt-1 text-xs text-rose-600">
                  {formik.errors.description}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="mobileNumber"
                  className="block text-sm font-medium text-slate-700"
                >
                  Mobile Number
                </label>
                <input
                  id="mobileNumber"
                  name="mobileNumber"
                  type="tel"
                  autoComplete="tel"
                  value={formik.values.mobileNumber}
                  onChange={handleFieldChange}
                  onBlur={formik.handleBlur}
                  placeholder="+91 98765 43210"
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  required
                />
                {formik.touched.mobileNumber && formik.errors.mobileNumber && (
                  <p className="mt-1 text-xs text-rose-600">
                    {formik.errors.mobileNumber}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="websiteUrl"
                  className="block text-sm font-medium text-slate-700"
                >
                  Website URL{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="websiteUrl"
                  name="websiteUrl"
                  type="url"
                  value={formik.values.websiteUrl}
                  onChange={handleFieldChange}
                  onBlur={formik.handleBlur}
                  placeholder="https://example.com"
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
                {formik.touched.websiteUrl && formik.errors.websiteUrl && (
                  <p className="mt-1 text-xs text-rose-600">
                    {formik.errors.websiteUrl}
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Link
                href="/events"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={formik.isSubmitting}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {formik.isSubmitting && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                )}
                {formik.isSubmitting
                  ? "Submitting Application..."
                  : "Submit Application"}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
