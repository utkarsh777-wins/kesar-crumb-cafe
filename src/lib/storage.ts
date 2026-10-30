import { seedBookings, type Booking } from "./booking";

const STORAGE_KEY = "kesar-crumb-bookings-v1";

export function loadUserBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isBooking);
  } catch {
    return [];
  }
}

export function saveUserBookings(bookings: Booking[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

export function floorBookings(today: string): Booking[] {
  return [...seedBookings(today), ...loadUserBookings()];
}

function isBooking(value: unknown): value is Booking {
  if (!value || typeof value !== "object") return false;
  const booking = value as Partial<Booking>;
  return (
    typeof booking.id === "string" &&
    typeof booking.name === "string" &&
    typeof booking.phone === "string" &&
    typeof booking.date === "string" &&
    typeof booking.time === "string" &&
    typeof booking.party === "number" &&
    (booking.status === "confirmed" || booking.status === "cancelled") &&
    !!booking.tables &&
    typeof booking.tables.two === "number"
  );
}
