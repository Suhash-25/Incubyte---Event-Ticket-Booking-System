import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Info,
  Landmark,
  MapPin,
  ShieldAlert,
  Smartphone,
  Wallet,
  XCircle,
} from "lucide-react";
import { EventImage } from "../components/EventImage";
import { api, ApiError } from "../services/api";
import type { BookingItem, PaymentMethod } from "../types";
import { formatINR, formatIndianDateTime } from "../utils/format";

const PAYMENT_METHODS: { id: PaymentMethod; label: string; icon: typeof Smartphone }[] = [
  { id: "UPI", label: "UPI", icon: Smartphone },
  { id: "DEBIT_CARD", label: "Debit Card", icon: CreditCard },
  { id: "CREDIT_CARD", label: "Credit Card", icon: CreditCard },
  { id: "NET_BANKING", label: "Net Banking", icon: Landmark },
  { id: "WALLET", label: "Wallet", icon: Wallet },
];

export function CheckoutPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const [booking, setBooking] = useState<BookingItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [method, setMethod] = useState<PaymentMethod>("UPI");
  const [upiId, setUpiId] = useState("demo.user@okaxis");
  const [cardLabel, setCardLabel] = useState("4242 •••• •••• 4242 (Test)");
  const [bankName, setBankName] = useState("Demo HDFC NetBanking");
  const [walletName, setWalletName] = useState("Demo PayWallet");
  const [demoOutcome, setDemoOutcome] = useState<"SUCCESSFUL" | "FAILED" | "CANCELLED">(
    "SUCCESSFUL"
  );
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!bookingId) return;
    setLoading(true);
    api
      .getBooking(Number(bookingId))
      .then((item) => setBooking(item))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Booking not found."))
      .finally(() => setLoading(false));
  }, [bookingId]);

  useEffect(() => {
    if (!booking?.expires_at || booking.status !== "PENDING") {
      setSecondsLeft(null);
      return;
    }

    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(booking.expires_at!).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };

    updateTimer();
    const interval = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(interval);
  }, [booking]);

  async function handlePaymentSubmit(e: FormEvent) {
    e.preventDefault();
    if (!booking?.payment) return;
    setPayError(null);

    if (!acceptedTerms) {
      setPayError("Please accept the demo booking terms before proceeding.");
      return;
    }

    if (method === "UPI" && demoOutcome !== "CANCELLED") {
      if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim())) {
        setPayError("Enter a valid demo UPI ID (e.g. demo.user@okaxis).");
        return;
      }
    }

    setSubmitting(true);
    try {
      const updated = await api.processPayment(booking.payment.id, {
        payment_method: method,
        demo_outcome: demoOutcome,
        upi_id: method === "UPI" ? upiId.trim() : undefined,
        failure_reason:
          demoOutcome === "FAILED"
            ? "Simulated bank/UPI decline in Demo Payment Mode"
            : undefined,
      });
      setBooking(updated);
    } catch (err) {
      if (err instanceof ApiError && err.status === 410) {
        const refreshed = await api.getBooking(booking.id).catch(() => null);
        if (refreshed) setBooking(refreshed);
      }
      setPayError(err instanceof ApiError ? err.message : "Payment processing failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-2xl border border-white/10 bg-[#0E1525]" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-white/10 bg-[#0E1525] p-10">
          <p className="text-lg font-semibold text-white">{error || "Checkout session not found"}</p>
          <Link
            to="/events"
            className="mt-5 inline-block rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
          >
            Return to Events
          </Link>
        </div>
      </div>
    );
  }

  const paymentStatus = booking.payment?.status;

  if (booking.status === "CONFIRMED" && paymentStatus === "SUCCESSFUL") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-emerald-500/30 bg-[#0E1525] p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <span className="mt-4 inline-block rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
            Payment Verified · Demo Mode
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-white">Booking Confirmed!</h1>
          <p className="mt-2 text-sm text-slate-400">
            Your seats are locked and confirmed on the server.
          </p>

          <div className="mt-8 space-y-3 rounded-2xl border border-white/10 bg-[#090E1A] p-5 text-left text-sm">
            <div className="flex justify-between">
              <span className="text-slate-400">Booking Reference</span>
              <span className="font-mono font-bold text-violet-300">
                {booking.booking_reference}
              </span>
            </div>
            {booking.payment && (
              <div className="flex justify-between">
                <span className="text-slate-400">Payment Reference</span>
                <span className="font-mono text-slate-200">
                  {booking.payment.payment_reference}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-400">Event</span>
              <span className="font-semibold text-white">{booking.event.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Date & Venue</span>
              <span className="text-right text-slate-200">
                {formatIndianDateTime(booking.event.event_datetime)} · {booking.event.city}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Tickets</span>
              <span className="font-semibold text-white">{booking.tickets}</span>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-3 text-base font-bold text-white">
              <span>Amount Paid</span>
              <span className="text-emerald-400">{formatINR(booking.total_price)}</span>
            </div>
          </div>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/bookings"
              className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white hover:from-violet-500 hover:to-blue-500"
            >
              View My Bookings
            </Link>
            <Link
              to="/events"
              className="rounded-xl border border-white/10 bg-white/5 px-6 py-3 text-sm font-medium text-slate-200 hover:bg-white/10"
            >
              Explore More Events
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (paymentStatus === "FAILED") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-rose-500/30 bg-[#0E1525] p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <XCircle className="h-9 w-9" />
          </div>
          <h1 className="mt-4 text-3xl font-extrabold text-white">Payment Failed</h1>
          <p className="mt-2 text-sm text-rose-300">
            {booking.payment?.failure_reason || "The demo payment could not be completed."}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Booking reference <span className="font-mono">{booking.booking_reference}</span> was not
            confirmed, and your reserved seats have been released back to inventory.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to={`/events/${booking.event_id}`}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white hover:from-violet-500 hover:to-blue-500"
            >
              Retry Payment / Return to Event
            </Link>
            <Link
              to="/events"
              className="rounded-xl border border-white/10 bg-white/5 px-6 py-3 text-sm font-medium text-slate-200 hover:bg-white/10"
            >
              Browse Events
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (booking.status === "CANCELLED" || booking.status === "EXPIRED" || paymentStatus === "CANCELLED") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-amber-500/30 bg-[#0E1525] p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
            <AlertTriangle className="h-9 w-9" />
          </div>
          <h1 className="mt-4 text-3xl font-extrabold text-white">
            {booking.status === "EXPIRED" ? "Reservation Expired" : "Payment Cancelled"}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {booking.status === "EXPIRED"
              ? "Your 10-minute seat hold expired before payment was completed."
              : "You cancelled the demo payment before confirmation."}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            All reserved seats for <span className="font-mono">{booking.booking_reference}</span>{" "}
            have been safely returned to available inventory.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to={`/events/${booking.event_id}`}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white hover:from-violet-500 hover:to-blue-500"
            >
              Book Again
            </Link>
            <Link
              to="/events"
              className="rounded-xl border border-white/10 bg-white/5 px-6 py-3 text-sm font-medium text-slate-200 hover:bg-white/10"
            >
              Return to Events
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const minutes = secondsLeft !== null ? Math.floor(secondsLeft / 60) : 10;
  const seconds = secondsLeft !== null ? secondsLeft % 60 : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <p className="text-sm font-bold text-amber-200">DEMO PAYMENT MODE</p>
            <p className="text-xs text-amber-200/80">
              No real payment gateway is connected. Use fictional test details only — never enter
              real card numbers, CVV, or banking credentials.
            </p>
          </div>
        </div>

        {secondsLeft !== null && (
          <div className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-amber-400/30 bg-[#090E1A] px-3.5 py-2 text-sm font-semibold text-amber-300">
            <Clock className="h-4 w-4" />
            Hold expires in {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handlePaymentSubmit}
          className="space-y-6 rounded-2xl border border-white/10 bg-[#0E1525] p-6 sm:p-8 lg:col-span-7"
        >
          <div>
            <h1 className="text-2xl font-bold text-white">Select Payment Method</h1>
            <p className="mt-1 text-sm text-slate-400">
              Booking Ref:{" "}
              <span className="font-mono font-semibold text-violet-300">
                {booking.booking_reference}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {PAYMENT_METHODS.map((item) => {
              const Icon = item.icon;
              const active = method === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMethod(item.id)}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-3 text-xs font-semibold transition ${
                    active
                      ? "border-violet-500 bg-violet-500/15 text-white shadow-lg shadow-violet-950/30"
                      : "border-white/10 bg-[#090E1A] text-slate-400 hover:border-white/20 hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-white/10 bg-[#090E1A] p-5">
            {method === "UPI" && (
              <div>
                <label htmlFor="demo-upi" className="block text-sm font-medium text-slate-200">
                  Demo UPI ID (Fictional)
                </label>
                <input
                  id="demo-upi"
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="demo.user@okaxis"
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0E1525] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                />
                <p className="mt-2 text-xs text-slate-400">
                  Format validated server-side (e.g., <span className="font-mono">demo.user@okaxis</span>).
                  Does not connect to real NPCI/UPI networks.
                </p>
              </div>
            )}

            {(method === "DEBIT_CARD" || method === "CREDIT_CARD") && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-slate-200">
                  Simulated {method === "DEBIT_CARD" ? "Debit" : "Credit"} Card (Test Token)
                </p>
                <input
                  type="text"
                  aria-label="Simulated test card"
                  value={cardLabel}
                  onChange={(e) => setCardLabel(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0E1525] px-3.5 py-2.5 text-sm font-mono text-slate-200 focus:border-violet-500 focus:outline-none"
                />
                <p className="text-xs text-slate-400">
                  Fictional test card placeholder only. Card details are never transmitted to or
                  stored in the database.
                </p>
              </div>
            )}

            {method === "NET_BANKING" && (
              <div>
                <label htmlFor="demo-bank" className="block text-sm font-medium text-slate-200">
                  Select Simulated Bank
                </label>
                <select
                  id="demo-bank"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0E1525] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                >
                  <option>Demo HDFC NetBanking</option>
                  <option>Demo SBI NetBanking</option>
                  <option>Demo ICICI NetBanking</option>
                  <option>Demo Axis NetBanking</option>
                </select>
              </div>
            )}

            {method === "WALLET" && (
              <div>
                <label htmlFor="demo-wallet" className="block text-sm font-medium text-slate-200">
                  Select Simulated Wallet
                </label>
                <select
                  id="demo-wallet"
                  value={walletName}
                  onChange={(e) => setWalletName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0E1525] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                >
                  <option>Demo PayWallet</option>
                  <option>Demo UPI Lite Wallet</option>
                </select>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-300">
              <Info className="h-4 w-4" />
              Demo Outcome Scenario (Server-Verified)
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(
                [
                  { value: "SUCCESSFUL", label: "Simulate Success" },
                  { value: "FAILED", label: "Simulate Failure" },
                  { value: "CANCELLED", label: "Cancel Payment" },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    demoOutcome === opt.value
                      ? "border-violet-500 bg-violet-500/20 text-white"
                      : "border-white/10 bg-[#090E1A] text-slate-400"
                  }`}
                >
                  <input
                    type="radio"
                    name="demo-outcome"
                    value={opt.value}
                    checked={demoOutcome === opt.value}
                    onChange={() => setDemoOutcome(opt.value)}
                    className="accent-violet-500"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-400">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#090E1A] accent-violet-600"
            />
            <span>
              I understand this is a simulated Demo Payment checkout. Bookings are confirmed only
              after server-side verification, and failed/cancelled payments release held seats
              immediately.
            </span>
          </label>

          {payError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
            >
              {payError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:from-violet-500 hover:to-blue-500 disabled:opacity-60"
          >
            {submitting
              ? "Verifying with Server..."
              : demoOutcome === "CANCELLED"
              ? "Cancel Demo Payment & Release Seats"
              : `Complete Demo Payment · ${formatINR(booking.total_price)}`}
          </button>
        </form>

        <aside className="h-fit space-y-5 rounded-2xl border border-white/10 bg-[#0E1525] p-6 lg:col-span-5">
          <h2 className="text-lg font-bold text-white">Order Summary</h2>

          <div className="overflow-hidden rounded-xl border border-white/10 bg-[#090E1A]">
            <EventImage
              src={booking.event.image_url}
              alt={booking.event.name}
              category={booking.event.category}
              className="h-36 w-full"
            />
            <div className="space-y-1.5 p-4">
              <p className="text-base font-bold text-white">{booking.event.name}</p>
              <p className="flex items-center gap-1.5 text-xs text-slate-400">
                <Calendar className="h-3.5 w-3.5 text-violet-400" />
                {formatIndianDateTime(booking.event.event_datetime)}
              </p>
              <p className="flex items-center gap-1.5 text-xs text-slate-400">
                <MapPin className="h-3.5 w-3.5 text-blue-400" />
                {booking.event.venue}
              </p>
              <p className="flex items-center gap-1.5 text-xs text-slate-400">
                <Building2 className="h-3.5 w-3.5 text-emerald-400" />
                {booking.event.city}, India
              </p>
            </div>
          </div>

          <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#090E1A] p-4 text-sm">
            <div className="flex justify-between text-slate-300">
              <span>Ticket price</span>
              <span>{formatINR(booking.unit_price)}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Quantity</span>
              <span>{booking.tickets}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Subtotal</span>
              <span>{formatINR(booking.total_price)}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Convenience fee</span>
              <span className="text-emerald-400">₹0</span>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-3 text-lg font-extrabold text-white">
              <span>Total</span>
              <span>{formatINR(booking.total_price)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
