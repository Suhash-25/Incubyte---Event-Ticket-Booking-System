import { Search, RotateCcw } from "lucide-react";
import type { FormEvent } from "react";
import type { EventSearchFilters } from "../types";

interface EventSearchBarProps {
  filters: EventSearchFilters;
  onChange: (next: EventSearchFilters) => void;
  onSearch: () => void;
  onReset: () => void;
}

const CATEGORIES = ["", "concert", "conference", "sports", "theatre", "workshop", "festival"];

export function EventSearchBar({
  filters,
  onChange,
  onSearch,
  onReset,
}: EventSearchBarProps) {
  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSearch();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="search-name" className="block text-xs font-medium text-slate-600">
            Event Name
          </label>
          <input
            id="search-name"
            type="text"
            placeholder="e.g. Summit, Jazz..."
            value={filters.name || ""}
            onChange={(e) => onChange({ ...filters, name: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label htmlFor="search-venue" className="block text-xs font-medium text-slate-600">
            Venue
          </label>
          <input
            id="search-venue"
            type="text"
            placeholder="e.g. Madison Arena"
            value={filters.venue || ""}
            onChange={(e) => onChange({ ...filters, venue: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label htmlFor="search-category" className="block text-xs font-medium text-slate-600">
            Category
          </label>
          <select
            id="search-category"
            value={filters.category || ""}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm capitalize text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">All categories</option>
            {CATEGORIES.filter(Boolean).map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="search-min-price" className="block text-xs font-medium text-slate-600">
              Min Price ($)
            </label>
            <input
              id="search-min-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={filters.min_price || ""}
              onChange={(e) => onChange({ ...filters, min_price: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div>
            <label htmlFor="search-max-price" className="block text-xs font-medium text-slate-600">
              Max Price ($)
            </label>
            <input
              id="search-max-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="500"
              value={filters.max_price || ""}
              onChange={(e) => onChange({ ...filters, max_price: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="search-date-from" className="block text-xs font-medium text-slate-600">
              From Date
            </label>
            <input
              id="search-date-from"
              type="datetime-local"
              value={filters.date_from || ""}
              onChange={(e) => onChange({ ...filters, date_from: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div>
            <label htmlFor="search-date-to" className="block text-xs font-medium text-slate-600">
              To Date
            </label>
            <input
              id="search-date-to"
              type="datetime-local"
              value={filters.date_to || ""}
              onChange={(e) => onChange({ ...filters, date_to: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Search className="h-4 w-4" />
            Search Events
          </button>
        </div>
      </div>
    </form>
  );
}
