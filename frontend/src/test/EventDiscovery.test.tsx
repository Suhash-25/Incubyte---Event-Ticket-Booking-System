import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { HomePage } from "../pages/HomePage";
import { api } from "../services/api";
import type { EventItem } from "../types";

const FUTURE_ISO = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const PAST_ISO = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const SAMPLE_EVENTS: EventItem[] = [
  {
    id: 1,
    event_code: "CONF-01",
    name: "Cloud Native Summit",
    venue: "Grand Hall",
    category: "conference",
    event_datetime: FUTURE_ISO,
    ticket_price: "120.00",
    total_capacity: 50,
    available_seats: 12,
    created_at: FUTURE_ISO,
    updated_at: FUTURE_ISO,
  },
  {
    id: 2,
    event_code: "SOLD-01",
    name: "Sold Out Jazz Night",
    venue: "Blue Note",
    category: "concert",
    event_datetime: FUTURE_ISO,
    ticket_price: "85.00",
    total_capacity: 40,
    available_seats: 0,
    created_at: FUTURE_ISO,
    updated_at: FUTURE_ISO,
  },
  {
    id: 3,
    event_code: "PAST-01",
    name: "Started Sports Match",
    venue: "City Stadium",
    category: "sports",
    event_datetime: PAST_ISO,
    ticket_price: "40.00",
    total_capacity: 100,
    available_seats: 20,
    created_at: PAST_ISO,
    updated_at: PAST_ISO,
  },
];

describe("Event Discovery, Search, and Booking", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders event listings and disables booking for sold-out and started events", async () => {
    vi.spyOn(api, "listEvents").mockResolvedValue({
      items: SAMPLE_EVENTS,
      total: 3,
      page: 1,
      page_size: 9,
      total_pages: 1,
    });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(await screen.findByText("Cloud Native Summit")).toBeInTheDocument();
    expect(screen.getByText("Sold Out Jazz Night")).toBeInTheDocument();
    expect(screen.getByText("Started Sports Match")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: /^book$/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /sold out/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /started/i })).toBeDisabled();
  });

  it("searches events with combined filters", async () => {
    vi.spyOn(api, "listEvents").mockResolvedValue({
      items: SAMPLE_EVENTS,
      total: 3,
      page: 1,
      page_size: 9,
      total_pages: 1,
    });
    const searchSpy = vi.spyOn(api, "searchEvents").mockResolvedValue({
      items: [SAMPLE_EVENTS[0]],
      total: 1,
      page: 1,
      page_size: 9,
      total_pages: 1,
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    await screen.findByText("Cloud Native Summit");

    await user.type(screen.getByLabelText(/event name/i), "Cloud");
    await user.selectOptions(screen.getByLabelText(/category/i), "conference");
    await user.click(screen.getByRole("button", { name: /search events/i }));

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Cloud",
          category: "conference",
          page: 1,
        })
      );
    });
  });

  it("completes a booking interaction inside the booking modal", async () => {
    vi.spyOn(api, "listEvents").mockResolvedValue({
      items: [SAMPLE_EVENTS[0]],
      total: 1,
      page: 1,
      page_size: 9,
      total_pages: 1,
    });
    const bookSpy = vi.spyOn(api, "bookEvent").mockResolvedValue({
      id: 99,
      user_id: 1,
      event_id: 1,
      tickets: 2,
      unit_price: "120.00",
      total_price: "240.00",
      booked_at: new Date().toISOString(),
      status: "CONFIRMED",
      event: {
        id: 1,
        event_code: "CONF-01",
        name: "Cloud Native Summit",
        venue: "Grand Hall",
        category: "conference",
        event_datetime: FUTURE_ISO,
      },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    await screen.findByText("Cloud Native Summit");
    await user.click(screen.getByRole("button", { name: /^book$/i }));

    const qtyInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, "2");
    expect(screen.getByText("$240.00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookSpy).toHaveBeenCalledWith(1, 2);
      expect(screen.getByText(/booking #99/i)).toBeInTheDocument();
    });
  });
});
