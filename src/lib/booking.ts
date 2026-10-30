import {
  addDays,
  isClosedDay,
  parseMinutes,
  seatingSlots,
  SEATING_MINUTES,
  type Clock,
} from "./time";

export type TableCounts = { two: number; four: number; six: number };

export const INVENTORY: TableCounts = { two: 6, four: 3, six: 1 };
export const MAX_PARTY = 8;
export const BOOKING_HORIZON_DAYS = 21;

export type Booking = {
  id: string;
  name: string;
  phone: string;
  email: string;
  party: number;
  date: string;
  time: string;
  note: string;
  tables: TableCounts;
  status: "confirmed" | "cancelled";
};

export type BookingRequest = {
  name: string;
  phone: string;
  email: string;
  party: number;
  date: string;
  time: string;
  note: string;
};

export type BookingFailure = { ok: false; reason: string };
export type BookingAcceptance = { ok: true; tables: TableCounts };

const REFERENCE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export function makeReference(rand: () => number = Math.random): string {
  let code = "KC-";
  for (let index = 0; index < 4; index += 1) {
    code += REFERENCE_ALPHABET[Math.floor(rand() * REFERENCE_ALPHABET.length)];
  }
  return code;
}

export function seatsOverlap(a: string, b: string): boolean {
  const startA = parseMinutes(a);
  const startB = parseMinutes(b);
  return startA < startB + SEATING_MINUTES && startB < startA + SEATING_MINUTES;
}

export function tablesRemaining(bookings: Booking[], date: string, time: string): TableCounts {
  const used: TableCounts = { two: 0, four: 0, six: 0 };
  for (const booking of bookings) {
    if (booking.status !== "confirmed" || booking.date !== date || !seatsOverlap(booking.time, time)) {
      continue;
    }
    used.two += booking.tables.two;
    used.four += booking.tables.four;
    used.six += booking.tables.six;
  }
  return {
    two: Math.max(0, INVENTORY.two - used.two),
    four: Math.max(0, INVENTORY.four - used.four),
    six: Math.max(0, INVENTORY.six - used.six),
  };
}

export function seatsRemaining(tables: TableCounts): number {
  return tables.two * 2 + tables.four * 4 + tables.six * 6;
}

export function assignTables(remaining: TableCounts, party: number): TableCounts | null {
  if (!Number.isInteger(party) || party < 1 || party > MAX_PARTY) return null;
  let best: { tables: TableCounts; waste: number; count: number } | null = null;
  for (let six = 0; six <= remaining.six; six += 1) {
    for (let four = 0; four <= remaining.four; four += 1) {
      for (let two = 0; two <= remaining.two; two += 1) {
        const count = six + four + two;
        if (count === 0 || count > 3) continue;
        const seats = six * 6 + four * 4 + two * 2;
        if (seats < party) continue;
        const waste = seats - party;
        if (!best || waste < best.waste || (waste === best.waste && count < best.count)) {
          best = { tables: { two, four, six }, waste, count };
        }
      }
    }
  }
  return best?.tables ?? null;
}

export function nearbyOpenings(
  bookings: Booking[],
  date: string,
  time: string,
  party: number,
  limit = 3,
): string[] {
  const slots = seatingSlots();
  const index = slots.indexOf(time);
  const ordered: string[] = [];
  const start = index === -1 ? 0 : index;
  for (let distance = 1; distance < slots.length; distance += 1) {
    if (start - distance >= 0) ordered.push(slots[start - distance]);
    if (start + distance < slots.length) ordered.push(slots[start + distance]);
  }
  if (index === -1) ordered.unshift(...slots);
  return ordered
    .filter((slot) => assignTables(tablesRemaining(bookings, date, slot), party))
    .slice(0, limit);
}

