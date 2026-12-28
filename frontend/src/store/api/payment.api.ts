import { getOrCreateAttemptKey } from "@/lib/idempotency";
import { buildPaginationParams } from "@/lib/pagination";
import { PageResponse } from "../types/api.types";
import {
  MyPaymentsQueryParams,
  PaymentResponse,
  VerifyRazorpayPaymentRequest,
} from "../types/registration.types";
import { baseApi } from "./base.api";

export const paymentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    initiatePayment: builder.mutation<PaymentResponse, number | string>({
      query: (registrationId) => {
        const idempotencyKey = getOrCreateAttemptKey(registrationId);
        return {
          url: `/api/payments/initiate/${registrationId}`,
          method: "POST",
          headers: {
            "Idempotency-Key": idempotencyKey,
          },
        };
      },
      invalidatesTags: ["MyPayments"],
    }),

    verifyRazorpayPayment: builder.mutation<
      PaymentResponse,
      VerifyRazorpayPaymentRequest
    >({
      query: (body) => ({
        url: "/api/payments/razorpay/verify",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        "PublicEvents",
        "OrganizerEvents",
        "MyRegistrations",
        "MyPayments",
      ],
    }),

    getMyPayments: builder.query<
      PageResponse<PaymentResponse>,
      MyPaymentsQueryParams | void
    >({
      query: (params) => ({
        url: "/api/payments/me",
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
      providesTags: ["MyPayments"],
    }),

    adminRefundPayment: builder.mutation<PaymentResponse, number | string>({
      query: (paymentId) => ({
        url: `/api/payments/${paymentId}/refund`,
        method: "POST",
      }),
      invalidatesTags: [
        "MyPayments",
        "MyRegistrations",
        "PublicEvents",
        "OrganizerEvents",
      ],
    }),
  }),
});

export const {
  useInitiatePaymentMutation,
  useVerifyRazorpayPaymentMutation,
  useGetMyPaymentsQuery,
  useAdminRefundPaymentMutation,
} = paymentApi;
