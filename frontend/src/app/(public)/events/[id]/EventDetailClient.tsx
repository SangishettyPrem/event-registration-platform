"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import CountdownTimer from "@/components/CountdownTimer";
import StatusBadge from "@/components/StatusBadge";
import { useToast } from "@/lib/useToast";
import { useGetEventByIdQuery } from "@/store/api/event.api";
import { useInitiatePaymentMutation } from "@/store/api/payment.api";
import {
  useJoinWaitlistMutation,
  useRegisterForEventMutation,
} from "@/store/api/registration.api";
import { useAppSelector } from "@/store/hooks";
import { BackendError } from "@/store/types/api.types";
import { EventCateogry, EventStatus } from "@/store/types/event.types";
import {
  RegistrationResponse,
  WaitlistResponse,
} from "@/store/types/registration.types";

const DESCRIPTION_PREVIEW_LENGTH = 300;
const DESCRIPTION_PREVIEW_LINES = 5;

function getDescriptionPreview(text: string): {
  preview: string;
  isTruncated: boolean;
} {
  const lines = text.split("\n");
  const exceedsLines = lines.length > DESCRIPTION_PREVIEW_LINES;
  const exceedsChars = text.length > DESCRIPTION_PREVIEW_LENGTH;

  if (!exceedsChars && !exceedsLines) {
    return { preview: text, isTruncated: false };
  }

  let candidate = exceedsLines
    ? lines.slice(0, DESCRIPTION_PREVIEW_LINES).join("\n")
    : text;

  if (candidate.length > DESCRIPTION_PREVIEW_LENGTH) {
    const sliced = candidate.slice(0, DESCRIPTION_PREVIEW_LENGTH);
    const lastSpace = sliced.lastIndexOf(" ");
    candidate = (
      lastSpace > DESCRIPTION_PREVIEW_LENGTH * 0.6
        ? sliced.slice(0, lastSpace)
        : sliced
    ).trimEnd();
  }

  return { preview: `${candidate}...`, isTruncated: true };
}

const STATUS_BADGE_MAP: Record<EventStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700 ring-slate-200",
  PUBLISHED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  ONGOING: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  COMPLETED: "bg-slate-100 text-slate-600 ring-slate-200",
  CANCELLED: "bg-rose-50 text-rose-700 ring-rose-200",
};

