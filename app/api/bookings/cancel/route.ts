import { NextResponse } from "next/server";
import { cancelBooking } from "@/lib/booking";
import { bookingStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { reference?: unknown; phone?: unknown } | null;
  const reference = typeof body?.reference === "string" ? body.reference : "";
  const phone = typeof body?.phone === "string" ? body.phone : "";
  const existing = await bookingStore().list();
  const result = cancelBooking(existing, reference, phone);
  if (!result.ok) return NextResponse.json({ reason: result.reason }, { status: 400 });
  await bookingStore().replace(result.booking);
  return NextResponse.json({ booking: result.booking });
}
