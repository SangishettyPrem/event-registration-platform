"use client";

import React, { useState } from "react";
import { useFormik } from "formik";
import ConfirmModal from "@/components/ConfirmModal";
import { useAppSelector } from "@/store/hooks";
import { useChangePasswordMutation } from "@/store/api/auth.api";
import { ChangePasswordFormValues } from "@/store/types/auth.types";
import { BackendError } from "@/store/types/api.types";
import { ChangePasswordValidationSchema } from "@/lib/validations";
import { useToast } from "@/lib/useToast";

const initialPasswordValues: ChangePasswordFormValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export default function SettingsPage() {
  const { user } = useAppSelector((state) => state.auth);
  const { showSuccess, showError } = useToast();
  const [changePassword] = useChangePasswordMutation();

  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const passwordFormik = useFormik<ChangePasswordFormValues>({
    initialValues: initialPasswordValues,
    validationSchema: ChangePasswordValidationSchema,
    validateOnBlur: false,
    validateOnChange: false,
    onSubmit: async (values, { resetForm, setStatus }) => {
      setStatus(undefined);
      setPasswordSuccess("");

      try {
        const res = await changePassword({
          currentPassword: values.currentPassword.trim(),
          newPassword: values.newPassword.trim(),
        }).unwrap();

        const message =
          res?.message || "Your password has been updated successfully.";
        setPasswordSuccess(message);
        showSuccess({ message: "Password updated successfully!" });
        resetForm();
      } catch (error: unknown) {
        const errorData = (error as { data?: BackendError })?.data;
        const message =
          errorData?.message ||
          "Unable to change password. Please verify your current password.";
        setStatus(message);
      }
    },
  });

  const handlePasswordFieldChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const { name } = e.target;
    passwordFormik.handleChange(e);
    passwordFormik.setFieldError(name, undefined);
    if (passwordFormik.status) {
      passwordFormik.setStatus(undefined);
    }
    if (passwordSuccess) {
      setPasswordSuccess("");
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          View your profile details and manage account security.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">
            Profile Information
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Your registered account details and role.
          </p>
          <dl className="mt-5 divide-y divide-slate-100 text-sm">
            <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center sm:gap-4">
              <dt className="shrink-0 text-slate-500">User ID</dt>
              <dd className="font-mono text-xs font-medium text-slate-800 sm:text-right">
                {user?.id ?? "—"}
              </dd>
            </div>
            <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center sm:gap-4">
              <dt className="shrink-0 text-slate-500">Full Name</dt>
              <dd className="font-semibold text-slate-900 sm:text-right">
                {user?.name || "—"}
              </dd>
            </div>
            <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center sm:gap-4">
              <dt className="shrink-0 text-slate-500">Email Address</dt>
              <dd className="font-medium text-slate-900 sm:text-right wrap-break-word">
                {user?.email || "—"}
              </dd>
            </div>
            <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center sm:gap-4">
              <dt className="shrink-0 text-slate-500">Role</dt>
              <dd className="sm:text-right">
                <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
                  {user?.role || "ATTENDEE"}
                </span>
              </dd>
            </div>
          </dl>
        </section>

        <div className="flex flex-col gap-6 lg:col-span-7">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-base font-bold text-slate-900">
              Change Password
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Update your password by confirming your current password first.
            </p>

            <form
              onSubmit={passwordFormik.handleSubmit}
              noValidate
              className="mt-5 space-y-4"
            >
              {passwordFormik.status && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                >
                  {passwordFormik.status}
                </div>
              )}

              {passwordSuccess && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                >
                  {passwordSuccess}
                </div>
              )}

              <div>
                <label
                  htmlFor="currentPassword"
                  className="block text-sm font-medium text-slate-700"
                >
                  Current Password
                </label>
                <input
                  id="currentPassword"
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  value={passwordFormik.values.currentPassword}
                  onChange={handlePasswordFieldChange}
                  onBlur={passwordFormik.handleBlur}
                  placeholder="Enter your current password"
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  required
                />
                {passwordFormik.touched.currentPassword &&
                  passwordFormik.errors.currentPassword && (
                    <p className="mt-1 text-xs text-rose-600">
                      {passwordFormik.errors.currentPassword}
                    </p>
                  )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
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
                    value={passwordFormik.values.newPassword}
                    onChange={handlePasswordFieldChange}
                    onBlur={passwordFormik.handleBlur}
                    placeholder="Enter new password"
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                    required
                  />
                  {passwordFormik.touched.newPassword &&
                    passwordFormik.errors.newPassword && (
                      <p className="mt-1 text-xs text-rose-600">
                        {passwordFormik.errors.newPassword}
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
                    value={passwordFormik.values.confirmPassword}
                    onChange={handlePasswordFieldChange}
                    onBlur={passwordFormik.handleBlur}
                    placeholder="Re-enter new password"
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition  focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                    required
                  />
                  {passwordFormik.touched.confirmPassword &&
                    passwordFormik.errors.confirmPassword && (
                      <p className="mt-1 text-xs text-rose-600">
                        {passwordFormik.errors.confirmPassword}
                      </p>
                    )}
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={passwordFormik.isSubmitting}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  {passwordFormik.isSubmitting && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  )}
                  {passwordFormik.isSubmitting
                    ? "Updating Password..."
                    : "Update Password"}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>

      <section className="rounded-2xl border border-rose-200 bg-rose-50/50 p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-rose-900">Danger Zone</h2>
            <p className="mt-1 text-sm text-rose-800/90">
              Permanently deactivate your account and revoke your active
              session.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700"
          >
            Delete Account
          </button>
        </div>
      </section>

      <ConfirmModal
        open={modalOpen}
        title="Delete Your Account?"
        description="This will permanently deactivate your account and revoke your active session immediately. You will be redirected to the login page."
        confirmLabel={deleting ? "Deleting..." : "Delete My Account"}
        cancelLabel="Keep Account"
        variant="danger"
        loading={deleting}
        onConfirm={handleDeleteAccount}
        onCancel={() => setModalOpen(false)}
      />
    </div>
  );
}