function formatCategoryLabel(category?: EventCateogry): string {
  if (!category) return "—";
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

export default function EventDetailClient() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const eventId = params?.id ? String(params.id) : "";
  const { showSuccess, showError } = useToast();

  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [registration, setRegistration] = useState<RegistrationResponse | null>(
    null,
  );
  const [waitlistResult, setWaitlistResult] =
    useState<WaitlistResponse | null>(null);
  const [actionError, setActionError] = useState("");

  const { user, accessToken } = useAppSelector((state) => state.auth);
  const {
    data: event,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetEventByIdQuery(eventId, {
    skip: !eventId,
  });

  const [registerForEvent, { isLoading: isRegistering }] =
    useRegisterForEventMutation();
  const [joinWaitlist, { isLoading: isJoiningWaitlist }] =
    useJoinWaitlistMutation();
  const [initiatePayment, { isLoading: isInitiatingPayment }] =
    useInitiatePaymentMutation();

  const isActionBusy =
    isRegistering || isJoiningWaitlist || isInitiatingPayment;

  const handleRegister = async () => {
    setActionError("");
    try {
      const reg = await registerForEvent(eventId).unwrap();
      setRegistration(reg);
      if (reg?.status === "CONFIRMED") {
        showSuccess({ message: "Your seat is confirmed!" });
      } else {
        showSuccess({
          message:
            "Seat reserved temporarily. Complete payment before the timer expires.",
        });
      }
    } catch (err: unknown) {
      const msg =
        (err as { data?: BackendError })?.data?.message ||
        "Could not complete event registration.";
      setActionError(msg);
      showError({ message: msg });
    }
  };

  const handleJoinWaitlist = async () => {
    setActionError("");
    try {
      const res = await joinWaitlist(eventId).unwrap();
      setWaitlistResult(res || { status: "WAITLISTED" });
      showSuccess({
        message: "You have been added to the waitlist.",
      });
    } catch (err: unknown) {
      const msg =
        (err as { data?: BackendError })?.data?.message ||
        "Unable to join the waitlist.";
      setActionError(msg);
      showError({ message: msg });
    }
  };

  const handleProceedToPayment = async () => {
    if (!registration?.id) return;
    setActionError("");
    try {
      const payment = await initiatePayment(registration.id).unwrap();
      const orderId = payment?.providerOrderId;
      if (!orderId) {
        throw new Error("Payment order ID missing from server response.");
      }
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          `mock_checkout_${orderId}`,
          JSON.stringify({
            providerOrderId: orderId,
            amount: payment.amount ?? event?.ticketPrice,
            currency: payment.currency ?? event?.currency ?? "INR",
            expiresAt: registration.expiresAt ?? payment.expiresAt ?? null,
            eventTitle: event?.title,
            registrationId: registration.id,
          }),
        );
      }
      router.push(`/mock-checkout/${encodeURIComponent(orderId)}`);
    } catch (err: unknown) {
      const msg =
        (err as { data?: BackendError })?.data?.message ||
        (err instanceof Error ? err.message : "Failed to initiate payment.");
      setActionError(msg);
      showError({ message: msg });
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
        <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white p-8" />
      </div>
    );
  }

  if (error || !event) {
    const errorMessage =
      (error as { data?: BackendError } | undefined)?.data?.message ||
      "This event could not be found or failed to load.";

    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Event Unavailable</h1>
        <p className="mt-2 text-sm text-rose-700">{errorMessage}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Retry
          </button>
          <Link
            href="/events"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Back to Events
          </Link>
        </div>
      </div>
    );
  }

  const registered = Number(event.registeredCount ?? 0);
  const capacity = Number(event.maxCapacity ?? 0);
  const isFull = capacity > 0 && registered >= capacity;
  const remainingSeats = Math.max(0, capacity - registered);
  const capacityPct =
    capacity > 0 ? Math.min(100, Math.round((registered / capacity) * 100)) : 0;

  const isAuthenticated = Boolean(accessToken && user);
  const isOwner = Boolean(user && event.organizer?.id === user.id);
  const { preview: descriptionPreview, isTruncated: isLongDescription } =
    getDescriptionPreview(event.description || "");

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={isOwner ? "/organizer/events" : "/events"}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-indigo-600"
        >
          &larr; {isOwner ? "Back to My Events" : "Back to Events"}
        </Link>

        <button
          type="button"
          disabled={isFetching}
          onClick={() => refetch()}
          className="inline-flex cursor-pointer items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-60"
        >
          {isFetching ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-6 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                  STATUS_BADGE_MAP[event.status] ||
                  "bg-slate-100 text-slate-700 ring-slate-200"
                }`}
              >
                {event.status}
              </span>
              <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
                {formatCategoryLabel(event.category)}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                  event.registrationOpen
                    ? "bg-sky-50 text-sky-700 ring-sky-200"
                    : "bg-slate-100 text-slate-600 ring-slate-200"
                }`}
              >
                {event.registrationOpen
                  ? "Registration Open"
                  : "Registration Closed"}
              </span>
            </div>

            <span className="rounded-xl bg-indigo-50 px-3.5 py-1.5 text-sm font-bold text-indigo-700 ring-1 ring-indigo-200">
              {formatPrice(event.ticketPrice, event.currency)}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {event.title}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-600">
            <span>
              Hosted by{" "}
              <span className="font-semibold text-slate-900">
                {event.organizer?.name || "Organizer"}
              </span>
            </span>
            <span>Venue: {event.venue}</span>
          </div>
        </div>

        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {event.status === "CANCELLED" && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
              >
                <p className="font-semibold">This event has been cancelled.</p>
                {event.cancellationReason && (
                  <p className="mt-1 text-rose-800">
                    <span className="font-medium">Reason:</span>{" "}
                    {event.cancellationReason}
                  </p>
                )}
                {event.cancelledAt && (
                  <p className="mt-1 text-xs text-rose-700">
                    Cancelled on {formatDateTime(event.cancelledAt)}
                  </p>
                )}
              </div>
            )}

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                About This Event
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-700">
                {isDescriptionExpanded ? event.description : descriptionPreview}
              </p>
              {isLongDescription && (
                <button
                  type="button"
                  aria-expanded={isDescriptionExpanded}
                  onClick={() => setIsDescriptionExpanded((prev) => !prev)}
                  className="mt-2 cursor-pointer text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
                >
                  {isDescriptionExpanded ? "Read less" : "Read more"}
                </button>
              )}
            </div>

            <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-slate-500">Starts</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {formatDateTime(event.startAt)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Ends</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {formatDateTime(event.endAt)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Registration Opens
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {formatDateTime(event.registrationStartAt)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Registration Closes
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {formatDateTime(event.registrationEndAt)}
                </p>
              </div>
            </div>

            <dl className="flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <div>
                <dt className="inline font-medium">Event ID:</dt>{" "}
                <dd className="inline font-mono">#{event.id}</dd>
              </div>
              {event.publishedAt && (
                <div>
                  <dt className="inline font-medium">Published:</dt>{" "}
                  <dd className="inline">
                    {formatDateTime(event.publishedAt)}
                  </dd>
                </div>
              )}
              <div>
                <dt className="inline font-medium">Created:</dt>{" "}
                <dd className="inline">{formatDateTime(event.createdAt)}</dd>
              </div>
              <div>
                <dt className="inline font-medium">Updated:</dt>{" "}
                <dd className="inline">{formatDateTime(event.updatedAt)}</dd>
              </div>
            </dl>
          </div>

          <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Capacity &amp; Ticket
              </h3>
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-600">Seats filled</span>
                  <span className="font-semibold text-slate-900">
                    {registered} / {capacity}
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isFull ? "bg-rose-500" : "bg-indigo-600"
                    }`}
                    style={{ width: `${capacityPct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  {isFull
                    ? "All seats are currently taken."
                    : `${remainingSeats} ${remainingSeats === 1 ? "seat" : "seats"} remaining`}
                </p>
              </div>

              <div className="mt-5 border-t border-slate-200 pt-4">
                <p className="text-xs text-slate-500">Ticket Price</p>
                <p className="mt-0.5 text-2xl font-extrabold text-slate-900">
                  {formatPrice(event.ticketPrice, event.currency)}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              {!isAuthenticated ? (
                <Link
                  href={`/login?redirect=${encodeURIComponent(`/events/${event.id}`)}`}
                  className="inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  Sign in to Register
                </Link>
              ) : isOwner ? (
                <>
                  <Link
                    href="/organizer/events"
                    className="inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                  >
                    Manage My Events
                  </Link>
                  <Link
                    href="/organizer/events/new"
                    className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Create Another Event
                  </Link>
                </>
              ) : user?.role !== "ATTENDEE" ? (
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-5 text-slate-600">
                  Signed in as{" "}
                  <span className="font-semibold">{user?.role}</span>. Switch to
                  an attendee account to register for events.
                </div>
              ) : (
                <div className="space-y-3">
                  {actionError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
                    >
                      {actionError}
                    </div>
                  )}

                  {registration ? (
                    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">
                          Status
                        </span>
                        <StatusBadge status={registration.status} />
                      </div>

                      {registration.status === "CONFIRMED" ? (
                        <>
                          <p className="text-xs leading-5 text-emerald-700">
                            Registration confirmed! Your seat is secured.
                          </p>
                          <Link
                            href="/my-registrations"
                            className="inline-flex w-full items-center justify-center rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            View My Registrations
                          </Link>
                        </>
                      ) : (
                        <>
                          <p className="text-xs leading-5 text-amber-800">
                            Your seat is held while payment is pending.
                          </p>
                          {registration.expiresAt && (
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-500">Expires in</span>
                              <CountdownTimer
                                expiresAt={registration.expiresAt}
                              />
                            </div>
                          )}
                          <button
                            type="button"
                            disabled={isActionBusy}
                            onClick={handleProceedToPayment}
                            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                          >
                            {isInitiatingPayment && (
                              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                            )}
                            {isInitiatingPayment
                              ? "Preparing Checkout..."
                              : "Proceed to Payment"}
                          </button>
                        </>
                      )}
                    </div>
                  ) : waitlistResult ? (
                    <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-xs leading-5 text-sky-900">
                      <p className="font-semibold">You are on the waitlist!</p>
                      <p className="mt-1">
                        If a seat opens up, you will be promoted with a payment
                        window.
                      </p>
                    </div>
                  ) : !event.registrationOpen ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-5 text-slate-600">
                      Registration is not currently open for this event.
                    </div>
                  ) : isFull ? (
                    <button
                      type="button"
                      disabled={isActionBusy}
                      onClick={handleJoinWaitlist}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-700 disabled:opacity-60"
                    >
                      {isJoiningWaitlist && (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      )}
                      {isJoiningWaitlist ? "Joining..." : "Join Waitlist"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isActionBusy}
                      onClick={handleRegister}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                    >
                      {isRegistering && (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      )}
                      {isRegistering
                        ? "Registering..."
                        : Number(event.ticketPrice ?? 0) > 0
                          ? "Register Now"
                          : "Register Now (Free)"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      </article>
    </div>
  );
}
