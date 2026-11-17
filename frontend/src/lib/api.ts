import type {
  Bean,
  BeanCreate,
  BeanUpdate,
  Brew,
  BrewCreate,
  BrewUpdate,
  BrewParameter,
  RatingTrendPoint,
  CorrelationResult,
  SuggestionResult,
  ChatRequest,
  ChatResponse,
  DigestResponse,
  Bag,
  BagCreate,
  BagWithStats,
} from "@/types";
import {
  AUTH_EXPIRED_EVENT,
  AUTH_REQUIRED_EVENT,
  clearToken,
  getToken,
} from "@/lib/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const { headers, ...rest } = options;
  const response = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers as Record<string, string> | undefined),
    },
  });

  if (response.status === 401 && path !== "/auth/login") {
    if (token) {
      clearToken();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
      throw new ApiError(
        "Your session expired. Switch to Log to sign in again.",
        401,
      );
    }
    window.dispatchEvent(new Event(AUTH_REQUIRED_EVENT));
    throw new ApiError("View only: switch to Log to make changes.", 401);
  }
  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const detail =
      typeof errorBody?.detail === "string" ? errorBody.detail : null;
    throw new ApiError(
      detail || `Request failed: ${response.status}`,
      response.status,
    );
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json();
}

export const authApi = {
  login: (password: string) =>
    apiFetch<{ access_token: string; token_type: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ password }),
    }),
  me: () => apiFetch<{ role: string }>("/auth/me"),
};

export const beansApi = {
  list: () => apiFetch<Bean[]>("/beans"),
  get: (id: number) => apiFetch<Bean>(`/beans/${id}`),
  create: (data: BeanCreate) =>
    apiFetch<Bean>("/beans", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: BeanUpdate) =>
    apiFetch<Bean>(`/beans/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  delete: (id: number) => apiFetch<void>(`/beans/${id}`, { method: "DELETE" }),
};

export const brewsApi = {
  list: () => apiFetch<Brew[]>("/brews"),
  get: (id: number) => apiFetch<Brew>(`/brews/${id}`),
  create: (data: BrewCreate) =>
    apiFetch<Brew>("/brews", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: BrewUpdate) =>
    apiFetch<Brew>(`/brews/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  delete: (id: number) => apiFetch<void>(`/brews/${id}`, { method: "DELETE" }),
};

export const brewParametersApi = {
  list: (brewId: number) =>
    apiFetch<BrewParameter[]>(`/brews/${brewId}/parameters`),
  create: (brewId: number, key: string, value: string) =>
    apiFetch<BrewParameter>(`/brews/${brewId}/parameters`, {
      method: "POST",
      body: JSON.stringify({ key, value }),
    }),
  delete: (brewId: number, parameterId: number) =>
    apiFetch<void>(`/brews/${brewId}/parameters/${parameterId}`, {
      method: "DELETE",
    }),
};

export const analyticsApi = {
  ratingTrend: () => apiFetch<RatingTrendPoint[]>("/analytics/rating-trend"),
  correlation: (beanId: number) =>
    apiFetch<CorrelationResult>(`/analytics/correlation/${beanId}`),
  suggest: (beanId: number) =>
    apiFetch<SuggestionResult>(`/analytics/suggest/${beanId}`),
};

export const chatApi = {
  send: (data: ChatRequest) =>
    apiFetch<ChatResponse>("/chat", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  digest: () => apiFetch<DigestResponse>("/chat/digest"),
};
export const bagsApi = {
  listForBean: (beanId: number) =>
    apiFetch<BagWithStats[]>(`/beans/${beanId}/bags`),
  create: (data: BagCreate) =>
    apiFetch<Bag>("/bags", { method: "POST", body: JSON.stringify(data) }),
  update: (bagId: number, data: { roast_date?: string | null }) =>
    apiFetch<Bag>(`/bags/${bagId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  delete: (bagId: number) =>
    apiFetch<void>(`/bags/${bagId}`, { method: "DELETE" }),
};
