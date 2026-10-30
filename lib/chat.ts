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
import { addDays, seatingSlots, speakDate, speakTime, weekdayIndex, type Clock } from "./time";

export type { Language };

export type CounterReply = {
  text: string;
  href?: string;
  label?: string;
  language: Language;
};

const PARTY_WORDS: Record<string, number> = {
  a: 1,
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
      hi: "मेज, पकवान, या समय के बारे में पूछें।",
      pa: "ਮੇਜ਼, ਪਕਵਾਨ, ਜਾਂ ਸਮੇਂ ਬਾਰੇ ਪੁੱਛੋ।",
    });
  }

  if (/^(hi|hello|hey|नमस्ते|ਸਤ ਸ੍ਰੀ ਅਕਾਲ)\b/i.test(text) && text.split(/\s+/).length < 5) {
    return say(language, {
      en: "Hello. I can hold a table, talk through the menu, or tell you if the doors are open.",
      hi: "नमस्ते। मैं मेज रख सकता हूँ, मेनू बता सकता हूँ, या यह कि दरवाज़े खुले हैं या नहीं।",
      pa: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ। ਮੈਂ ਮੇਜ਼ ਰੱਖ ਸਕਦਾ ਹਾਂ, ਮੇਨੂ ਦੱਸ ਸਕਦਾ ਹਾਂ, ਜਾਂ ਇਹ ਕਿ ਦਰਵਾਜ਼ੇ ਖੁੱਲ੍ਹੇ ਹਨ ਜਾਂ ਨਹੀਂ।",
    });
  }

  const bookingWords = /book|reserv|table|seating|hold|मेज|बुकिंग|बुक|ਮੇਜ਼|ਬੁੱਕ/i.test(text);
  const party = parseParty(text);
  const when = parseWhen(lower, text, clock.date);
  const clockHit = parseClock(text);

  if (bookingWords || (party && (when || clockHit))) {
    return answerBooking(language, clock, bookings, rules, source, party, when, clockHit);
  }

  if (/hour|open|close|timing|घंट|समय|खुल|बंद|ਘੰਟ|ਸਮਾਂ|ਖੁੱਲ੍ਹ|ਬੰਦ/i.test(text)) {
    return say(language, hoursCopy(source, /monday|सोमवार|ਸੋਮਵਾਰ/i.test(text)));
  }

  if (/where|address|location|map|parking|wifi|wi-fi|dog|payment|upi|chair|kid|cake|phone|call|कहाँ|कहां|पता|पार्किंग|कुत्त|ਕਿੱਥੇ|ਪਤਾ|ਪਾਰਕਿੰਗ/i.test(text)) {
    return say(language, visitCopy(source, text));
  }

  if (/nut|allerg|vegan|gluten|egg|mutton|dairy|onion|मेव|नट|एलर्जी|अंड|शाकाह|ਮੇਵ|ਐਲਰਜ|ਅੰਡ|ਸ਼ਾਕਾਹਾਰ/i.test(text)) {
    return say(language, dietCopy(source, text, language));
  }

  const scored = scoreMenu(lower, source.menu);
  if (scored[0] && scored[0].score >= 3) return describe(language, scored[0].item);
  if (/recommend|signature|popular|saffron|kesar|केसर|ਕੇਸਰ|क्या अच्छा|ਕੀ ਵਧੀਆ/i.test(text)) {
    return say(language, recommend(source, text, language));
  }
  if (scored[0] && scored[0].score >= 2) return describe(language, scored[0].item);

  return say(language, {
    en: "That's not on the counter. Ask about a plate from the menu, the hours, or a table.",
    hi: "यह काउंटर पर नहीं है। मेनू की किसी प्लेट, समय, या मेज के बारे में पूछें।",
    pa: "ਇਹ ਕਾਊਂਟਰ ਉੱਤੇ ਨਹੀਂ ਹੈ। ਮੇਨੂ ਦੀ ਕਿਸੇ ਪਲੇਟ, ਸਮੇਂ, ਜਾਂ ਮੇਜ਼ ਬਾਰੇ ਪੁੱਛੋ।",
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
      en: `I still need ${missing.map((item) => MISSING[item].en).join(" and ")}. Seatings run through the day, for 1 to ${rules.maxParty} people.`,
      hi: `मुझे अभी ${missing.map((item) => MISSING[item].hi).join(" और ")} चाहिए। सीटिंग दिन भर होती है, 1 से ${rules.maxParty} लोगों के लिए।`,
      pa: `ਮੈਨੂੰ ਹਾਲੇ ${missing.map((item) => MISSING[item].pa).join(" ਅਤੇ ")} ਚਾਹੀਦਾ ਹੈ। ਸੀਟਿੰਗ ਦਿਨ ਭਰ ਹੁੰਦੀ ਹੈ, 1 ਤੋਂ ${rules.maxParty} ਲੋਕਾਂ ਲਈ।`,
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
        hi: `${speakDate(date)} को कैफ़े बंद है। अगला खुला दिन ${speakDate(next)} है।`,
        pa: `${speakDate(date)} ਨੂੰ ਕੈਫੇ ਬੰਦ ਹੈ। ਅਗਲਾ ਖੁੱਲ੍ਹਾ ਦਿਨ ${speakDate(next)} ਹੈ।`,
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
      hi: `सीटिंग ${speakTime(source.service.open)} से ${speakTime(source.service.lastSeating)} तक, हर आधे घंटे पर है।`,
      pa: `ਸੀਟਿੰਗ ${speakTime(source.service.open)} ਤੋਂ ${speakTime(source.service.lastSeating)} ਤੱਕ, ਹਰ ਅੱਧੇ ਘੰਟੇ ਹੈ।`,
    });
  }
  const fit = assignTables(tablesRemaining(bookings, date, time, rules), size, rules.maxParty);
  if (!fit) {
    const nearby = nearbyOpenings(bookings, date, time, size, rules).map(speakTime);
    const extra = nearby.length ? nearby.join(", ") : "";
    return {
      ...say(language, {
        en: `${speakDate(date)} at ${speakTime(time)} is full for ${size}.${extra ? ` Still open: ${extra}.` : ""}`,
        hi: `${speakDate(date)} को ${speakTime(time)} ${size} लोगों के लिए भरा है।${extra ? ` ये समय खाली हैं: ${extra}.` : ""}`,
        pa: `${speakDate(date)} ਨੂੰ ${speakTime(time)} ${size} ਲੋਕਾਂ ਲਈ ਭਰਿਆ ਹੈ।${extra ? ` ਇਹ ਸਮੇਂ ਖਾਲੀ ਹਨ: ${extra}.` : ""}`,
      }),
      href: `/book?party=${size}&date=${date}`,
      label: linkLabel(language, false),
    };
  }
  return {
    ...say(language, {
      en: `${speakDate(date)} at ${speakTime(time)} for ${size} is free on the book. The table is yours for ${source.service.seatingMinutes} minutes.`,
      hi: `${speakDate(date)}, ${speakTime(time)}, ${size} लोगों के लिए मेज खाली है। मेज ${source.service.seatingMinutes} मिनट के लिए है।`,
      pa: `${speakDate(date)}, ${speakTime(time)}, ${size} ਲੋਕਾਂ ਲਈ ਮੇਜ਼ ਖਾਲੀ ਹੈ। ਮੇਜ਼ ${source.service.seatingMinutes} ਮਿੰਟ ਲਈ ਹੈ।`,
    }),
    href: `/book?party=${size}&date=${date}&time=${time}`,
    label: linkLabel(language, true),
  };
}

