import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building,
  Calendar,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Tag,
  Users,
} from "lucide-react";
import { EventImage } from "../components/EventImage";
import { useAuth } from "../contexts/AuthContext";
import { api, ApiError } from "../services/api";
import type { EventItem } from "../types";
import { formatINR, formatIndianDateTime, isEventStarted } from "../utils/format";

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tickets, setTickets] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);
  const [bookError, setBookError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getEvent(Number(id))
      .then((ev) => setEvent(ev))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Event not found."))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleProceedToCheckout(e: FormEvent) {
    e.preventDefault();
    if (!event) return;
    setBookError(null);

    if (!user) {
      navigate("/login", { state: { from: `/events/${event.id}` } });
      return;
    }

    if (!Number.isInteger(tickets) || tickets < 1) {
      setBookError("Please select at least 1 whole ticket.");
      return;
    }
    if (tickets > event.available_seats) {
      setBookError(`Only ${event.available_seats} seat(s) available for this event.`);
      return;
    }

    setSubmitting(true);
    try {
      const reservation = await api.reserveEvent(event.id, tickets);
      navigate(`/checkout/${reservation.id}`);
    } catch (err) {
      setBookError(err instanceof ApiError ? err.message : "Unable to reserve seats.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-2xl border border-white/10 bg-[#0E1525]" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-white/10 bg-[#0E1525] p-10">
          <p className="text-lg font-semibold text-white">{error || "Event not found"}</p>
          <Link
            to="/events"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-violet-400 hover:text-violet-300"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Explore Events
          </Link>
        </div>
      </div>
    );
  }

  const started = isEventStarted(event.event_datetime);
  const soldOut = event.available_seats <= 0;
  const disabled = started || soldOut;
  const unitPrice = Number.parseFloat(event.ticket_price);
  const subtotal = unitPrice * tickets;
  const fillPercent =
    event.total_capacity > 0
      ? Math.round(((event.total_capacity - event.available_seats) / event.total_capacity) * 100)
      : 100;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore Events
      </Link>

      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0E1525] shadow-2xl">
        <EventImage
          src={event.image_url}
          alt={event.name}
          category={event.category}
          className="h-72 w-full sm:h-96"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060913] via-[#060913]/40 to-transparent" />
        <div className="absolute bottom-6 left-6 right-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/40 bg-violet-600/20 px-3 py-1 text-xs font-semibold text-violet-200 backdrop-blur">
              <Tag className="h-3.5 w-3.5" />
              {event.category}
            </span>
            <span className="rounded-full border border-white/15 bg-black/50 px-3 py-1 font-mono text-xs text-slate-300 backdrop-blur">
              {event.event_code}
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {event.name}
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <section className="space-y-6 rounded-2xl border border-white/10 bg-[#0E1525] p-6 sm:p-8 lg:col-span-2">
          <div>
            <h2 className="text-lg font-bold text-white">About this Event</h2>
            <p className="mt-3 leading-relaxed text-slate-300">
              {event.description ||
                "Join fellow enthusiasts for an unforgettable live experience with curated sessions, performances, and community networking."}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 border-t border-white/10 pt-6 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-5 w-5 text-violet-400" />
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Date & Time
                </p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  {formatIndianDateTime(event.event_datetime)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-blue-400" />
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Venue & Location
                </p>
                <p className="mt-0.5 text-sm font-semibold text-white">{event.venue}</p>
                <p className="text-xs text-slate-400">{event.city}, India</p>
              </div>
            </div>

            {event.organizer && (
              <div className="flex items-start gap-3">
                <Building className="mt-0.5 h-5 w-5 text-emerald-400" />
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Organiser
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white">{event.organizer}</p>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3">
              <Users className="mt-0.5 h-5 w-5 text-amber-400" />
              <div className="w-full">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Seat Availability
                </p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  {event.available_seats} of {event.total_capacity} seats left
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-500"
                    style={{ width: `${Math.min(100, fillPercent)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <aside className="h-fit rounded-2xl border border-white/10 bg-[#0E1525] p-6 shadow-xl">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Ticket Price
              </p>
              <p className="mt-1 text-3xl font-extrabold text-white">
                {formatINR(event.ticket_price)}
              </p>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
              No hidden fees
            </span>
          </div>

          <form onSubmit={handleProceedToCheckout} className="mt-6 space-y-5">
            <div>
              <label htmlFor="details-tickets" className="block text-sm font-medium text-slate-300">
                Number of Tickets
              </label>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  disabled={disabled || tickets <= 1}
                  onClick={() => setTickets((t) => Math.max(1, t - 1))}
                  aria-label="Decrease tickets"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#090E1A] text-white transition hover:bg-white/10 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="details-tickets"
                  type="number"
                  min={1}
                  max={Math.max(1, event.available_seats)}
                  step={1}
                  disabled={disabled}
                  value={tickets}
                  onChange={(e) => setTickets(Number(e.target.value))}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#090E1A] text-center text-sm font-bold text-white focus:border-violet-500 focus:outline-none disabled:opacity-50"
                />
                <button
                  type="button"
                  disabled={disabled || tickets >= event.available_seats}
                  onClick={() => setTickets((t) => Math.min(event.available_seats, t + 1))}
                  aria-label="Increase tickets"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#090E1A] text-white transition hover:bg-white/10 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-white/10 bg-[#090E1A] p-4 text-sm">
              <div className="flex justify-between text-slate-400">
                <span>
                  {formatINR(event.ticket_price)} × {tickets}
                </span>
                <span className="font-medium text-slate-200">
                  {formatINR(Number.isNaN(subtotal) ? 0 : subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Convenience fee</span>
                <span className="font-medium text-emerald-400">₹0</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2.5 text-base font-bold text-white">
                <span>Total Payable</span>
                <span>{formatINR(Number.isNaN(subtotal) ? 0 : subtotal)}</span>
              </div>
            </div>

            {bookError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300"
              >
                {bookError}
              </div>
            )}

            <button
              type="submit"
              disabled={disabled || submitting}
              className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:from-violet-500 hover:to-blue-500 disabled:cursor-not-allowed disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-400 disabled:shadow-none"
            >
              {started
                ? "Event Has Started"
                : soldOut
                ? "Sold Out"
                : submitting
                ? "Reserving Seats..."
                : user
                ? "Book Tickets — Proceed to Checkout"
                : "Sign in to Book Tickets"}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Seats held for 10 minutes during Demo Payment checkout
            </p>
          </form>
        </aside>
      </div>
    </div>
  );
}
