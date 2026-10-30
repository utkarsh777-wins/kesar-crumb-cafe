"use server";

import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { signViewToken } from "@/lib/view-token";

export async function unlockBookings(formData: FormData) {
  const secret = process.env.BOOKINGS_VIEW_SECRET ?? "";
  const given = String(formData.get("secret") ?? "");
  if (!secret || !safeEqual(secret, given)) redirect("/bookings?error=1");
  const jar = await cookies();
  jar.set("bookings_view", signViewToken(secret), {
    httpOnly: true,
    sameSite: "lax",
    path: "/bookings",
    maxAge: 60 * 60 * 12,
  });
  redirect("/bookings");
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
