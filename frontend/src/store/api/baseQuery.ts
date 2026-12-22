import {
  BaseQueryFn,
  FetchArgs,
  fetchBaseQuery,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query";
import { RootState } from "../store";
import { Mutex } from "async-mutex";
import { AuthResponse } from "@/store/types/auth.types";
import { logout, setCredentials } from "@/store/slices/auth.slice";
import { clearSessionCookie, setSessionCookie } from "@/utils/sessionCookie";

const mutex = new Mutex();

// 1. Configure base URL, HTTP-only cookies, and Authorization header
const rawBaseQuery = fetchBaseQuery({
  baseUrl: process.env.NEXT_PUBLIC_API_URL,
  credentials: "include", // Tells the browser to send/receive HTTP-only cookies
  prepareHeaders: (headers, { getState }) => {
    const accessToken = (getState() as RootState).auth.accessToken;
    if (accessToken) {
      headers.set("Authorization", `Bearer ${accessToken}`);
    }
    headers.set("Content-Type", "application/json");
    return headers;
  },
});

// 2. Wrap it to handle 401 errors automatically
const AUTH_BYPASS_URLS = [
  "/api/auth/login",
  "/api/auth/refresh",
  "/api/auth/register",
  "/api/auth/verify-email",
  "/api/auth/resend-verification",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
];

export const baseQueryWithReAuth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  await mutex.waitForUnlock();

  let result = await rawBaseQuery(args, api, extraOptions);
  const requestUrl = typeof args === "string" ? args : args.url;

  if (
    result.error &&
    result.error.status == 401 &&
    !AUTH_BYPASS_URLS.includes(requestUrl)
  ) {
    if (!mutex.isLocked()) {
      const release = await mutex.acquire();
      try {
        const refreshResult = await rawBaseQuery(
          {
            url: "/api/auth/refresh",
            method: "POST",
          },
          api,
          extraOptions,
        );

        if (refreshResult.data) {
          const data = refreshResult.data as AuthResponse;
          setSessionCookie();
          api.dispatch(
            setCredentials({ accessToken: data.accessToken, user: data.user }),
          );

          result = await rawBaseQuery(args, api, extraOptions);
        } else {
          clearSessionCookie();
          api.dispatch(logout());
        }
      } finally {
        release();
      }
    } else {
      await mutex.waitForUnlock();
      result = await rawBaseQuery(args, api, extraOptions);
    }
  }
  return result;
};
