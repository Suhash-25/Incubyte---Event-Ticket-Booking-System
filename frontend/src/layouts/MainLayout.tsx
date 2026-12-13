import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Compass,
  LayoutGrid,
  LogOut,
  Menu,
  ShieldCheck,
  Ticket,
  X,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { INDIAN_CITIES } from "../utils/format";

export function MainLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleLogout() {
    logout();
    setMobileOpen(false);
    navigate("/login");
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? "bg-violet-500/15 text-violet-300 ring-1 ring-inset ring-violet-500/30"
        : "text-slate-300 hover:bg-white/5 hover:text-white"
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#060913] text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060913]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5 text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 text-white shadow-lg shadow-violet-600/25">
                <Ticket className="h-5 w-5" />
              </span>
              <div className="leading-tight">
                <span className="text-lg font-bold tracking-tight">EventHub</span>
                <span className="ml-1.5 rounded-md bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                  India
                </span>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
              <NavLink to="/events" className={navLinkClass}>
                <Compass className="h-4 w-4" />
                Explore Events
              </NavLink>
              <Link
                to="/#categories"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
              >
                <LayoutGrid className="h-4 w-4" />
                Categories
              </Link>
              {user && (
                <NavLink to="/bookings" className={navLinkClass}>
                  <Ticket className="h-4 w-4" />
                  My Bookings
                </NavLink>
              )}
              {user?.role === "ADMIN" && (
                <NavLink to="/admin" className={navLinkClass}>
                  <ShieldCheck className="h-4 w-4" />
                  Admin Dashboard
                </NavLink>
              )}
            </nav>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <div className="text-right">
                  <p className="text-sm font-semibold text-white">{user.full_name}</p>
                  <p className="text-xs text-slate-400">
                    {user.role === "ADMIN" ? "Administrator" : user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:from-violet-500 hover:to-blue-500"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="rounded-lg border border-white/10 p-2 text-slate-300 hover:bg-white/5 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-white/10 bg-[#0B1120] px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-1">
              <NavLink to="/events" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <Compass className="h-4 w-4" />
                Explore Events
              </NavLink>
              {user && (
                <NavLink
                  to="/bookings"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <Ticket className="h-4 w-4" />
                  My Bookings
                </NavLink>
              )}
              {user?.role === "ADMIN" && (
                <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <ShieldCheck className="h-4 w-4" />
                  Admin Dashboard
                </NavLink>
              )}
            </nav>
            <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-4">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out ({user.full_name})
                </button>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-white/10 px-4 py-2.5 text-center text-sm font-medium text-slate-200"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-white/10 bg-[#080D1A]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <Link to="/" className="flex items-center gap-2.5 text-white">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-blue-600">
                  <Ticket className="h-4 w-4 text-white" />
                </span>
                <span className="text-base font-bold tracking-tight">EventHub India</span>
              </Link>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
                Discover concerts, tech summits, cultural festivals, stand-up comedy, and workshops
                across India with instant seat locking and transparent INR pricing.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Explore
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>
                  <Link to="/events" className="hover:text-violet-300">
                    All Upcoming Events
                  </Link>
                </li>
                <li>
                  <Link to="/events?category=Music%20Festivals" className="hover:text-violet-300">
                    Music Festivals
                  </Link>
                </li>
                <li>
                  <Link
                    to="/events?category=Technology%20Conferences"
                    className="hover:text-violet-300"
                  >
                    Technology Conferences
                  </Link>
                </li>
                <li>
                  <Link to="/bookings" className="hover:text-violet-300">
                    My Bookings
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Popular Cities
              </h3>
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-slate-400">
                {INDIAN_CITIES.slice(0, 6).map((city) => (
                  <li key={city}>
                    <Link
                      to={`/events?city=${encodeURIComponent(city)}`}
                      className="hover:text-violet-300"
                    >
                      {city}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
            <p>© {new Date().getFullYear()} EventHub India. Sample catalogue & Demo Payment Mode.</p>
            <p>All prices displayed in Indian Rupees (₹) · Timezone: Asia/Kolkata (IST)</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
