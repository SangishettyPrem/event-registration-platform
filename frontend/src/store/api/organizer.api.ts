import { buildPaginationParams } from "@/lib/pagination";
import { PageResponse } from "../types/api.types";
import {
  AdminApplicationsQueryParams,
  OrganizerApplication,
  OrganizerApplicationRequest,
  RejectOrganizerApplicationRequest,
} from "../types/organizer.types";
import { baseApi } from "./base.api";

export const organizerApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    submitOrganizerApplication: builder.mutation<
      OrganizerApplication,
      OrganizerApplicationRequest
    >({
      query: (body) => ({
        url: "/api/organizer-applications",
        method: "POST",
        body,
      }),
      invalidatesTags: ["MyOrganizerApplication", "AdminOrganizerApplications"],
    }),

    getMyApplication: builder.query<OrganizerApplication | null, void>({
      query: () => ({
        url: "/api/organizer-applications/me",
        method: "GET",
      }),
      providesTags: ["MyOrganizerApplication"],
    }),

    // Admin: list all applications (optional status filter + pagination)
    getAdminApplications: builder.query<
      PageResponse<OrganizerApplication>,
      AdminApplicationsQueryParams | void
    >({
      query: (params) => ({
        url: "/api/admin/organizer-applications",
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
      providesTags: ["AdminOrganizerApplications"],
    }),

    // Admin: approve an application
    approveApplication: builder.mutation<
      OrganizerApplication,
      number | string
    >({
      query: (id) => ({
        url: `/api/admin/organizer-applications/${id}/approve`,
        method: "PATCH",
      }),
      invalidatesTags: ["AdminOrganizerApplications", "MyOrganizerApplication"],
    }),

    // Admin: reject an application
    rejectApplication: builder.mutation<
      OrganizerApplication,
      RejectOrganizerApplicationRequest
    >({
      query: ({ id, rejectionReason }) => ({
        url: `/api/admin/organizer-applications/${id}/reject`,
        method: "PATCH",
        body: { rejectionReason },
      }),
      invalidatesTags: ["AdminOrganizerApplications", "MyOrganizerApplication"],
    }),
  }),
});

export const {
  useSubmitOrganizerApplicationMutation,
  useGetMyApplicationQuery,
  useGetAdminApplicationsQuery,
  useApproveApplicationMutation,
  useRejectApplicationMutation,
} = organizerApi;
