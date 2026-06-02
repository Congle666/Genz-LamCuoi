import axios, { AxiosError } from "axios";
import type { ApiEnvelope } from "@/types/api";

export const TOKEN_KEY = "genz_token";

// Token lưu ở localStorage (remember) hoặc sessionStorage (phiên hiện tại).
export function setToken(token: string, remember = true): void {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
}
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
}
export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}

export const api = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Inject JWT vào mọi request nếu có.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Map error response của backend (envelope shape) sang Error message thân thiện.
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiEnvelope<unknown>>) => {
    const data = error.response?.data;
    const message = data?.error || data?.message || error.message || "Đã có lỗi xảy ra";

    // Auto-logout nếu 401 — token expired/invalid.
    if (error.response?.status === 401 && getToken()) {
      clearToken();
      // Avoid loop: chỉ reload khi không ở trang auth.
      const path = window.location.pathname;
      if (!path.startsWith("/login") && !path.startsWith("/register")) {
        window.location.href = "/login?expired=1";
      }
    }

    return Promise.reject(new Error(message));
  }
);

// Helper unwrap envelope -> trả về data trực tiếp.
export async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const res = await api.get<ApiEnvelope<T>>(url, { params });
  return res.data.data;
}

export async function getWithMeta<T>(
  url: string,
  params?: Record<string, unknown>
): Promise<{ data: T; meta: NonNullable<ApiEnvelope<T>["meta"]> }> {
  const res = await api.get<ApiEnvelope<T>>(url, { params });
  return {
    data: res.data.data,
    meta: res.data.meta ?? { page: 1, limit: 10, total: 0, total_pages: 0 },
  };
}

export async function post<T>(url: string, body?: unknown): Promise<T> {
  const res = await api.post<ApiEnvelope<T>>(url, body);
  return res.data.data;
}

export async function put<T>(url: string, body?: unknown): Promise<T> {
  const res = await api.put<ApiEnvelope<T>>(url, body);
  return res.data.data;
}

export async function del<T>(url: string): Promise<T> {
  const res = await api.delete<ApiEnvelope<T>>(url);
  return res.data.data;
}
