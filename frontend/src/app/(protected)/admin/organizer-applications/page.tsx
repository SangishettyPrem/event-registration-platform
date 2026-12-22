"use client";

import React, { useEffect, useState } from "react";
import {
  useApproveApplicationMutation,
  useGetAdminApplicationsQuery,
  useRejectApplicationMutation,
} from "@/store/api/organizer.api";
import { BackendError } from "@/store/types/api.types";
import {
  ApplicationStatus,
  OrganizerApplication,
} from "@/store/types/organizer.types";
import {
  DEFAULT_PAGE_SIZE,
  getPageRange,
  getVisiblePages,
  hasNextPage,
  hasPreviousPage,
  normalizePageResponse,
} from "@/lib/pagination";
import { useToast } from "@/lib/useToast";
import { useAppSelector } from "@/store/hooks";

type FilterTab = "ALL" | ApplicationStatus;

const FILTER_TABS: { value: FilterTab; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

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

export default function OrganizerApplicationsPage() {
  const { isInitialized, accessToken } = useAppSelector((state) => state.auth);
  const { showSuccess, showError } = useToast();
  const [activeTab, setActiveTab] = useState<FilterTab>("ALL");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(DEFAULT_PAGE_SIZE);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<OrganizerApplication | null>(
    null,
  );
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectionError, setRejectionError] = useState("");

  const queryArgs = {
    page,
    size,
    ...(activeTab === "ALL" ? {} : { status: activeTab }),
  };

  const { data, isLoading, isFetching, error, refetch } =
    useGetAdminApplicationsQuery(queryArgs, {
      skip: !isInitialized || !accessToken,
    });

  const [approveApplication] = useApproveApplicationMutation();
  const [rejectApplication, { isLoading: isRejecting }] =
    useRejectApplicationMutation();

  const pageData = normalizePageResponse<OrganizerApplication>(data, size);
  const applications = pageData.content;
  const pageRange = getPageRange(pageData);
  const canGoPrev = hasPreviousPage(pageData);
  const canGoNext = hasNextPage(pageData);
  const visiblePages = getVisiblePages(pageData.page, pageData.totalPages);

  useEffect(() => {
    if (!rejectTarget) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isRejecting) {
        setRejectTarget(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [rejectTarget, isRejecting]);

  const handleApprove = async (application: OrganizerApplication) => {
    const id = String(application.id);
    setApprovingId(id);
    try {
      await approveApplication(id).unwrap();
      showSuccess({
        message: `Approved "${application.organizationName}".`,
      });
    } catch (err: unknown) {
      const errorData = (err as { data?: BackendError })?.data;
      showError({
        message:
          errorData?.message || "Failed to approve organizer application.",
      });
    } finally {
      setApprovingId(null);
    }
  };

  const openRejectModal = (application: OrganizerApplication) => {
    setRejectTarget(application);
    setRejectionReason("");
    setRejectionError("");
  };

  const closeRejectModal = () => {
    if (isRejecting) return;
    setRejectTarget(null);
    setRejectionReason("");
    setRejectionError("");
  };

  const handleRejectSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!rejectTarget) return;

    const trimmedReason = rejectionReason.trim();
    if (!trimmedReason) {
      setRejectionError(
        "Please provide a reason for rejecting this application.",
      );
      return;
    }

    setRejectionError("");
    try {
      await rejectApplication({
        id: rejectTarget.id,
        rejectionReason: trimmedReason,
      }).unwrap();
      showSuccess({
        message: `Rejected "${rejectTarget.organizationName}".`,
      });
      setRejectTarget(null);
      setRejectionReason("");
    } catch (err: unknown) {
      const errorData = (err as { data?: BackendError })?.data;
      const errMsg =
        errorData?.message || "Failed to reject organizer application.";
      setRejectionError(errMsg);
      showError({ message: errMsg });
    }
  };

  const loadErrorMessage =
    (error as { data?: BackendError } | undefined)?.data?.message ||
    "Unable to load organizer applications.";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Organizer Applications
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review attendee requests to become event organizers and approve or
            reject applications.
          </p>
        </div>

        <button
          type="button"
          disabled={isFetching}
          onClick={() => refetch()}
          className="inline-flex cursor-pointer items-center self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-60"
        >
          {isFetching ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter applications by status"
        className="inline-flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs"
      >
        {FILTER_TABS.map((tab) => {
          const isSelected = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveTab(tab.value);
                setPage(0);
              }}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                isSelected
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center"
        >
          <span>{loadErrorMessage}</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="self-start rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : applications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            No {activeTab === "ALL" ? "" : `${activeTab.toLowerCase()} `}
            applications found
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {activeTab === "ALL"
              ? "No users have submitted organizer applications yet."
              : `There are currently no applications with status ${activeTab}.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Organization</th>
                    <th className="px-5 py-3.5">Applicant</th>
                    <th className="px-5 py-3.5">Description</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Submitted</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white align-top">
                  {applications.map((app) => {
                    const idStr = String(app.id);
                    const isPending = app.status === "PENDING";
                    const isRowApproving = approvingId === idStr;
                    const website = app.websiteUrl || app.website;

                    return (
                      <tr key={idStr} className="hover:bg-slate-50/60">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900">
                            {app.organizationName}
                          </p>
                          {website && (
                            <a
                              href={website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-0.5 inline-block max-w-50 truncate text-xs text-indigo-600 hover:underline"
                            >
                              {website}
                            </a>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-900">
                            {app.userName || `Organizer #${app.organizerId}`}
                          </p>
                          {app.userEmail && (
                            <p className="text-xs text-slate-500">
                              {app.userEmail}
                            </p>
                          )}
                          {app.mobileNumber && (
                            <p className="text-xs text-slate-500">
                              {app.mobileNumber}
                            </p>
                          )}
                        </td>

                        <td className="max-w-xs px-5 py-4">
                          <p className="line-clamp-3 text-xs leading-5 text-slate-600">
                            {app.description}
                          </p>
                          {app.status === "REJECTED" && app.rejectionReason && (
                            <p className="mt-1.5 rounded-lg bg-rose-50 px-2.5 py-1 text-xs text-rose-700">
                              <span className="font-semibold">Reason:</span>{" "}
                              {app.rejectionReason}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                              STATUS_BADGE_MAP[app.status] ||
                              "bg-slate-100 text-slate-700 ring-slate-200"
                            }`}
                          >
                            {app.status}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                          <p>{formatDate(app.createdAt)}</p>
                          {app.reviewedAt && (
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              Reviewed: {formatDate(app.reviewedAt)}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-right">
                          {isPending ? (
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={isRowApproving || isRejecting}
                                onClick={() => handleApprove(app)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 disabled:opacity-60"
                              >
                                {isRowApproving && (
                                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                )}
                                {isRowApproving ? "Approving..." : "Approve"}
                              </button>

                              <button
                                type="button"
                                disabled={isRowApproving || isRejecting}
                                onClick={() => openRejectModal(app)}
                                className="inline-flex cursor-pointer items-center rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Reviewed
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-2xs sm:flex-row">
            <div className="flex flex-wrap items-center gap-3 text-slate-600">
              <span>
                Showing{" "}
                <span className="font-semibold text-slate-900">
                  {pageRange.start}–{pageRange.end}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-900">
                  {pageRange.total}
                </span>
              </span>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <span>Rows:</span>
                <select
                  value={size}
                  onChange={(e) => {
                    setSize(Number(e.target.value));
                    setPage(0);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:outline-none"
                >
                  {[5, 10, 20, 50].map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!canGoPrev || isFetching}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-45"
              >
                Previous
              </button>

              {visiblePages.map((pageIndex) => (
                <button
                  key={pageIndex}
                  type="button"
                  disabled={isFetching}
                  onClick={() => setPage(pageIndex)}
                  aria-current={
                    pageIndex === pageData.page ? "page" : undefined
                  }
                  className={`min-w-8 cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    pageIndex === pageData.page
                      ? "bg-indigo-600 text-white shadow-2xs"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {pageIndex + 1}
                </button>
              ))}

              <button
                type="button"
                disabled={!canGoNext || isFetching}
                onClick={() => setPage((p) => p + 1)}
                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-45"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2
              id="reject-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              Reject Application
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Provide a reason for rejecting{" "}
              <span className="font-semibold text-slate-900">
                {rejectTarget.organizationName}
              </span>
              . This will be shown to the applicant.
            </p>

            <form onSubmit={handleRejectSubmit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="rejectionReason"
                  className="block text-sm font-medium text-slate-700"
                >
                  Rejection Reason
                </label>
                <textarea
                  id="rejectionReason"
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => {
                    setRejectionReason(e.target.value);
                    if (rejectionError) setRejectionError("");
                  }}
                  placeholder="e.g. Insufficient event details or unverified organization website."
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:ring-2 focus:ring-rose-500/20 focus:outline-none"
                />
                {rejectionError && (
                  <p className="mt-1.5 text-xs text-rose-600">
                    {rejectionError}
                  </p>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={isRejecting}
                  onClick={closeRejectModal}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRejecting}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-60"
                >
                  {isRejecting && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  )}
                  {isRejecting ? "Rejecting..." : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
