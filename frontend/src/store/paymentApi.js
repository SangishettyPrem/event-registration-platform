"use client";

import axiosClient from "./axiosClient";

export async function initiatePayment(registrationId) {
  const response = await axiosClient.post(`/payments/initiate/${registrationId}`);
  return response.data;
}

export async function getMyPayments(page = 0, size = 10) {
  const response = await axiosClient.get("/payments/me", {
    params: { page, size },
  });
  return response.data;
}

export async function adminRefundPayment(paymentId) {
  const response = await axiosClient.post(`/payments/${paymentId}/refund`);
  return response.data;
}

export async function sendMockWebhook(rawBodyString, signatureHex) {
  const response = await axiosClient.post("/webhooks/payments", rawBodyString, {
    headers: {
      "X-Webhook-Signature": signatureHex,
      "Content-Type": "application/json",
    },
    transformRequest: [(data) => data],
    _skipAuthHeader: true,
    _skipAuthRedirect: true,
  });
  return response.data;
}
