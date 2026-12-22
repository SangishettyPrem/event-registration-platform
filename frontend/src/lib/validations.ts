import {
  ChangePasswordFormValues,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordFormValues,
} from "@/store/types/auth.types";
import { OrganizerApplicationFormValues } from "@/store/types/organizer.types";
import {
  CreateEventFormValues,
  EVENT_CATEGORIES,
} from "@/store/types/event.types";
import * as Yup from "yup";

export const LoginValidationSchema = Yup.object<LoginRequest>({
  email: Yup.string()
    .trim()
    .required("Email is required")
    .email("Enter a valid email"),
  password: Yup.string()
    .trim()
    .required("Password is Required")
    .min(2, "Use at least 2 characters")
    .max(24, "Use 24 characters or fewer"),
});

export const ForgotPasswordValidationSchema = Yup.object<ForgotPasswordRequest>(
  {
    email: Yup.string()
      .trim()
      .required("Email is required")
      .email("Enter a valid email"),
  },
);

export const RegistrationValidationSchema = Yup.object<RegisterRequest>({
  name: Yup.string()
    .trim()
    .required("Name is Required")
    .min(2, "Use at least 2 characters")
    .max(80, "Use 80 characters or fewer"),
  email: Yup.string()
    .trim()
    .required("Email is required")
    .email("Enter a valid email"),
  password: Yup.string()
    .trim()
    .required("Password is Required")
    .min(2, "Use at least 2 characters")
    .max(24, "Use 24 characters or fewer"),
});

export const ResetPasswordValidationSchema =
  Yup.object<ResetPasswordFormValues>({
    newPassword: Yup.string()
      .trim()
      .required("New password is required")
      .min(2, "Use at least 2 characters")
      .max(24, "Use 24 characters or fewer"),
    confirmPassword: Yup.string()
      .trim()
      .required("Please confirm your new password")
      .oneOf([Yup.ref("newPassword")], "Passwords do not match"),
  });

export const ChangePasswordValidationSchema =
  Yup.object<ChangePasswordFormValues>({
    currentPassword: Yup.string()
      .trim()
      .required("Current password is required"),
    newPassword: Yup.string()
      .trim()
      .required("New password is required")
      .min(2, "Use at least 2 characters")
      .max(24, "Use 24 characters or fewer")
      .notOneOf(
        [Yup.ref("currentPassword")],
        "New password must be different from current password",
      ),
    confirmPassword: Yup.string()
      .trim()
      .required("Please confirm your new password")
      .oneOf([Yup.ref("newPassword")], "Passwords do not match"),
  });

export const OrganizerApplicationValidationSchema =
  Yup.object<OrganizerApplicationFormValues>({
    organizationName: Yup.string()
      .trim()
      .required("Organization name is required")
      .min(2, "Use at least 2 characters")
      .max(120, "Use 120 characters or fewer"),
    description: Yup.string()
      .trim()
      .required("Description is required")
      .min(10, "Tell us a bit more (at least 10 characters)")
      .max(1000, "Use 1000 characters or fewer"),
    mobileNumber: Yup.string()
      .trim()
      .required("Mobile number is required")
      .matches(
        /^[+]?[\d\s()-]{7,20}$/,
        "Enter a valid phone or mobile number",
      ),
    websiteUrl: Yup.string()
      .trim()
      .url("Enter a valid URL (e.g. https://example.com)")
      .optional(),
  });

const TICKET_PRICE_PATTERN = /^\d{1,8}(\.\d{1,2})?$/;

export const CreateEventValidationSchema = Yup.object<CreateEventFormValues>({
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
    .test("after-start", "End time must be after start time", function (value) {
      const { startAt } = this.parent as CreateEventFormValues;
      if (!value || !startAt) return true;
      return new Date(value).getTime() > new Date(startAt).getTime();
    }),
  registrationStartAt: Yup.string()
    .required("Registration start time is required")
    .test("valid-reg-start", "Enter a valid registration start time", (value) =>
      Boolean(value && !Number.isNaN(new Date(value).getTime())),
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
        const { registrationStartAt } = this.parent as CreateEventFormValues;
        if (!value || !registrationStartAt) return true;
        return (
          new Date(value).getTime() > new Date(registrationStartAt).getTime()
        );
      },
    )
    .test(
      "before-event-end",
      "Registration end time cannot be after event end time",
      function (value) {
        const { endAt } = this.parent as CreateEventFormValues;
        if (!value || !endAt) return true;
        return new Date(value).getTime() <= new Date(endAt).getTime();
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
    ),
  ticketPrice: Yup.string()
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
});
