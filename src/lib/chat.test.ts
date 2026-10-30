import { describe, expect, it } from "vitest";
import { reply } from "./chat";
import { INVENTORY, type Booking } from "./booking";

const CLOCK = { date: "2026-10-30", minutes: 11 * 60 };

describe("counter assistant", () => {
  it("knows Monday is closed", () => {
    const answer = reply("are you open on monday?", CLOCK, []);
    expect(answer.text.toLowerCase()).toContain("monday");
    expect(answer.text.toLowerCase()).toContain("closed");
  });

  it("names the plates with nuts", () => {
    const answer = reply("anything with nuts?", CLOCK, []);
    expect(answer.text).toContain("Pistachio Kouign-amann");
    expect(answer.text).toContain("Date & Walnut Slice");
  });

  it("offers a booking link for a free table", () => {
    const answer = reply("book a table for 2 tomorrow at 7pm", CLOCK, []);
    expect(answer.href).toBe("/book?party=2&date=2026-10-31&time=19:00");
    expect(answer.text).toContain("Saturday");
  });

  it("does not offer a full seating", () => {
    const full: Booking[] = [
      ...Array.from({ length: INVENTORY.two }, (_, index) => occupy(`T${index}`, { two: 1, four: 0, six: 0 }, 2)),
      ...Array.from({ length: INVENTORY.four }, (_, index) => occupy(`F${index}`, { two: 0, four: 1, six: 0 }, 4)),
      occupy("S", { two: 0, four: 0, six: 1 }, 6),
    ];
    const answer = reply("table for 4 tomorrow at 7pm", CLOCK, full);
    expect(answer.text.toLowerCase()).toContain("full");
    expect(answer.href).not.toContain("time=19:00");
  });

  it("asks for the missing piece of a booking", () => {
    const answer = reply("table for two tomorrow", CLOCK, []);
    expect(answer.text.toLowerCase()).toContain("time");
    expect(answer.href).toBeUndefined();
  });
});

function occupy(id: string, tables: Booking["tables"], party: number): Booking {
  return {
    id: `KC-${id}`,
    name: "Guest",
    phone: "9000011111",
    email: "guest@example.com",
    party,
    date: "2026-10-31",
    time: "19:00",
    note: "",
    tables,
    status: "confirmed",
  };
}
