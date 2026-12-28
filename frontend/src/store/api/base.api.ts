import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithReAuth } from "./baseQuery";

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReAuth,
  tagTypes: [
    "Me",
    "MyOrganizerApplication",
    "OrganizerEvents",
    "PublicEvents",
    "AdminOrganizerApplications",
    "MyRegistrations",
    "MyPayments",
  ],
  endpoints: () => ({}),
});
