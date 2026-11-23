import {
  cafe as defaultCafe,
  dishName,
  rupees,
  type Cafe,
  type Language,
  type MenuItem,
} from "./content";
import {
  assignTables,
  nearbyOpenings,
  tablesRemaining,
  type Booking,
  type HouseRules,
} from "./booking";
import { allergenList, localDate, localTime } from "./speech";
import { addDays, parseMinutes, seatingSlots, speakDate, speakTime, weekdayIndex, type Clock } from "./time";

export type { Language };

export type CounterReply = {
  text: string;
  href?: string;
  label?: string;
  language: Language;
};

export function allowModelRewrite(result: CounterReply): boolean {
  return !result.href;
}

const PARTY_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  एक: 1,
  दो: 2,
  तीन: 3,
  चार: 4,
  पांच: 5,
  पाँच: 5,
  छह: 6,
  सात: 7,
  आठ: 8,
  ਇੱਕ: 1,
  ਦੋ: 2,
  ਤਿੰਨ: 3,
  ਚਾਰ: 4,
  ਪੰਜ: 5,
  ਛੇ: 6,
  ਸੱਤ: 7,
  ਅੱਠ: 8,
};

const WEEKDAYS: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
  रविवार: 0,
  सोमवार: 1,
  मंगलवार: 2,
  बुधवार: 3,
  गुरुवार: 4,
  शुक्रवार: 5,
  शनिवार: 6,
  ਐਤਵਾਰ: 0,
  ਸੋਮਵਾਰ: 1,
  ਮੰਗਲਵਾਰ: 2,
  ਬੁੱਧਵਾਰ: 3,
  ਵੀਰਵਾਰ: 4,
  ਸ਼ੁੱਕਰਵਾਰ: 5,
  ਸ਼ਨੀਵਾਰ: 6,
};

export function detectLanguage(text: string, fallback: Language = "en"): Language {
  if (/[\u0A00-\u0A7F]/.test(text)) return "pa";
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  return fallback === "hi" || fallback === "pa" ? fallback : "en";
}

