import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, PlusCircle, Trash2 } from "lucide-react";
import { AddSeatsModal } from "../components/AddSeatsModal";
import { EventFormModal } from "../components/EventFormModal";
import { api, ApiError } from "../services/api";
import type { EventItem } from "../types";
import { formatCurrency, formatEventDate } from "../utils/format";

export function AdminDashboardPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatEvent, setSeatEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.listEvents({ include_past: true, page: 1, page_size: 100 });
      setEvents(response.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  async function handleDelete(event: EventItem) {
    setError(null);
    setNotice(null);
    try {
      await api.deleteEvent(event.id);
      setEvents((prev) => prev.filter((item) => item.id !== event.id));
      setNotice(`Deleted event "${event.name}".`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete event.");
    }
  }

  const totalCapacity = events.reduce((sum, ev) => sum + ev.total_capacity, 0);
  const totalAvailable = events.reduce((sum, ev) => sum + ev.available_seats, 0);
  const totalSold = totalCapacity - totalAvailable;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, edit, and manage event listings and seat inventory
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Event
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase text-slate-400">Total Events</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{events.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase text-slate-400">Seats Booked</p>
          <p className="mt-1 text-2xl font-bold text-indigo-600">{totalSold}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase text-slate-400">Seats Remaining</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{totalAvailable}</p>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Date & Venue</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Seats</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    No events created yet. Click &quot;Add Event&quot; to publish your first event.
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{ev.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        <span className="font-mono">{ev.event_code}</span> ·{" "}
                        <span className="capitalize">{ev.category}</span>
                      </p>
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      <p>{formatEventDate(ev.event_datetime)}</p>
                      <p className="text-xs text-slate-400">{ev.venue}</p>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      {formatCurrency(ev.ticket_price)}
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-semibold text-slate-900">{ev.available_seats}</span>
                      <span className="text-slate-400"> / {ev.total_capacity}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSeatEvent(ev)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Add Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingEvent(ev)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(ev)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreateModal && (
        <EventFormModal
          onClose={() => setShowCreateModal(false)}
          onSaved={(created) => {
            setShowCreateModal(false);
            setNotice(`Created event "${created.name}".`);
            loadEvents();
          }}
        />
      )}

      {editingEvent && (
        <EventFormModal
          event={editingEvent}
          onClose={() => setEditingEvent(null)}
          onSaved={(updated) => {
            setEditingEvent(null);
            setNotice(`Updated event "${updated.name}".`);
            loadEvents();
          }}
        />
      )}

      {seatEvent && (
        <AddSeatsModal
          event={seatEvent}
          onClose={() => setSeatEvent(null)}
          onUpdated={(updated) => {
            setSeatEvent(null);
            setNotice(`Updated seat capacity for "${updated.name}" to ${updated.total_capacity}.`);
            loadEvents();
          }}
        />
      )}
    </div>
  );
}
