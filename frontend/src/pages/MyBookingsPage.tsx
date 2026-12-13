import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Eye, MapPin, Ticket, X, XCircle } from "lucide-react";
import { EventImage } from "../components/EventImage";
import { api, ApiError } from "../services/api";
import type { BookingItem } from "../types";
import { formatINR, formatIndianDateTime, isEventStarted } from "../utils/format";

type BookingTab = "upcoming" | "past" | "cancelled";

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [activeTab, setActiveTab] = useState<BookingTab>("upcoming");
  const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await api.getMyBookings();
      setBookings(items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load your bookings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function handleCancel(booking: BookingItem) {
    setCancellingId(booking.id);
    setError(null);
    setNotice(null);
    try {
      const updated = await api.cancelBooking(booking.id);
      setBookings((prev) => prev.map((b) => (b.id === booking.id ? updated : b)));
      if (selectedBooking?.id === booking.id) {
        setSelectedBooking(updated);
      }
      setNotice(
        `Booking ${booking.booking_reference} has been cancelled and ${booking.tickets} seat(s) were restored.`
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to cancel booking.");
    } finally {
      setCancellingId(null);
    }
  }

  const upcomingBookings = bookings.filter(
    (b) => (b.status === "CONFIRMED" || b.status === "PENDING") && !isEventStarted(b.event.event_datetime)
  );
  const pastBookings = bookings.filter(
    (b) => b.status === "CONFIRMED" && isEventStarted(b.event.event_datetime)
  );
  const cancelledBookings = bookings.filter(
    (b) => b.status === "CANCELLED" || b.status === "EXPIRED"
  );

  const visibleBookings =
    activeTab === "upcoming"
      ? upcomingBookings
      : activeTab === "past"
      ? pastBookings
      : cancelledBookings;

  const bookingBadge = (status: BookingItem["status"]) => {
    if (status === "CONFIRMED") return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    if (status === "PENDING") return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    return "bg-slate-500/15 text-slate-300 border-white/10";
  };

  const paymentBadge = (status?: string) => {
    if (status === "SUCCESSFUL") return "bg-blue-500/15 text-blue-300 border-blue-500/30";
    if (status === "FAILED") return "bg-rose-500/15 text-rose-300 border-rose-500/30";
    if (status === "PENDING") return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    return "bg-slate-500/15 text-slate-400 border-white/10";
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-400">
          Track your upcoming passes, payment status, and past reservations
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-4">
        {(
          [
            { id: "upcoming", label: "Upcoming", count: upcomingBookings.length },
            { id: "past", label: "Past", count: pastBookings.length },
            { id: "cancelled", label: "Cancelled", count: cancelledBookings.length },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.id
                ? "bg-violet-600 text-white shadow-lg shadow-violet-600/25"
                : "border border-white/10 bg-[#0E1525] text-slate-300 hover:bg-white/5"
            }`}
          >
            {tab.label}
            <span className="rounded-md bg-black/25 px-1.5 py-0.5 text-xs">{tab.count}</span>
          </button>
        ))}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300">
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-2xl border border-white/10 bg-[#0E1525]"
            />
          ))}
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#0E1525] px-6 py-16 text-center">
          <Ticket className="h-10 w-10 text-slate-500" />
          <h2 className="mt-3 text-base font-semibold text-white">
            No {activeTab} bookings found
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Explore upcoming events across India and book your tickets.
          </p>
          <Link
            to="/events"
            className="mt-5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleBookings.map((booking) => {
            const eventStarted = isEventStarted(booking.event.event_datetime);
            const canCancel = booking.status === "CONFIRMED" && !eventStarted;
            const isPaid = booking.payment?.status === "SUCCESSFUL";

            return (
              <div
                key={booking.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0E1525] shadow-lg sm:flex-row"
              >
                <div className="sm:w-48 sm:shrink-0">
                  <EventImage
                    src={booking.event.image_url}
                    alt={booking.event.name}
                    category={booking.event.category}
                    className="h-40 w-full sm:h-full"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${bookingBadge(
                          booking.status
                        )}`}
                      >
                        {booking.status}
                      </span>
                      {booking.payment && (
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${paymentBadge(
                            booking.payment.status
                          )}`}
                        >
                          Payment: {booking.payment.status}
                        </span>
                      )}
                      <span className="font-mono text-xs text-slate-400">
                        {booking.booking_reference}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-white">{booking.event.name}</h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-violet-400" />
                        {formatIndianDateTime(booking.event.event_datetime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-blue-400" />
                        {booking.event.venue}, {booking.event.city}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 sm:border-t-0 sm:pt-0">
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-slate-400">
                        {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} ·{" "}
                        {isPaid ? "Paid" : "Payable"}
                      </p>
                      <p className="text-xl font-extrabold text-white">
                        {formatINR(booking.total_price)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedBooking(booking)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </button>

                      {booking.status === "PENDING" && !eventStarted && (
                        <Link
                          to={`/checkout/${booking.id}`}
                          className="rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-500"
                        >
                          Complete Payment
                        </Link>
                      )}

                      {canCancel && (
                        <button
                          type="button"
                          disabled={cancellingId === booking.id}
                          onClick={() => handleCancel(booking)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {cancellingId === booking.id ? "Cancelling..." : "Cancel"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0E1525] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">Booking Details</h2>
                <p className="font-mono text-xs text-violet-300">
                  {selectedBooking.booking_reference}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                aria-label="Close booking details"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Event</span>
                <span className="font-semibold text-white">{selectedBooking.event.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Location</span>
                <span className="text-right text-slate-200">
                  {selectedBooking.event.venue}, {selectedBooking.event.city}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Event Date</span>
                <span className="text-slate-200">
                  {formatIndianDateTime(selectedBooking.event.event_datetime)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Booked On</span>
                <span className="text-slate-200">
                  {formatIndianDateTime(selectedBooking.booked_at)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Tickets</span>
                <span className="font-semibold text-white">
                  {selectedBooking.tickets} × {formatINR(selectedBooking.unit_price)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Booking Status</span>
                <span className="font-semibold text-white">{selectedBooking.status}</span>
              </div>
              {selectedBooking.payment && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Payment Status</span>
                    <span className="font-semibold text-white">
                      {selectedBooking.payment.status}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Payment Reference</span>
                    <span className="font-mono text-xs text-slate-300">
                      {selectedBooking.payment.payment_reference}
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between border-t border-white/10 pt-3 text-base font-bold text-white">
                <span>Total Amount</span>
                <span>{formatINR(selectedBooking.total_price)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
