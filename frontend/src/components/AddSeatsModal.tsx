import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { api, ApiError } from "../services/api";
import type { EventItem } from "../types";

interface AddSeatsModalProps {
  event: EventItem;
  onClose: () => void;
  onUpdated: (event: EventItem) => void;
}

export function AddSeatsModal({ event, onClose, onUpdated }: AddSeatsModalProps) {
  const [seats, setSeats] = useState<string>("25");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = Number(seats);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setError("Please enter a whole number of at least 1 seat.");
      return;
    }

    setSubmitting(true);
    try {
      const updated = await api.addSeats(event.id, parsed);
      onUpdated(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to add seats.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0E1525] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <h2 id="add-seats-title" className="text-lg font-bold text-white">
              Add Seats
            </h2>
            <p className="text-sm text-slate-400">{event.name}</p>
          </div>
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
          <div className="rounded-xl border border-white/10 bg-[#090E1A] p-3.5 text-sm text-slate-300">
            Current capacity: <strong className="text-white">{event.total_capacity}</strong> ·
            Available: <strong className="text-emerald-400">{event.available_seats}</strong>
          </div>

          <div>
            <label htmlFor="seats-to-add" className="block text-sm font-medium text-slate-300">
              Additional Seats
            </label>
            <input
              id="seats-to-add"
              type="number"
              min="1"
              step="1"
              required
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#090E1A] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2 text-sm font-semibold text-white hover:from-violet-500 hover:to-blue-500 disabled:opacity-60"
            >
              {submitting ? "Updating..." : "Add Seats"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
