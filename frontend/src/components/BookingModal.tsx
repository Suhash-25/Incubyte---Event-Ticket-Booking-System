import { useState, type FormEvent } from "react";
import { CheckCircle2, X } from "lucide-react";
import { api, ApiError } from "../services/api";
import type { BookingItem, EventItem } from "../types";
import { formatCurrency, formatEventDate } from "../utils/format";

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (booking: BookingItem) => void;
}

export function BookingModal({ event, onClose, onBooked }: BookingModalProps) {
  const [tickets, setTickets] = useState<number>(1);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<BookingItem | null>(null);

  const unitPrice = Number.parseFloat(event.ticket_price);
  const totalAmount = unitPrice * tickets;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(tickets) || tickets < 1) {
      setError("Please select at least 1 whole ticket.");
      return;
    }
    if (tickets > event.available_seats) {
      setError(`Only ${event.available_seats} seat(s) available.`);
      return;
    }

    setSubmitting(true);
    try {
      const booking = await api.bookEvent(event.id, tickets);
      setConfirmation(booking);
      onBooked(booking);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to complete booking.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 id="booking-modal-title" className="text-lg font-bold text-slate-900">
              {confirmation ? "Booking Confirmed" : "Book Tickets"}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {confirmation ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-emerald-800">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
              <div className="text-sm">
                <p className="font-semibold">Your tickets are reserved!</p>
                <p>Booking #{confirmation.id}</p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Event</span>
                <span className="font-medium text-slate-900">{event.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tickets</span>
                <span className="font-medium text-slate-900">{confirmation.tickets}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Paid</span>
                <span className="font-bold text-slate-900">
                  {formatCurrency(confirmation.total_price)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              <p className="font-medium text-slate-900">{formatEventDate(event.event_datetime)}</p>
              <p className="mt-0.5">{event.venue}</p>
              <p className="mt-2 text-xs text-slate-500">
                {event.available_seats} seat(s) available · {formatCurrency(event.ticket_price)} per
                ticket
              </p>
            </div>

            <div>
              <label htmlFor="ticket-count" className="block text-sm font-medium text-slate-700">
                Number of Tickets
              </label>
              <input
                id="ticket-count"
                type="number"
                min={1}
                max={event.available_seats}
                step={1}
                value={tickets}
                onChange={(e) => setTickets(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                required
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
              <span className="text-sm font-medium text-slate-600">Total Price</span>
              <span className="text-lg font-bold text-slate-900">
                {formatCurrency(Number.isNaN(totalAmount) ? 0 : totalAmount)}
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting ? "Booking..." : "Confirm Booking"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
