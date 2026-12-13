import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import { AuthProvider } from "../contexts/AuthContext";
import { MainLayout } from "../layouts/MainLayout";
import { AdminDashboardPage } from "../pages/AdminDashboardPage";
import { MyBookingsPage } from "../pages/MyBookingsPage";
import { api, setStoredToken } from "../services/api";
import type { BookingItem, EventItem } from "../types";

const FUTURE_ISO = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();

const CONFIRMED_BOOKING: BookingItem = {
  id: 10,
  user_id: 2,
  event_id: 1,
  tickets: 2,
  unit_price: "50.00",
  total_price: "100.00",
  booked_at: new Date().toISOString(),
  status: "CONFIRMED",
  event: {
    id: 1,
    event_code: "ROCK-01",
    name: "Indie Rock Live",
    venue: "Metro Arena",
    category: "concert",
    event_datetime: FUTURE_ISO,
  },
};

const ADMIN_EVENT: EventItem = {
  id: 1,
  event_code: "ROCK-01",
  name: "Indie Rock Live",
  venue: "Metro Arena",
  category: "concert",
  event_datetime: FUTURE_ISO,
  ticket_price: "50.00",
  total_capacity: 100,
  available_seats: 80,
  created_at: FUTURE_ISO,
  updated_at: FUTURE_ISO,
};

describe("My Bookings and Admin Controls", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("displays booking history and cancels eligible bookings", async () => {
    vi.spyOn(api, "getMyBookings").mockResolvedValue([CONFIRMED_BOOKING]);
    const cancelSpy = vi.spyOn(api, "cancelBooking").mockResolvedValue({
      ...CONFIRMED_BOOKING,
      status: "CANCELLED",
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText("Indie Rock Live")).toBeInTheDocument();
    expect(screen.getByText("CONFIRMED")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /cancel/i }));

    await waitFor(() => {
      expect(cancelSpy).toHaveBeenCalledWith(10);
      expect(screen.getByText("CANCELLED")).toBeInTheDocument();
    });
  });

  it("renders admin dashboard controls and allows adding seats", async () => {
    vi.spyOn(api, "listEvents").mockResolvedValue({
      items: [ADMIN_EVENT],
      total: 1,
      page: 1,
      page_size: 100,
      total_pages: 1,
    });
    const addSeatsSpy = vi.spyOn(api, "addSeats").mockResolvedValue({
      ...ADMIN_EVENT,
      total_capacity: 125,
      available_seats: 105,
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText("Indie Rock Live")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /add event/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /add seats/i }));
    const seatsInput = screen.getByLabelText(/additional seats/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, "25");

    const submitButtons = screen.getAllByRole("button", { name: /add seats/i });
    await user.click(submitButtons[submitButtons.length - 1]);

    await waitFor(() => {
      expect(addSeatsSpy).toHaveBeenCalledWith(1, 25);
    });
  });

  it("hides admin navigation link for normal users and shows it for admins", async () => {
    setStoredToken("fake-token");
    vi.spyOn(api, "getMe").mockResolvedValue({
      id: 2,
      full_name: "Regular User",
      email: "user@example.com",
      role: "USER",
      created_at: FUTURE_ISO,
    });

    const { unmount } = render(
      <AuthProvider>
        <MemoryRouter initialEntries={["/"]}>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<div>Home</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await screen.findByText("Regular User");
    expect(screen.queryByText(/admin dashboard/i)).not.toBeInTheDocument();
    unmount();

    vi.spyOn(api, "getMe").mockResolvedValue({
      id: 1,
      full_name: "Admin User",
      email: "admin@example.com",
      role: "ADMIN",
      created_at: FUTURE_ISO,
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={["/"]}>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<div>Home</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await screen.findByText("Admin User");
    expect(screen.getByText(/admin dashboard/i)).toBeInTheDocument();
  });
});
