import { buildPaginationParams } from "@/lib/pagination";
import { PageResponse } from "../types/api.types";
import {
  CreateEventRequest,
  EventResponse,
  OrganizerEventPayments,
  OrganizerEventRegistrations,
  OrganizerEventsQueryParams,
  OrganizerEventSubListParams,
  OrganizerEventWaitlists,
  PublicEventsQueryParams,
  UpdateEventRequest,
} from "../types/event.types";
import { baseApi } from "./base.api";

export const eventApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createEvent: builder.mutation<EventResponse, CreateEventRequest>({
      query: (body) => ({
        url: "/api/events",
        method: "POST",
        body,
      }),
      invalidatesTags: ["OrganizerEvents", "PublicEvents"],
    }),

    updateEvent: builder.mutation<EventResponse, UpdateEventRequest>({
      query: ({ id, version, data }) => ({
        url: `/api/events/${id}`,
        method: "PATCH",
        body: {
          ...data,
          version,
        },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "PublicEvents", id: String(id) },
        "PublicEvents",
        "OrganizerEvents",
      ],
    }),

    getPublicEvents: builder.query<
      PageResponse<EventResponse>,
      PublicEventsQueryParams | void
    >({
      query: (params) => ({
        url: "/api/events",
        method: "GET",
        params: buildPaginationParams(
          params
            ? {
                page: params.page,
                size: params.size,
                category: params.category,
                status: params.status,
              }
            : undefined,
        ),
      }),
      providesTags: ["PublicEvents"],
    }),

    getEventById: builder.query<EventResponse, number | string>({
      query: (id) => ({
        url: `/api/events/${id}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "PublicEvents", id }],
    }),

    getOrganizerEvents: builder.query<
      PageResponse<EventResponse>,
      OrganizerEventsQueryParams | void
    >({
      query: (params) => ({
        url: "/api/organizer/events",
        method: "GET",
        params: buildPaginationParams(
          params
            ? {
                page: params.page,
                size: params.size,
                status: params.status,
              }
            : undefined,
        ),
      }),
      providesTags: ["OrganizerEvents"],
    }),

    getOrganizerEventRegistrations: builder.query<
      PageResponse<OrganizerEventRegistrations>,
      OrganizerEventSubListParams
    >({
      query: ({ eventId, page, size, status }) => ({
        url: `/api/organizer/events/${eventId}/registrations`,
        method: "GET",
        params: buildPaginationParams({ page, size, status }),
      }),
      providesTags: (_result, _error, { eventId }) => [
        { type: "OrganizerEvents", id: `reg-${eventId}` },
      ],
    }),

    getOrganizerEventWaitlist: builder.query<
      PageResponse<OrganizerEventWaitlists>,
      OrganizerEventSubListParams
    >({
      query: ({ eventId, page, size, status }) => ({
        url: `/api/organizer/events/${eventId}/waitlist`,
        method: "GET",
        params: buildPaginationParams({ page, size, status }),
      }),
      providesTags: (_result, _error, { eventId }) => [
        { type: "OrganizerEvents", id: `waitlist-${eventId}` },
      ],
    }),

    getOrganizerEventPayments: builder.query<
      PageResponse<OrganizerEventPayments>,
      OrganizerEventSubListParams
    >({
      query: ({ eventId, page, size, status }) => ({
        url: `/api/organizer/events/${eventId}/payments`,
        method: "GET",
        params: buildPaginationParams({ page, size, status }),
      }),
      providesTags: (_result, _error, { eventId }) => [
        { type: "OrganizerEvents", id: `payments-${eventId}` },
      ],
    }),
  }),
});

export const {
  useCreateEventMutation,
  useUpdateEventMutation,
  useGetPublicEventsQuery,
  useGetEventByIdQuery,
  useGetOrganizerEventsQuery,
  useGetOrganizerEventRegistrationsQuery,
  useGetOrganizerEventWaitlistQuery,
  useGetOrganizerEventPaymentsQuery,
} = eventApi;
