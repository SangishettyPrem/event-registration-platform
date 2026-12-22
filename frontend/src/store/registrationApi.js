"use client";

import axiosClient from "./axiosClient";

export async function registerForEvent(eventId) {
  const response = await axiosClient.post(`/events/${eventId}/register`);
  return response.data;
}

export async function cancelRegistration(eventId) {
  const response = await axiosClient.delete(`/events/${eventId}/register`);
  return response.data;
}

export async function getMyRegistrations(page = 0, size = 10) {
  const response = await axiosClient.get("/registrations/me", {
    params: { page, size },
  });
  return response.data;
}

export async function joinWaitlist(eventId) {
  const response = await axiosClient.post(`/events/${eventId}/waitlist`);
  return response.data;
}