export function reply(
  message: string,
  clock: Clock,
  bookings: Booking[],
  rules: HouseRules,
  languagePreference: Language = "en",
  source: Cafe = defaultCafe,
): CounterReply {
  const text = message.trim();
  const language = detectLanguage(text, languagePreference);
  const lower = text.toLowerCase();
  if (!text) {
    return say(language, {
      en: "Ask for a table, a dish, or the hours.",
      hi: "टेबल, डिश, या समय के बारे में पूछें।",
      pa: "ਟੇਬਲ, ਡਿਸ਼, ਜਾਂ ਸਮੇਂ ਬਾਰੇ ਪੁੱਛੋ।",
    });
  }

  if (/^(?:hi|hello|hey|नमस्ते|ਸਤ ਸ੍ਰੀ ਅਕਾਲ)(?=$|[\s,.!?।])/i.test(text) && text.split(/\s+/).length < 6) {
    return say(language, {
      en: "Hello. I can book a table, talk through the menu, or tell you if we're open.",
      hi: "नमस्ते! मैं टेबल बुक करने, मेनू बताने और कैफ़े खुला है या नहीं, यह बताने में मदद कर सकता हूँ।",
      pa: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਟੇਬਲ ਬੁੱਕ ਕਰਨ, ਮੇਨੂ ਦੱਸਣ ਅਤੇ ਕੈਫੇ ਖੁੱਲ੍ਹਾ ਹੈ ਜਾਂ ਨਹੀਂ, ਇਹ ਦੱਸਣ ਵਿੱਚ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ।",
    });
  }

  const bookingWords = /book|reserv|table|seating|hold|\bgroup\b|मेज|टेबल|बुकिंग|बुक|ਮੇਜ਼|ਟੇਬਲ|ਬੁੱਕ/i.test(text);
  const party = parseParty(text);
  if (party !== null && party > rules.maxParty) return say(language, source.notes.largeParty);
  const when = parseWhen(lower, text, clock.date);
  const clockHit = parseClock(text, source);

  if (bookingWords || (party && (when || clockHit)) || (when && clockHit)) {
    return answerBooking(language, clock, bookings, rules, source, party, when, clockHit);
  }

  if (/hour|open|close|timing|घंट|समय|खुल|बंद|ਘੰਟ|ਸਮਾਂ|ਖੁੱਲ੍ਹ|ਬੰਦ/i.test(text)) {
    return say(language, hoursCopy(source, /monday|सोमवार|ਸੋਮਵਾਰ/i.test(text)));
  }

  if (/where|address|location|map|parking|wifi|wi-fi|dog|payment|upi|chair|kid|cake|birthday|केक|ਕੇਕ|बर्थडे|ਬਰਥਡੇ|phone number|phone|call|कहाँ|कहां|पता|पार्किंग|कुत्त|फ़ोन|फोन|नंबर|ਫ਼ੋਨ|ਫੋਨ|ਨੰਬਰ|ਕਿੱਥੇ|ਪਤਾ|ਪਾਰਕਿੰਗ/i.test(text)) {
    return say(language, visitCopy(source, text));
  }

  if (/nut|allerg|vegan|gluten|egg|mutton|dairy|onion|non-veg|मेव|नट|एलर्जी|अंड|शाकाह|ग्लूटेन|वीगन|मटन|माँस|नॉन-वेज|नॉनवेज|ਮੇਵ|ਐਲਰਜ|ਅੰਡ|ਸ਼ਾਕਾਹਾਰ|ਗਲੂਟਨ|ਵੀਗਨ|ਮਟਨ|ਮਾਸ|ਨਾਨ-ਵੈਜ/i.test(text)) {
    return say(language, dietCopy(source, text, language));
  }

  const normalized = normalizeNukta(text);
  const isMasala = /masala|मसाला|ਮਸਾਲਾ|मसाले|ਮਸਾਲੇ/i.test(normalized);
  const isSpecificChai = /cutting|कटिंग|ਕਟਿੰਗ|kahwa|कहवा|ਕਹਵਾ/i.test(normalized);

  if (isChaiQuery(normalized) && (isMasala || !isSpecificChai)) {
    return say(language, chaiCopy(source, normalized, language));
  }

  const scored = scoreMenu(lower, source.menu);
  const named = pickNamedItem(scored, lower);
  if (named) return describe(language, named);
  const asksForSaffron = /^(?:saffron|kesar|केसर|ਕੇਸਰ)[\s?.!।]*$/i.test(text.trim());
  if (
    asksForSaffron ||
    /recommend|signature|popular|spicy|sweet|तीख|मीठ|ਮਿੱਠ|ਤਿੱਖ|क्या अच्छा|ਕੀ ਵਧੀਆ/i.test(text)
  ) {
    return say(language, recommend(source, text, language));
  }
  if (scored[0] && scored[0].score >= 3) return describe(language, scored[0].item);
  if (scored[0] && scored[0].score >= 2) return describe(language, scored[0].item);

  return say(language, {
    en: "That's not on our menu. Ask about a dish, the hours, or a table.",
    hi: "यह हमारे मेनू में नहीं है। मेनू की किसी डिश, समय, या टेबल के बारे में पूछें।",
    pa: "ਇਹ ਸਾਡੇ ਮੇਨੂ ਵਿੱਚ ਨਹੀਂ ਹੈ। ਮੇਨੂ ਦੀ ਕਿਸੇ ਡਿਸ਼, ਸਮੇਂ, ਜਾਂ ਟੇਬਲ ਬਾਰੇ ਪੁੱਛੋ।",
  });
}

