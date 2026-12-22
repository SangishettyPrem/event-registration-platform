"use client";

import axios from "axios";

export const ACCESS_TOKEN_KEY = "accessToken";
export const AUTH_USER_KEY = "authUser";

const AUTH_EXEMPT_401_PATHS = ["/auth/login", "/auth/register", "/webhooks/payments"];

const axiosClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined" && !config._skipAuthHeader) {
      const token = window.localStorage.getItem(ACCESS_TOKEN_KEY);
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || "";
    const skipRedirect =
      Boolean(error?.config?._skipAuthRedirect) ||
      AUTH_EXEMPT_401_PATHS.some((path) => requestUrl.includes(path));

    if (status === 401 && !skipRedirect && typeof window !== "undefined") {
      window.localStorage.removeItem(ACCESS_TOKEN_KEY);
      window.localStorage.removeItem(AUTH_USER_KEY);
      window.dispatchEvent(new Event("auth:unauthorized"));
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
