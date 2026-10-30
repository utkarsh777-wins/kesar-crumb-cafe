import { NextResponse } from "next/server";
import { availabilityFor } from "@/lib/booking";
import { rules } from "@/lib/content";
import { liveBookings } from "@/lib/live";
import { kolkataNow } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const date = url.searchParams.get("date") ?? "";
  const party = Number(url.searchParams.get("party") ?? "2");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ reason: "Pick a date." }, { status: 400 });
  }
  const now = kolkataNow();
  const bookings = await liveBookings(now.date);
  const size = Number.isInteger(party) ? party : 2;
  return NextResponse.json(availabilityFor(bookings, date, size, now, rules));
}
