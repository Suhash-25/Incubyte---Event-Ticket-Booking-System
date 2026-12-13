import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import { CheckoutPage } from "../pages/CheckoutPage";
import { DiscoverPage } from "../pages/DiscoverPage";
import { api } from "../services/api";
import type { BookingItem, EventItem } from "../types";

const FUTURE_ISO = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const PAST_ISO = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const INDIAN_SAMPLE_EVENTS: EventItem[] = [
  {
    id: 1,
    event_code: "BLR-TECH-2026",
    name: "Bengaluru Tech Summit",
    venue: "BIEC Exhibition Centre",
    city: "Bengaluru",
    category: "Technology Conferences",
    description: "Premier AI and cloud conference.",
    image_url: null,
    organizer: "Karnataka Digital Forum",
    is_featured: true,
    is_trending: true,
    event_datetime: FUTURE_ISO,
    ticket_price: "2499.00",
    total_capacity: 300,
    available_seats: 120,
    created_at: FUTURE_ISO,
    updated_at: FUTURE_ISO,
  },
  {
    id: 2,
    event_code: "GOA-MUS-2026",
    name: "Goa Music Festival",
    venue: "Vagator Hilltop Arena",
    city: "Goa",
    category: "Music Festivals",
    description: "Coastal indie festival.",
    image_url: null,
    organizer: "Sunwave India",
    is_featured: false,
    is_trending: false,
    event_datetime: FUTURE_ISO,
    ticket_price: "1499.00",
    total_capacity: 200,
    available_seats: 0,
    created_at: FUTURE_ISO,
    updated_at: FUTURE_ISO,
  },
  {
    id: 3,
    event_code: "MUM-PAST-2026",
    name: "Started Comedy Show",
    venue: "NCPA Theatre",
    city: "Mumbai",
    category: "Stand-up Comedy",
    description: "Past event.",
    image_url: null,
    organizer: "Bombay Laughs",
    is_featured: false,
    is_trending: false,
    event_datetime: PAST_ISO,
    ticket_price: "799.00",
    total_capacity: 100,
    available_seats: 20,
    created_at: PAST_ISO,
    updated_at: PAST_ISO,
  },
];

const PENDING_BOOKING: BookingItem = {
  id: 55,
  booking_reference: "EVH-20261213-ABC123",
  user_id: 2,
  event_id: 1,
  tickets: 2,
  unit_price: "799.00",
  total_price: "1598.00",
  booked_at: new Date().toISOString(),
  expires_at: new Date(Date.now() + 9 * 60 * 1000).toISOString(),
  status: "PENDING",
  event: {
    id: 1,
    event_code: "MUM-COM-2026",
    name: "Comedy Nights Live",
    venue: "NCPA Tata Theatre",
    city: "Mumbai",
    category: "Stand-up Comedy",
    image_url: null,
    event_datetime: FUTURE_ISO,
  },
  payment: {
    id: 77,
    payment_reference: "DEMO-PAY-1234ABCD",
    amount: "1598.00",
    currency: "INR",
    payment_method: null,
    status: "PENDING",
    is_demo: true,
    failure_reason: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
};

describe("Indian Event Discovery and Demo Payment Checkout", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Indian events with INR pricing and sold-out / started states", async () => {
    vi.spyOn(api, "searchEvents").mockResolvedValue({
      items: INDIAN_SAMPLE_EVENTS,
      total: 3,
      page: 1,
      page_size: 9,
      total_pages: 1,
    });

    render(
      <MemoryRouter initialEntries={["/events"]}>
        <DiscoverPage />
      </MemoryRouter>
    );

    expect((await screen.findAllByText("Bengaluru Tech Summit")).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/₹2,499/).length).toBeGreaterThan(0);
    expect(screen.getByText("Sold Out")).toBeInTheDocument();
    expect(screen.getByText("Event Started")).toBeInTheDocument();
  });

  it("searches events by city, category, and sorting", async () => {
    const searchSpy = vi.spyOn(api, "searchEvents").mockResolvedValue({
      items: [INDIAN_SAMPLE_EVENTS[0]],
      total: 1,
      page: 1,
      page_size: 9,
      total_pages: 1,
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/events"]}>
        <DiscoverPage />
      </MemoryRouter>
    );

    await screen.findAllByText("Bengaluru Tech Summit");

    await user.selectOptions(screen.getByLabelText(/^city$/i), "Bengaluru");
    await user.selectOptions(screen.getByLabelText(/^category$/i), "Technology Conferences");
    await user.selectOptions(screen.getByLabelText(/sort by/i), "price_asc");
    await user.click(screen.getByRole("button", { name: /^search$/i }));

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          city: "Bengaluru",
          category: "Technology Conferences",
          sort_by: "price_asc",
        })
      );
    });
  });

  it("shows DEMO PAYMENT MODE with INR breakdown and confirms booking only after server verification", async () => {
    vi.spyOn(api, "getBooking").mockResolvedValue(PENDING_BOOKING);
    const paySpy = vi.spyOn(api, "processPayment").mockResolvedValue({
      ...PENDING_BOOKING,
      status: "CONFIRMED",
      expires_at: null,
      payment: {
        ...PENDING_BOOKING.payment!,
        payment_method: "UPI",
        status: "SUCCESSFUL",
      },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/checkout/55"]}>
        <Routes>
          <Route path="/checkout/:bookingId" element={<CheckoutPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText(/demo payment mode/i)).toBeInTheDocument();
    expect(screen.getByText("₹799")).toBeInTheDocument();
    expect(screen.getAllByText("₹1,598").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: /complete demo payment/i }));

    await waitFor(() => {
      expect(paySpy).toHaveBeenCalledWith(
        77,
        expect.objectContaining({
          payment_method: "UPI",
          demo_outcome: "SUCCESSFUL",
          upi_id: "demo.user@okaxis",
        })
      );
      expect(screen.getByText(/booking confirmed!/i)).toBeInTheDocument();
      expect(screen.getByText("EVH-20261213-ABC123")).toBeInTheDocument();
    });
  });

  it("renders Payment Failed state when demo payment fails", async () => {
    vi.spyOn(api, "getBooking").mockResolvedValue(PENDING_BOOKING);
    vi.spyOn(api, "processPayment").mockResolvedValue({
      ...PENDING_BOOKING,
      status: "CANCELLED",
      expires_at: null,
      payment: {
        ...PENDING_BOOKING.payment!,
        payment_method: "UPI",
        status: "FAILED",
        failure_reason: "Simulated bank decline",
      },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/checkout/55"]}>
        <Routes>
          <Route path="/checkout/:bookingId" element={<CheckoutPage />} />
        </Routes>
      </MemoryRouter>
    );

    await screen.findByText(/demo payment mode/i);
    await user.click(screen.getByLabelText(/simulate failure/i));
    await user.click(screen.getByRole("button", { name: /complete demo payment/i }));

    expect(await screen.findByText(/payment failed/i)).toBeInTheDocument();
    expect(screen.getByText(/simulated bank decline/i)).toBeInTheDocument();
  });
});
