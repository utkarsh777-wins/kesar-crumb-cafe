"use client";

import { useEffect, useState } from "react";
import { cafe, rules } from "@/lib/content";
import { compactClock, kolkataNow, weekdayIndex } from "@/lib/time";

export function OpenTicket() {
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    const now = kolkataNow();
    setOpen(
      weekdayIndex(now.date) !== cafe.service.closedWeekday &&
        now.minutes >= rules.openMinutes &&
        now.minutes < rules.closeMinutes,
    );
  }, []);

  return (
    <aside className="ticket">
      <p className="eyebrow">{open === null ? "Hours" : open ? "Open now" : "Closed just now"}</p>
      <p className="ticket-hours">
        {compactClock(cafe.service.open)} – {compactClock(cafe.service.close)}
      </p>
      <p>Last seating {compactClock(cafe.service.lastSeating)}</p>
      <p>{cafe.service.closedDay} the room is dark.</p>
    </aside>
  );
}
