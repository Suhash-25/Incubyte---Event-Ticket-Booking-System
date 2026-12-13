import { Link } from "react-router-dom";
import { ArrowRight, Calendar, MapPin, Users } from "lucide-react";
import type { EventItem } from "../types";
import { formatINR, formatIndianDate, isEventStarted } from "../utils/format";
import { EventImage } from "./EventImage";

interface EventCardProps {
  event: EventItem;
}

export function EventCard({ event }: EventCardProps) {
  const started = isEventStarted(event.event_datetime);
  const soldOut = event.available_seats <= 0;
  const sellingFast =
    !soldOut && !started && event.total_capacity > 0 && event.available_seats <= event.total_capacity * 0.2;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0E1525] shadow-lg shadow-black/30 transition duration-200 hover:-translate-y-1 hover:border-violet-500/40 hover:shadow-violet-950/30">
      <Link to={`/events/${event.id}`} className="relative block overflow-hidden">
        <EventImage
          src={event.image_url}
          alt={event.name}
          category={event.category}
          className="h-52 w-full transition duration-300 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1525] via-transparent to-black/30" />

        <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-white/15 bg-[#060913]/80 px-2.5 py-1 text-xs font-medium text-violet-200 backdrop-blur">
            {event.category}
          </span>
          {event.is_trending && (
            <span className="rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-2.5 py-1 text-xs font-semibold text-white">
              Trending
            </span>
          )}
        </div>

        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1 rounded-md bg-black/60 px-2 py-1 font-medium text-slate-200 backdrop-blur">
            <MapPin className="h-3.5 w-3.5 text-violet-400" />
            {event.city}
          </span>
          {soldOut ? (
            <span className="rounded-md bg-rose-500/90 px-2 py-1 font-semibold text-white">
              Sold Out
            </span>
          ) : started ? (
            <span className="rounded-md bg-slate-700/90 px-2 py-1 font-semibold text-slate-200">
              Event Started
            </span>
          ) : sellingFast ? (
            <span className="rounded-md bg-amber-500/90 px-2 py-1 font-semibold text-slate-950">
              Filling Fast
            </span>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <Link
            to={`/events/${event.id}`}
            className="line-clamp-1 text-lg font-bold text-white transition group-hover:text-violet-300"
          >
            {event.name}
          </Link>

          <div className="mt-3 space-y-1.5 text-sm text-slate-400">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-violet-400" />
              <span>{formatIndianDate(event.event_datetime)}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-blue-400" />
              <span className="truncate">{event.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                {soldOut ? (
                  <span className="font-medium text-rose-400">No seats remaining</span>
                ) : (
                  <>
                    <span className="font-semibold text-slate-200">{event.available_seats}</span>{" "}
                    seats available
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Starting from
            </p>
            <p className="text-xl font-bold text-white">{formatINR(event.ticket_price)}</p>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600/90 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
          >
            View Details
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
