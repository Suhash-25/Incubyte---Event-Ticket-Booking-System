import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, PlusCircle, Search, Trash2 } from "lucide-react";
import { AddSeatsModal } from "../components/AddSeatsModal";
import { EventFormModal } from "../components/EventFormModal";
import { EventImage } from "../components/EventImage";
import { api, ApiError } from "../services/api";
import type { AdminStats, EventItem } from "../types";
import { formatINR, formatIndianDateTime, isEventStarted } from "../utils/format";

export function AdminDashboardPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatEvent, setSeatEvent] = useState<EventItem | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [eventsRes, statsRes] = await Promise.all([
        api.listEvents({ include_past: true, page: 1, page_size: 100 }),
        api.getAdminStats(),
      ]);
      setEvents(eventsRes.items);
      setStats(statsRes);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load admin dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleDelete(event: EventItem) {
    setError(null);
    setNotice(null);
    try {
      await api.deleteEvent(event.id);
      setNotice(`Deleted event "${event.name}".`);
      loadDashboard();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete event.");
    }
  }

  const filteredEvents = events.filter((ev) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      ev.name.toLowerCase().includes(q) ||
      ev.city.toLowerCase().includes(q) ||
      ev.event_code.toLowerCase().includes(q) ||
      ev.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage Indian event listings, pricing (₹), and real-time seat inventory
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:from-violet-500 hover:to-blue-500"
        >
          <Plus className="h-4 w-4" />
          Add Event
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-[#0E1525] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Total Events</p>
          <p className="mt-1.5 text-3xl font-extrabold text-white">
            {stats?.total_events ?? events.length}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#0E1525] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Upcoming Events
          </p>
          <p className="mt-1.5 text-3xl font-extrabold text-violet-400">
            {stats?.upcoming_events ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#0E1525] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Confirmed Bookings
          </p>
          <p className="mt-1.5 text-3xl font-extrabold text-blue-400">
            {stats?.total_bookings ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#0E1525] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Available Seats
          </p>
          <p className="mt-1.5 text-3xl font-extrabold text-emerald-400">
            {stats?.available_seats ?? 0}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0E1525] px-4 py-3">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          type="text"
          aria-label="Filter admin events"
          placeholder="Search by event name, code, city, or category..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
        />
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

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0E1525] shadow-xl">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10 text-left text-sm">
            <thead className="bg-[#090E1A] text-xs font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-4">Event</th>
                <th className="px-5 py-4">City & Schedule</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Price</th>
                <th className="px-5 py-4">Seats</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                    Loading events...
                  </td>
                </tr>
              ) : filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                    No matching events found.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((ev) => {
                  const started = isEventStarted(ev.event_datetime);
                  const soldOut = ev.available_seats <= 0;
                  const statusLabel = started ? "Past" : soldOut ? "Sold Out" : "Upcoming";
                  const statusStyle = started
                    ? "bg-slate-500/15 text-slate-400"
                    : soldOut
                    ? "bg-rose-500/15 text-rose-300"
                    : "bg-emerald-500/15 text-emerald-300";

                  return (
                    <tr key={ev.id} className="transition hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <EventImage
                            src={ev.image_url}
                            alt={ev.name}
                            category={ev.category}
                            className="h-11 w-14 shrink-0 rounded-lg"
                          />
                          <div>
                            <p className="font-semibold text-white">{ev.name}</p>
                            <p className="text-xs text-slate-400">
                              <span className="font-mono">{ev.event_code}</span> · {ev.category}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-slate-300">
                        <p className="font-medium text-white">{ev.city}</p>
                        <p className="text-xs text-slate-400">
                          {formatIndianDateTime(ev.event_datetime)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle}`}
                        >
                          {statusLabel}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-bold text-white">
                        {formatINR(ev.ticket_price)}
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-semibold text-white">{ev.available_seats}</span>
                        <span className="text-slate-500"> / {ev.total_capacity}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSeatEvent(ev)}
                            className="inline-flex items-center gap-1 rounded-lg border border-violet-500/30 bg-violet-500/10 px-2.5 py-1.5 text-xs font-semibold text-violet-300 hover:bg-violet-500/20"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            Add Seats
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingEvent(ev)}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(ev)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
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
            loadDashboard();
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
            loadDashboard();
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
            loadDashboard();
          }}
        />
      )}
    </div>
  );
}