function answerBooking(
  language: Language,
  clock: Clock,
  bookings: Booking[],
  rules: HouseRules,
  source: Cafe,
  party: number | null,
  when: string | null,
  clockHit: ClockParse,
): CounterReply {
  if (clockHit && "error" in clockHit) return say(language, clockHit.error);
  const missing: (keyof typeof MISSING)[] = [];
  if (!party) missing.push("party");
  if (!when) missing.push("day");
  if (!clockHit) missing.push("time");
  if (missing.length > 0) {
    return say(language, {
      en: `To book, tell me ${missing.map((item) => MISSING[item].en).join(" and ")}. Seatings run from 8:00 am to 8:30 pm, for 1 to ${rules.maxParty} people.`,
      hi: `बुकिंग के लिए बताइए: ${missing.map((item) => MISSING[item].hi).join(" और ")}? सीटिंग सुबह 8 बजे से शाम 8:30 बजे तक है, 1 से ${rules.maxParty} लोगों के लिए।`,
      pa: `ਬੁਕਿੰਗ ਲਈ ਦੱਸੋ: ${missing.map((item) => MISSING[item].pa).join(" ਅਤੇ ")}? ਸੀਟਿੰਗ ਸਵੇਰੇ 8 ਵਜੇ ਤੋਂ ਸ਼ਾਮ 8:30 ਵਜੇ ਤੱਕ ਹੈ, 1 ਤੋਂ ${rules.maxParty} ਲੋਕਾਂ ਲਈ।`,
    });
  }
  const time = clockHit && "hhmm" in clockHit ? clockHit.hhmm : "";
  const date = when ?? clock.date;
  const size = party ?? 0;
  const slots = seatingSlots(rules.openMinutes, rules.lastSeatingMinutes);
  if (weekdayIndex(date) === rules.closedWeekday) {
    let next = addDays(date, 1);
    while (weekdayIndex(next) === rules.closedWeekday) next = addDays(next, 1);
    return {
      ...say(language, {
        en: `${speakDate(date)} is our closed day. The next open day is ${speakDate(next)}.`,
        hi: `${localDate(date, "hi")} को कैफ़े बंद है। अगला खुला दिन ${localDate(next, "hi")} है।`,
        pa: `${localDate(date, "pa")} ਨੂੰ ਕੈਫੇ ਬੰਦ ਹੈ। ਅਗਲਾ ਖੁੱਲ੍ਹਾ ਦਿਨ ${localDate(next, "pa")} ਹੈ।`,
      }),
      href: `/book?party=${size}&date=${next}`,
      label: linkLabel(language, false),
    };
  }
  if (date < clock.date || (date === clock.date && parsePast(time, clock))) {
    return say(language, {
      en: "That seating has already passed. Pick a later time, or another day.",
      hi: "वह सीटिंग निकल चुकी है। बाद का समय या कोई और दिन चुनें।",
      pa: "ਉਹ ਸੀਟਿੰਗ ਲੰਘ ਚੁੱਕੀ ਹੈ। ਬਾਅਦ ਦਾ ਸਮਾਂ ਜਾਂ ਕੋਈ ਹੋਰ ਦਿਨ ਚੁਣੋ।",
    });
  }
  if (!slots.includes(time)) {
    return say(language, {
      en: `Seatings run from ${speakTime(source.service.open)} to ${speakTime(source.service.lastSeating)}, every half hour.`,
      hi: `सीटिंग ${localTime(source.service.open, "hi")} से ${localTime(source.service.lastSeating, "hi")} तक है।`,
      pa: `ਸੀਟਿੰਗ ${localTime(source.service.open, "pa")} ਤੋਂ ${localTime(source.service.lastSeating, "pa")} ਤੱਕ ਹੈ।`,
    });
  }
  const fit = assignTables(tablesRemaining(bookings, date, time, rules), size, rules.maxParty);
  if (!fit) {
    const nearby = nearbyOpenings(bookings, date, time, size, rules);
    const extraEn = nearby.map((slot) => speakTime(slot)).join(", ");
    const extraHi = nearby.map((slot) => localTime(slot, "hi")).join(", ");
    const extraPa = nearby.map((slot) => localTime(slot, "pa")).join(", ");
    return {
      ...say(language, {
        en: `${speakDate(date)} at ${speakTime(time)} is full for ${size}.${extraEn ? ` Still available: ${extraEn}.` : ""}`,
        hi: `${localDate(date, "hi")} को ${localTime(time, "hi")} ${size} लोगों के लिए भरा है।${extraHi ? ` ये समय खाली हैं: ${extraHi}।` : ""}`,
        pa: `${localDate(date, "pa")} ਨੂੰ ${localTime(time, "pa")} ${size} ਲੋਕਾਂ ਲਈ ਭਰਿਆ ਹੈ।${extraPa ? ` ਇਹ ਸਮੇਂ ਖਾਲੀ ਹਨ: ${extraPa}।` : ""}`,
      }),
      href: `/book?party=${size}&date=${date}`,
      label: linkLabel(language, false),
    };
  }
  return {
    ...say(language, {
      en: `${speakDate(date)} at ${speakTime(time)} for ${size} is available. The table is yours for ${source.service.seatingMinutes} minutes. It is not booked until you confirm it.`,
      hi: `${localDate(date, "hi")}, ${localTime(time, "hi")}, ${size} लोगों के लिए टेबल खाली है। टेबल ${source.service.seatingMinutes} मिनट के लिए है। बुक करने के लिए नीचे दिया बटन दबाएँ।`,
      pa: `${localDate(date, "pa")}, ${localTime(time, "pa")}, ${size} ਲੋਕਾਂ ਲਈ ਟੇਬਲ ਖਾਲੀ ਹੈ। ਟੇਬਲ ${source.service.seatingMinutes} ਮਿੰਟ ਲਈ ਹੈ। ਬੁੱਕ ਕਰਨ ਲਈ ਹੇਠਾਂ ਦਿੱਤਾ ਬਟਨ ਦਬਾਓ।`,
    }),
    href: `/book?party=${size}&date=${date}&time=${time}`,
    label: linkLabel(language, true),
  };
}

