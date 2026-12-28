import { buildPaginationParams } from "@/lib/pagination";
import { PageResponse } from "../types/api.types";
import {
  MyRegistrationsQueryParams,
  RegistrationResponse,
  WaitlistResponse,
} from "../types/registration.types";
import { baseApi } from "./base.api";

export const registrationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    registerForEvent: builder.mutation<RegistrationResponse, number | string>({
      query: (eventId) => ({
        url: `/api/registrations/${eventId}/register`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, eventId) => [
        { type: "PublicEvents", id: String(eventId) },
        "PublicEvents",
        "OrganizerEvents",
        "MyRegistrations",
      ],
    }),

    cancelRegistration: builder.mutation<void, number | string>({
      query: (eventId) => ({
        url: `/api/registrations/${eventId}/cancel`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, eventId) => [
        { type: "PublicEvents", id: String(eventId) },
        "PublicEvents",
        "OrganizerEvents",
        "MyRegistrations",
      ],
    }),

    getMyRegistrations: builder.query<
      PageResponse<RegistrationResponse>,
      MyRegistrationsQueryParams | void
    >({
      query: (params) => ({
        url: "/api/registrations/me",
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
      providesTags: ["MyRegistrations"],
    }),

    joinWaitlist: builder.mutation<WaitlistResponse, number | string>({
      query: (eventId) => ({
        url: `/api/registrations/${eventId}/waitlist`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, eventId) => [
        { type: "PublicEvents", id: String(eventId) },
        "PublicEvents",
      ],
    }),

    leaveWaitlist: builder.mutation<void, number | string>({
      query: (eventId) => ({
        url: `/api/registrations/${eventId}/waitlist`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, eventId) => [
        { type: "PublicEvents", id: String(eventId) },
        "PublicEvents",
      ],
    }),
  }),
});

export const {
  useRegisterForEventMutation,
  useCancelRegistrationMutation,
  useGetMyRegistrationsQuery,
  useJoinWaitlistMutation,
  useLeaveWaitlistMutation,
} = registrationApi;
