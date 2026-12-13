import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Calendar, CalendarX2, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { EventCard } from "../components/EventCard";
import { EventImage } from "../components/EventImage";
import { EventSearchBar } from "../components/EventSearchBar";
import { api, ApiError } from "../services/api";
import type { EventItem, EventSearchFilters, PaginatedEvents } from "../types";
import { formatINR, formatIndianDate } from "../utils/format";

const PAGE_SIZE = 9;

function buildInitialFilters(params: URLSearchParams): EventSearchFilters {
  return {
    name: params.get("name") || "",
    city: params.get("city") || "",
    category: params.get("category") || "",
    date_from: params.get("date_from") || "",
    date_to: params.get("date_to") || "",
    min_price: params.get("min_price") || "",
    max_price: params.get("max_price") || "",
    sort_by: "date_asc",
  };
}

export function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState<EventSearchFilters>(() =>
    buildInitialFilters(searchParams)
  );
  const [appliedFilters, setAppliedFilters] = useState<EventSearchFilters>(() =>
    buildInitialFilters(searchParams)
  );
  const [page, setPage] = useState<number>(1);
  const [data, setData] = useState<PaginatedEvents | null>(null);
  const [featuredBanner, setFeaturedBanner] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const next = buildInitialFilters(searchParams);
    setFilters(next);
    setAppliedFilters(next);
    setPage(1);
  }, [searchParams]);

  const loadEvents = useCallback(async (activeFilters: EventSearchFilters, currentPage: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.searchEvents({
        ...activeFilters,
        page: currentPage,
        page_size: PAGE_SIZE,
      });
      setData(response);
      if (currentPage === 1 && !activeFilters.name && !activeFilters.city && !activeFilters.category) {
        const spotlight = response.items.find((item) => item.is_featured) || response.items[0] || null;
        setFeaturedBanner(spotlight);
      }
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
    const empty: EventSearchFilters = {
      name: "",
      city: "",
      category: "",
      date_from: "",
      date_to: "",
      min_price: "",
      max_price: "",
      sort_by: "date_asc",
    };
    setFilters(empty);
    setAppliedFilters(empty);
    setSearchParams({});
    setPage(1);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Explore Events</h1>
          <p className="mt-1 text-sm text-slate-400">
            Search, filter, and book upcoming experiences across India
          </p>
        </div>
        {data && (
          <p className="text-sm font-medium text-slate-400">
            Showing <span className="font-semibold text-white">{data.total}</span>{" "}
            {data.total === 1 ? "event" : "events"}
          </p>
        )}
      </div>

      {featuredBanner && !appliedFilters.name && !appliedFilters.city && !appliedFilters.category && (
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0E1525] shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="relative lg:col-span-5">
              <EventImage
                src={featuredBanner.image_url}
                alt={featuredBanner.name}
                category={featuredBanner.category}
                className="h-60 w-full lg:h-full"
              />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7">
              <span className="w-fit rounded-full border border-violet-500/30 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-300">
                Featured Spotlight · {featuredBanner.category}
              </span>
              <h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
                {featuredBanner.name}
              </h2>
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-300">
                {featuredBanner.description}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-violet-400" />
                  {formatIndianDate(featuredBanner.event_datetime)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-blue-400" />
                  {featuredBanner.venue}, {featuredBanner.city}
                </span>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <span className="text-2xl font-extrabold text-white">
                  {formatINR(featuredBanner.ticket_price)}
                </span>
                <Link
                  to={`/events/${featuredBanner.id}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-blue-500"
                >
                  View Details & Book
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <EventSearchBar
        filters={filters}
        onChange={setFilters}
        onSearch={handleSearch}
        onReset={handleReset}
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-80 animate-pulse rounded-2xl border border-white/10 bg-[#0E1525]"
            />
          ))}
        </div>
      ) : data && data.items.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.items.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>

          {data.total_pages > 1 && (
            <div className="flex items-center justify-between border-t border-white/10 pt-6">
              <p className="text-sm text-slate-400">
                Page <span className="font-semibold text-white">{data.page}</span> of{" "}
                <span className="font-semibold text-white">{data.total_pages}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= data.total_pages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#0E1525] px-6 py-16 text-center">
          <CalendarX2 className="h-10 w-10 text-slate-500" />
          <h2 className="mt-3 text-base font-semibold text-white">No matching events found</h2>
          <p className="mt-1 text-sm text-slate-400">
            Try widening your price range, switching cities, or resetting filters.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-4 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}
