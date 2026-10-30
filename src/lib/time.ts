export const OPEN_MINUTES = 8 * 60;
export const LAST_SEATING_MINUTES = 21 * 60;
export const CLOSE_MINUTES = 22 * 60;
export const SEATING_MINUTES = 90;
export const CLOSED_WEEKDAY = 1;

export function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function parseMinutes(hhmm: string): number {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return hours * 60 + minutes;
}

export function seatingSlots(): string[] {
  const slots: string[] = [];
  for (let minute = OPEN_MINUTES; minute <= LAST_SEATING_MINUTES; minute += 30) {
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

export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days, 12));
  return next.toISOString().slice(0, 10);
}

export function weekdayIndex(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12)).getUTCDay();
}

export function isClosedDay(date: string): boolean {
  return weekdayIndex(date) === CLOSED_WEEKDAY;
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
  const format = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const parts = format.formatToParts(stamp);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return { weekday: read("weekday"), day: read("day"), month: read("month") };
}

export type Clock = { date: string; minutes: number };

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

export function upcomingOpenDates(today: string, count = 14): string[] {
  const dates: string[] = [];
  let cursor = today;
  for (let guard = 0; dates.length < count && guard < count + 8; guard += 1) {
    if (!isClosedDay(cursor)) dates.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return dates;
}

export function isOpenAt(clock: Clock): boolean {
  if (isClosedDay(clock.date)) return false;
  return clock.minutes >= OPEN_MINUTES && clock.minutes < CLOSE_MINUTES;
}
