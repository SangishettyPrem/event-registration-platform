import {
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
      ],
    }),

    joinWaitlist: builder.mutation<WaitlistResponse, number | string>({
      query: (eventId) => ({
        url: `/api/registrations/${eventId}/waitlist`,
        method: "POST",
      }),
    }),
  }),
});

export const { useRegisterForEventMutation, useJoinWaitlistMutation } =
  registrationApi;
