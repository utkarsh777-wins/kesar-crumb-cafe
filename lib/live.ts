import "server-only";
import type { Booking } from "./booking";
import { bookingStore } from "./store";

export async function liveBookings(): Promise<Booking[]> {
  return bookingStore().list();
}
