import { Link } from "react-router-dom";
import { Calendar, MapPin, Users } from "lucide-react";
import type { EventItem } from "../types";
import { formatCurrency, formatEventDate, isEventStarted } from "../utils/format";

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: "bg-purple-50 text-purple-700 ring-purple-200",
  conference: "bg-blue-50 text-blue-700 ring-blue-200",
  sports: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  theatre: "bg-amber-50 text-amber-700 ring-amber-200",
};

export function EventCard({ event, onBook }: EventCardProps) {
  const started = isEventStarted(event.event_datetime);
  const soldOut = event.available_seats <= 0;
  const disabled = started || soldOut;
  const badgeStyle =
    CATEGORY_STYLES[event.category.toLowerCase()] ||
    "bg-slate-100 text-slate-700 ring-slate-200";

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${badgeStyle}`}
          >
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-400">{event.event_code}</span>
        </div>

        <Link
          to={`/events/${event.id}`}
          className="block text-lg font-semibold text-slate-900 transition hover:text-indigo-600"
        >
          {event.name}
        </Link>

        <div className="mt-3 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{formatEventDate(event.event_datetime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" />
            <span>
              {soldOut ? (
                <span className="font-medium text-rose-600">Sold out</span>
              ) : (
                <>
                  <span className="font-medium text-slate-900">{event.available_seats}</span> of{" "}
                  {event.total_capacity} seats left
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">From</p>
          <p className="text-xl font-bold text-slate-900">
            {formatCurrency(event.ticket_price)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/events/${event.id}`}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Details
          </Link>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onBook(event)}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {started ? "Started" : soldOut ? "Sold Out" : "Book"}
          </button>
        </div>
      </div>
    </article>
  );
}
