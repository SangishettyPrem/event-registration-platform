"use client";

import axiosClient from "./axiosClient";

export async function getEvents(page = 0, size = 9) {
  const response = await axiosClient.get("/events", {
    params: { page, size },
  });
  return response.data;
}

export async function getEventById(id) {
  const response = await axiosClient.get(`/events/${id}`);
  return response.data;
}

export async function createEvent(data) {
  const response = await axiosClient.post("/events", data);
  return response.data;
}