const MISSING = {
  party: { en: "how many people", hi: "कितने लोग", pa: "ਕਿੰਨੇ ਲੋਕ" },
  day: { en: "which day", hi: "कौन-सा दिन", pa: "ਕਿਹੜਾ ਦਿਨ" },
  time: { en: "what time", hi: "कितने बजे", pa: "ਕਿੰਨੇ ਵਜੇ" },
};

function linkLabel(language: Language, exact: boolean): string {
  if (exact) {
    return language === "hi" ? "यह टेबल बुक करें" : language === "pa" ? "ਟੇਬਲ ਬੁੱਕ ਕਰੋ" : "Hold this table";
  }
  return language === "hi" ? "खाली सीटिंग देखें" : language === "pa" ? "ਖਾਲੀ ਸੀਟਿੰਗ ਵੇਖੋ" : "See open seatings";
}

function parsePast(time: string, clock: Clock): boolean {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes <= clock.minutes;
}

const DAY_LABELS: Record<Language, string[]> = {
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  hi: ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"],
  pa: ["ਐਤਵਾਰ", "ਸੋਮਵਾਰ", "ਮੰਗਲਵਾਰ", "ਬੁੱਧਵਾਰ", "ਵੀਰਵਾਰ", "ਸ਼ੁੱਕਰਵਾਰ", "ਸ਼ਨੀਵਾਰ"],
};

function hoursCopy(source: Cafe, monday: boolean): Record<Language, string> {
  const open = { en: speakTime(source.service.open), hi: localTime(source.service.open, "hi"), pa: localTime(source.service.open, "pa") };
  const close = { en: speakTime(source.service.close), hi: localTime(source.service.close, "hi"), pa: localTime(source.service.close, "pa") };
  const last = { en: speakTime(source.service.lastSeating), hi: localTime(source.service.lastSeating, "hi"), pa: localTime(source.service.lastSeating, "pa") };
  const day = source.service.closedWeekday;
  if (monday) {
    return {
      en: `We're closed on ${DAY_LABELS.en[day]}s. Other days the doors are open ${open.en} to ${close.en}. Last seating is ${last.en}.`,
      hi: `${DAY_LABELS.hi[day]} को कैफ़े बंद है। बाकी दिन ${open.hi} से ${close.hi} तक खुला है। आखिरी सीटिंग ${last.hi} है।`,
      pa: `${DAY_LABELS.pa[day]} ਨੂੰ ਕੈਫੇ ਬੰਦ ਹੈ। ਬਾਕੀ ਦਿਨ ${open.pa} ਤੋਂ ${close.pa} ਤੱਕ ਖੁੱਲ੍ਹਾ ਹੈ। ਆਖ਼ਰੀ ਸੀਟਿੰਗ ${last.pa} ਹੈ।`,
    };
  }
  return {
    en: `Open ${open.en} to ${close.en}, except ${DAY_LABELS.en[day]}s. Last seating is ${last.en}. A table is yours for ${source.service.seatingMinutes} minutes.`,
    hi: `${DAY_LABELS.hi[day]} को बंद। बाकी दिन ${open.hi} से ${close.hi} तक। आखिरी सीटिंग ${last.hi}। टेबल ${source.service.seatingMinutes} मिनट के लिए।`,
    pa: `${DAY_LABELS.pa[day]} ਨੂੰ ਬੰਦ। ਬਾਕੀ ਦਿਨ ${open.pa} ਤੋਂ ${close.pa} ਤੱਕ। ਆਖ਼ਰੀ ਸੀਟਿੰਗ ${last.pa}। ਟੇਬਲ ${source.service.seatingMinutes} ਮਿੰਟ ਲਈ।`,
  };
}

function visitCopy(source: Cafe, text: string): Record<Language, string> {
  const key = /park|पार्क|ਪਾਰਕ/i.test(text)
    ? "parking"
    : /wifi|wi-fi|नेट/i.test(text)
      ? "wifi"
      : /dog|कुत्त|ਕੁੱਤ/i.test(text)
        ? "dogs"
        : /pay|upi|card|cash|भुगतान|ਭੁਗਤਾਨ/i.test(text)
          ? "payment"
          : /chair|kid|child|बच्च/i.test(text)
            ? "kids"
            : /cake|birthday|केक|ਕੇਕ|बर्थडे|ਬਰਥਡੇ/i.test(text)
              ? "cakes"
              : /phone number|phone|call|फ़ोन|फोन|नंबर|ਫ਼ੋਨ|ਫੋਨ|ਨੰਬਰ/i.test(text)
                ? "phone"
                : /group|party|ग्रुप|ਗਰੁੱਪ/i.test(text)
                  ? "largeParty"
                  : "";
  if (key === "phone") {
    const phone = source.contact.phoneDisplay.replace(/\s*\(sample\)/i, "");
    return {
      en: `Phone: ${phone}. This is a sample number.`,
      hi: `फ़ोन: ${phone}। यह नमूना नंबर है।`,
      pa: `ਫ਼ੋਨ: ${phone}। ਇਹ ਨਮੂਨਾ ਨੰਬਰ ਹੈ।`,
    };
  }
  if (key && source.notes[key]) return source.notes[key];
  return {
    en: `${source.location.address.en}.`,
    hi: `${source.location.address.hi}।`,
    pa: `${source.location.address.pa}।`,
  };
}

