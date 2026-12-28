import { PaginationParams } from "./api.types";
import { PaymentStatus, RegistrationStatus } from "./registration.types";

export type EventStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "ONGOING"
  | "COMPLETED"
  | "CANCELLED";

export type WaitlistStatus = "WAITING" | "PROMOTED" | "CANCELLED";

export const EVENT_CATEGORIES = [
  "TECHNOLOGY",
  "EDUCATION",
  "BUSINESS",
  "WORKSHOP",
  "CONFERENCE",
  "SEMINAR",
  "HACKATHON",
  "SPORTS",
  "MUSIC",
  "CULTURAL",
  "NETWORKING",
  "ENTERTAINMENT",
  "OTHER",
] as const;

export type EventCateogry = (typeof EVENT_CATEGORIES)[number];

export interface OrganizerSummary {
  id: number;
  name: string;
}

export interface MyRegistrationSummary {
  registrationId: string;
  status: RegistrationStatus;
  registeredAt: string | null;
  expiresAt: string | null;
  cancelledAt: string | null;
}

export interface MyWaitlistSummary {
  waitlistId: number | string;
  status: WaitlistStatus;
  promotedAt: string | null;
  cancelledAt: string | null;
  expiresAt: string | null;
}

export interface EventResponse {
  id: number;
  title: string;
  description: string;
  category: EventCateogry;
  venue: string;
  organizer: OrganizerSummary;
  myRegistration: MyRegistrationSummary | null;
  myWaitlist: MyWaitlistSummary | null;
  startAt: string; // ISO-8601 UTC string from backend Instant
  endAt: string;
  registrationStartAt: string;
  registrationEndAt: string;
  maxCapacity: number;
  ticketPrice: number;
  currency: string;
  status: EventStatus;
  registrationOpen: boolean;
  publishedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  registeredCount: number;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface CreateEventFormValues {
  title: string;
  description: string;
  category: EventCateogry | "";
  venue: string;
  startAt: string;
  endAt: string;
  registrationStartAt: string;
  registrationEndAt: string;
  maxCapacity: string;
  ticketPrice: string;
}

export interface CreateEventRequest {
  organizerId: number;
  title: string;
  description: string;
  category: EventCateogry;
  venue: string;
  startAt: string;
  endAt: string;
  registrationStartAt: string;
  registrationEndAt: string;
  maxCapacity: number;
  ticketPrice: number;
}

export interface UpdateEventPayload {
  title?: string;
  description?: string;
  category?: EventCateogry;
  venue?: string;
  startAt?: string;
  endAt?: string;
  registrationStartAt?: string;
  registrationEndAt?: string;
  maxCapacity?: number;
  ticketPrice?: number;
}

export interface UpdateEventRequest {
  id: number | string;
  version: number;
  data: UpdateEventPayload;
}

export interface EditEventFormValues {
  title: string;
  description: string;
  category: EventCateogry | "";
  venue: string;
  startAt: string;
  endAt: string;
  registrationStartAt: string;
  registrationEndAt: string;
  maxCapacity: string;
  ticketPrice: string;
  confirmVenueChange: boolean;
  confirmReschedule: boolean;
}

export interface OrganizerEventsQueryParams extends PaginationParams {
  status?: EventStatus;
}

export interface PublicEventsQueryParams extends PaginationParams {
  category?: EventCateogry;
  status?: EventStatus;
}

export interface OrganizerEventSubListParams extends PaginationParams {
  eventId: number | string;
  status?: string;
}

export interface OrganizerEventRegistrations {
  registrationId: string | number;
  attendeeName: string;
  attendeeEmail: string;
  status: RegistrationStatus;
  registeredAt: string | null;
  cancelledAt: string | null;
  expiresAt: string | null;
  amountPaid: number;
}

export interface OrganizerEventWaitlists {
  waitlistId: string | number;
  attendeeName: string;
  attendeeEmail: string;
  status: WaitlistStatus;
  promotedAt: string | null;
  cancelledAt: string | null;
}

export interface OrganizerEventPayments {
  providerOrderId: string;
  attendeeName: string;
  attendeeEmail: string;
  currency: string;
  amount: null | number;
  provider: string;
  status: PaymentStatus;
  paidAt: string | null;
}
