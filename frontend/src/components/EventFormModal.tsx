import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { api, ApiError } from "../services/api";
import type { EventItem } from "../types";
import { toDatetimeLocalValue } from "../utils/format";

interface EventFormModalProps {
  event?: EventItem | null;
  onClose: () => void;
  onSaved: (event: EventItem) => void;
}

export function EventFormModal({ event, onClose, onSaved }: EventFormModalProps) {
  const isEditing = Boolean(event);

  const [eventCode, setEventCode] = useState(event?.event_code || "");
  const [name, setName] = useState(event?.name || "");
  const [venue, setVenue] = useState(event?.venue || "");
  const [category, setCategory] = useState(event?.category || "concert");
  const [eventDatetime, setEventDatetime] = useState(
    event ? toDatetimeLocalValue(event.event_datetime) : ""
  );
  const [ticketPrice, setTicketPrice] = useState(event?.ticket_price || "49.99");
  const [totalCapacity, setTotalCapacity] = useState(String(event?.total_capacity ?? 100));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const capacityNum = Number(totalCapacity);
    if (!Number.isInteger(capacityNum) || capacityNum < 0) {
      setError("Total capacity must be a non-negative whole number.");
      return;
    }

    const priceNum = Number(ticketPrice);
    if (Number.isNaN(priceNum) || priceNum < 0) {
      setError("Ticket price must be 0 or greater.");
      return;
    }

    if (!eventDatetime) {
      setError("Event date and time is required.");
      return;
    }

    const payload = {
      event_code: eventCode.trim(),
      name: name.trim(),
      venue: venue.trim(),
      category: category.trim(),
      event_datetime: new Date(eventDatetime).toISOString(),
      ticket_price: priceNum.toFixed(2),
      total_capacity: capacityNum,
    };

    setSubmitting(true);
    try {
      const saved =
        isEditing && event
          ? await api.updateEvent(event.id, payload)
          : await api.createEvent(payload);
      onSaved(saved);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save event.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 id="event-form-title" className="text-lg font-bold text-slate-900">
            {isEditing ? "Edit Event" : "Add New Event"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-code" className="block text-sm font-medium text-slate-700">
                Event Code
              </label>
              <input
                id="event-code"
                type="text"
                required
                placeholder="CONF-2026-01"
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label htmlFor="event-category" className="block text-sm font-medium text-slate-700">
                Category
              </label>
              <select
                id="event-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm capitalize focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
                <option value="workshop">Workshop</option>
                <option value="festival">Festival</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="event-name" className="block text-sm font-medium text-slate-700">
              Event Name
            </label>
            <input
              id="event-name"
              type="text"
              required
              placeholder="Global DevOps Summit"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label htmlFor="event-venue" className="block text-sm font-medium text-slate-700">
              Venue
            </label>
            <input
              id="event-venue"
              type="text"
              required
              placeholder="Grand Convention Hall"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label htmlFor="event-datetime" className="block text-sm font-medium text-slate-700">
                Date & Time
              </label>
              <input
                id="event-datetime"
                type="datetime-local"
                required
                value={eventDatetime}
                onChange={(e) => setEventDatetime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label htmlFor="event-price" className="block text-sm font-medium text-slate-700">
                Ticket Price ($)
              </label>
              <input
                id="event-price"
                type="number"
                min="0"
                step="0.01"
                required
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="event-capacity" className="block text-sm font-medium text-slate-700">
                Total Seat Capacity
              </label>
              <input
                id="event-capacity"
                type="number"
                min="0"
                step="1"
                required
                value={totalCapacity}
                onChange={(e) => setTotalCapacity(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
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
              {submitting ? "Saving..." : isEditing ? "Save Changes" : "Create Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
