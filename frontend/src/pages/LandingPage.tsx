import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  Cpu,
  Flame,
  GraduationCap,
  MapPin,
  Mic2,
  Music,
  Palette,
  Rocket,
  Search,
  Sparkles,
  Trophy,
  Utensils,
  Wrench,
} from "lucide-react";
import { EventCard } from "../components/EventCard";
import { api } from "../services/api";
import type { EventItem } from "../types";
import { INDIAN_CITIES } from "../utils/format";

const CATEGORY_CARDS = [
  { name: "Music Festivals", icon: Music, accent: "from-violet-600/20 to-fuchsia-600/10 text-violet-300" },
  { name: "Technology Conferences", icon: Cpu, accent: "from-blue-600/20 to-indigo-600/10 text-blue-300" },
  { name: "Stand-up Comedy", icon: Mic2, accent: "from-amber-600/20 to-rose-600/10 text-amber-300" },
  { name: "Cultural Festivals", icon: Sparkles, accent: "from-purple-600/20 to-pink-600/10 text-purple-300" },
  { name: "Food Festivals", icon: Utensils, accent: "from-orange-600/20 to-amber-600/10 text-orange-300" },
  { name: "Startup and Entrepreneurship Events", icon: Rocket, accent: "from-cyan-600/20 to-blue-600/10 text-cyan-300" },
  { name: "Workshops", icon: Wrench, accent: "from-emerald-600/20 to-teal-600/10 text-emerald-300" },
  { name: "Art and Theatre", icon: Palette, accent: "from-rose-600/20 to-purple-600/10 text-rose-300" },
  { name: "Sports Events", icon: Trophy, accent: "from-lime-600/20 to-emerald-600/10 text-lime-300" },
  { name: "Educational Events", icon: GraduationCap, accent: "from-sky-600/20 to-indigo-600/10 text-sky-300" },
];

export function LandingPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .listEvents({ page: 1, page_size: 12 })
      .then((res) => setEvents(res.items))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  function handleHeroSearch(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("name", query.trim());
    if (city) params.set("city", city);
    navigate(`/events${params.toString() ? `?${params.toString()}` : ""}`);
  }

  const featured = events.filter((e) => e.is_featured).slice(0, 3);
  const trending = events.filter((e) => e.is_trending).slice(0, 3);
  const upcoming = events.slice(0, 6);

  return (
    <div className="pb-16">
      <section className="relative overflow-hidden border-b border-white/10 bg-[#070C1A]">
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-16 h-96 w-96 rounded-full bg-blue-600/15 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 text-xs font-semibold text-violet-300">
              <Sparkles className="h-3.5 w-3.5" />
              Live Across 12+ Indian Cities
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Discover Experiences.{" "}
              <span className="bg-gradient-to-r from-violet-400 via-fuchsia-300 to-blue-400 bg-clip-text text-transparent">
                Create Memories.
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Book verified seats for music festivals, developer summits, stand-up comedy, cultural
              nights, and food carnivals across India with instant reservation locking and clear INR
              pricing.
            </p>
          </div>

          <form
            onSubmit={handleHeroSearch}
            className="mt-9 flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#0E1525]/90 p-3 shadow-2xl shadow-black/40 backdrop-blur md:flex-row md:items-center"
          >
            <div className="flex flex-1 items-center gap-3 rounded-xl bg-[#090E1A] px-4 py-3">
              <Search className="h-5 w-5 shrink-0 text-slate-400" />
              <input
                type="text"
                aria-label="Search events by name"
                placeholder="Search Bengaluru Tech Summit, Goa Music Festival, Comedy..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2.5 rounded-xl bg-[#090E1A] px-4 py-3 md:w-56">
              <MapPin className="h-5 w-5 shrink-0 text-violet-400" />
              <select
                aria-label="Select Indian city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full bg-[#090E1A] text-sm text-white focus:outline-none"
              >
                <option value="">All Cities</option>
                {INDIAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:from-violet-500 hover:to-blue-500"
            >
              Explore Events
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Browse by Category</h2>
            <p className="mt-1 text-sm text-slate-400">
              Curated experiences tailored to what you love
            </p>
          </div>
          <Link
            to="/events"
            className="hidden items-center gap-1 text-sm font-semibold text-violet-400 hover:text-violet-300 sm:inline-flex"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORY_CARDS.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                to={`/events?category=${encodeURIComponent(cat.name)}`}
                className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#0E1525] p-3.5 transition hover:border-violet-500/40 hover:bg-[#131C31]"
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${cat.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="line-clamp-2 text-xs font-semibold text-slate-200 group-hover:text-white">
                  {cat.name}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">Featured Events</h2>
              <p className="mt-1 text-sm text-slate-400">
                Handpicked flagship festivals and conferences across India
              </p>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-1 text-sm font-semibold text-violet-400 hover:text-violet-300"
            >
              Explore all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      )}

      {trending.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Flame className="h-6 w-6 text-amber-400" />
            <h2 className="text-2xl font-bold text-white">Trending Now</h2>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            High-demand events filling up fast this month
          </p>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {trending.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Upcoming Events</h2>
            <p className="mt-1 text-sm text-slate-400">
              Reserve your seats before they sell out
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1 text-sm font-semibold text-violet-400 hover:text-violet-300"
          >
            See full schedule <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-2xl border border-white/10 bg-[#0E1525]"
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-white">Popular Cities in India</h2>
        <p className="mt-1 text-sm text-slate-400">
          Jump straight into live events happening near you
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {INDIAN_CITIES.map((c) => (
            <Link
              key={c}
              to={`/events?city=${encodeURIComponent(c)}`}
              className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#0E1525] px-4 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-violet-500/40 hover:bg-[#131C31] hover:text-white"
            >
              <Building2 className="h-4 w-4 shrink-0 text-violet-400" />
              <span className="truncate">{c}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
