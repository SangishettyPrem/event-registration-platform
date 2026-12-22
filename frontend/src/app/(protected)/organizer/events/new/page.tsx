"use client";

import Link from "next/link";
import React, { useState } from "react";
import { useFormik } from "formik";
import { useCreateEventMutation } from "@/store/api/event.api";
import { useAppSelector } from "@/store/hooks";
import { BackendError } from "@/store/types/api.types";
import {
  CreateEventFormValues,
  EVENT_CATEGORIES,
  EventCateogry,
  EventResponse,
} from "@/store/types/event.types";
import { CreateEventValidationSchema } from "@/lib/validations";
import { useToast } from "@/lib/useToast";

const initialValues: CreateEventFormValues = {
  title: "",
  description: "",
  category: "",
  venue: "",
  startAt: "",
  endAt: "",
  registrationStartAt: "",
  registrationEndAt: "",
  maxCapacity: "50",
  ticketPrice: "0",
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

function formatPrice(amount: number, currency = "INR"): string {
  if (!Number.isFinite(amount) || amount <= 0) return "Free";
  if (currency === "INR") return `₹${amount.toLocaleString("en-IN")}`;
  return `${currency} ${amount.toLocaleString()}`;
}

export default function NewEventPage() {
  const { user } = useAppSelector((state) => state.auth);
  const { showSuccess, showError } = useToast();
  const [createEvent] = useCreateEventMutation();
  const [createdEvent, setCreatedEvent] = useState<EventResponse | null>(null);

  const formik = useFormik<CreateEventFormValues>({
    initialValues,
    validationSchema: CreateEventValidationSchema,
    validateOnBlur: false,
    validateOnChange: false,
    onSubmit: async (values, { resetForm, setStatus }) => {
      setStatus(undefined);

      if (!user?.id) {
        const msg =
          "Your session is missing organizer details. Please sign in again.";
        setStatus(msg);
        showError({ message: msg });
        return;
      }

      try {
        const response = await createEvent({
          organizerId: user.id,
          title: values.title.trim(),
          description: values.description.trim(),
          category: values.category as EventCateogry,
          venue: values.venue.trim(),
          startAt: new Date(values.startAt).toISOString(),
          endAt: new Date(values.endAt).toISOString(),
          registrationStartAt: new Date(
            values.registrationStartAt,
          ).toISOString(),
          registrationEndAt: new Date(values.registrationEndAt).toISOString(),
          maxCapacity: Number(String(values.maxCapacity).trim()),
          ticketPrice: Number(String(values.ticketPrice).trim()),
        }).unwrap();

        setCreatedEvent(response);
        showSuccess({
          message: `Event "${response.title}" created successfully!`,
        });
        resetForm();
      } catch (err: unknown) {
        const errorData = (err as { data?: BackendError })?.data;
        const message =
          errorData?.message ||
          "Unable to create event. Please review your details and try again.";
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

  if (createdEvent) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs">
          <div className="border-b border-emerald-100 bg-emerald-50/70 px-6 py-6 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                Event Created
              </span>
              <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                {createdEvent.status}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              {createdEvent.title}
            </h1>
            <p className="mt-1 text-sm text-emerald-900">
              Your event has been saved with ID{" "}
              <span className="font-mono font-semibold">
                #{createdEvent.id}
              </span>
              .
            </p>
          </div>

          <div className="space-y-5 p-6 sm:p-8">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Category
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {formatCategoryLabel(createdEvent.category)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Venue
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {createdEvent.venue}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Event Schedule
                </dt>
                <dd className="mt-1 text-slate-800">
                  {formatDateTime(createdEvent.startAt)} &ndash;{" "}
                  {formatDateTime(createdEvent.endAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Registration Window
                </dt>
                <dd className="mt-1 text-slate-800">
                  {formatDateTime(createdEvent.registrationStartAt)} &ndash;{" "}
                  {formatDateTime(createdEvent.registrationEndAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Capacity
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {createdEvent.registeredCount} / {createdEvent.maxCapacity}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Ticket Price
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {formatPrice(createdEvent.ticketPrice, createdEvent.currency)}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
              <Link
                href={`/events/${createdEvent.id}`}
                className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                View Event
              </Link>
              <Link
                href="/organizer/events"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Go to My Events
              </Link>
              <button
                type="button"
                onClick={() => setCreatedEvent(null)}
                className="inline-flex cursor-pointer items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
              >
                Create Another Event
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-indigo-600"
        >
          &larr; Back to Events
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Create New Event
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Set up your event details, registration window, capacity, and ticket
          pricing.
        </p>
      </div>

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
            Provide a clear title, category, venue, and description for
            attendees.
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
                placeholder="Spring Boot Architecture Summit 2026"
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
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
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  required
                >
                  <option value="">Select a category</option>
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
                  placeholder="Convention Center, Hyderabad"
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  required
                />
                {formik.touched.venue && formik.errors.venue && (
                  <p className="mt-1 text-xs text-rose-600">
                    {formik.errors.venue}
                  </p>
                )}
              </div>
            </div>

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
                placeholder="Describe the agenda, speakers, prerequisites, and what attendees will gain..."
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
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
            Times are entered in your local timezone and sent to the backend as
            UTC ISO-8601 instants.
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
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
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
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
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
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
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
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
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
        </section>

        {/* Capacity & Pricing */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-base font-bold text-slate-900">
            Capacity &amp; Pricing
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Set the maximum attendee limit and ticket price in INR (`0` for a
            free event).
          </p>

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
                min={1}
                step={1}
                value={formik.values.maxCapacity}
                onChange={handleFieldChange}
                onBlur={formik.handleBlur}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
              {formik.touched.maxCapacity && formik.errors.maxCapacity && (
                <p className="mt-1 text-xs text-rose-600">
                  {formik.errors.maxCapacity}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="ticketPrice"
                className="block text-sm font-medium text-slate-700"
              >
                Ticket Price (INR)
              </label>
              <input
                id="ticketPrice"
                name="ticketPrice"
                type="number"
                min={0}
                step="0.01"
                value={formik.values.ticketPrice}
                onChange={handleFieldChange}
                onBlur={formik.handleBlur}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                required
              />
              {formik.touched.ticketPrice && formik.errors.ticketPrice && (
                <p className="mt-1 text-xs text-rose-600">
                  {formik.errors.ticketPrice}
                </p>
              )}
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href="/events"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {formik.isSubmitting && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            )}
            {formik.isSubmitting ? "Creating Event..." : "Create Event"}
          </button>
        </div>
      </form>
    </div>
  );
}