const MISSING = {
  party: { en: "how many people", hi: "कितने लोग", pa: "ਕਿੰਨੇ ਲੋਕ" },
  day: { en: "which day", hi: "कौन सा दिन", pa: "ਕਿਹੜਾ ਦਿਨ" },
  time: { en: "what time", hi: "कितने बजे", pa: "ਕਿੰਨੇ ਵਜੇ" },
};

function linkLabel(language: Language, exact: boolean): string {
  if (exact) {
    return language === "hi" ? "यह मेज रखें" : language === "pa" ? "ਇਹ ਮੇਜ਼ ਰੱਖੋ" : "Hold this table";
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
  const open = speakTime(source.service.open);
  const close = speakTime(source.service.close);
  const last = speakTime(source.service.lastSeating);
  const day = source.service.closedWeekday;
  if (monday) {
    return {
      en: `We're closed on ${DAY_LABELS.en[day]}s. Other days the doors are open ${open} to ${close}. Last seating is ${last}.`,
      hi: `${DAY_LABELS.hi[day]} को कैफ़े बंद है। बाकी दिन ${open} से ${close} तक खुला है। आखिरी सीटिंग ${last} है।`,
      pa: `${DAY_LABELS.pa[day]} ਨੂੰ ਕੈਫੇ ਬੰਦ ਹੈ। ਬਾਕੀ ਦਿਨ ${open} ਤੋਂ ${close} ਤੱਕ ਖੁੱਲ੍ਹਾ ਹੈ। ਆਖ਼ਰੀ ਸੀਟਿੰਗ ${last} ਹੈ।`,
    };
  }
  return {
    en: `Open ${open} to ${close}, except ${DAY_LABELS.en[day]}s. Last seating is ${last}. A table is yours for ${source.service.seatingMinutes} minutes.`,
    hi: `${DAY_LABELS.hi[day]} को बंद। बाकी दिन ${open} से ${close} तक। आखिरी सीटिंग ${last}। मेज ${source.service.seatingMinutes} मिनट के लिए।`,
    pa: `${DAY_LABELS.pa[day]} ਨੂੰ ਬੰਦ। ਬਾਕੀ ਦਿਨ ${open} ਤੋਂ ${close} ਤੱਕ। ਆਖ਼ਰੀ ਸੀਟਿੰਗ ${last}। ਮੇਜ਼ ${source.service.seatingMinutes} ਮਿੰਟ ਲਈ।`,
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
            : /cake|birthday|केक|ਕੇਕ/i.test(text)
              ? "cakes"
              : /phone|call|फ़ोन|ਫ਼ੋਨ/i.test(text)
                ? "largeParty"
                : "";
  if (key && source.notes[key]) return source.notes[key];
  const address = source.location.addressLines.join(", ");
  return {
    en: `We're at ${address}, ${source.location.landmark}.`,
    hi: `हम ${address} पर हैं, ${source.location.landmark}.`,
    pa: `ਅਸੀਂ ${address} ਉੱਤੇ ਹਾਂ, ${source.location.landmark}.`,
  };
}

function dietCopy(source: Cafe, text: string, language: Language): Record<Language, string> {
  const names = (items: MenuItem[]) => join(items.map((item) => `${dishName(item, language)} (${rupees(item.price)})`), language);
  if (/nut|मेव|नट|ਮੇਵ/i.test(text)) {
    const nuts = source.menu.filter((item) => item.allergens.includes("nuts"));
    return {
      en: `These have nuts: ${names(nuts)}. The bakery is not a sealed nut-free room.`,
      hi: `इनमें मेवे हैं: ${names(nuts)}। बेकरी बंद मेवा-रहित कमरा नहीं है।`,
      pa: `ਇਹਨਾਂ ਵਿੱਚ ਮੇਵੇ ਹਨ: ${names(nuts)}। ਬੇਕਰੀ ਬੰਦ ਮੇਵਾ-ਰਹਿਤ ਕਮਰਾ ਨਹੀਂ ਹੈ।`,
    };
  }
  if (/vegan|वीगन/i.test(text)) {
    const vegan = source.menu.filter((item) => item.tags.includes("vegan") || item.allergens.length === 0);
    return {
      en: `Without milk or eggs: ${names(vegan)}. The bakes use butter or ghee.`,
      hi: `दूध या अंडे के बिना: ${names(vegan)}। बेक में मक्खन या घी है।`,
      pa: `ਦੁੱਧ ਜਾਂ ਅੰਡੇ ਤੋਂ ਬਿਨਾਂ: ${names(vegan)}। ਬੇਕ ਵਿੱਚ ਮੱਖਣ ਜਾਂ ਘਿਓ ਹੈ।`,
    };
  }
  if (/gluten|ग्लूटेन|ਗਲੂਟਨ/i.test(text)) {
    const free = source.menu.filter((item) => !item.allergens.includes("gluten"));
    return {
      en: `No wheat listed: ${names(free)}. The kitchen is not a gluten-free room.`,
      hi: `गेहूँ नहीं लिखा: ${names(free)}। रसोई ग्लूटेन-रहित कमरा नहीं है।`,
      pa: `ਕਣਕ ਨਹੀਂ ਲਿਖੀ: ${names(free)}। ਰਸੋਈ ਗਲੂਟਨ-ਰਹਿਤ ਕਮਰਾ ਨਹੀਂ ਹੈ।`,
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
  if (/mutton|meat|कीमा|ਕੀਮਾ|मटन/i.test(text)) {
    const meat = source.menu.filter((item) => item.diet === "meat");
    return {
      en: `The meat on the counter: ${names(meat)}.`,
      hi: `काउंटर पर माँस: ${names(meat)}।`,
      pa: `ਕਾਊਂਟਰ ਉੱਤੇ ਮਾਸ: ${names(meat)}।`,
    };
  }
  return {
    en: "Tell me the allergen — nuts, gluten, dairy, or egg — and I'll name the plates.",
    hi: "एलर्जी बताएँ — मेवे, ग्लूटेन, डेयरी, या अंडा — मैं प्लेटों के नाम बताऊँगा।",
    pa: "ਐਲਰਜੀ ਦੱਸੋ — ਮੇਵੇ, ਗਲੂਟਨ, ਡੇਅਰੀ, ਜਾਂ ਅੰਡਾ — ਮੈਂ ਪਲੇਟਾਂ ਦੇ ਨਾਮ ਦੱਸਾਂਗਾ।",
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
    en: `From the counter: ${line}.`,
    hi: `काउंटर पर: ${line}।`,
    pa: `ਕਾਊਂਟਰ ਉੱਤੇ: ${line}।`,
  };
}

function describe(language: Language, item: MenuItem): CounterReply {
  const name = dishName(item, language);
  const price = rupees(item.price);
  const allergens = item.allergens.length ? item.allergens.join(", ") : "";
  return say(language, {
    en: `${item.name} is ${price}. ${item.description}${allergens ? ` Allergens: ${allergens}.` : " No allergens listed."}`,
    hi: `${name} ${price} का है।${allergens ? ` एलर्जी: ${allergens}.` : " कोई एलर्जी नहीं लिखी।"}`,
    pa: `${name} ${price} ਦਾ ਹੈ।${allergens ? ` ਐਲਰਜੀ: ${allergens}.` : " ਕੋਈ ਐਲਰਜੀ ਨਹੀਂ ਲਿਖੀ।"}`,
  });
}

const STOP = new Set(["the", "and", "for", "with", "you", "your", "how", "much", "what", "whats", "does", "tell", "about", "please", "this", "that", "from", "have", "any", "not"]);

function scoreMenu(lower: string, menu: MenuItem[]): { item: MenuItem; score: number }[] {
  const words = lower.split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 2 && !STOP.has(word));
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
  const lead = text.match(new RegExp(`(?:table\\s+for|party\\s+of|for|के\\s+लिए|ਲਈ)\\s+(\\d+|${word})`, "i"));
  const raw = (counted?.[1] ?? lead?.[1] ?? "").toLowerCase();
  if (!raw) return null;
  const party = PARTY_WORDS[raw] ?? Number(raw);
  if (!Number.isInteger(party) || party < 1 || party > 8) return null;
  return party;
}

type ClockParse = { hhmm: string; assumedEvening: boolean } | { error: Record<Language, string> } | null;

function parseClock(text: string): ClockParse {
  const lower = text.toLowerCase();
  if (/\bnoon\b|दोपहर|ਦੁਪਹਿਰ/.test(lower)) return { hhmm: "12:00", assumedEvening: false };
  let hour: number | null = null;
  let minute = 0;
  let meridiem: string | null = null;
  let period: string | null = null;
  const ampm = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  const named = text.match(/(सुबह|शाम|ਸਵੇਰੇ|ਸ਼ਾਮ)?\s*(\d{1,2})(?::(\d{2}))?\s*(?:बजे|ਵਜੇ)/);
  const colon = lower.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  const at = lower.match(/\bat\s+(\d{1,2})(?::(\d{2}))?\b/);
  if (ampm) {
    hour = Number(ampm[1]);
    minute = ampm[2] ? Number(ampm[2]) : 0;
    meridiem = ampm[3];
  } else if (named) {
    period = named[1] ?? null;
    hour = Number(named[2]);
    minute = named[3] ? Number(named[3]) : 0;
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
  const evening = period === "शाम" || period === "ਸ਼ਾਮ";
  const morning = period === "सुबह" || period === "ਸਵੇਰੇ";
  if (!meridiem && evening && hour < 12) hour += 12;
  if (!meridiem && morning && hour === 12) hour = 0;
  if (!meridiem && !period && hour >= 1 && hour <= 7) {
    hour += 12;
    assumedEvening = true;
  }
  if (minute % 30 !== 0) {
    return {
      error: {
        en: "We seat on the hour and the half hour.",
        hi: "सीटिंग पूरे घंटे और साढ़े घंटे पर होती है।",
        pa: "ਸੀਟਿੰਗ ਪੂਰੇ ਘੰਟੇ ਅਤੇ ਸਾਢੇ ਘੰਟੇ ਉੱਤੇ ਹੁੰਦੀ ਹੈ।",
      },
    };
  }
  const hhmm = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  if (!seatingSlots(8 * 60, 21 * 60).includes(hhmm)) {
    return {
      error: {
        en: "Seatings run from 8:00 am to 9:00 pm.",
        hi: "सीटिंग सुबह 8 बजे से रात 9 बजे तक है।",
        pa: "ਸੀਟਿੰਗ ਸਵੇਰੇ 8 ਵਜੇ ਤੋਂ ਰਾਤ 9 ਵਜੇ ਤੱਕ ਹੈ।",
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
