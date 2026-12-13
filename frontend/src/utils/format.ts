export const INDIAN_CITIES = [
  "Bengaluru",
  "Mumbai",
  "Delhi",
  "Hyderabad",
  "Pune",
  "Mysuru",
  "Chennai",
  "Goa",
  "Kochi",
  "Kolkata",
  "Ahmedabad",
  "Jaipur",
] as const;

export const INDIAN_CATEGORIES = [
  "Music Festivals",
  "Technology Conferences",
  "Startup and Entrepreneurship Events",
  "Stand-up Comedy",
  "Cultural Festivals",
  "Sports Events",
  "Workshops",
  "Educational Events",
  "Food Festivals",
  "Art and Theatre",
] as const;

export function formatINR(value: string | number): string {
  const numeric = typeof value === "string" ? Number.parseFloat(value) : value;
  if (Number.isNaN(numeric)) {
    return "₹0";
  }
  const hasDecimals = Math.abs(numeric % 1) > 0.001;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(numeric);
}

export function formatIndianDate(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatIndianDateTime(isoString: string): string {
  const date = new Date(isoString);
  const formatted = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
  return `${formatted} IST`;
}

export function isEventStarted(isoString: string): boolean {
  return new Date(isoString).getTime() <= Date.now();
}

export function toDatetimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}
