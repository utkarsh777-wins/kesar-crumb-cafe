import { describe, expect, it } from "vitest";
import { rules, cafe, menuPrices } from "./content";
import { detectLanguage, normalizeNukta, reply } from "./chat";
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
    expect(missing.text.toLowerCase()).toContain("not on our menu");
    expect(missing.text).not.toMatch(/₹/);
  });

  it("names Amritsar when asked where the café is", () => {
    expect(answer("where are you?").text).toContain("Amritsar");
    expect(answer("पता क्या है?").text).toContain("अमृतसर");
    expect(answer("पता क्या है?").text).toContain("नमूना पता");
    expect(answer("ਪਤਾ ਕੀ ਹੈ?").text).toContain("ਅੰਮ੍ਰਿਤਸਰ");
    expect(answer("ਪਤਾ ਕੀ ਹੈ?").text).toContain("ਨਮੂਨਾ ਪਤਾ");
  });
});

describe("indic parsing regressions", () => {
  it("keeps vowel signs so a Hindi dish name is recognised", () => {
    const result = answer("पिस्ता कूइन-अमान के बारे में बताओ");
    expect(result.text).toContain("पिस्ता कूइन-अमान");
    expect(result.text).not.toContain("मेनू में नहीं");
  });

  it("greets नमस्ते and ਸਤ ਸ੍ਰੀ ਅਕਾਲ instead of missing the menu", () => {
    expect(answer("नमस्ते").text).toContain("टेबल बुक");
    expect(answer("नमस्ते").text).not.toContain("मेनू में नहीं");
    expect(answer("ਸਤ ਸ੍ਰੀ ਅਕਾਲ").text).toContain("ਟੇਬਲ");
    expect(answer("ਸਤ ਸ੍ਰੀ ਅਕਾਲ").text).not.toContain("ਮੇਨੂ ਵਿੱਚ ਨਹੀਂ");
  });

  it("reads रात 8:30 as evening and does not turn रात 9:30 into 9:30 am", () => {
    const evening = answer("table for 2 tomorrow रात 8:30");
    expect(evening.href).toContain("time=20:30");
    expect(evening.href).not.toContain("time=08:30");
    const tooLate = answer("table for 2 tomorrow रात 9:30");
    expect(tooLate.href ?? "").not.toContain("time=09:30");
    expect(tooLate.text).not.toMatch(/9:30 am/);
  });

  it("does not treat 7pm or a friend as a party size", () => {
    const seven = answer("table for 7pm tomorrow");
    expect(seven.href ?? "").not.toContain("party=7");
    expect(seven.text.toLowerCase()).toContain("how many");
    const friend = answer("coffee for a friend at 8pm");
    expect(friend.href).toBeUndefined();
  });

  it("asks groups over 8 to call", () => {
    const result = answer("table for 10 tomorrow at 7pm");
    expect(result.href).toBeUndefined();
    expect(result.text.toLowerCase()).toContain("over 8");
    expect(answer("कल शाम 7 बजे 10 लोगों के लिए टेबल").text).toContain("8 से");
  });

  it("sends non-veg phrases to the meat answer", () => {
    expect(answer("non-veg").text.toLowerCase()).toContain("keema");
    expect(answer("non-veg").text).not.toContain("Maggi");
    expect(answer("ਨਾਨ-ਵੈਜ").text).toContain("ਕੀਮਾ");
    expect(answer("ਨਾਨ-ਵੈਜ").text).not.toContain("ਮੈਗੀ");
    expect(answer("नॉनवेज क्या है").text).toContain("कीमा");
    expect(answer("नॉनवेज क्या है").text).not.toContain("मेनू में नहीं");
  });

  it("answers Hindi and Punjabi diet words instead of missing the menu", () => {
    expect(answer("ग्लूटेन").text).not.toContain("मेनू में नहीं");
    expect(answer("ग्लूटेन").text).toContain("गेहूँ");
    expect(answer("कुछ वीगन है?").text).not.toContain("मेनू में नहीं");
    expect(answer("मटन").text).toContain("कीमा");
    expect(answer("ਗਲੂਟਨ").text).toContain("ਕਣਕ");
  });

  it("gives the sample phone number instead of the large-group line", () => {
    const english = answer("what's your phone number");
    expect(english.text).toContain("98XXX");
    expect(english.text.toLowerCase()).toContain("sample");
    expect(english.text.toLowerCase()).not.toContain("over 8");
    expect(answer("फ़ोन नंबर").text).toContain("नमूना नंबर");
    expect(answer("फ़ोन नंबर").text).not.toContain("(sample)");
  });

  it("does not read दोपहर 2 लोगों as 2 pm", () => {
    const result = answer("कल दोपहर 2 लोगों के लिए टेबल");
    expect(result.href ?? "").not.toContain("time=14:00");
    expect(result.text).toContain("कितने बजे");
  });

  it("asks for the missing booking detail in natural Hindi and Punjabi", () => {
    const hindi = answer("कल दोपहर 2 लोगों के लिए टेबल");
    expect(hindi.text).toContain("बुकिंग के लिए बताइए");
    expect(hindi.text).toContain("कितने बजे");
    expect(hindi.text).not.toContain("मुझे अभी");
    const punjabi = answer("ਕੱਲ੍ਹ 2 ਲੋਕਾਂ ਲਈ ਟੇਬਲ");
    expect(punjabi.text).toContain("ਬੁਕਿੰਗ ਲਈ ਦੱਸੋ");
    expect(punjabi.text).toContain("ਕਿੰਨੇ ਵਜੇ");
  });

  it("answers birthday cake in Hindi and Punjabi from the cake note", () => {
    expect(answer("बर्थडे केक").text).toContain("बर्थडे केक नहीं");
    expect(answer("बर्थडे केक").text).not.toContain("मेनू में नहीं");
    expect(answer("ਕੇਕ").text).toContain("ਕੇਕ");
    expect(answer("ਕੇਕ").text).not.toContain("ਮੇਨੂ ਵਿੱਚ ਨਹੀਂ");
  });

  it("starts a booking from tomorrow 7pm and from a group of 6", () => {
    const tomorrow = answer("tomorrow 7pm");
    expect(tomorrow.text.toLowerCase()).toContain("how many");
    expect(tomorrow.text.toLowerCase()).not.toContain("not on our menu");
    const group = answer("group of 6");
    expect(group.text.toLowerCase()).toContain("which day");
    expect(group.text.toLowerCase()).not.toContain("not on our menu");
  });

  it("speaks Hindi bookings with a local date, time, and allergen words", () => {
    const booked = answer("कल शाम 7 बजे 2 लोगों के लिए टेबल");
    expect(booked.text).toContain("शनिवार, 31 अक्टूबर");
    expect(booked.text).toContain("शाम 7 बजे");
    expect(booked.text).not.toMatch(/Saturday|\bpm\b/);
    const pinni = answer("पिन्नी के बारे में बताओ");
    expect(pinni.text).toContain("मेवे");
    expect(pinni.text).not.toMatch(/\b(nuts|gluten|dairy)\b/);
    expect(answer("क्या वीगन है?").text).not.toContain("फ़िल्टर कॉफ़ी");
  });
});