export function evaluateBooking(
  bookings: Booking[],
  request: BookingRequest,
  now: Clock,
): BookingAcceptance | BookingFailure {
  const name = request.name.trim();
  if (name.length < 2) {
    return { ok: false, reason: "Add the name the table should be held under." };
  }
  const phone = normalizePhone(request.phone);
  if (!/^\d{10}$/.test(phone)) {
    return { ok: false, reason: "Use a 10-digit mobile number so we can hold the table." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(request.email.trim())) {
    return { ok: false, reason: "Add an email and we'll send the reference there too." };
  }
  if (!Number.isInteger(request.party) || request.party < 1 || request.party > MAX_PARTY) {
    return { ok: false, reason: "We can seat 1 to 8. For a larger party, call the café." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(request.date)) {
    return { ok: false, reason: "Pick a date." };
  }
  if (isClosedDay(request.date)) {
    return { ok: false, reason: "The café is closed on Mondays." };
  }
  if (!seatingSlots().includes(request.time)) {
    return { ok: false, reason: "Seatings are every half hour from 8:00 am to 9:00 pm." };
  }
  if (request.date < now.date) {
    return { ok: false, reason: "That date has already passed." };
  }
  if (request.date > addDays(now.date, BOOKING_HORIZON_DAYS)) {
    return { ok: false, reason: "The book opens 21 days ahead." };
  }
  if (request.date === now.date && parseMinutes(request.time) <= now.minutes) {
    return { ok: false, reason: "That seating has already started. Pick a later one." };
  }
  const clash = bookings.find(
    (booking) =>
      booking.status === "confirmed" &&
      !booking.id.startsWith("SEED-") &&
      normalizePhone(booking.phone) === phone &&
      booking.date === request.date &&
      seatsOverlap(booking.time, request.time),
  );
  if (clash) {
    return { ok: false, reason: `This number already has ${clash.id} around that time.` };
  }
  const tables = assignTables(tablesRemaining(bookings, request.date, request.time), request.party);
  if (!tables) {
    return { ok: false, reason: "That seating is full for a party your size." };
  }
  return { ok: true, tables };
}

export function confirmBooking(
  bookings: Booking[],
  request: BookingRequest,
  now: Clock,
  rand: () => number = Math.random,
): { ok: true; booking: Booking } | BookingFailure {
  const verdict = evaluateBooking(bookings, request, now);
  if (!verdict.ok) return verdict;
  return {
    ok: true,
    booking: {
      id: makeReference(rand),
      name: request.name.trim(),
      phone: normalizePhone(request.phone),
      email: request.email.trim(),
      party: request.party,
      date: request.date,
      time: request.time,
      note: request.note.trim(),
      tables: verdict.tables,
      status: "confirmed",
    },
  };
}

export function cancelBooking(
  bookings: Booking[],
  reference: string,
  phone: string,
): { ok: true; booking: Booking } | BookingFailure {
  const id = reference.trim().toUpperCase();
  const found = bookings.find((booking) => booking.id.toUpperCase() === id);
  if (!found || found.id.startsWith("SEED-")) {
    return { ok: false, reason: "No booking under that reference." };
  }
  if (normalizePhone(found.phone) !== normalizePhone(phone)) {
    return { ok: false, reason: "That reference doesn't match this mobile number." };
  }
  if (found.status === "cancelled") {
    return { ok: false, reason: "That table has already been released." };
  }
  return { ok: true, booking: { ...found, status: "cancelled" } };
}

export function seedBookings(today: string): Booking[] {
  const seeds: Booking[] = [];
  let cursor = today;
  for (let day = 0; day < 18 && seeds.length < 40; day += 1) {
    if (!isClosedDay(cursor)) {
      seeds.push(floorHold(cursor, "13:00", 2, { two: 1, four: 0, six: 0 }, "a"));
      seeds.push(floorHold(cursor, "13:00", 2, { two: 1, four: 0, six: 0 }, "b"));
      seeds.push(floorHold(cursor, "19:00", 2, { two: 1, four: 0, six: 0 }, "c"));
      seeds.push(floorHold(cursor, "19:00", 4, { two: 0, four: 1, six: 0 }, "d"));
      seeds.push(floorHold(cursor, "19:30", 2, { two: 1, four: 0, six: 0 }, "e"));
    }
    cursor = addDays(cursor, 1);
  }
  return seeds;
}

function floorHold(date: string, time: string, party: number, tables: TableCounts, suffix: string): Booking {
  return {
    id: `SEED-${date}-${time}-${suffix}`,
    name: "Floor hold",
    phone: "9000000000",
    email: "floor@kesarandcrumb.cafe",
    party,
    date,
    time,
    note: "",
    tables,
    status: "confirmed",
  };
}