function dietCopy(source: Cafe, text: string, language: Language): Record<Language, string> {
  const names = (items: MenuItem[]) => join(items.map((item) => `${dishName(item, language)} (${rupees(item.price)})`), language);
  if (/nut|मेव|नट|ਮੇਵ/i.test(text)) {
    const nuts = source.menu.filter((item) => item.allergens.includes("nuts"));
    return {
      en: `These have nuts: ${names(nuts)}. Nuts are used in the bakery, so another plate can still carry a trace.`,
      hi: `इनमें मेवे हैं: ${names(nuts)}। हमारी बेकरी में मेवे इस्तेमाल होते हैं, इसलिए किसी भी चीज़ में मेवे का अंश हो सकता है।`,
      pa: `ਇਹਨਾਂ ਵਿੱਚ ਮੇਵੇ ਹਨ: ${names(nuts)}। ਸਾਡੀ ਬੇਕਰੀ ਵਿੱਚ ਮੇਵੇ ਵਰਤੇ ਜਾਂਦੇ ਹਨ, ਇਸ ਲਈ ਕਿਸੇ ਵੀ ਚੀਜ਼ ਵਿੱਚ ਮੇਵਿਆਂ ਦਾ ਅੰਸ਼ ਹੋ ਸਕਦਾ ਹੈ।`,
    };
  }
  if (/vegan|वीगन|ਵੀਗਨ/i.test(text)) {
    const vegan = source.menu.filter((item) => item.tags.includes("vegan") && !item.allergens.includes("dairy"));
    return {
      en: `Without milk or eggs: ${names(vegan)}. The bakes use butter or ghee.`,
      hi: `दूध या अंडे के बिना: ${names(vegan)}। बेक में मक्खन या घी है।`,
      pa: `ਦੁੱਧ ਜਾਂ ਅੰਡੇ ਤੋਂ ਬਿਨਾਂ: ${names(vegan)}। ਬੇਕ ਵਿੱਚ ਮੱਖਣ ਜਾਂ ਘਿਓ ਹੈ।`,
    };
  }
  if (/gluten|ग्लूटेन|ਗਲੂਟਨ/i.test(text)) {
    const free = source.menu.filter((item) => !item.allergens.includes("gluten"));
    return {
      en: `No wheat listed: ${names(free)}. Wheat is used in the kitchen, so this is not a gluten-free guarantee.`,
      hi: `इनमें गेहूँ नहीं है: ${names(free)}। हमारी रसोई में गेहूँ इस्तेमाल होता है, इसलिए पूरी तरह ग्लूटेन-फ़्री की गारंटी नहीं है।`,
      pa: `ਇਹਨਾਂ ਵਿੱਚ ਕਣਕ ਨਹੀਂ ਹੈ: ${names(free)}। ਸਾਡੀ ਰਸੋਈ ਵਿੱਚ ਕਣਕ ਵਰਤੀ ਜਾਂਦੀ ਹੈ, ਇਸ ਲਈ ਪੂਰੀ ਤਰ੍ਹਾਂ ਗਲੂਟਨ-ਫ਼ਰੀ ਦੀ ਗਰੰਟੀ ਨਹੀਂ।`,
    };
  }
  if (/egg|अंड|ਅੰਡ/i.test(text)) {
    const eggs = source.menu.filter((item) => item.diet === "eggetarian" || item.allergens.includes("egg"));
    return {
      en: `Egg is in ${names(eggs)}.`,
      hi: `अंडा इसमें है: ${names(eggs)}।`,
      pa: `ਅੰਡਾ ਇਸ ਵਿੱਚ ਹੈ: ${names(eggs)}।`,
    };
  }
  if (/mutton|meat|non-veg|कीमा|ਕੀਮਾ|मटन|माँस|नॉन-वेज|नॉनवेज|ਮਾਸ|ਮਟਨ|ਨਾਨ-ਵੈਜ/i.test(text)) {
    const meat = source.menu.filter((item) => item.diet === "meat");
    return {
      en: `The non-vegetarian plate: ${names(meat)}.`,
      hi: `नॉन-वेज में: ${names(meat)}।`,
      pa: `ਨਾਨ-ਵੈਜ ਵਿੱਚ: ${names(meat)}।`,
    };
  }
  return {
    en: "Which allergen: nuts, gluten, dairy, or egg? I'll name the dishes to skip.",
    hi: "किस चीज़ से एलर्जी है: मेवे, ग्लूटेन, डेयरी या अंडा? मैं वो डिश बता दूँगा।",
    pa: "ਕਿਸ ਚੀਜ਼ ਤੋਂ ਐਲਰਜੀ ਹੈ: ਮੇਵੇ, ਗਲੂਟਨ, ਡੇਅਰੀ ਜਾਂ ਅੰਡਾ? ਮੈਂ ਉਹ ਡਿਸ਼ ਦੱਸ ਦਿਆਂਗਾ।",
  };
}

