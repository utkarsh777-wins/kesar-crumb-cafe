import { CAFE } from "../data/cafe";
import { MENU, type MenuItem, rupees } from "../data/menu";
import {
  assignTables,
  nearbyOpenings,
  tablesRemaining,
  type Booking,
} from "./booking";
import {
  addDays,
  isClosedDay,
  seatingSlots,
  speakDate,
  speakTime,
  weekdayIndex,
  type Clock,
} from "./time";

export type CounterReply = {
  text: string;
  href?: string;
  label?: string;
};

const DAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
};

export function reply(message: string, clock: Clock, bookings: Booking[]): CounterReply {
  const text = message.trim();
  const lower = text.toLowerCase();
  if (!lower) {
    return { text: "Ask for a table, a dish, or the hours." };
  }

  if (/^(hi|hello|hey|good morning|good evening)\b/.test(lower) && lower.split(/\s+/).length < 5) {
    return {
      text: "Hello. I can hold a table, talk through the menu, or tell you if the doors are open.",
    };
  }

  const bookingWords = /\b(book|reserv|table|seating|hold a)\b/.test(lower);
  const party = parseParty(lower);
  const when = parseWhen(lower, clock.date);
  const clockHit = parseClock(lower);

  if (bookingWords || (party && (when || clockHit))) {
    return answerBooking(clock, bookings, party, when, clockHit);
  }

  if (/\b(hour|open|close|closed|timing|when are you)\b/.test(lower)) {
    return { text: hoursAnswer(lower) };
  }

  if (/\b(where|address|location|map|phone|call|email|parking|wifi|wi-fi|dog|payment|upi|high chair|kids|birthday|cake)\b/.test(lower)) {
    return { text: visitAnswer(lower) };
  }

  if (/\b(allerg|nuts?|vegan|gluten|eggs?|mutton|jain|dairy|onion|garlic)\b/.test(lower)) {
    return { text: dietAnswer(lower) };
  }

  const scored = scoreMenu(lower);
  if (scored[0] && scored[0].score >= 3) {
    return { text: describeItem(scored[0].item) };
  }

  if (/\b(recommend|signature|what's good|whats good|what is good|popular|best)\b/.test(lower) || /\bsaffron\b/.test(lower)) {
    return { text: recommend(lower) };
  }

  if (scored[0] && scored[0].score > 0) {
    return { text: describeItem(scored[0].item) };
  }

  return {
    text: "I can help with the menu, allergens, hours, or a table for up to 8. Try “table for 2 tomorrow at 7pm” or “anything with nuts?”",
  };
}

function answerBooking(
  clock: Clock,
  bookings: Booking[],
  party: number | null,
  when: string | null,
  clockHit: ClockParse,
): CounterReply {
  if (clockHit && "error" in clockHit) {
    return { text: clockHit.error };
  }
  const missing: string[] = [];
  if (!party) missing.push("how many people");
  if (!when) missing.push("which day");
  if (!clockHit) missing.push("what time");
  if (missing.length > 0) {
    const heard = heardSoFar(party, when, clockHit);
    return {
      text: `${heard}I still need ${joinList(missing)}. Seatings are every half hour from 8:00 am to 9:00 pm, for 1 to 8 people.`,
    };
  }
  const time = clockHit && "hhmm" in clockHit ? clockHit.hhmm : "";
  const date = when ?? clock.date;
  const size = party ?? 0;
  const assumed = clockHit && "assumedEvening" in clockHit && clockHit.assumedEvening
    ? ` I read ${speakTime(time).replace(":00", "")} as ${speakTime(time)}.`
    : "";

  if (isClosedDay(date)) {
    const tuesday = nextOpen(date);
    return {
      text: `We're closed on Mondays, so ${speakDate(date)} won't work. The next open day is ${speakDate(tuesday)}.${assumed}`,
      href: `/book?party=${size}&date=${tuesday}`,
      label: "See Tuesday seatings",
    };
  }
  if (date < clock.date || (date === clock.date && time && parsePast(time, clock))) {
    return { text: `That seating has already passed. Pick a later time today, or another day.${assumed}` };
  }
  if (!seatingSlots().includes(time)) {
    return { text: "Seatings run from 8:00 am to 9:00 pm, every half hour." };
  }
  const fit = assignTables(tablesRemaining(bookings, date, time), size);
  if (!fit) {
    const nearby = nearbyOpenings(bookings, date, time, size);
    const suggestion = nearby.length
      ? ` Still open then: ${nearby.map(speakTime).join(", ")}.`
      : " The rest of that day is full for a party that size.";
    return {
      text: `${speakDate(date)} at ${speakTime(time)} is full for ${size}.${suggestion}${assumed}`,
      href: `/book?party=${size}&date=${date}`,
      label: "See open seatings",
    };
  }
  return {
    text: `${speakDate(date)} at ${speakTime(time)} for ${size} is free on the book. You'll have the table for ${CAFE.seatingMinutes} minutes, and we hold it for ${CAFE.holdMinutes}.${assumed}`,
    href: `/book?party=${size}&date=${date}&time=${time}`,
    label: "Hold this table",
  };
}

function parsePast(time: string, clock: Clock): boolean {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes <= clock.minutes;
}

function heardSoFar(party: number | null, when: string | null, clockHit: ClockParse): string {
  const bits: string[] = [];
  if (party) bits.push(`${party} ${party === 1 ? "person" : "people"}`);
  if (when) bits.push(speakDate(when));
  if (clockHit && "hhmm" in clockHit) bits.push(speakTime(clockHit.hhmm));
  if (bits.length === 0) return "";
  return `I have ${joinList(bits)}. `;
}

function joinList(items: string[]): string {
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function nextOpen(date: string): string {
  let cursor = addDays(date, 1);
  while (isClosedDay(cursor)) cursor = addDays(cursor, 1);
  return cursor;
}

function hoursAnswer(lower: string): string {
  if (/\bmonday\b/.test(lower)) {
    return "We're closed on Mondays. The ovens are off and the room is dark. Tuesday to Sunday we're open 8:00 am to 10:00 pm. Last seating is 9:00 pm.";
  }
  return `${CAFE.hoursLabel}. ${CAFE.lastSeatingLabel}. A table is yours for ${CAFE.seatingMinutes} minutes.`;
}

function visitAnswer(lower: string): string {
  if (/\b(parking)\b/.test(lower)) {
    return "Church Street has paid street parking. The UB City lot is about a six-minute walk if the kerb is full.";
  }
  if (/\b(wifi|wi-fi)\b/.test(lower)) {
    return "The guest network is Crumb. The password is printed on the bill, not on the window.";
  }
  if (/\bdog\b/.test(lower)) {
    return "Dogs stay outside. There's a water bowl by the step, and the room itself is people only.";
  }
  if (/\b(payment|upi|card|cash)\b/.test(lower)) {
    return "We take UPI, cards, and cash. The booking itself isn't charged — you pay for what you eat.";
  }
  if (/\b(high chair|kids|child)\b/.test(lower)) {
    return "There are two high chairs. Say so in the booking note and we'll keep one back.";
  }
  if (/\b(birthday|cake)\b/.test(lower)) {
    return "We can bake a saffron loaf with a day's notice. We don't do tiered cakes. Put it in the booking note or call 080 4123 7788.";
  }
  if (/\b(phone|call)\b/.test(lower)) {
    return `Call ${CAFE.phoneDisplay}, or write to ${CAFE.email}. Parties larger than 8 need the phone.`;
  }
  return `We're at ${CAFE.addressLines.join(", ")}. ${CAFE.hoursLabel}.`;
}

function dietAnswer(lower: string): string {
  if (/\bnut/.test(lower)) {
    const nuts = MENU.filter((item) => item.allergens.includes("nuts")).map((item) => item.name);
    return `${joinList(nuts)} contain nuts. The kesari has cashews on the side, so those can be left off. The bakery isn't a sealed nut-free room.`;
  }
  if (/\bvegan\b/.test(lower)) {
    return "Black filter coffee, the jaggery cold brew, and Kashmiri kahwa are vegan. The bakes use butter or ghee.";
  }
  if (/\bgluten\b/.test(lower)) {
    return "Filter coffee, cold brew, and kahwa are the gluten-free pours. The breads and bakes all use wheat, and the kitchen isn't a gluten-free room.";
  }
  if (/\beggs?\b/.test(lower)) {
    return "The Malabar egg bun has egg. Everything else on the savoury card is either vegetarian or the mutton keema puff.";
  }
  if (/\b(mutton|meat)\b/.test(lower)) {
    return "The keema puff is the only meat on the counter. It's mutton. The egg bun is the only other non-vegetarian plate.";
  }
  if (/\b(jain|onion|garlic)\b/.test(lower)) {
    return "The tomato kasundi sandwich can be made without onion and garlic. Say so in the booking note. Most bakes are already free of both.";
  }
  if (/\bdairy\b/.test(lower)) {
    const free = MENU.filter((item) => !item.allergens.includes("dairy")).map((item) => item.name);
    return `Without dairy: ${joinList(free)}. Milk is optional on the filter coffee.`;
  }
  return "Tell me the allergen — nuts, gluten, dairy, egg — and I'll name the plates that stay off the table.";
}

function recommend(lower: string): string {
  if (/\b(spicy|chilli|chili|heat)\b/.test(lower)) {
    return plateList(MENU.filter((item) => item.tags.includes("spicy")), "If you want heat");
  }
  if (/\b(sweet|pudding|dessert)\b/.test(lower) && !/\bsaffron\b/.test(lower)) {
    return plateList(
      MENU.filter((item) => item.category === "Sweets" || item.tags.includes("sweet")),
      "On the sweet side",
    );
  }
  const saffron = MENU.filter((item) => item.tags.includes("saffron"));
  if (/\bsaffron\b/.test(lower) || /\bkesar\b/.test(lower)) {
    return plateList(saffron, "The saffron on the counter today");
  }
  const signatures = MENU.filter((item) => item.signature);
  return plateList(signatures, "If you only order three things");
}

function plateList(items: MenuItem[], lead: string): string {
  const lines = items.slice(0, 4).map((item) => `${item.name} (${rupees(item.price)})`);
  return `${lead}: ${joinList(lines)}.`;
}

function describeItem(item: MenuItem): string {
  const allergens = item.allergens.length ? item.allergens.join(", ") : "none listed";
  const diet = item.diet === "meat" ? "Contains mutton." : item.diet === "eggetarian" ? "Contains egg." : "Vegetarian.";
  return `${item.name} is ${rupees(item.price)}. ${item.description} ${diet} Allergens: ${allergens}.`;
}

function scoreMenu(lower: string): { item: MenuItem; score: number }[] {
  const words = lower.split(/[^a-z0-9]+/).filter((word) => word.length > 2 && !STOP.has(word));
  return MENU.map((item) => {
    const name = item.name.toLowerCase();
    const hay = `${name} ${item.description.toLowerCase()} ${item.tags.join(" ")} ${item.category.toLowerCase()}`;
    let score = 0;
    for (const word of words) {
      if (name.includes(word)) score += 3;
      else if (hay.includes(word)) score += 1;
    }
    return { item, score };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
}

const STOP = new Set(["the", "and", "for", "with", "you", "your", "have", "any", "what", "whats", "how", "much", "does", "tell", "about", "please"]);

function parseParty(lower: string): number | null {
  const word = "(?:a|one|two|three|four|five|six|seven|eight|\\d+)";
  const lead = lower.match(new RegExp(`\\b(?:table\\s+for|party\\s+of|for|party)\\s+(${word})\\b`));
  const trail = lower.match(new RegExp(`\\b(${word})\\s+(?:people|guests|pax|of us)\\b`));
  const raw = lead?.[1] ?? trail?.[1];
  if (!raw) return null;
  const party = NUMBER_WORDS[raw] ?? Number(raw);
  if (!Number.isInteger(party) || party < 1 || party > 8) return null;
  return party;
}

type ClockParse = { hhmm: string; assumedEvening: boolean } | { error: string } | null;

function parseClock(lower: string): ClockParse {
  if (/\bnoon\b/.test(lower)) return { hhmm: "12:00", assumedEvening: false };
  const ampm = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  const colon = lower.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  const at = lower.match(/\bat\s+(\d{1,2})(?::(\d{2}))?\b/);
  let hour: number | null = null;
  let minute = 0;
  let meridiem: string | null = null;
  if (ampm) {
    hour = Number(ampm[1]);
    minute = ampm[2] ? Number(ampm[2]) : 0;
    meridiem = ampm[3];
  } else if (colon) {
    hour = Number(colon[1]);
    minute = Number(colon[2]);
  } else if (at) {
    hour = Number(at[1]);
    minute = at[2] ? Number(at[2]) : 0;
  } else {
    return null;
  }
  if (minute > 59 || hour > 23) return null;
  let assumedEvening = false;
  if (meridiem === "pm" && hour < 12) hour += 12;
  if (meridiem === "am" && hour === 12) hour = 0;
  if (!meridiem && hour >= 1 && hour <= 7) {
    hour += 12;
    assumedEvening = true;
  }
  if (minute % 30 !== 0) {
    return { error: "We seat on the hour and the half hour. Ask for something like 7:00 pm or 7:30 pm." };
  }
  const hhmm = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  if (!seatingSlots().includes(hhmm)) {
    return { error: "Seatings run from 8:00 am to 9:00 pm, every half hour. The last one is 9:00 pm." };
  }
  return { hhmm, assumedEvening };
}

function parseWhen(lower: string, today: string): string | null {
  const iso = lower.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (iso) return iso[1];
  if (/\bday after tomorrow\b/.test(lower)) return addDays(today, 2);
  if (/\btomorrow\b/.test(lower)) return addDays(today, 1);
  if (/\b(today|tonight)\b/.test(lower)) return today;
  const named = lower.match(/\b(?:(next)\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);
  if (!named) return null;
  const target = DAY_NAMES.indexOf(named[2]);
  const current = weekdayIndex(today);
  let add = (target - current + 7) % 7;
  if (add === 0 && named[1]) add = 7;
  return addDays(today, add);
}
