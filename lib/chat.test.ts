import { describe, expect, it } from "vitest";
import { rules, cafe, menuPrices } from "./content";
import { detectLanguage, reply } from "./chat";
import { pricesAreGrounded } from "./llm-guard";
import type { Booking } from "./booking";

const CLOCK = { date: "2026-10-30", minutes: 11 * 60 };

function answer(message: string, bookings: Booking[] = []) {
  return reply(message, CLOCK, bookings, rules, "en", cafe);
}

describe("counter languages", () => {
  it("detects Devanagari as Hindi and Gurmukhi as Punjabi", () => {
    expect(detectLanguage("कल शाम 7 बजे", "en")).toBe("hi");
    expect(detectLanguage("ਕੱਲ੍ਹ ਸ਼ਾਮ", "en")).toBe("pa");
    expect(detectLanguage("tomorrow", "hi")).toBe("hi");
  });

  it("answers a Hindi hours question in Devanagari", () => {
    const result = answer("क्या सोमवार को खुला है?");
    expect(result.language).toBe("hi");
    expect(result.text).toMatch(/[\u0900-\u097F]/);
    expect(result.text).toContain("बंद");
    expect(pricesAreGrounded(result.text, menuPrices())).toBe(true);
  });

  it("answers a Punjabi nut question in Gurmukhi and only with menu prices", () => {
    const result = answer("ਮੇਵੇ ਕਿਹੜੀ ਚੀਜ਼ ਵਿੱਚ ਹਨ?");
    expect(result.language).toBe("pa");
    expect(result.text).toMatch(/[\u0A00-\u0A7F]/);
    expect(result.text).toContain("ਪਿਸਤਾ ਕੂਇਨ-ਅਮਾਨ");
    expect(pricesAreGrounded(result.text, menuPrices())).toBe(true);
  });

  it("offers a Hindi booking link without inventing a price", () => {
    const result = answer("कल शाम 7 बजे 2 लोगों के लिए मेज");
    expect(result.language).toBe("hi");
    expect(result.href).toBe("/book?party=2&date=2026-10-31&time=19:00");
    expect(result.text).toMatch(/[\u0900-\u097F]/);
    expect(pricesAreGrounded(result.text, menuPrices())).toBe(true);
  });

  it("offers a Punjabi booking link", () => {
    const result = answer("ਕੱਲ੍ਹ ਸ਼ਾਮ 7 ਵਜੇ 2 ਲੋਕਾਂ ਲਈ ਮੇਜ਼");
    expect(result.language).toBe("pa");
    expect(result.href).toBe("/book?party=2&date=2026-10-31&time=19:00");
    expect(result.text).toMatch(/[\u0A00-\u0A7F]/);
  });

  it("keeps the English booking path and does not invent a missing dish", () => {
    expect(answer("book a table for 2 tomorrow at 7pm").href).toBe("/book?party=2&date=2026-10-31&time=19:00");
    const missing = answer("how much is the truffle pizza?");
    expect(missing.text.toLowerCase()).toContain("not on the counter");
    expect(missing.text).not.toMatch(/₹/);
  });

  it("names Phagwara when asked where the café is", () => {
    expect(answer("where are you?").text).toContain("Phagwara");
    expect(answer("पता क्या है?").text).toContain("Phagwara");
  });
});
