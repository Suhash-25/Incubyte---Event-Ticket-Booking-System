import { RotateCcw, Search } from "lucide-react";
import type { FormEvent } from "react";
import type { EventSearchFilters, EventSortOption } from "../types";
import { INDIAN_CATEGORIES, INDIAN_CITIES } from "../utils/format";

interface EventSearchBarProps {
  filters: EventSearchFilters;
  onChange: (next: EventSearchFilters) => void;
  onSearch: () => void;
  onReset: () => void;
}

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

  const inputClass =
    "mt-1 w-full rounded-xl border border-white/10 bg-[#090E1A] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20";

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-white/10 bg-[#0E1525] p-5 shadow-xl shadow-black/25"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="search-name" className="block text-xs font-medium text-slate-400">
            Search Events
          </label>
          <input
            id="search-name"
            type="text"
            placeholder="Bengaluru Tech Summit, Comedy..."
            value={filters.name || ""}
            onChange={(e) => onChange({ ...filters, name: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="search-city" className="block text-xs font-medium text-slate-400">
            City
          </label>
          <select
            id="search-city"
            value={filters.city || ""}
            onChange={(e) => onChange({ ...filters, city: e.target.value })}
            className={inputClass}
          >
            <option value="">All Indian Cities</option>
            {INDIAN_CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="search-category" className="block text-xs font-medium text-slate-400">
            Category
          </label>
          <select
            id="search-category"
            value={filters.category || ""}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className={inputClass}
          >
            <option value="">All Categories</option>
            {INDIAN_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="search-sort" className="block text-xs font-medium text-slate-400">
            Sort By
          </label>
          <select
            id="search-sort"
            value={filters.sort_by || "date_asc"}
            onChange={(e) =>
              onChange({ ...filters, sort_by: e.target.value as EventSortOption })
            }
            className={inputClass}
          >
            <option value="date_asc">Soonest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="availability_desc">Most Seats Available</option>
          </select>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 border-t border-white/10 pt-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label htmlFor="search-min-price" className="block text-xs font-medium text-slate-400">
            Min Price (₹)
          </label>
          <input
            id="search-min-price"
            type="number"
            min="0"
            placeholder="₹0"
            value={filters.min_price || ""}
            onChange={(e) => onChange({ ...filters, min_price: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="search-max-price" className="block text-xs font-medium text-slate-400">
            Max Price (₹)
          </label>
          <input
            id="search-max-price"
            type="number"
            min="0"
            placeholder="₹5,000"
            value={filters.max_price || ""}
            onChange={(e) => onChange({ ...filters, max_price: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="search-date-from" className="block text-xs font-medium text-slate-400">
            From Date
          </label>
          <input
            id="search-date-from"
            type="date"
            value={filters.date_from || ""}
            onChange={(e) => onChange({ ...filters, date_from: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="search-date-to" className="block text-xs font-medium text-slate-400">
            To Date
          </label>
          <input
            id="search-date-to"
            type="date"
            value={filters.date_to || ""}
            onChange={(e) => onChange({ ...filters, date_to: e.target.value })}
            className={inputClass}
          />
        </div>

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/10"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
          <button
            type="submit"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:from-violet-500 hover:to-blue-500"
          >
            <Search className="h-4 w-4" />
            Search
          </button>
        </div>
      </div>
    </form>
  );
}
