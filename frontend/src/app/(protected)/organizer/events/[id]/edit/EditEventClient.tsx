"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import React, { useMemo } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  useGetEventByIdQuery,
  useUpdateEventMutation,
} from "@/store/api/event.api";
import { useAppSelector } from "@/store/hooks";
import { BackendError } from "@/store/types/api.types";
import {
  EditEventFormValues,
  EVENT_CATEGORIES,
  EventCateogry,
  EventResponse,
  EventStatus,
  UpdateEventPayload,
} from "@/store/types/event.types";
import { useToast } from "@/lib/useToast";

const TICKET_PRICE_PATTERN = /^\d{1,8}(\.\d{1,2})?$/;

const STATUS_BADGE_MAP: Record<EventStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700 ring-slate-200",
  PUBLISHED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  ONGOING: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  COMPLETED: "bg-slate-100 text-slate-600 ring-slate-200",
  CANCELLED: "bg-rose-50 text-rose-700 ring-rose-200",
};

function formatCategoryLabel(category: EventCateogry): string {
  return category.charAt(0) + category.slice(1).toLowerCase();
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function toDateTimeLocalValue(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function buildEditValidationSchema(event: EventResponse) {
  const isDraft = event.status === "DRAFT";
  const hasRegistrations = Number(event.registeredCount ?? 0) > 0;
  const isPriceLocked = !isDraft || hasRegistrations;
  const isCapacityIncreaseOnly = !isDraft || hasRegistrations;
  const originalStartLocal = toDateTimeLocalValue(event.startAt);
  const originalEndLocal = toDateTimeLocalValue(event.endAt);
  const originalVenue = (event.venue || "").trim();

  return Yup.object<EditEventFormValues>({
    title: Yup.string()
      .trim()
      .required("Title is required")
      .min(5, "Title must be between 5 and 200 characters")
      .max(200, "Title must be between 5 and 200 characters"),
    description: Yup.string()
      .trim()
      .required("Description is required")
      .min(10, "Description must be at least 10 characters"),
    category: Yup.string()
      .required("Category is required")
      .oneOf([...EVENT_CATEGORIES], "Please select a valid category"),
    venue: Yup.string()
      .trim()
      .required("Venue is required")
      .max(255, "Venue must not exceed 255 characters"),
    startAt: Yup.string()
      .required("Start time is required")
      .test("valid-start", "Enter a valid start time", (value) =>
        Boolean(value && !Number.isNaN(new Date(value).getTime())),
      ),
    endAt: Yup.string()
      .required("End time is required")
      .test("valid-end", "Enter a valid end time", (value) =>
        Boolean(value && !Number.isNaN(new Date(value).getTime())),
      )
      .test(
        "after-start",
        "End time must be after start time",
        function (value) {
          const { startAt } = this.parent as EditEventFormValues;
          if (!value || !startAt) return true;
          return new Date(value).getTime() > new Date(startAt).getTime();
        },
      ),
    registrationStartAt: Yup.string()
      .required("Registration start time is required")
      .test(
        "valid-reg-start",
        "Enter a valid registration start time",
        (value) => Boolean(value && !Number.isNaN(new Date(value).getTime())),
      ),
    registrationEndAt: Yup.string()
      .required("Registration end time is required")
      .test("valid-reg-end", "Enter a valid registration end time", (value) =>
        Boolean(value && !Number.isNaN(new Date(value).getTime())),
      )
      .test(
        "after-reg-start",
        "Registration end time must be after registration start time",
        function (value) {
          const { registrationStartAt } = this.parent as EditEventFormValues;
          if (!value || !registrationStartAt) return true;
          return (
            new Date(value).getTime() > new Date(registrationStartAt).getTime()
          );
        },
      )
      .test(
        "before-event-start",
        "Registration end time must be before event start time",
        function (value) {
          const { startAt } = this.parent as EditEventFormValues;
          if (!value || !startAt) return true;
          return new Date(value).getTime() < new Date(startAt).getTime();
        },
      ),
    maxCapacity: Yup.string()
      .trim()
      .required("Max capacity is required")
      .test(
        "positive-int",
        "Max capacity must be a positive whole number",
        (value) => {
          if (!value) return false;
          const parsed = Number(value);
          return Number.isInteger(parsed) && parsed > 0;
        },
      )
      .test(
        "capacity-guard",
        isCapacityIncreaseOnly
          ? `Capacity can only be increased (minimum ${Math.max(
              event.maxCapacity,
              event.registeredCount,
            )})`
          : `Capacity must be at least ${Math.max(1, event.registeredCount)}`,
        (value) => {
          if (!value) return false;
          const parsed = Number(value);
          if (!Number.isInteger(parsed)) return false;
          const minAllowed = isCapacityIncreaseOnly
            ? Math.max(event.maxCapacity, event.registeredCount)
            : Math.max(1, event.registeredCount);
          return parsed >= minAllowed;
        },
      ),
    ticketPrice: isPriceLocked
      ? Yup.string().optional()
      : Yup.string()
          .trim()
          .required("Ticket price is required")
          .test("valid-price", "Ticket price must be 0 or greater", (value) => {
            if (!value) return false;
            const parsed = Number(value);
            return Number.isFinite(parsed) && parsed >= 0;
          })
          .matches(
            TICKET_PRICE_PATTERN,
            "Ticket price must have at most 8 integer digits and 2 decimal places",
          ),
    confirmVenueChange: Yup.boolean().test(
      "confirm-venue-change",
      "Please confirm that you want to notify/affect registered attendees by changing the venue",
      function (value) {
        if (isDraft || !hasRegistrations) return true;
        const { venue } = this.parent as EditEventFormValues;
        const venueChanged = (venue || "").trim() !== originalVenue;
        return !venueChanged || Boolean(value);
      },
    ),
    confirmReschedule: Yup.boolean().test(
      "confirm-reschedule",
      "Please confirm rescheduling this published event with active registrations",
      function (value) {
        if (isDraft || !hasRegistrations) return true;
        const { startAt, endAt } = this.parent as EditEventFormValues;
        const scheduleChanged =
          startAt !== originalStartLocal || endAt !== originalEndLocal;
        return !scheduleChanged || Boolean(value);
      },
    ),
  });
}

function EditEventForm({ event }: { event: EventResponse }) {
  const router = useRouter();
  const { showSuccess, showError } = useToast();
  const [updateEvent] = useUpdateEventMutation();

  const isDraft = event.status === "DRAFT";
  const hasRegistrations = Number(event.registeredCount ?? 0) > 0;
  const isPriceLocked = !isDraft || hasRegistrations;
  const isCapacityIncreaseOnly = !isDraft || hasRegistrations;
  const minCapacity = isCapacityIncreaseOnly
    ? Math.max(event.maxCapacity, event.registeredCount)
    : Math.max(1, event.registeredCount);

  const originalValues = useMemo<EditEventFormValues>(
    () => ({
      title: event.title || "",
      description: event.description || "",
      category: event.category || "",
      venue: event.venue || "",
      startAt: toDateTimeLocalValue(event.startAt),
      endAt: toDateTimeLocalValue(event.endAt),
      registrationStartAt: toDateTimeLocalValue(event.registrationStartAt),
      registrationEndAt: toDateTimeLocalValue(event.registrationEndAt),
      maxCapacity: String(event.maxCapacity ?? ""),
      ticketPrice: String(event.ticketPrice ?? 0),
      confirmVenueChange: false,
      confirmReschedule: false,
    }),
    [event],
  );

  const validationSchema = useMemo(
    () => buildEditValidationSchema(event),
    [event],
  );

  const formik = useFormik<EditEventFormValues>({
    initialValues: originalValues,
    enableReinitialize: true,
    validationSchema,
    validateOnBlur: false,
    validateOnChange: false,
    onSubmit: async (values, { setStatus }) => {
      setStatus(undefined);

      const payload: UpdateEventPayload = {};

      const nextTitle = values.title.trim();
      if (nextTitle !== originalValues.title.trim()) {
        payload.title = nextTitle;
      }

      const nextDescription = values.description.trim();
      if (nextDescription !== originalValues.description.trim()) {
        payload.description = nextDescription;
      }

      if (values.category && values.category !== originalValues.category) {
        payload.category = values.category as EventCateogry;
      }

      const nextVenue = values.venue.trim();
      if (nextVenue !== originalValues.venue.trim()) {
        payload.venue = nextVenue;
      }

      if (values.startAt !== originalValues.startAt) {
        payload.startAt = new Date(values.startAt).toISOString();
      }

      if (values.endAt !== originalValues.endAt) {
        payload.endAt = new Date(values.endAt).toISOString();
      }

      if (values.registrationStartAt !== originalValues.registrationStartAt) {
        payload.registrationStartAt = new Date(
          values.registrationStartAt,
        ).toISOString();
      }

      if (values.registrationEndAt !== originalValues.registrationEndAt) {
        payload.registrationEndAt = new Date(
          values.registrationEndAt,
        ).toISOString();
      }

      const nextCapacity = Number(String(values.maxCapacity).trim());
      if (nextCapacity !== Number(originalValues.maxCapacity)) {
        payload.maxCapacity = nextCapacity;
      }

      if (!isPriceLocked) {
        const nextPrice = Number(String(values.ticketPrice).trim());
        if (nextPrice !== Number(originalValues.ticketPrice)) {
          payload.ticketPrice = nextPrice;
        }
      }

      if (Object.keys(payload).length === 0) {
        setStatus("No changes detected. Update at least one field before saving.");
        return;
      }

      try {
        const updated = await updateEvent({
          id: event.id,
          version: event.version,
          data: payload,
        }).unwrap();

        showSuccess({
          message: `Event "${updated.title}" updated successfully!`,
        });
        router.push(`/events/${updated.id}`);
      } catch (err: unknown) {
        const errorStatus = (err as { status?: number })?.status;
        const errorData = (err as { data?: BackendError })?.data;
        const fallback =
          errorStatus === 409
            ? "Conflict detected: capacity cannot be reduced below active registrations/holds, or this event was modified elsewhere. Refresh and try again."
            : "Unable to update event. Please review your details and try again.";
        const message = errorData?.message || fallback;
        setStatus(message);
        showError({ message });
      }
    },
  });

  const handleFieldChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name } = e.target;
    formik.handleChange(e);
    formik.setFieldError(name, undefined);
    if (formik.status) {
      formik.setStatus(undefined);
    }
  };

  const venueChangedWithAttendees =
    !isDraft &&
    hasRegistrations &&
    formik.values.venue.trim() !== originalValues.venue.trim();

  const scheduleChangedWithAttendees =
    !isDraft &&
    hasRegistrations &&
    (formik.values.startAt !== originalValues.startAt ||
      formik.values.endAt !== originalValues.endAt);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href={`/events/${event.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-indigo-600"
          >
            &larr; Back to Event
          </Link>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Edit Event
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Update allowed fields before the event starts. Server-managed and
            locked fields are shown as read-only.
          </p>
        </div>

        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
            STATUS_BADGE_MAP[event.status] ||
            "bg-slate-100 text-slate-700 ring-slate-200"
          }`}
        >
          {event.status}
        </span>
      </div>

      {/* Immutable / Server-Managed Summary */}
      <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Immutable &amp; Lifecycle Info (Read-Only)
        </h2>
        <dl className="mt-3 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-slate-500">Event ID</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-900">
              #{event.id}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Organizer</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {event.organizer?.name || `#${event.organizer?.id}`}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Registered Count</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {event.registeredCount}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Created At</dt>
            <dd className="mt-0.5 font-medium text-slate-800">
              {formatDateTime(event.createdAt)}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-[11px] text-slate-500">
          Event status (<span className="font-semibold">{event.status}</span>)
          can only be changed via dedicated lifecycle actions, never via edit.
          Optimistic lock version:{" "}
          <span className="font-mono font-semibold">v{event.version}</span>.
        </p>
      </section>

      <form onSubmit={formik.handleSubmit} noValidate className="space-y-6">
        {formik.status && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {formik.status}
          </div>
        )}

        {/* Basic Details */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-base font-bold text-slate-900">Basic Details</h2>
          <p className="mt-1 text-sm text-slate-500">
            Title, description, and category are safe to edit anytime before{" "}
            <span className="font-medium">ONGOING</span>.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="title"
                className="block text-sm font-medium text-slate-700"
              >
                Event Title
              </label>
              <input
                id="title"
                name="title"
                type="text"
                value={formik.values.title}
                onChange={handleFieldChange}
                onBlur={formik.handleBlur}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
              {formik.touched.title && formik.errors.title && (
                <p className="mt-1 text-xs text-rose-600">
                  {formik.errors.title}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="category"
                  className="block text-sm font-medium text-slate-700"
                >
                  Category
                </label>
                <select
                  id="category"
                  name="category"
                  value={formik.values.category}
                  onChange={handleFieldChange}
                  onBlur={formik.handleBlur}
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  required
                >
                  {EVENT_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {formatCategoryLabel(category)}
                    </option>
                  ))}
                </select>
                {formik.touched.category && formik.errors.category && (
                  <p className="mt-1 text-xs text-rose-600">
                    {formik.errors.category}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="venue"
                  className="block text-sm font-medium text-slate-700"
                >
                  Venue
                </label>
                <input
                  id="venue"
                  name="venue"
                  type="text"
                  value={formik.values.venue}
                  onChange={handleFieldChange}
                  onBlur={formik.handleBlur}
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  required
                />
                {formik.touched.venue && formik.errors.venue && (
                  <p className="mt-1 text-xs text-rose-600">
                    {formik.errors.venue}
                  </p>
                )}
              </div>
            </div>

            {venueChangedWithAttendees && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <p className="font-semibold">
                  Venue Change Notice ({event.registeredCount} registered{" "}
                  {event.registeredCount === 1 ? "attendee" : "attendees"})
                </p>
                <p className="mt-1 leading-5 text-amber-800">
                  This event is already published with confirmed attendees.
                  Confirm below before saving the new venue.
                </p>
                <label className="mt-2.5 flex items-start gap-2 font-medium">
                  <input
                    type="checkbox"
                    name="confirmVenueChange"
                    checked={formik.values.confirmVenueChange}
                    onChange={handleFieldChange}
                    className="mt-0.5 h-4 w-4 rounded border-amber-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    I confirm changing the venue for this published event.
                  </span>
                </label>
                {formik.touched.confirmVenueChange &&
                  formik.errors.confirmVenueChange && (
                    <p className="mt-1.5 text-rose-700">
                      {formik.errors.confirmVenueChange}
                    </p>
                  )}
              </div>
            )}

            <div>
              <label
                htmlFor="description"
                className="block text-sm font-medium text-slate-700"
              >
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                value={formik.values.description}
                onChange={handleFieldChange}
                onBlur={formik.handleBlur}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
              {formik.touched.description && formik.errors.description && (
                <p className="mt-1 text-xs text-rose-600">
                  {formik.errors.description}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Schedule & Registration Window */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-base font-bold text-slate-900">
            Schedule &amp; Registration Window
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Registration deadline must stay strictly before the event start
            time.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="startAt"
                className="block text-sm font-medium text-slate-700"
              >
                Event Start Time
              </label>
              <input
                id="startAt"
                name="startAt"
                type="datetime-local"
                value={formik.values.startAt}
                onChange={handleFieldChange}
                onBlur={formik.handleBlur}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
              {formik.touched.startAt && formik.errors.startAt && (
                <p className="mt-1 text-xs text-rose-600">
                  {formik.errors.startAt}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="endAt"
                className="block text-sm font-medium text-slate-700"
              >
                Event End Time
              </label>
              <input
                id="endAt"
                name="endAt"
                type="datetime-local"
                value={formik.values.endAt}
                onChange={handleFieldChange}
                onBlur={formik.handleBlur}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
              {formik.touched.endAt && formik.errors.endAt && (
                <p className="mt-1 text-xs text-rose-600">
                  {formik.errors.endAt}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="registrationStartAt"
                className="block text-sm font-medium text-slate-700"
              >
                Registration Opens At
              </label>
              <input
                id="registrationStartAt"
                name="registrationStartAt"
                type="datetime-local"
                value={formik.values.registrationStartAt}
                onChange={handleFieldChange}
                onBlur={formik.handleBlur}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
              {formik.touched.registrationStartAt &&
                formik.errors.registrationStartAt && (
                  <p className="mt-1 text-xs text-rose-600">
                    {formik.errors.registrationStartAt}
                  </p>
                )}
            </div>

            <div>
              <label
                htmlFor="registrationEndAt"
                className="block text-sm font-medium text-slate-700"
              >
                Registration Closes At
              </label>
              <input
                id="registrationEndAt"
                name="registrationEndAt"
                type="datetime-local"
                value={formik.values.registrationEndAt}
                onChange={handleFieldChange}
                onBlur={formik.handleBlur}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
              {formik.touched.registrationEndAt &&
                formik.errors.registrationEndAt && (
                  <p className="mt-1 text-xs text-rose-600">
                    {formik.errors.registrationEndAt}
                  </p>
                )}
            </div>
          </div>

          {scheduleChangedWithAttendees && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <p className="font-semibold">
                Reschedule Confirmation Required
              </p>
              <p className="mt-1 leading-5 text-amber-800">
                This published event already has {event.registeredCount}{" "}
                registered{" "}
                {event.registeredCount === 1 ? "attendee" : "attendees"}.
                Rescheduling should be logged and checked against the
                registration deadline.
              </p>
              <label className="mt-2.5 flex items-start gap-2 font-medium">
                <input
                  type="checkbox"
                  name="confirmReschedule"
                  checked={formik.values.confirmReschedule}
                  onChange={handleFieldChange}
                  className="mt-0.5 h-4 w-4 rounded border-amber-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>
                  I confirm rescheduling this published event and have verified
                  the registration deadline.
                </span>
              </label>
              {formik.touched.confirmReschedule &&
                formik.errors.confirmReschedule && (
                  <p className="mt-1.5 text-rose-700">
                    {formik.errors.confirmReschedule}
                  </p>
                )}
            </div>
          )}
        </section>

        {/* Capacity & Pricing */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-base font-bold text-slate-900">
            Capacity &amp; Pricing
          </h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="maxCapacity"
                className="block text-sm font-medium text-slate-700"
              >
                Max Capacity
              </label>
              <input
                id="maxCapacity"
                name="maxCapacity"
                type="number"
                min={minCapacity}
                step={1}
                value={formik.values.maxCapacity}
                onChange={handleFieldChange}
                onBlur={formik.handleBlur}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
              <p className="mt-1 text-xs text-slate-500">
                {isCapacityIncreaseOnly
                  ? `Increase only (minimum ${minCapacity}). Current registered: ${event.registeredCount}.`
                  : `Positive whole number (minimum ${minCapacity}).`}
              </p>
              {formik.touched.maxCapacity && formik.errors.maxCapacity && (
                <p className="mt-1 text-xs text-rose-600">
                  {formik.errors.maxCapacity}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="ticketPrice"
                  className="block text-sm font-medium text-slate-700"
                >
                  Ticket Price ({event.currency || "INR"})
                </label>
                {isPriceLocked && (
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
                    Locked
                  </span>
                )}
              </div>
              <input
                id="ticketPrice"
                name="ticketPrice"
                type="number"
                min={0}
                step="0.01"
                disabled={isPriceLocked}
                value={formik.values.ticketPrice}
                onChange={handleFieldChange}
                onBlur={formik.handleBlur}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
              />
              <p className="mt-1 text-xs text-slate-500">
                {isPriceLocked
                  ? "Locked after publishing or once registrations exist to prevent refund/charge mismatches."
                  : "Set to 0 for a free event."}
              </p>
              {!isPriceLocked &&
                formik.touched.ticketPrice &&
                formik.errors.ticketPrice && (
                  <p className="mt-1 text-xs text-rose-600">
                    {formik.errors.ticketPrice}
                  </p>
                )}
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href={`/events/${event.id}`}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {formik.isSubmitting && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            )}
            {formik.isSubmitting ? "Saving Changes..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function EditEventClient() {
  const params = useParams<{ id: string }>();
  const eventId = params?.id ? String(params.id) : "";
  const { user, isInitialized, accessToken } = useAppSelector(
    (state) => state.auth,
  );

  const {
    data: event,
    isLoading,
    error,
    refetch,
  } = useGetEventByIdQuery(eventId, {
    skip: !eventId || !isInitialized || !accessToken,
  });

  if (isLoading || !isInitialized) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white p-8" />
      </div>
    );
  }

  if (error || !event) {
    const message =
      (error as { data?: BackendError } | undefined)?.data?.message ||
      "Unable to load event for editing.";

    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Event Unavailable</h1>
        <p className="mt-2 text-sm text-rose-700">{message}</p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Retry
          </button>
          <Link
            href="/organizer/events"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Back to My Events
          </Link>
        </div>
      </div>
    );
  }

  if (user && event.organizer?.id !== user.id) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Access Restricted</h1>
        <p className="mt-2 text-sm text-slate-600">
          You can only edit events that you created.
        </p>
        <Link
          href="/organizer/events"
          className="mt-6 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Back to My Events
        </Link>
      </div>
    );
  }

  const isEditable =
    event.status === "DRAFT" || event.status === "PUBLISHED";

  if (!isEditable) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-xs">
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
            STATUS_BADGE_MAP[event.status] ||
            "bg-slate-100 text-slate-700 ring-slate-200"
          }`}
        >
          {event.status}
        </span>
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Event Editing Locked
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          <span className="font-semibold text-slate-900">{event.title}</span>{" "}
          cannot be edited while its status is{" "}
          <span className="font-semibold">{event.status}</span>. Event details
          can only be modified before the event becomes{" "}
          <span className="font-semibold">ONGOING</span>.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={`/events/${event.id}`}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            View Event
          </Link>
          <Link
            href="/organizer/events"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to My Events
          </Link>
        </div>
      </div>
    );
  }

  return <EditEventForm event={event} />;
}
