import { cookies } from "next/headers";
import { unlockBookings } from "./actions";
import { bookingStore } from "@/lib/store";
import { speakDate, speakTime } from "@/lib/time";
import { verifyViewToken } from "@/lib/view-token";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bookings" };

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const secret = process.env.BOOKINGS_VIEW_SECRET ?? "";
  const query = await searchParams;
  if (!secret) {
    return (
      <section className="shell block">
        <p className="eyebrow">The book</p>
        <h1>Bookings stay private.</h1>
        <p>Set BOOKINGS_VIEW_SECRET on the server to open this page.</p>
      </section>
    );
  }
  const jar = await cookies();
  if (!verifyViewToken(secret, jar.get("bookings_view")?.value)) {
    return (
      <section className="shell block">
        <p className="eyebrow">The book</p>
        <h1>Open the book.</h1>
        <form className="unlock" action={unlockBookings}>
          <label>
            Secret
            <input name="secret" type="password" autoComplete="current-password" required />
          </label>
          <button className="button" type="submit">
            View bookings
          </button>
          {query.error && (
            <p className="form-error" role="alert">
              That secret didn’t match.
            </p>
          )}
        </form>
      </section>
    );
  }

  const bookings = (await bookingStore().list()).slice().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  return (
    <section className="shell block">
      <p className="eyebrow">The book</p>
      <h1>Tables held.</h1>
      <p>Standing floor holds are counted in availability and are not listed here.</p>
      {bookings.length === 0 ? (
        <p>No bookings in the local book yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="book-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>When</th>
                <th>Party</th>
                <th>Guest</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td>{booking.id}</td>
                  <td>
                    {speakDate(booking.date)} · {speakTime(booking.time)}
                  </td>
                  <td>{booking.party}</td>
                  <td>
                    {booking.name}
                    <br />
                    {booking.phone}
                    <br />
                    {booking.email}
                    {booking.note && (
                      <>
                        <br />
                        {booking.note}
                      </>
                    )}
                  </td>
                  <td>{booking.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
