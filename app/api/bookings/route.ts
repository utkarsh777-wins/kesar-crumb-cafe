import { NextResponse } from "next/server";
import { confirmBooking, type BookingRequest } from "@/lib/booking";
import { rules } from "@/lib/content";
import { liveBookings } from "@/lib/live";
import { bookingStore } from "@/lib/store";
import { kolkataNow } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Partial<BookingRequest> | null;
  const bookingRequest: BookingRequest = {
    name: String(body?.name ?? ""),
    phone: String(body?.phone ?? ""),
    email: String(body?.email ?? ""),
    party: Number(body?.party),
    date: String(body?.date ?? ""),
    time: String(body?.time ?? ""),
    note: String(body?.note ?? "").slice(0, 280),
  };
  const now = kolkataNow();
  const existing = await liveBookings(now.date);
  const result = confirmBooking(existing, bookingRequest, now, rules);
  if (!result.ok) return NextResponse.json({ reason: result.reason }, { status: 400 });
  const saved = await bookingStore().add(result.booking);
  return NextResponse.json({ booking: result.booking, webhook: saved.webhook });
}
