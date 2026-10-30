import type { Language } from "./content";
import { speakDate, speakTime } from "./time";

const DAYS: Record<"hi" | "pa", string[]> = {
  hi: ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"],
  pa: ["ਐਤਵਾਰ", "ਸੋਮਵਾਰ", "ਮੰਗਲਵਾਰ", "ਬੁੱਧਵਾਰ", "ਵੀਰਵਾਰ", "ਸ਼ੁੱਕਰਵਾਰ", "ਸ਼ਨੀਵਾਰ"],
};

const MONTHS: Record<"hi" | "pa", string[]> = {
  hi: ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
  pa: ["ਜਨਵਰੀ", "ਫ਼ਰਵਰੀ", "ਮਾਰਚ", "ਅਪ੍ਰੈਲ", "ਮਈ", "ਜੂਨ", "ਜੁਲਾਈ", "ਅਗਸਤ", "ਸਤੰਬਰ", "ਅਕਤੂਬਰ", "ਨਵੰਬਰ", "ਦਸੰਬਰ"],
};

export function localDate(date: string, language: Language): string {
  if (language === "en") return speakDate(date);
  const [, month, day] = date.split("-").map(Number);
  const weekday = new Date(Date.UTC(Number(date.slice(0, 4)), month - 1, day, 12)).getUTCDay();
  return `${DAYS[language][weekday]}, ${day} ${MONTHS[language][month - 1]}`;
}

export function localTime(hhmm: string, language: Language): string {
  if (language === "en") return speakTime(hhmm);
  const [hour24, minute] = hhmm.split(":").map(Number);
  let hour = hour24;
  let period = language === "hi" ? "सुबह" : "ਸਵੇਰੇ";
  if (hour24 === 12) {
    period = language === "hi" ? "दोपहर" : "ਦੁਪਹਿਰ";
  } else if (hour24 > 12 && hour24 < 17) {
    hour = hour24 - 12;
    period = language === "hi" ? "दोपहर" : "ਦੁਪਹਿਰ";
  } else if (hour24 >= 17 && hour24 < 21) {
    hour = hour24 - 12;
    period = language === "hi" ? "शाम" : "ਸ਼ਾਮ";
  } else if (hour24 >= 21 || hour24 === 0) {
    hour = hour24 === 0 ? 12 : hour24 - 12;
    period = language === "hi" ? "रात" : "ਰਾਤ";
  }
  const clock = minute === 0 ? String(hour) : `${hour}:${String(minute).padStart(2, "0")}`;
  return language === "hi" ? `${period} ${clock} बजे` : `${period} ${clock} ਵਜੇ`;
}

export const ALLERGEN_LABELS: Record<Language, Record<string, string>> = {
  en: { gluten: "gluten", dairy: "dairy", nuts: "nuts", egg: "egg", mustard: "mustard" },
  hi: { gluten: "ग्लूटेन", dairy: "डेयरी", nuts: "मेवे", egg: "अंडा", mustard: "सरसों" },
  pa: { gluten: "ਗਲੂਟਨ", dairy: "ਡੇਅਰੀ", nuts: "ਮੇਵੇ", egg: "ਅੰਡਾ", mustard: "ਸਰ੍ਹੋਂ" },
};

export function allergenList(allergens: string[], language: Language): string {
  return allergens.map((item) => ALLERGEN_LABELS[language][item] ?? item).join(", ");
}
