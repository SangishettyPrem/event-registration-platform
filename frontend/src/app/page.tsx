"use client";

import { useAppSelector } from "@/store/hooks";
import Link from "next/link";

export default function HomePage() {
  const { user, isInitialized } = useAppSelector((state) => state.auth);
  return (
    <div className="py-10 sm:py-16">
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white px-6 py-14 shadow-sm sm:px-12 sm:py-20">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-indigo-100/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-sky-100/70 blur-3xl" />

        <div className="relative mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
            Live Seat Reservations · Instant Waitlists · Verified Payments
          </span>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Discover &amp; Reserve Seats for{" "}
            <span className="text-indigo-600">Unforgettable Events</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
            Browse upcoming workshops, tech summits, and conferences. Lock in
            your spot with real-time capacity tracking, timed payment holds,
            automated waitlist promotions, and instant refund support.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/events"
              className="inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:w-auto"
            >
              Browse Events
            </Link>
            {user && isInitialized ? (
              <Link
                href="/organizer/events"
                className="inline-flex w-full items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 sm:w-auto"
              >
                My Events
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 sm:w-auto"
                >
                  Create an Account
                </Link>
                <Link
                  href="/login"
                  className="inline-flex w-full items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 sm:w-auto"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="mt-10 grid gap-6 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 font-bold">
            01
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900">
            Real-Time Capacity &amp; Waitlists
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Register instantly for free or paid events. When capacity fills up,
            join the waitlist to get promoted when a seat opens.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 font-bold">
            02
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900">
            Timed Payment Holds
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Paid registrations reserve your seat with a live countdown timer and
            HMAC-verified local checkout simulation.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 font-bold">
            03
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900">
            Self-Service Cancellations
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Track your registrations and payment history in one place, with
            automatic refunds for cancelled paid tickets.
          </p>
        </div>
      </section>
    </div>
  );
}
