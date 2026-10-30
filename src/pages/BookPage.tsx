import { FormEvent, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CAFE } from "../data/cafe";
import {
  assignTables,
  cancelBooking,
  confirmBooking,
  nearbyOpenings,
  seatsRemaining,
  seedBookings,
  tablesRemaining,
  type Booking,
} from "../lib/booking";
import { loadUserBookings, saveUserBookings } from "../lib/storage";
import {
  chipDate,
  kolkataNow,
  parseMinutes,
  seatingSlots,
  speakDate,
  speakTime,
  upcomingOpenDates,
  type Clock,
} from "../lib/time";

const SLOT_GROUPS = [
  { label: "Morning", from: 8 * 60, to: 12 * 60 },
  { label: "Afternoon", from: 12 * 60, to: 17 * 60 },
  { label: "Evening", from: 17 * 60, to: 22 * 60 },
];

export function BookPage() {
  const [params] = useSearchParams();
  const [now, setNow] = useState(() => kolkataNow());
  const [userBookings, setUserBookings] = useState<Booking[]>(() => loadUserBookings());
  const [party, setParty] = useState(() => readInitial().party);
  const [date, setDate] = useState(() => readInitial().date);
  const [time, setTime] = useState(() => readInitial().time);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<Booking | null>(null);
  const [releaseRef, setReleaseRef] = useState("");
  const [releasePhone, setReleasePhone] = useState("");
  const [releaseMessage, setReleaseMessage] = useState("");

  const dates = useMemo(() => upcomingOpenDates(now.date, 14), [now.date]);
  const bookings = useMemo(() => [...seedBookings(now.date), ...userBookings], [now.date, userBookings]);

  useEffect(() => {
    document.title = "Book a table — Kesar & Crumb";
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(kolkataNow()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const search = params.toString();
  useEffect(() => {
    if (!search) return;
    const query = new URLSearchParams(search);
    const clock = kolkataNow();
    const nextParty = Number(query.get("party"));
    const choice = chooseSelection([...seedBookings(clock.date), ...loadUserBookings()], clock, {
      party: nextParty >= 1 && nextParty <= 8 ? nextParty : 2,
      date: query.get("date") ?? "",
      time: query.get("time") ?? "",
    });
    setParty(choice.party);
    setDate(choice.date);
    setTime(choice.time);
  }, [search]);

  const remaining = date && time ? tablesRemaining(bookings, date, time) : null;
  const assignment = remaining ? assignTables(remaining, party) : null;
  const alternatives = date && time && !assignment ? nearbyOpenings(bookings, date, time, party) : [];

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = confirmBooking(
      bookings,
      { name, phone, email, party, date, time, note },
      now,
    );
    if (!result.ok) {
      setError(result.reason);
      setConfirmed(null);
      return;
    }
    const next = [...userBookings, result.booking];
    setUserBookings(next);
    saveUserBookings(next);
    setConfirmed(result.booking);
    setError("");
    setReleaseRef(result.booking.id);
    setReleasePhone(phone);
  }

  function onRelease(event: FormEvent) {
    event.preventDefault();
    const result = cancelBooking(bookings, releaseRef, releasePhone);
    if (!result.ok) {
      setReleaseMessage(result.reason);
      return;
    }
    const next = userBookings.map((booking) => (booking.id === result.booking.id ? result.booking : booking));
    setUserBookings(next);
    saveUserBookings(next);
    setReleaseMessage(`${result.booking.id} is released. The table is back on the book.`);
    if (confirmed?.id === result.booking.id) setConfirmed(null);
  }

  const mine = userBookings
    .filter((booking) => booking.status === "confirmed")
    .slice()
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

  return (
    <section className="shell block">
      <div className="section-head">
        <p className="eyebrow">The book</p>
        <h1>Hold a table.</h1>
        <p className="lede">
          {CAFE.seats} seats on Church Street. You keep the table for {CAFE.seatingMinutes} minutes, and we hold it for{" "}
          {CAFE.holdMinutes} after the time you pick. Mondays are closed.
        </p>
      </div>

      {confirmed && (
        <section className="confirmation" role="status">
          <p className="eyebrow">You’re on the book</p>
          <h2>{confirmed.id}</h2>
          <p>
            {speakDate(confirmed.date)} · {speakTime(confirmed.time)} · {confirmed.party}{" "}
            {confirmed.party === 1 ? "guest" : "guests"}
          </p>
          <p>
            {confirmed.name}, we’ll look for you at the door. Show this reference. The hold is {CAFE.holdMinutes}{" "}
            minutes.
          </p>
          <button type="button" className="button button-quiet" onClick={() => setConfirmed(null)}>
            Book another
          </button>
        </section>
      )}

      <form className="book-form" onSubmit={onSubmit}>
        <fieldset>
          <legend>Party size</legend>
          <div className="choice-row" role="radiogroup" aria-label="Party size">
            {Array.from({ length: 8 }, (_, index) => index + 1).map((size) => (
              <button
                key={size}
                type="button"
                role="radio"
                aria-checked={party === size}
                className={party === size ? "choice selected" : "choice"}
                onClick={() => setParty(size)}
              >
                {size}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Day</legend>
          <div className="choice-row dates">
            {dates.map((item) => {
              const chip = chipDate(item);
              return (
                <button
                  key={item}
                  type="button"
                  className={date === item ? "date-chip selected" : "date-chip"}
                  aria-pressed={date === item}
                  onClick={() => setDate(item)}
                >
                  <span>{chip.weekday}</span>
                  <strong>{chip.day}</strong>
                  <span>{chip.month}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend>Seating</legend>
          {SLOT_GROUPS.map((group) => (
            <div key={group.label} className="slot-group">
              <h2>{group.label}</h2>
              <div className="choice-row">
                {seatingSlots()
                  .filter((slot) => {
                    const minute = parseMinutes(slot);
                    return minute >= group.from && minute < group.to;
                  })
                  .map((slot) => {
                    const passed = date === now.date && parseMinutes(slot) <= now.minutes;
                    const open = !passed && !!assignTables(tablesRemaining(bookings, date, slot), party);
                    return (
                      <button
                        key={slot}
                        type="button"
                        className={time === slot ? "choice selected" : "choice"}
                        aria-pressed={time === slot}
                        disabled={!open}
                        onClick={() => setTime(slot)}
                      >
                        {speakTime(slot)}
                        <span className="slot-state">{passed ? "Passed" : open ? "Open" : "Full"}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
          {assignment && remaining && (
            <p className="availability">
              Open for {party}. About {seatsRemaining(remaining)} seats still free around this time, shared with
              overlapping seatings.
            </p>
          )}
          {!assignment && time && (
            <p className="availability warning">
              Full for a party of {party} at {speakTime(time)}.
              {alternatives.length > 0 && ` Still open: ${alternatives.map(speakTime).join(", ")}.`}
            </p>
          )}
        </fieldset>

        <div className="guest-fields">
          <label>
            Name
            <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
          </label>
          <label>
            Mobile
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              autoComplete="tel"
              inputMode="tel"
              placeholder="98450 12345"
              required
            />
          </label>
          <label>
            Email
            <input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              inputMode="email"
              required
            />
          </label>
          <label className="wide">
            Note
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="High chair, birthday, leave the onion off"
            />
          </label>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button" type="submit">
          Hold this table
        </button>
      </form>

      <section className="release">
        <h2>Your tables</h2>
        {mine.length === 0 ? (
          <p>Nothing held in this browser yet.</p>
        ) : (
          <ul className="plain-list">
            {mine.map((booking) => (
              <li key={booking.id}>
                <strong>{booking.id}</strong> · {speakDate(booking.date)} · {speakTime(booking.time)} · {booking.party}{" "}
                · {booking.name}
              </li>
            ))}
          </ul>
        )}
        <form className="release-form" onSubmit={onRelease}>
          <h3>Release a table</h3>
          <label>
            Reference
            <input value={releaseRef} onChange={(event) => setReleaseRef(event.target.value)} placeholder="KC-1A2B" />
          </label>
          <label>
            Mobile
            <input value={releasePhone} onChange={(event) => setReleasePhone(event.target.value)} inputMode="tel" />
          </label>
          <button className="button button-quiet" type="submit">
            Release
          </button>
          {releaseMessage && <p role="status">{releaseMessage}</p>}
        </form>
      </section>
    </section>
  );
}

function readInitial() {
  const clock = kolkataNow();
  const query = new URLSearchParams(window.location.search);
  const nextParty = Number(query.get("party"));
  return chooseSelection([...seedBookings(clock.date), ...loadUserBookings()], clock, {
    party: nextParty >= 1 && nextParty <= 8 ? nextParty : 2,
    date: query.get("date") ?? "",
    time: query.get("time") ?? "",
  });
}

function chooseSelection(
  bookings: Booking[],
  now: Clock,
  current: { party: number; date: string; time: string },
): { party: number; date: string; time: string } {
  const dates = upcomingOpenDates(now.date, 14);
  const party = current.party;
  const date = dates.includes(current.date) ? current.date : "";
  const time = seatingSlots().includes(current.time) ? current.time : "";
  if (date && time) return { party, date, time };
  const preferredDates = date ? [date, ...dates.filter((item) => item !== date)] : dates;
  const preferredTimes = ["19:00", "19:30", "13:00", "12:00", ...seatingSlots()];
  for (const candidateDate of preferredDates) {
    for (const candidateTime of preferredTimes) {
      if (candidateDate === now.date && parseMinutes(candidateTime) <= now.minutes) continue;
      if (assignTables(tablesRemaining(bookings, candidateDate, candidateTime), party)) {
        return { party, date: candidateDate, time: candidateTime };
      }
    }
  }
  return { party, date: dates[0] ?? now.date, time: "19:00" };
}
