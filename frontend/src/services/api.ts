import type {
  AdminStats,
  BookingItem,
  EventItem,
  EventPayload,
  EventSearchFilters,
  PaginatedEvents,
  ProcessPaymentPayload,
  TokenResponse,
  User,
} from "../types";

const RAW_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "") || "http://localhost:8000/api";
const API_BASE_URL = RAW_API_BASE_URL.endsWith("/api")
  ? RAW_API_BASE_URL
  : `${RAW_API_BASE_URL}/api`;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const TOKEN_STORAGE_KEY = "eventhub_access_token";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null, remember = true): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  if (token) {
    if (remember) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    let message = "Request failed";
    if (body?.detail) {
      if (typeof body.detail === "string") {
        message = body.detail;
      } else if (Array.isArray(body.detail) && body.detail.length > 0) {
        message = body.detail.map((err: { msg?: string }) => err.msg || "Invalid input").join(", ");
      }
    }
    throw new ApiError(message, response.status);
  }

  return body as T;
}

export const api = {
  register(payload: { full_name: string; email: string; password: string }): Promise<User> {
    return request<User>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }): Promise<TokenResponse> {
    return request<TokenResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getMe(): Promise<User> {
    return request<User>("/auth/me");
  },

  getAdminStats(): Promise<AdminStats> {
    return request<AdminStats>("/admin/stats");
  },

  listEvents(params?: {
    featured?: boolean;
    trending?: boolean;
    include_past?: boolean;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedEvents> {
    const query = new URLSearchParams();
    if (params?.featured !== undefined) query.set("featured", String(params.featured));
    if (params?.trending !== undefined) query.set("trending", String(params.trending));
    if (params?.include_past) query.set("include_past", "true");
    if (params?.page) query.set("page", String(params.page));
    if (params?.page_size) query.set("page_size", String(params.page_size));
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return request<PaginatedEvents>(`/events${suffix}`);
  },

  searchEvents(filters: EventSearchFilters): Promise<PaginatedEvents> {
    const query = new URLSearchParams();
    if (filters.name?.trim()) query.set("name", filters.name.trim());
    if (filters.venue?.trim()) query.set("venue", filters.venue.trim());
    if (filters.city?.trim()) query.set("city", filters.city.trim());
    if (filters.category?.trim()) query.set("category", filters.category.trim());
    if (filters.date_from) query.set("date_from", new Date(filters.date_from).toISOString());
    if (filters.date_to) query.set("date_to", new Date(filters.date_to).toISOString());
    if (filters.min_price !== undefined && filters.min_price !== "")
      query.set("min_price", filters.min_price);
    if (filters.max_price !== undefined && filters.max_price !== "")
      query.set("max_price", filters.max_price);
    if (filters.featured !== undefined) query.set("featured", String(filters.featured));
    if (filters.trending !== undefined) query.set("trending", String(filters.trending));
    if (filters.sort_by) query.set("sort_by", filters.sort_by);
    if (filters.include_past) query.set("include_past", "true");
    if (filters.page) query.set("page", String(filters.page));
    if (filters.page_size) query.set("page_size", String(filters.page_size));
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return request<PaginatedEvents>(`/events/search${suffix}`);
  },

  getEvent(eventId: number): Promise<EventItem> {
    return request<EventItem>(`/events/${eventId}`);
  },

  createEvent(payload: EventPayload): Promise<EventItem> {
    return request<EventItem>("/events", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateEvent(eventId: number, payload: Partial<EventPayload>): Promise<EventItem> {
    return request<EventItem>(`/events/${eventId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deleteEvent(eventId: number): Promise<void> {
    return request<void>(`/events/${eventId}`, {
      method: "DELETE",
    });
  },

  addSeats(eventId: number, seats: number): Promise<EventItem> {
    return request<EventItem>(`/events/${eventId}/add-seats`, {
      method: "POST",
      body: JSON.stringify({ seats }),
    });
  },

  bookEvent(eventId: number, tickets: number): Promise<BookingItem> {
    return request<BookingItem>(`/events/${eventId}/book`, {
      method: "POST",
      body: JSON.stringify({ tickets }),
    });
  },

  reserveEvent(eventId: number, tickets: number): Promise<BookingItem> {
    return request<BookingItem>(`/events/${eventId}/reserve`, {
      method: "POST",
      body: JSON.stringify({ tickets }),
    });
  },

  getMyBookings(): Promise<BookingItem[]> {
    return request<BookingItem[]>("/bookings/me");
  },

  getBooking(bookingId: number): Promise<BookingItem> {
    return request<BookingItem>(`/bookings/${bookingId}`);
  },

  cancelBooking(bookingId: number): Promise<BookingItem> {
    return request<BookingItem>(`/bookings/${bookingId}/cancel`, {
      method: "POST",
    });
  },

  processPayment(paymentId: number, payload: ProcessPaymentPayload): Promise<BookingItem> {
    return request<BookingItem>(`/payments/${paymentId}/process`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