describe("chai and masala chai intent", () => {
  it("normalizes combining and precomposed nukta characters", () => {
    expect(normalizeNukta("च़ाय")).toBe("चाय");
    expect(normalizeNukta("ਜ਼")).toBe("ਜ");
    expect(normalizeNukta("ਫ਼")).toBe("ਫ");
    expect(normalizeNukta("ਸ਼")).toBe("ਸ");
    expect(normalizeNukta("क़")).toBe("क");
  });

  it("answers English masala chai and chai inquiries with real menu items", () => {
    const masala = answer("do you have masala chai");
    expect(masala.language).toBe("en");
    expect(masala.text).toContain("Cutting Chai");
    expect(masala.text).toContain("₹40");
    expect(masala.text).toContain("Kashmiri Kahwa");
    expect(masala.text).toContain("₹70");
    expect(masala.text.toLowerCase()).toContain("don't make a separate masala chai");
    expect(pricesAreGrounded(masala.text, menuPrices())).toBe(true);

    const chai = answer("chai");
    expect(chai.language).toBe("en");
    expect(chai.text).toContain("Cutting Chai");
    expect(chai.text).not.toContain("not on our menu");

    const chaa = answer("chaa");
    expect(chaa.language).toBe("en");
    expect(chaa.text).toContain("Cutting Chai");
    expect(chaa.text).not.toContain("not on our menu");
  });

  it("answers Hindi masala chai with real menu items and handles nuktas", () => {
    const hindi = answer("मसाला चाय मिलेगी?");
    expect(hindi.language).toBe("hi");
    expect(hindi.text).toContain("कटिंग चाय");
    expect(hindi.text).toContain("₹40");
    expect(hindi.text).toContain("कश्मीरी कहवा");
    expect(hindi.text).toContain("₹70");
    expect(hindi.text).not.toContain("मेनू में नहीं");
    expect(pricesAreGrounded(hindi.text, menuPrices())).toBe(true);

    const nuktaHindi = answer("मसाला च़ाय मिलेगी?");
    expect(nuktaHindi.language).toBe("hi");
    expect(nuktaHindi.text).toContain("कटिंग चाय");
    expect(nuktaHindi.text).not.toContain("मेनू में नहीं");

    const plainHindi = answer("चाय मिलेगी?");
    expect(plainHindi.language).toBe("hi");
    expect(plainHindi.text).toContain("कटिंग चाय");
    expect(plainHindi.text).not.toContain("मेनू में नहीं");
  });

  it("answers Punjabi masala chai with real menu items and handles nuktas", () => {
    const punjabi = answer("ਮਸਾਲਾ ਚਾਹ ਹੈ?");
    expect(punjabi.language).toBe("pa");
    expect(punjabi.text).toContain("ਕਟਿੰਗ ਚਾਹ");
    expect(punjabi.text).toContain("₹40");
    expect(punjabi.text).toContain("ਕਸ਼ਮੀਰੀ ਕਹਵਾ");
    expect(punjabi.text).toContain("₹70");
    expect(punjabi.text).not.toContain("ਮੇਨੂ ਵਿੱਚ ਨਹੀਂ");
    expect(pricesAreGrounded(punjabi.text, menuPrices())).toBe(true);

    const nuktaPunjabi = answer("ਮਸਾਲਾ ਚ਼ਾਹ ਹੈ?");
    expect(nuktaPunjabi.language).toBe("pa");
    expect(nuktaPunjabi.text).toContain("ਕਟਿੰਗ ਚਾਹ");
    expect(nuktaPunjabi.text).not.toContain("ਮੇਨੂ ਵਿੱਚ ਨਹੀਂ");

    const plainPunjabi = answer("ਕੀ ਚਾਹ ਮਿਲੇਗੀ?");
    expect(plainPunjabi.language).toBe("pa");
    expect(plainPunjabi.text).toContain("ਕਟਿੰਗ ਚਾਹ");
    expect(plainPunjabi.text).not.toContain("ਮੇਨੂ ਵਿੱਚ ਨਹੀਂ");
  });
});

describe("named item prices", () => {
  it("prices sweet lassi instead of the sweet-menu list", () => {
    const result = answer("How much is sweet lassi?");
    expect(result.language).toBe("en");
    expect(result.text).toContain("Sweet Lassi");
    expect(result.text).toContain("₹60");
    expect(result.text).not.toContain("Saffron Crumb Bun");
    expect(pricesAreGrounded(result.text, menuPrices())).toBe(true);
  });

  it("prices a mango shake by name", () => {
    const result = answer("How much is mango shake?");
    expect(result.text).toContain("Mango Shake");
    expect(result.text).toContain("₹70");
    expect(result.text).not.toContain("Sweet Lassi");
    expect(pricesAreGrounded(result.text, menuPrices())).toBe(true);
  });
});

