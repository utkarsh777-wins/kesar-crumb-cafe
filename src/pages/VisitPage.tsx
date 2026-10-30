import { useEffect } from "react";
import { CAFE, WEEK_HOURS } from "../data/cafe";

export function VisitPage() {
  useEffect(() => {
    document.title = "Visit — Kesar & Crumb";
  }, []);

  return (
    <section className="shell block">
      <div className="section-head">
        <p className="eyebrow">Find the room</p>
        <h1>18 Church Street.</h1>
        <p className="lede">
          Between the bookshops and the flower sellers. If you smell butter and cardamom, you’re close.
        </p>
      </div>
      <div className="visit-grid">
        <div>
          <h2>Hours</h2>
          <table className="hours">
            <caption className="sr-only">Opening hours</caption>
            <tbody>
              {WEEK_HOURS.map((row) => (
                <tr key={row.day}>
                  <th scope="row">{row.day}</th>
                  <td>{row.closed ? "Closed" : `${row.open} – ${row.close}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>{CAFE.lastSeatingLabel}. A seating lasts {CAFE.seatingMinutes} minutes.</p>
          <h2>Before you come</h2>
          <ul className="plain-list">
            <li>Paid street parking on Church Street. UB City’s lot is a six-minute walk.</li>
            <li>Two high chairs. Mention them in the booking note.</li>
            <li>Dogs stay outside. There’s water by the step.</li>
            <li>UPI, cards, and cash. Booking a table is free.</li>
            <li>Parties larger than 8: call {CAFE.phoneDisplay}.</li>
          </ul>
          <p>
            <a href={`tel:${CAFE.phoneTel}`}>{CAFE.phoneDisplay}</a>
            <span aria-hidden="true"> · </span>
            <a href={`mailto:${CAFE.email}`}>{CAFE.email}</a>
          </p>
        </div>
        <div className="map-card">
          <iframe title="Map of Church Street, Bengaluru" src={CAFE.mapEmbed} loading="lazy" />
          <p>
            {CAFE.addressLines.join(", ")}
            <br />
            <a href={CAFE.mapLink}>Open the map</a>
          </p>
        </div>
      </div>
    </section>
  );
}