export function normalizeNukta(text: string): string {
  return text.normalize("NFD").replace(/[\u093C\u0A3C]/g, "").normalize("NFC");
}

export function isChaiQuery(text: string): boolean {
  const normalized = normalizeNukta(text);
  const latin = /\b(?:ch(?:ai|aa?)|tea)\b/i.test(normalized);
  const indic = /(?:^|[^\p{L}\p{M}\p{N}])(?:चाय|चाह|ਟੀ|ਚਾਹ|ਚਾ)(?:$|[^\p{L}\p{M}\p{N}])/u.test(normalized);
  return latin || indic;
}

function chaiCopy(source: Cafe, text: string, language: Language): Record<Language, string> {
  const isMasala = /masala|मसाला|ਮਸਾਲਾ|मसाले|ਮਸਾਲੇ/i.test(text);
  const cutting = source.menu.find((item) => item.id === "cutting-chai");
  const kahwa = source.menu.find((item) => item.id === "kahwa");
  const cuttingPrice = cutting ? rupees(cutting.price) : "₹40";
  const kahwaPrice = kahwa ? rupees(kahwa.price) : "₹70";
  const cuttingName = cutting ? dishName(cutting, language) : "Cutting Chai";
  const kahwaName = kahwa ? dishName(kahwa, language) : "Kashmiri Kahwa";

  if (isMasala) {
    return {
      en: `We don't make a separate masala chai. On the tea menu, we have ${cuttingName} (${cuttingPrice}, ginger and milk) and ${kahwaName} (${kahwaPrice}, saffron and cinnamon).`,
      hi: `हमारे पास अलग से मसाला चाय नहीं है। चाय के लिए हमारे पास ${cuttingName} (${cuttingPrice}, अदरक और दूध) और ${kahwaName} (${kahwaPrice}, केसर और दालचीनी) हैं।`,
      pa: `ਸਾਡੇ ਕੋਲ ਵੱਖਰੀ ਮਸਾਲਾ ਚਾਹ ਨਹੀਂ ਹੈ। ਚਾਹ ਵਿੱਚ ਸਾਡੇ ਕੋਲ ${cuttingName} (${cuttingPrice}, ਅਦਰਕ ਅਤੇ ਦੁੱਧ) ਅਤੇ ${kahwaName} (${kahwaPrice}, ਕੇਸਰ ਅਤੇ ਦਾਲਚੀਨੀ) ਹਨ।`,
    };
  }

  return {
    en: `On the tea menu, we have ${cuttingName} (${cuttingPrice}, ginger and milk) and ${kahwaName} (${kahwaPrice}, saffron and cinnamon).`,
    hi: `चाय के लिए हमारे पास ${cuttingName} (${cuttingPrice}, अदरक और दूध) और ${kahwaName} (${kahwaPrice}, केसर और दालचीनी) हैं।`,
    pa: `ਚਾਹ ਵਿੱਚ ਸਾਡੇ ਕੋਲ ${cuttingName} (${cuttingPrice}, ਅਦਰਕ ਅਤੇ ਦੁੱਧ) ਅਤੇ ${kahwaName} (${kahwaPrice}, ਕੇਸਰ ਅਤੇ ਦਾਲਚੀਨੀ) ਹਨ।`,
  };
}

