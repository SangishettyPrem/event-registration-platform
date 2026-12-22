export type RegistrationStatus =
  | "CONFIRMED"
  | "PENDING_PAYMENT"
  | "EXPIRED"
  | "CANCELLED"
  | "WAITLISTED";

export interface RegistrationResponse {
  id: number;
  eventId?: number;
  eventTitle?: string;
  status: RegistrationStatus;
  expiresAt?: string | null;
  ticketPrice?: number | null;
  amount?: number | null;
  currency?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface WaitlistResponse {
  id?: number;
  eventId?: number;
  status?: string;
  position?: number;
  message?: string;
}

export interface PaymentResponse {
  id?: number;
  registrationId?: number;
  providerOrderId: string;
  eventTitle?: string;
  amount?: number | null;
  currency?: string | null;
  provider?: string | null;
  status?: string;
  expiresAt?: string | null;
  createdAt?: string | null;
}
