import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { api, ApiError } from "../services/api";
import type { EventItem } from "../types";
import { INDIAN_CATEGORIES, INDIAN_CITIES, toDatetimeLocalValue } from "../utils/format";
import { EventImage } from "./EventImage";

interface EventFormModalProps {
  event?: EventItem | null;
  onClose: () => void;
  onSaved: (event: EventItem) => void;
}

export function EventFormModal({ event, onClose, onSaved }: EventFormModalProps) {
  const isEditing = Boolean(event);

  const [eventCode, setEventCode] = useState(event?.event_code || "");
  const [name, setName] = useState(event?.name || "");
  const [description, setDescription] = useState(event?.description || "");
  const [venue, setVenue] = useState(event?.venue || "");
  const [city, setCity] = useState(event?.city || "Bengaluru");
  const [category, setCategory] = useState(event?.category || "Music Festivals");
  const [organizer, setOrganizer] = useState(event?.organizer || "");
  const [imageUrl, setImageUrl] = useState(event?.image_url || "");
  const [isFeatured, setIsFeatured] = useState(event?.is_featured || false);
  const [isTrending, setIsTrending] = useState(event?.is_trending || false);
  const [eventDatetime, setEventDatetime] = useState(
    event ? toDatetimeLocalValue(event.event_datetime) : ""
  );
  const [ticketPrice, setTicketPrice] = useState(event?.ticket_price || "799");
  const [totalCapacity, setTotalCapacity] = useState(String(event?.total_capacity ?? 150));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputClass =
    "mt-1 w-full rounded-xl border border-white/10 bg-[#090E1A] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const capacityNum = Number(totalCapacity);
    if (!Number.isInteger(capacityNum) || capacityNum < 0) {
      setError("Total seats must be a non-negative whole number.");
      return;
    }

    const priceNum = Number(ticketPrice);
    if (Number.isNaN(priceNum) || priceNum < 0) {
      setError("Ticket price must be ₹0 or greater.");
      return;
    }

    if (!eventDatetime) {
      setError("Event date and start time are required.");
      return;
    }

    const payload = {
      event_code: eventCode.trim(),
      name: name.trim(),
      description: description.trim(),
      venue: venue.trim(),
      city: city.trim(),
      category: category.trim(),
      organizer: organizer.trim() || null,
      image_url: imageUrl.trim() || null,
      is_featured: isFeatured,
      is_trending: isTrending,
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
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
    >
      <div className="my-8 w-full max-w-2xl rounded-2xl border border-white/10 bg-[#0E1525] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2 id="event-form-title" className="text-lg font-bold text-white">
            {isEditing ? "Edit Event" : "Create New Event"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-code" className="block text-xs font-medium text-slate-300">
                Event Code
              </label>
              <input
                id="event-code"
                type="text"
                required
                placeholder="BLR-TECH-2026"
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                className={`${inputClass} uppercase`}
              />
            </div>

            <div>
              <label htmlFor="event-category" className="block text-xs font-medium text-slate-300">
                Category
              </label>
              <select
                id="event-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClass}
              >
                {INDIAN_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="event-name" className="block text-xs font-medium text-slate-300">
              Event Name
            </label>
            <input
              id="event-name"
              type="text"
              required
              placeholder="Bengaluru Tech Summit"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="event-description" className="block text-xs font-medium text-slate-300">
              Description
            </label>
            <textarea
              id="event-description"
              rows={3}
              placeholder="Describe the experience, lineup, and highlights..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-venue" className="block text-xs font-medium text-slate-300">
                Venue
              </label>
              <input
                id="event-venue"
                type="text"
                required
                placeholder="BIEC Exhibition Centre"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="event-city" className="block text-xs font-medium text-slate-300">
                City
              </label>
              <select
                id="event-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={inputClass}
              >
                {INDIAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="event-datetime" className="block text-xs font-medium text-slate-300">
                Date & Start Time
              </label>
              <input
                id="event-datetime"
                type="datetime-local"
                required
                value={eventDatetime}
                onChange={(e) => setEventDatetime(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="event-price" className="block text-xs font-medium text-slate-300">
                Ticket Price (₹)
              </label>
              <input
                id="event-price"
                type="number"
                min="0"
                step="1"
                required
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="event-capacity" className="block text-xs font-medium text-slate-300">
                Total Seats
              </label>
              <input
                id="event-capacity"
                type="number"
                min="0"
                step="1"
                required
                value={totalCapacity}
                onChange={(e) => setTotalCapacity(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-organizer" className="block text-xs font-medium text-slate-300">
                Organiser (optional)
              </label>
              <input
                id="event-organizer"
                type="text"
                placeholder="India Tech Collective"
                value={organizer}
                onChange={(e) => setOrganizer(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="event-image" className="block text-xs font-medium text-slate-300">
                Cover Image URL (optional)
              </label>
              <input
                id="event-image"
                type="url"
                placeholder="https://images.unsplash.com/..."
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {imageUrl.trim() && (
            <div className="overflow-hidden rounded-xl border border-white/10">
              <EventImage
                src={imageUrl.trim()}
                alt="Event cover preview"
                category={category}
                className="h-32 w-full"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-6 pt-1 text-sm text-slate-300">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-[#090E1A] text-violet-600 focus:ring-violet-500"
              />
              Featured Event
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isTrending}
                onChange={(e) => setIsTrending(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-[#090E1A] text-violet-600 focus:ring-violet-500"
              />
              Trending Event
            </label>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 hover:from-violet-500 hover:to-blue-500 disabled:opacity-60"
            >
              {submitting ? "Saving..." : isEditing ? "Save Changes" : "Create Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