function recommend(source: Cafe, text: string, language: Language): Record<Language, string> {
  const spicy = /spicy|chilli|chili|तीख|ਮਸਾਲੇ/i.test(text);
  const sweet = /sweet|dessert|मीठ|ਮਿੱਠ/i.test(text) && !/saffron|kesar|केसर|ਕੇਸਰ/i.test(text);
  const saffron = /saffron|kesar|केसर|ਕੇਸਰ/i.test(text);
  const items = saffron
    ? source.menu.filter((item) => item.tags.includes("saffron"))
    : spicy
      ? source.menu.filter((item) => item.tags.includes("spicy"))
      : sweet
        ? source.menu.filter((item) => item.tags.includes("sweet") || item.category === "Sweets")
        : source.menu.filter((item) => item.signature);
  const line = join(items.slice(0, 4).map((item) => `${dishName(item, language)} (${rupees(item.price)})`), language);
  return {
    en: `From the menu: ${line}.`,
    hi: `मेनू में: ${line}।`,
    pa: `ਮੇਨੂ ਵਿੱਚ: ${line}।`,
  };
}

function describe(language: Language, item: MenuItem): CounterReply {
  const name = dishName(item, language);
  const price = rupees(item.price);
  const allergens = allergenList(item.allergens, language);
  const hindiBlurb = item.descriptionHi ?? item.description;
  const punjabiBlurb = item.descriptionPa ?? item.description;
  return say(language, {
    en: `${item.name} is ${price}. ${item.description}${allergens ? ` Allergens: ${allergens}.` : " No allergens listed."}`,
    hi: `${name} ${price} का है। ${hindiBlurb}${allergens ? ` एलर्जी: ${allergens}।` : " कोई एलर्जी नहीं लिखी।"}`,
    pa: `${name} ${price} ਦਾ ਹੈ। ${punjabiBlurb}${allergens ? ` ਐਲਰਜੀ: ${allergens}।` : " ਕੋਈ ਐਲਰਜੀ ਨਹੀਂ ਲਿਖੀ।"}`,
  });
}

const STOP = new Set(["the", "and", "for", "with", "you", "your", "how", "much", "what", "whats", "does", "tell", "about", "please", "this", "that", "from", "have", "any", "not"]);

// Words that also trigger the sweet/spicy/saffron recommendation. A dish name
// still wins when the question names it with some other token, such as "lassi".
const CATEGORY_WORDS = new Set([
  "sweet",
  "spicy",
  "saffron",
  "kesar",
  "dessert",
  "recommend",
  "signature",
  "popular",
  "मीठ",
  "मीठी",
  "तीख",
  "ਮਿੱਠ",
  "ਤਿੱਖ",
  "केसर",
  "ਕੇਸਰ",
]);

function queryWords(lower: string): string[] {
  return lower.split(/[^\p{L}\p{M}\p{N}]+/u).filter((word) => word.length > 2 && !STOP.has(word));
}

function pickNamedItem(scored: { item: MenuItem; score: number }[], lower: string): MenuItem | null {
  const words = queryWords(lower);
  for (const entry of scored) {
    if (entry.score < 3) continue;
    const name = `${entry.item.name} ${entry.item.nameHi} ${entry.item.namePa}`.toLowerCase();
    const named = words.some((word) => name.includes(word) && !CATEGORY_WORDS.has(word));
    if (named) return entry.item;
  }
  return null;
}

