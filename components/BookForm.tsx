"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Booking, SlotView } from "@/lib/booking";
import { cafe, rules } from "@/lib/content";
import { chipDate, kolkataNow, parseMinutes, seatingSlots, speakDate, speakTime, upcomingOpenDates } from "@/lib/time";
import { whatsAppHref } from "@/lib/whatsapp";

const GROUPS = [
  { label: "Morning", from: 8 * 60, to: 12 * 60 },
  { label: "Afternoon", from: 12 * 60, to: 17 * 60 },
  { label: "Evening", from: 17 * 60, to: 22 * 60 },
];

const RECEIPTS = "kesar-crumb-receipts-v2";

export function BookForm({ whatsappNumber }: { whatsappNumber: string }) {
  const params = useSearchParams();
  const search = params.toString();
  const [now, setNow] = useState(() => kolkataNow());
  const dates = useMemo(() => upcomingOpenDates(now.date, 14, rules.closedWeekday), [now.date]);
  const [party, setParty] = useState(2);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("19:00");
  const [slots, setSlots] = useState<SlotView[]>([]);
  const [closed, setClosed] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmed, setConfirmed] = useState<Booking | null>(null);
  const [receipts, setReceipts] = useState<Booking[]>([]);
  const [releaseRef, setReleaseRef] = useState("");
  const [releasePhone, setReleasePhone] = useState("");
  const [releaseMessage, setReleaseMessage] = useState("");

  useEffect(() => {
    const stored = window.localStorage.getItem(RECEIPTS);
    if (!stored) return;
    try {
      const parsed = JSON.parse(stored) as Booking[];
      if (Array.isArray(parsed)) setReceipts(parsed);
    } catch {
      window.localStorage.removeItem(RECEIPTS);
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(kolkataNow()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const query = new URLSearchParams(search);
    const nextParty = Number(query.get("party"));
    const nextDate = query.get("date") ?? "";
    const nextTime = query.get("time") ?? "";
    const openDates = upcomingOpenDates(kolkataNow().date, 14, rules.closedWeekday);
    setParty(nextParty >= 1 && nextParty <= rules.maxParty ? nextParty : 2);
    setDate(openDates.includes(nextDate) ? nextDate : openDates[0] ?? "");
    if (seatingSlots(rules.openMinutes, rules.lastSeatingMinutes).includes(nextTime)) setTime(nextTime);
  }, [search]);

  useEffect(() => {
    if (!date) return;
    let ignore = false;
    fetch(`/api/availability?date=${date}&party=${party}`)
      .then((response) => response.json())
      .then((payload: { closed?: boolean; slots?: SlotView[] }) => {
        if (ignore) return;
        setClosed(!!payload.closed);
        setSlots(payload.slots ?? []);
      })
      .catch(() => {
        if (!ignore) setError("The times didn't load. Try again in a moment.");
      });
    return () => {
      ignore = true;
    };
  }, [date, party, confirmed]);

  function remember(next: Booking[]) {
    setReceipts(next);
    window.localStorage.setItem(RECEIPTS, JSON.stringify(next));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, phone, email, party, date, time, note }),
    });
    const payload = (await response.json()) as { booking?: Booking; reason?: string };
    setPending(false);
    if (!response.ok || !payload.booking) {
      setError(payload.reason || "That table wasn't held.");
      setConfirmed(null);
      return;
    }
    setConfirmed(payload.booking);
    setReleaseRef(payload.booking.id);
    setReleasePhone(phone);
    remember([payload.booking, ...receipts.filter((item) => item.id !== payload.booking?.id)]);
  }

  async function onRelease(event: FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/bookings/cancel", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reference: releaseRef, phone: releasePhone }),
    });
    const payload = (await response.json()) as { booking?: Booking; reason?: string };
    if (!response.ok || !payload.booking) {
      setReleaseMessage(payload.reason || "That table wasn't released.");
      return;
    }
    remember(receipts.map((item) => (item.id === payload.booking?.id ? payload.booking : item)));
    setReleaseMessage(`${payload.booking.id} is released. The table is free again.`);
    if (confirmed?.id === payload.booking.id) setConfirmed(null);
  }

  const selected = slots.find((slot) => slot.time === time);
  const alternatives = slots.filter((slot) => slot.open).slice(0, 3).map((slot) => speakTime(slot.time));
  const whatsapp = confirmed
    ? whatsAppHref(
        whatsappNumber,
        `Hello, this is ${confirmed.name}. Reference ${confirmed.id} for ${confirmed.party} on ${confirmed.date} at ${confirmed.time}.`,
      )
    : null;
  const mine = receipts.filter((item) => item.status === "confirmed");

  return (
    <>
      {confirmed && (
        <section className="confirmation" role="status">
          <p className="eyebrow">Table booked</p>
          <h2>{confirmed.id}</h2>
          <p>
            {speakDate(confirmed.date)} · {speakTime(confirmed.time)} · {confirmed.party}{" "}
            {confirmed.party === 1 ? "guest" : "guests"}
          </p>
          <p>
            {confirmed.name}, we’ll look for you at the door. Show this reference. The hold is {cafe.service.holdMinutes}{" "}
            minutes.
          </p>
          {whatsapp && (
            <p>
              <a className="button" href={whatsapp}>
                WhatsApp this reference
              </a>
            </p>
          )}
          <button type="button" className="button button-quiet" onClick={() => setConfirmed(null)}>
            Book another
          </button>
        </section>
      )}

      <form className="book-form" onSubmit={onSubmit}>
        <fieldset>
          <legend>Party size</legend>
          <div className="choice-row" role="radiogroup" aria-label="Party size">
            {Array.from({ length: rules.maxParty }, (_, index) => index + 1).map((size) => (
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
          {closed && <p className="warning">The café is closed that day.</p>}
          {GROUPS.map((group) => (
            <div key={group.label} className="slot-group">
              <h2>{group.label}</h2>
              <div className="choice-row">
                {seatingSlots(rules.openMinutes, rules.lastSeatingMinutes)
                  .filter((slot) => {
                    const minute = parseMinutes(slot);
                    return minute >= group.from && minute < group.to;
                  })
                  .map((slot) => {
                    const view = slots.find((item) => item.time === slot);
                    const passed = view?.passed ?? (date === now.date && parseMinutes(slot) <= now.minutes);
                    const open = view ? view.open : !passed;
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
          {selected?.open && (
            <p className="availability">
              Open for {party}. About {selected.seatsRemaining} seats still free around this time, shared with overlapping
              seatings.
            </p>
          )}
          {selected && !selected.open && !selected.passed && (
            <p className="availability warning">
              Full for a party of {party} at {speakTime(time)}.
              {alternatives.length > 0 && ` Still open: ${alternatives.join(", ")}.`}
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
            <input value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" inputMode="tel" placeholder="98450 12345" required />
          </label>
          <label>
            Email
            <input value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" inputMode="email" placeholder="Optional" />
          </label>
          <label className="wide">
            Note
            <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="High chair, birthday, leave the onion off" />
          </label>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button" type="submit" disabled={pending}>
          {pending ? "Holding…" : "Hold this table"}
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
                <strong>{booking.id}</strong> · {speakDate(booking.date)} · {speakTime(booking.time)} · {booking.party} · {booking.name}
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
    </>
  );
}
