import { PaginationParams } from "./api.types";

export type RegistrationStatus =
  | "CONFIRMED"
  | "PENDING_PAYMENT"
  | "EXPIRED"
  | "CANCELLED"
  | "WAITLISTED";

export interface RegistrationEventSummary {
  id?: number;
  title?: string;
  startAt?: string | null;
  currency?: string | null;
  ticketPrice?: number | null;
}

export interface RegistrationResponse {
  id: number;
  eventId?: number;
  eventTitle?: string;
  eventStartAt?: string | null;
  event?: RegistrationEventSummary;
  status: RegistrationStatus;
  expiresAt?: string | null;
  ticketPrice?: number | null;
  amount?: number | null;
  currency?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface MyRegistrationsQueryParams extends PaginationParams {
  status?: RegistrationStatus;
}

export interface WaitlistResponse {
  id?: number;
  eventId?: number;
  status?: string;
  position?: number;
  message?: string;
}

export type PaymentStatus = "INITIATED" | "SUCCEEDED" | "FAILED" | "REFUNDED";

export interface MyPaymentsQueryParams extends PaginationParams {
  status?: PaymentStatus;
}

export interface PaymentResponse {
  id?: number;
  registrationId?: number;
  providerOrderId: string;
  keyId?: string | null;
  amountPaise?: number | null;
  eventTitle?: string;
  amount?: number | null;
  currency?: string | null;
  provider?: string | null;
  status?: PaymentStatus | string;
  expiresAt?: string | null;
  createdAt?: string | null;
}

export interface VerifyRazorpayPaymentRequest {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}
