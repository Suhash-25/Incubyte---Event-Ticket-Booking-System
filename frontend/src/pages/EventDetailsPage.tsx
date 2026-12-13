import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, CheckCircle2, MapPin, Tag, Users } from "lucide-react";
import { api, ApiError } from "../services/api";
import type { BookingItem, EventItem } from "../types";
import { formatCurrency, formatEventDate, isEventStarted } from "../utils/format";

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tickets, setTickets] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);
  const [bookError, setBookError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<BookingItem | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getEvent(Number(id))
      .then((ev) => setEvent(ev))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Event not found."))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleBook(e: FormEvent) {
    e.preventDefault();
    if (!event) return;
    setBookError(null);

    if (!Number.isInteger(tickets) || tickets < 1) {
      setBookError("Ticket count must be a whole number of at least 1.");
      return;
    }

    setSubmitting(true);
    try {
      const booking = await api.bookEvent(event.id, tickets);
      setConfirmation(booking);
      const refreshed = await api.getEvent(event.id);
      setEvent(refreshed);
    } catch (err) {
      setBookError(err instanceof ApiError ? err.message : "Booking failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white p-8 shadow-sm" />;
  }

  if (error || !event) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-base font-semibold text-slate-900">{error || "Event not found"}</p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to events
        </Link>
      </div>
    );
  }

  const started = isEventStarted(event.event_datetime);
  const soldOut = event.available_seats <= 0;
  const disabled = started || soldOut;
  const total = Number.parseFloat(event.ticket_price) * tickets;

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Discover
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-700">
              <Tag className="h-3.5 w-3.5" />
              {event.category}
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs text-slate-600">
              {event.event_code}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{event.name}</h1>

          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-5 w-5 text-indigo-600" />
              <div>
                <p className="text-xs font-medium uppercase text-slate-400">Date & Time</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {formatEventDate(event.event_datetime)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-indigo-600" />
              <div>
                <p className="text-xs font-medium uppercase text-slate-400">Venue</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">{event.venue}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Users className="mt-0.5 h-5 w-5 text-indigo-600" />
              <div>
                <p className="text-xs font-medium uppercase text-slate-400">Availability</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {event.available_seats} of {event.total_capacity} seats available
                </p>
              </div>
            </div>
          </div>
        </section>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Ticket Price</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            {formatCurrency(event.ticket_price)}
          </p>

          {confirmation && (
            <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Booking #{confirmation.id} Confirmed
              </div>
              <p className="mt-1">
                {confirmation.tickets} ticket(s) reserved for{" "}
                {formatCurrency(confirmation.total_price)}.
              </p>
              <Link
                to="/bookings"
                className="mt-2 inline-block font-semibold text-emerald-700 underline"
              >
                View My Bookings
              </Link>
            </div>
          )}

          <form onSubmit={handleBook} className="mt-6 space-y-4">
            <div>
              <label htmlFor="details-tickets" className="block text-sm font-medium text-slate-700">
                Number of Tickets
              </label>
              <input
                id="details-tickets"
                type="number"
                min={1}
                max={Math.max(1, event.available_seats)}
                step={1}
                disabled={disabled}
                value={tickets}
                onChange={(e) => setTickets(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
              />
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="text-sm text-slate-600">Total</span>
              <span className="text-xl font-bold text-slate-900">
                {formatCurrency(Number.isNaN(total) ? 0 : total)}
              </span>
            </div>

            {bookError && (
              <div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {bookError}
              </div>
            )}

            <button
              type="submit"
              disabled={disabled || submitting}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              {started
                ? "Event Has Started"
                : soldOut
                ? "Sold Out"
                : submitting
                ? "Reserving..."
                : "Book Tickets"}
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
