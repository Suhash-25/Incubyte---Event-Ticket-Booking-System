export type UserRole = "USER" | "ADMIN";

export interface User {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface EventItem {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  city: string;
  category: string;
  description: string;
  image_url: string | null;
  organizer: string | null;
  is_featured: boolean;
  is_trending: boolean;
  event_datetime: string;
  ticket_price: string;
  total_capacity: number;
  available_seats: number;
  created_at: string;
  updated_at: string;
}

export interface PaginatedEvents {
  items: EventItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AdminStats {
  total_events: number;
  upcoming_events: number;
  total_bookings: number;
  available_seats: number;
}

export type EventSortOption =
  | "date_asc"
  | "date_desc"
  | "price_asc"
  | "price_desc"
  | "availability_desc";

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  city?: string;
  category?: string;
  date_from?: string;
  date_to?: string;
  min_price?: string;
  max_price?: string;
  featured?: boolean;
  trending?: boolean;
  sort_by?: EventSortOption;
  include_past?: boolean;
  page?: number;
  page_size?: number;
}

export interface EventPayload {
  event_code: string;
  name: string;
  venue: string;
  city: string;
  category: string;
  description: string;
  image_url?: string | null;
  organizer?: string | null;
  is_featured?: boolean;
  is_trending?: boolean;
  event_datetime: string;
  ticket_price: string;
  total_capacity: number;
}

export type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "EXPIRED";
export type PaymentMethod = "UPI" | "DEBIT_CARD" | "CREDIT_CARD" | "NET_BANKING" | "WALLET";
export type PaymentStatus = "PENDING" | "SUCCESSFUL" | "FAILED" | "CANCELLED";

export interface BookingEventSummary {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  city: string;
  category: string;
  image_url: string | null;
  event_datetime: string;
}

export interface PaymentSummary {
  id: number;
  payment_reference: string;
  amount: string;
  currency: string;
  payment_method: PaymentMethod | null;
  status: PaymentStatus;
  is_demo: boolean;
  failure_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookingItem {
  id: number;
  booking_reference: string;
  user_id: number;
  event_id: number;
  tickets: number;
  unit_price: string;
  total_price: string;
  booked_at: string;
  expires_at: string | null;
  status: BookingStatus;
  event: BookingEventSummary;
  payment: PaymentSummary | null;
}

export interface ProcessPaymentPayload {
  payment_method: PaymentMethod;
  demo_outcome: "SUCCESSFUL" | "FAILED" | "CANCELLED";
  upi_id?: string;
  failure_reason?: string;
}