function scoreMenu(lower: string, menu: MenuItem[]): { item: MenuItem; score: number }[] {
  const words = queryWords(lower);
  return menu
    .map((item) => {
      const name = `${item.name} ${item.nameHi} ${item.namePa}`.toLowerCase();
      const hay = `${name} ${item.description} ${item.tags.join(" ")} ${item.category}`.toLowerCase();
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

function parseParty(text: string): number | null {
  const word = Object.keys(PARTY_WORDS).sort((a, b) => b.length - a.length).join("|");
  const counted = text.match(new RegExp(`(\\d+|${word})\\s*(?:people|guests|pax|of us|लोगों|लोग|ਲੋਕਾਂ|ਲੋਕ)`, "i"));
  const lead = text.match(
    new RegExp(`(?:table\\s+for|party\\s+of|group\\s+of|for|के\\s+लिए|ਲਈ)\\s+(\\d+|${word})(?!\\s*(?::|am|pm|बजे|ਵਜੇ))`, "i"),
  );
  const raw = (counted?.[1] ?? lead?.[1] ?? "").toLowerCase();
  if (!raw) return null;
  const party = PARTY_WORDS[raw] ?? Number(raw);
  if (!Number.isInteger(party) || party < 1) return null;
  return party;
}

type ClockParse = { hhmm: string; assumedEvening: boolean } | { error: Record<Language, string> } | null;

function parseClock(text: string, source: Cafe): ClockParse {
  const lower = text.toLowerCase();
  const period = /रात|ਰਾਤ/.test(text)
    ? "night"
    : /शाम|ਸ਼ਾਮ/.test(text)
      ? "evening"
      : /दोपहर|ਦੁਪਹਿਰ/.test(text)
        ? "afternoon"
        : /सुबह|ਸਵੇਰੇ/.test(text)
          ? "morning"
          : null;
  if (!/\d/.test(text) && (/\bnoon\b/.test(lower) || period === "afternoon")) {
    return { hhmm: "12:00", assumedEvening: false };
  }

  let hour: number | null = null;
  let minute = 0;
  let meridiem: string | null = null;
  const ampm = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  const named = text.match(/(\d{1,2})(?::(\d{2}))?\s*(?:बजे|ਵਜੇ)/);
  const colon = lower.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  const at = lower.match(/\bat\s+(\d{1,2})(?::(\d{2}))?\b/);
  const withPeriod = period
    ? text.match(/(?:रात|शाम|सुबह|दोपहर|ਰਾਤ|ਸ਼ਾਮ|ਸਵੇਰੇ|ਦੁਪਹਿਰ)\s*(\d{1,2})(?!\s*(?:लोग|ਲੋਕ|people))(?::(\d{2}))?/)
    : null;
  if (ampm) {
    hour = Number(ampm[1]);
    minute = ampm[2] ? Number(ampm[2]) : 0;
    meridiem = ampm[3];
  } else if (named) {
    hour = Number(named[1]);
    minute = named[2] ? Number(named[2]) : 0;
  } else if (withPeriod) {
    hour = Number(withPeriod[1]);
    minute = withPeriod[2] ? Number(withPeriod[2]) : 0;
  } else if (colon) {
    hour = Number(colon[1]);
    minute = Number(colon[2]);
  } else if (at) {
    hour = Number(at[1]);
    minute = at[2] ? Number(at[2]) : 0;
  } else return null;

  if (minute > 59 || hour > 23) return null;
  let assumedEvening = false;
  if (meridiem === "pm" && hour < 12) hour += 12;
  if (meridiem === "am" && hour === 12) hour = 0;
  if (!meridiem && (period === "evening" || period === "night" || period === "afternoon") && hour < 12) hour += 12;
  if (!meridiem && period === "morning" && hour === 12) hour = 0;
  if (!meridiem && !period && hour >= 1 && hour <= 7) {
    hour += 12;
    assumedEvening = true;
  }
  if (minute % 30 !== 0) {
    return {
      error: {
        en: "We seat on the hour and the half hour, like 7:00 or 7:30.",
        hi: "सीटिंग हर घंटे और आधे घंटे पर होती है (जैसे 7:00, 7:30)।",
        pa: "ਸੀਟਿੰਗ ਹਰ ਘੰਟੇ ਅਤੇ ਅੱਧੇ ਘੰਟੇ 'ਤੇ ਹੁੰਦੀ ਹੈ (ਜਿਵੇਂ 7:00, 7:30)।",
      },
    };
  }
  const hhmm = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const slots = seatingSlots(parseMinutes(source.service.open), parseMinutes(source.service.lastSeating));
  if (!slots.includes(hhmm)) {
    return {
      error: {
        en: `Seatings run from ${speakTime(source.service.open)} to ${speakTime(source.service.lastSeating)}.`,
        hi: `सीटिंग ${localTime(source.service.open, "hi")} से ${localTime(source.service.lastSeating, "hi")} तक है।`,
        pa: `ਸੀਟਿੰਗ ${localTime(source.service.open, "pa")} ਤੋਂ ${localTime(source.service.lastSeating, "pa")} ਤੱਕ ਹੈ।`,
      },
    };
  }
  return { hhmm, assumedEvening };
}

function parseWhen(lower: string, original: string, today: string): string | null {
  const iso = lower.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (iso) return iso[1];
  if (/day after tomorrow|परसों|ਪਰਸੋਂ/.test(original)) return addDays(today, 2);
  if (original.includes("कल") || original.includes("ਕੱਲ੍ਹ") || /\btomorrow\b/i.test(original)) return addDays(today, 1);
  if (original.includes("आज") || original.includes("ਅੱਜ") || /\b(today|tonight)\b/i.test(original)) return today;
  const keys = Object.keys(WEEKDAYS).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (original.toLowerCase().includes(key) || original.includes(key)) {
      const target = WEEKDAYS[key];
      const current = weekdayIndex(today);
      let add = (target - current + 7) % 7;
      if (add === 0 && /next|अगले|ਅਗਲੇ/.test(original)) add = 7;
      return addDays(today, add);
    }
  }
  return null;
}

function say(language: Language, copy: Record<Language, string>): CounterReply {
  return { text: copy[language], language };
}

function join(items: string[], language: Language): string {
  const conjunction = language === "hi" ? "और" : language === "pa" ? "ਅਤੇ" : "and";
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} ${conjunction} ${items[items.length - 1]}`;
}
