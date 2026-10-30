import { describe, expect, it } from "vitest";
import {
  assignTables,
  cancelBooking,
  confirmBooking,
  evaluateBooking,
  normalizePhone,
  tablesRemaining,
  type Booking,
  type BookingRequest,
} from "./booking";
import { rules } from "./content";

const NOW = { date: "2026-10-30", minutes: 10 * 60 };

function request(overrides: Partial<BookingRequest> = {}): BookingRequest {
  return {
    name: "Asha Rao",
    phone: "98450 12345",
    email: "asha@example.com",
    party: 2,
    date: "2026-10-31",
    time: "19:00",
    note: "",
    ...overrides,
  };
}

function held(overrides: Partial<Booking> & Pick<Booking, "tables" | "time" | "date" | "party">): Booking {
  return {
    id: overrides.id ?? "KC-HELD",
    name: "Guest",
    phone: "9000011111",
    email: "guest@example.com",
    note: "",
    status: "confirmed",
    ...overrides,
  };
}

describe("table assignment", () => {
  it("prefers the smallest fitting table", () => {
    expect(assignTables(rules.inventory, 2, rules.maxParty)).toEqual({ two: 1, four: 0, six: 0 });
    expect(assignTables(rules.inventory, 4, rules.maxParty)).toEqual({ two: 0, four: 1, six: 0 });
    expect(assignTables(rules.inventory, 6, rules.maxParty)).toEqual({ two: 0, four: 0, six: 1 });
  });

  it("combines tables when one table cannot hold the party", () => {
    expect(assignTables({ two: 1, four: 1, six: 1 }, 8, rules.maxParty)).toEqual({ two: 1, four: 0, six: 1 });
    expect(assignTables({ two: 1, four: 0, six: 0 }, 3, rules.maxParty)).toBeNull();
  });

  it("treats overlapping seatings as occupied", () => {
    const bookings = [
      held({ date: "2026-10-31", time: "19:00", party: 4, tables: { two: 0, four: 1, six: 0 } }),
      held({ id: "KC-LATE", date: "2026-10-31", time: "19:30", party: 2, tables: { two: 1, four: 0, six: 0 } }),
    ];
    expect(tablesRemaining(bookings, "2026-10-31", "19:00", rules)).toEqual({
      two: rules.inventory.two - 1,
      four: rules.inventory.four - 1,
      six: rules.inventory.six,
    });
  });
});

describe("confirmBooking", () => {
  it("confirms an open Saturday seating and normalises the phone", () => {
    const result = confirmBooking([], request(), NOW, rules, () => 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.booking.phone).toBe("9845012345");
    expect(result.booking.id.startsWith("KC-")).toBe(true);
    expect(result.booking.tables).toEqual({ two: 1, four: 0, six: 0 });
  });

  it("accepts a +91 mobile number", () => {
    expect(normalizePhone("+91 98450 12345")).toBe("9845012345");
  });

  it("refuses a seating that would run past closing", () => {
    expect(rules.lastSeatingMinutes).toBe(20 * 60 + 30);
    expect(evaluateBooking([], request({ time: "21:00" }), NOW, rules).ok).toBe(false);
  });

  it("allows a booking with no email and still checks a bad one", () => {
    expect(confirmBooking([], request({ email: "" }), NOW, rules, () => 0).ok).toBe(true);
    const bad = evaluateBooking([], request({ email: "not-an-email" }), NOW, rules);
    expect(bad.ok).toBe(false);
  });

  it("allows one confirmed booking per phone per day", () => {
    const first = confirmBooking([], request(), NOW, rules, () => 0);
    if (!first.ok) throw new Error("expected first booking");
    const later = evaluateBooking([first.booking], request({ time: "12:00" }), NOW, rules);
    expect(later.ok).toBe(false);
  });

  it("does not promise to email the reference", () => {
    const result = evaluateBooking([], request({ email: "not-an-email" }), NOW, rules);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason.toLowerCase()).not.toContain("send");
  });

  it("refuses the closed day, a past seating, and a second overlapping hold", () => {
    expect(evaluateBooking([], request({ date: "2026-11-02" }), NOW, rules).ok).toBe(false);
    expect(evaluateBooking([], request({ date: "2026-10-30", time: "09:00" }), NOW, rules).ok).toBe(false);
    const first = confirmBooking([], request(), NOW, rules, () => 0);
    if (!first.ok) throw new Error("expected first booking");
    const second = evaluateBooking([first.booking], request({ name: "Asha Again" }), NOW, rules);
    expect(second.ok).toBe(false);
    if (second.ok) return;
    expect(second.reason).toContain(first.booking.id);
  });

  it("refuses a party that no longer fits", () => {
    const full = [
      ...Array.from({ length: rules.inventory.two }, (_, index) =>
        held({ id: `KC-T${index}`, date: "2026-10-31", time: "19:00", party: 2, tables: { two: 1, four: 0, six: 0 } }),
      ),
      ...Array.from({ length: rules.inventory.four }, (_, index) =>
        held({ id: `KC-F${index}`, date: "2026-10-31", time: "19:00", party: 4, tables: { two: 0, four: 1, six: 0 } }),
      ),
      ...Array.from({ length: rules.inventory.six }, (_, index) =>
        held({ id: `KC-S${index}`, date: "2026-10-31", time: "19:00", party: 6, tables: { two: 0, four: 0, six: 1 } }),
      ),
    ];
    expect(evaluateBooking(full, request({ party: 2 }), NOW, rules).ok).toBe(false);
  });
});

describe("cancelBooking", () => {
  it("releases a table only when the reference and phone match", () => {
    const made = confirmBooking([], request(), NOW, rules, () => 0);
    if (!made.ok) throw new Error("expected booking");
    expect(cancelBooking([made.booking], made.booking.id, "9999999999").ok).toBe(false);
    const cancelled = cancelBooking([made.booking], made.booking.id.toLowerCase(), "+91 9845012345");
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;
    expect(cancelled.booking.status).toBe("cancelled");
    expect(tablesRemaining([cancelled.booking], "2026-10-31", "19:00", rules)).toEqual(rules.inventory);
  });
});
