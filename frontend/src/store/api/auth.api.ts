import {
  logout,
  setCredentials,
  setInitialized,
  setUser,
} from "@/store/slices/auth.slice";
import {
  AuthResponse,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResendVerificationRequest,
  ResetPasswordRequest,
  User,
  VerifyEmailRequest,
} from "../types/auth.types";
import { baseApi } from "./base.api";
import { BackendError, BackendSuccess } from "../types/api.types";
import { clearSessionCookie, setSessionCookie } from "@/utils/sessionCookie";

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMe: builder.query<User, void>({
      query: () => "/api/auth/me",
      providesTags: ["Me"],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setUser(data));
        } catch {}
      },
    }),

    register: builder.mutation<BackendSuccess, RegisterRequest>({
      query: (body) => ({
        url: "/api/auth/register",
        method: "POST",
        body,
      }),
    }),

    verifyEmail: builder.mutation<BackendSuccess, VerifyEmailRequest>({
      query: (body) => ({
        url: "/api/auth/verify-email",
        method: "POST",
        body,
      }),
    }),

    resendVerification: builder.mutation<
      BackendSuccess,
      ResendVerificationRequest
    >({
      query: (body) => ({
        url: "/api/auth/resend-verification",
        method: "POST",
        body,
      }),
    }),

    forgotPassword: builder.mutation<BackendSuccess, ForgotPasswordRequest>({
      query: (body) => ({
        url: "/api/auth/forgot-password",
        method: "POST",
        body,
      }),
    }),

    resetPassword: builder.mutation<BackendSuccess, ResetPasswordRequest>({
      query: (body) => ({
        url: "/api/auth/reset-password",
        method: "POST",
        body,
      }),
    }),

    changePassword: builder.mutation<BackendSuccess, ChangePasswordRequest>({
      query: (body) => ({
        url: "/api/auth/change-password",
        method: "POST",
        body,
      }),
    }),

    login: builder.mutation<AuthResponse, LoginRequest>({
      query: (credentials) => ({
        url: "/api/auth/login",
        method: "POST",
        body: credentials,
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          setSessionCookie();
          dispatch(
            setCredentials({
              accessToken: data.accessToken,
              user: data.user,
            }),
          );
          if (!data.user) {
            dispatch(
              authApi.endpoints.getMe.initiate(undefined, {
                forceRefetch: true,
              }),
            );
          }
        } catch {}
      },
      invalidatesTags: ["PublicEvents"],
    }),

    refreshSession: builder.mutation<AuthResponse, void>({
      query: () => ({
        url: "/api/auth/refresh",
        method: "POST",
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          setSessionCookie();
          dispatch(
            setCredentials({
              accessToken: data.accessToken,
              user: data.user,
            }),
          );
          if (!data.user) {
            dispatch(
              authApi.endpoints.getMe.initiate(undefined, {
                forceRefetch: true,
              }),
            );
          }
        } catch {
          clearSessionCookie();
          dispatch(setInitialized(true));
        }
      },
      invalidatesTags: ["PublicEvents"],
    }),

    logout: builder.mutation<void, void>({
      query: () => ({
        url: "/api/auth/logout",
        method: "POST",
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          clearSessionCookie();
          dispatch(logout());
          dispatch(baseApi.util.resetApiState());
        }
      },
    }),
  }),
});

export const {
  useGetMeQuery,
  useRegisterMutation,
  useVerifyEmailMutation,
  useResendVerificationMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useChangePasswordMutation,
  useLoginMutation,
  useRefreshSessionMutation,
  useLogoutMutation,
} = authApi;
