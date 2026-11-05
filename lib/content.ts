import raw from "../content/cafe.json";
import type { HouseRules } from "./booking";
import { parseMinutes, seatingSlots, speakTime, weekdayName } from "./time";
import { localTime } from "./speech";

export type Language = "en" | "hi" | "pa";
export type Localized = Record<Language, string>;
export type Diet = "vegetarian" | "eggetarian" | "meat";

export type MenuItem = {
  id: string;
  name: string;
  nameHi: string;
  namePa: string;
  price: number;
  category: string;
  description: string;
  descriptionHi?: string;
  descriptionPa?: string;
  diet: Diet;
  tags: string[];
  allergens: string[];
  signature?: boolean;
};

export type CafeNotes = Record<string, Localized> & {
  visitEyebrow: Localized;
  hoursTitle: Localized;
  hoursCaption: Localized;
  closed: Localized;
  seating: Localized;
  beforeYouCome: Localized;
};

export type Cafe = {
  name: string;
  sampleNote: string;
  hero: { eyebrow: string; title: string; titleEmphasis: string; lede: string };
  story: Localized;
  location: {
    city: string;
    region: string;
    landmark: string;
    road: string;
    cityLocalized: Localized;
    roadLocalized: Localized;
    address: Localized;
  };
  contact: { phoneDisplay: string; phoneTel: string; email: string };
  service: {
    open: string;
    close: string;
    lastSeating: string;
    closedWeekday: number;
    closedDay: string;
    seatingMinutes: number;
    holdMinutes: number;
    horizonDays: number;
    maxParty: number;
    seats: number;
    tables: { two: number; four: number; six: number };
  };
  notes: CafeNotes;
  menu: MenuItem[];
};

export function validateCafe(input: unknown): Cafe {
  if (!input || typeof input !== "object") throw new Error("content/cafe.json must be an object");
  const data = input as Cafe;
  if (!data.name?.trim()) throw new Error("content/cafe.json needs a name");
  if (!data.location?.city || !data.location.region || !data.location.address?.en) {
    throw new Error("content/cafe.json needs a city, region, and address");
  }
  if (!Array.isArray(data.menu) || data.menu.length === 0) throw new Error("content/cafe.json needs a menu");
  const ids = new Set<string>();
  for (const item of data.menu) {
    if (!item.id || !item.name || !item.nameHi || !item.namePa) {
      throw new Error(`Menu item "${item.name || item.id}" needs an id and names in English, Hindi, and Punjabi`);
    }
    if (ids.has(item.id)) throw new Error(`Duplicate menu id ${item.id}`);
    ids.add(item.id);
    if (!Number.isInteger(item.price) || item.price < 0) throw new Error(`Menu item ${item.id} has a bad price`);
  }
  const service = data.service;
  if (!service || service.tables.two < 0 || service.tables.four < 0 || service.tables.six < 0) {
    throw new Error("content/cafe.json needs a table count");
  }
  if (service.closedWeekday < 0 || service.closedWeekday > 6) throw new Error("closedWeekday must be 0–6");
  const open = parseMinutes(service.open);
  const close = parseMinutes(service.close);
  const last = parseMinutes(service.lastSeating);
  if (last + service.seatingMinutes > close) {
    throw new Error("The last seating plus the seating length runs past closing");
  }
  if (last < open) throw new Error("The last seating is before opening");
  return data;
}

export const cafe = validateCafe(raw);

export function houseRules(source: Cafe = cafe): HouseRules {
  return {
    inventory: source.service.tables,
    seatingMinutes: source.service.seatingMinutes,
    openMinutes: parseMinutes(source.service.open),
    closeMinutes: parseMinutes(source.service.close),
    lastSeatingMinutes: parseMinutes(source.service.lastSeating),
    closedWeekday: source.service.closedWeekday,
    horizonDays: source.service.horizonDays,
    maxParty: source.service.maxParty,
  };
}

export const rules = houseRules();

export function categories(menu: MenuItem[] = cafe.menu): string[] {
  const seen: string[] = [];
  for (const item of menu) {
    if (!seen.includes(item.category)) seen.push(item.category);
  }
  return seen;
}

export function dishName(item: MenuItem, language: Language): string {
  if (language === "hi") return item.nameHi;
  if (language === "pa") return item.namePa;
  return item.name;
}

export function rupees(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function menuPrices(source: Cafe = cafe): number[] {
  return source.menu.map((item) => item.price);
}

const DAY_NOTE_KEYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

export const VISIT_TIP_KEYS = [
  "parking",
  "wifi",
  "kids",
  "dogs",
  "payment",
  "largeParty",
] as const;

export const VISIT_COPY_KEYS = [
  "visitEyebrow",
  "hoursTitle",
  "hoursCaption",
  "closed",
  "seating",
  "beforeYouCome",
  "parking",
  "wifi",
  "kids",
  "dogs",
  "payment",
  "largeParty",
  "mapTitle",
  "mapCaption",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;


export function visitHeading(source: Cafe = cafe, language: Language = "en"): string {
  const road = source.location.roadLocalized?.[language] ?? source.location.road;
  const city = source.location.cityLocalized?.[language] ?? source.location.city;
  const period = language === "en" ? "." : "।";
  return `${road}, ${city}${period}`;
}

export function weekHours(source: Cafe = cafe, language: Language = "en"): { day: string; closed: boolean; label: string }[] {
  return [1, 2, 3, 4, 5, 6, 0].map((index) => {
    const closed = index === source.service.closedWeekday;
    const dayKey = DAY_NOTE_KEYS[index];
    const day = source.notes[dayKey]?.[language] ?? weekdayName(index);
    const closedLabel = source.notes.closed?.[language] ?? "Closed";
    const openTime = language === "en" ? speakTime(source.service.open) : localTime(source.service.open, language);
    const closeTime = language === "en" ? speakTime(source.service.close) : localTime(source.service.close, language);
    return {
      day,
      closed,
      label: closed ? closedLabel : `${openTime} – ${closeTime}`,
    };
  });
}

export function slotsForHouse(source: Cafe = cafe): string[] {
  const house = houseRules(source);
  return seatingSlots(house.openMinutes, house.lastSeatingMinutes);
}
