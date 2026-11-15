import { describe, expect, it } from "vitest";
import {
  cafe,
  weekHours,
  visitHeading,
  VISIT_COPY_KEYS,
  VISIT_TIP_KEYS,
  type Language,
} from "./content";

const LANGUAGES: Language[] = ["en", "hi", "pa"];

describe("visit copy localization", () => {
  it("has en, hi, and pa values for every string used on /visit", () => {
    for (const key of VISIT_COPY_KEYS) {
      const entry = cafe.notes[key];
      expect(entry, `Expected cafe.notes to contain an entry for "${key}"`).toBeDefined();
      for (const lang of LANGUAGES) {
        const val = entry[lang];
        expect(typeof val, `Expected ${key}.${lang} to be a string`).toBe("string");
        expect(val.trim().length, `Expected ${key}.${lang} to be non-empty`).toBeGreaterThan(0);
      }
    }
  });

  it("has en, hi, and pa values for every tip note used in the visit list", () => {
    for (const key of VISIT_TIP_KEYS) {
      const entry = cafe.notes[key];
      expect(entry, `Expected cafe.notes to contain tip note for "${key}"`).toBeDefined();
      for (const lang of LANGUAGES) {
        expect(entry[lang]?.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("contains natural Hindi and Punjabi text in localized copy", () => {
    const devanagariRegex = /[\u0900-\u097F]/;
    const gurmukhiRegex = /[\u0A00-\u0A7F]/;

    for (const key of VISIT_COPY_KEYS) {
      const entry = cafe.notes[key];
      expect(devanagariRegex.test(entry.hi), `Expected ${key}.hi to contain Devanagari`).toBe(true);
      expect(gurmukhiRegex.test(entry.pa), `Expected ${key}.pa to contain Gurmukhi`).toBe(true);
    }
  });

  it("formats seating copy using the {minutes} template and cafe seatingMinutes", () => {
    for (const lang of LANGUAGES) {
      expect(cafe.notes.seating[lang]).toContain("{minutes}");
      const formatted = cafe.notes.seating[lang].replace("{minutes}", String(cafe.service.seatingMinutes));
      expect(formatted).toContain(String(cafe.service.seatingMinutes));
    }
    expect(cafe.notes.seating.en.replace("{minutes}", String(cafe.service.seatingMinutes))).toBe("A seating lasts 90 minutes.");
    expect(cafe.notes.seating.hi.replace("{minutes}", String(cafe.service.seatingMinutes))).toBe("एक सीटिंग 90 मिनट की होती है।");
    expect(cafe.notes.seating.pa.replace("{minutes}", String(cafe.service.seatingMinutes))).toBe("ਇੱਕ ਸੀਟਿੰਗ 90 ਮਿੰਟ ਦੀ ਹੁੰਦੀ ਹੈ।");
  });

  it("builds the visit heading from localized road and city values", () => {
    expect(cafe.location.roadLocalized).toBeDefined();
    expect(cafe.location.cityLocalized).toBeDefined();

    for (const lang of LANGUAGES) {
      expect(cafe.location.roadLocalized[lang].trim().length).toBeGreaterThan(0);
      expect(cafe.location.cityLocalized[lang].trim().length).toBeGreaterThan(0);
    }

    expect(visitHeading(cafe, "en")).toBe("Ramsar Road, Amritsar.");
    expect(visitHeading(cafe, "hi")).toBe("रामसर रोड, अमृतसर।");
    expect(visitHeading(cafe, "pa")).toBe("ਰਾਮਸਰ ਰੋਡ, ਅੰਮ੍ਰਿਤਸਰ।");
  });

  it("contains natural Hindi and Punjabi text in localized location", () => {
    const devanagariRegex = /[\u0900-\u097F]/;
    const gurmukhiRegex = /[\u0A00-\u0A7F]/;

    expect(devanagariRegex.test(cafe.location.roadLocalized.hi)).toBe(true);
    expect(devanagariRegex.test(cafe.location.cityLocalized.hi)).toBe(true);
    expect(gurmukhiRegex.test(cafe.location.roadLocalized.pa)).toBe(true);
    expect(gurmukhiRegex.test(cafe.location.cityLocalized.pa)).toBe(true);
  });

  it("does not contain unused or duplicate copy keys in cafe.notes", () => {
    const notes = cafe.notes as Record<string, unknown>;
    expect(notes.eyebrow).toBeUndefined();
    expect(notes.heading).toBeUndefined();
    expect(notes.tipsTitle).toBeUndefined();
    expect(notes.visitHeading).toBeUndefined();
  });

  it("localizes weekly hours for en, hi, and pa", () => {
    const closedLabels = { en: "Closed", hi: "बंद", pa: "ਬੰਦ" };

    for (const lang of LANGUAGES) {
      const rows = weekHours(cafe, lang);
      expect(rows).toHaveLength(7);

      for (const row of rows) {
        expect(row.day.trim().length).toBeGreaterThan(0);
        expect(row.label.trim().length).toBeGreaterThan(0);
      }

      // Monday is closed (closedWeekday = 1)
      const monday = rows[0];
      expect(monday.closed).toBe(true);
      expect(monday.label).toBe(closedLabels[lang]);

      // Tuesday is open
      const tuesday = rows[1];
      expect(tuesday.closed).toBe(false);
      expect(tuesday.label).toContain("–");
    }
  });
});
