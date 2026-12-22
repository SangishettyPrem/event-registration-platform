import { PaymentResponse } from "../types/registration.types";
import { baseApi } from "./base.api";

export const paymentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    initiatePayment: builder.mutation<PaymentResponse, number | string>({
      query: (registrationId) => ({
        url: `/api/payments/initiate/${registrationId}`,
        method: "POST",
      }),
    }),
  }),
});

export const { useInitiatePaymentMutation } = paymentApi;
