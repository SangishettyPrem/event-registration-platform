import { buildPaginationParams } from "@/lib/pagination";
import { PageResponse } from "../types/api.types";
import {
  CreateEventRequest,
  EventResponse,
  OrganizerEventsQueryParams,
  PublicEventsQueryParams,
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
  }),
});

export const {
  useCreateEventMutation,
  useGetPublicEventsQuery,
  useGetEventByIdQuery,
  useGetOrganizerEventsQuery,
} = eventApi;
