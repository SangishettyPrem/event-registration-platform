import { PaginationParams } from "./api.types";

export type EventStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "ONGOING"
  | "COMPLETED"
  | "CANCELLED";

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

export interface EventResponse {
  id: number;
  title: string;
  description: string;
  category: EventCateogry;
  venue: string;
  organizer: OrganizerSummary;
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

export interface UpdateEventRequest {
  id: string;
  version: number;
  data: Partial<CreateEventRequest>;
}

export interface OrganizerEventsQueryParams extends PaginationParams {
  status?: EventStatus;
}

export interface PublicEventsQueryParams extends PaginationParams {
  category?: EventCateogry;
  status?: EventStatus;
}
