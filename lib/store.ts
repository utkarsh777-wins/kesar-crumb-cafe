import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Booking } from "./booking";

export type BookingStore = {
  list(): Promise<Booking[]>;
  add(booking: Booking): Promise<{ webhook: boolean }>;
  replace(booking: Booking): Promise<{ webhook: boolean }>;
};

type StoreOptions = {
  filePath?: string;
  webhookUrl?: string;
  fetchImpl?: typeof fetch;
};

export function createBookingStore(options: StoreOptions = {}): BookingStore {
  let filePath = options.filePath ?? defaultFilePath();
  const webhookUrl = options.webhookUrl ?? process.env.BOOKING_WEBHOOK_URL ?? "";
  const fetchImpl = options.fetchImpl ?? fetch;
  let chain: Promise<unknown> = Promise.resolve();

  function exclusive<T>(work: () => Promise<T>): Promise<T> {
    const run = chain.then(work, work);
    chain = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  async function persist(bookings: Booking[]): Promise<void> {
    const body = JSON.stringify({ bookings }, null, 2);
    try {
      await mkdir(path.dirname(filePath), { recursive: true });
      await writeFile(filePath, body, "utf8");
    } catch (error) {
      if (!isReadOnly(error)) throw error;
      filePath = path.join("/tmp", "kesar-crumb-bookings.json");
      await writeFile(filePath, body, "utf8");
    }
  }

  async function save(booking: Booking, event: "booking.created" | "booking.cancelled"): Promise<{ webhook: boolean }> {
    const current = await readBookings(filePath);
    const next = current.some((item) => item.id === booking.id)
      ? current.map((item) => (item.id === booking.id ? booking : item))
      : [...current, booking];
    await persist(next);
    return { webhook: await notifyWebhook(webhookUrl, event, booking, fetchImpl) };
  }

  return {
    list: () => exclusive(() => readBookings(filePath)),
    add: (booking) => exclusive(() => save(booking, "booking.created")),
    replace: (booking) => exclusive(() => save(booking, "booking.cancelled")),
  };
}

function defaultFilePath(): string {
  return process.env.BOOKINGS_FILE || path.join(process.cwd(), "data", "bookings.json");
}

async function readBookings(filePath: string): Promise<Booking[]> {
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as { bookings?: unknown };
    if (!Array.isArray(parsed.bookings)) return [];
    return parsed.bookings.filter(isBooking);
  } catch (error) {
    if (isMissing(error)) return [];
    throw error;
  }
}

async function notifyWebhook(
  webhookUrl: string,
  event: string,
  booking: Booking,
  fetchImpl: typeof fetch,
): Promise<boolean> {
  if (!webhookUrl) return false;
  try {
    const response = await fetchImpl(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ event, booking }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

function isBooking(value: unknown): value is Booking {
  if (!value || typeof value !== "object") return false;
  const booking = value as Partial<Booking>;
  return typeof booking.id === "string" && typeof booking.date === "string" && typeof booking.phone === "string" && !!booking.tables;
}

function isMissing(error: unknown): boolean {
  return !!error && typeof error === "object" && "code" in error && (error as { code?: string }).code === "ENOENT";
}

function isReadOnly(error: unknown): boolean {
  const code = !!error && typeof error === "object" && "code" in error ? (error as { code?: string }).code : "";
  return code === "EROFS" || code === "EACCES" || code === "EPERM";
}

let singleton: BookingStore | null = null;

export function bookingStore(): BookingStore {
  singleton ??= createBookingStore();
  return singleton;
}
