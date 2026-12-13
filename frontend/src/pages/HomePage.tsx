import { useCallback, useEffect, useState } from "react";
import { CalendarX2, ChevronLeft, ChevronRight } from "lucide-react";
import { BookingModal } from "../components/BookingModal";
import { EventCard } from "../components/EventCard";
import { EventSearchBar } from "../components/EventSearchBar";
import { api, ApiError } from "../services/api";
import type { EventItem, EventSearchFilters, PaginatedEvents } from "../types";

const INITIAL_FILTERS: EventSearchFilters = {
  name: "",
  venue: "",
  category: "",
  date_from: "",
  date_to: "",
  min_price: "",
  max_price: "",
};

const PAGE_SIZE = 9;

function hasActiveFilters(filters: EventSearchFilters): boolean {
  return Boolean(
    filters.name?.trim() ||
      filters.venue?.trim() ||
      filters.category?.trim() ||
      filters.date_from ||
      filters.date_to ||
      filters.min_price ||
      filters.max_price
  );
}

export function HomePage() {
  const [filters, setFilters] = useState<EventSearchFilters>(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<EventSearchFilters>(INITIAL_FILTERS);
  const [page, setPage] = useState<number>(1);
  const [data, setData] = useState<PaginatedEvents | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async (activeFilters: EventSearchFilters, currentPage: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = hasActiveFilters(activeFilters)
        ? await api.searchEvents({ ...activeFilters, page: currentPage, page_size: PAGE_SIZE })
        : await api.listEvents({ page: currentPage, page_size: PAGE_SIZE });
      setData(response);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents(appliedFilters, page);
  }, [appliedFilters, page, loadEvents]);

  function handleSearch() {
    setPage(1);
    setAppliedFilters({ ...filters });
  }

  function handleReset() {
    setFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setPage(1);
  }

  function handleBooked() {
    loadEvents(appliedFilters, page);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse live concerts, conferences, sports, and theatre shows
          </p>
        </div>
        {data && (
          <p className="text-sm font-medium text-slate-500">
            {data.total} {data.total === 1 ? "event" : "events"} found
          </p>
        )}
      </div>

      <EventSearchBar
        filters={filters}
        onChange={setFilters}
        onSearch={handleSearch}
        onReset={handleReset}
      />

      {error && (
        <div role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : data && data.items.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.items.map((event) => (
              <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
            ))}
          </div>

          {data.total_pages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-5">
              <p className="text-sm text-slate-600">
                Page <span className="font-semibold">{data.page}</span> of{" "}
                <span className="font-semibold">{data.total_pages}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= data.total_pages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <CalendarX2 className="h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No upcoming events found</h2>
          <p className="mt-1 text-sm text-slate-500">
            Try adjusting your search filters or check back later for new listings.
          </p>
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBooked}
        />
      )}
    </div>
  );
}
