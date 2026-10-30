export type Clock = { date: string; minutes: number };

export function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function parseMinutes(hhmm: string): number {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return hours * 60 + minutes;
}

export function seatingSlots(openMinutes: number, lastSeatingMinutes: number): string[] {
  const slots: string[] = [];
  for (let minute = openMinutes; minute <= lastSeatingMinutes; minute += 30) {
    slots.push(formatMinutes(minute));
  }
  return slots;
}

export function speakTime(hhmm: string): string {
  const total = parseMinutes(hhmm);
  const hour24 = Math.floor(total / 60);
  const minutes = total % 60;
  const suffix = hour24 >= 12 ? "pm" : "am";
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function compactClock(hhmm: string): string {
  const total = parseMinutes(hhmm);
  const hour24 = Math.floor(total / 60);
  const minutes = total % 60;
  const suffix = hour24 >= 12 ? "pm" : "am";
  const hour12 = hour24 % 12 || 12;
  if (minutes === 0) return `${hour12}${suffix}`;
  return `${hour12}:${String(minutes).padStart(2, "0")}${suffix}`;
}

export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days, 12));
  return next.toISOString().slice(0, 10);
}

export function weekdayIndex(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12)).getUTCDay();
}

export function speakDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const stamp = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(stamp);
}

export function chipDate(date: string): { weekday: string; day: string; month: string } {
  const [year, month, day] = date.split("-").map(Number);
  const stamp = new Date(Date.UTC(year, month - 1, day, 12));
  const parts = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).formatToParts(stamp);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return { weekday: read("weekday"), day: read("day"), month: read("month") };
}

export function kolkataNow(now = new Date()): Clock {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "00";
  let hour = Number(read("hour"));
  if (hour === 24) hour = 0;
  return {
    date: `${read("year")}-${read("month")}-${read("day")}`,
    minutes: hour * 60 + Number(read("minute")),
  };
}

export function upcomingOpenDates(today: string, count: number, closedWeekday: number): string[] {
  const dates: string[] = [];
  let cursor = today;
  for (let guard = 0; dates.length < count && guard < count + 8; guard += 1) {
    if (weekdayIndex(cursor) !== closedWeekday) dates.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return dates;
}

const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function weekdayName(index: number): string {
  return WEEKDAY_NAMES[index] ?? "";
}
