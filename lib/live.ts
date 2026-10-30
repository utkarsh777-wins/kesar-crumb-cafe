import "server-only";
import { seedBookings, type Booking } from "./booking";
import { rules } from "./content";
import { bookingStore } from "./store";
import { kolkataNow } from "./time";

export async function liveBookings(today = kolkataNow().date): Promise<Booking[]> {
  const stored = await bookingStore().list();
  return [...seedBookings(today, rules), ...stored];
}
