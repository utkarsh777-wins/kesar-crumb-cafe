import { Link } from "react-router-dom";
import { useEffect } from "react";
import { CAFE } from "../data/cafe";
import { MENU, rupees } from "../data/menu";
import { BunArt } from "../components/Marks";
import { isOpenAt, kolkataNow } from "../lib/time";

const RIBBON = ["Saffron crumb bun", "Filter coffee", "Cutting chai", "Kesari rava", "Ghee croissant", "Keema puff"];

export function HomePage() {
  useEffect(() => {
    document.title = "Kesar & Crumb — saffron bakery café";
  }, []);
  const now = kolkataNow();
  const open = isOpenAt(now);
  const signatures = MENU.filter((item) => item.signature).slice(0, 4);

  return (
    <>
      <section className="hero shell">
        <div className="hero-copy">
          <p className="eyebrow">
            {CAFE.neighbourhood}, {CAFE.city} · since {CAFE.established}
          </p>
          <h1>
            Saffron in the crumb.
            <em> Coffee that waits for you.</em>
          </h1>
          <p className="lede">
            A {CAFE.seats}-seat bakery café. Buns laminated with ghee, filter coffee in steel, and a table you can
            hold before you leave the house.
          </p>
          <div className="hero-actions">
            <Link className="button" to="/book">
              Book a table
            </Link>
            <Link className="button button-quiet" to="/menu">
              Read the menu
            </Link>
          </div>
        </div>
        <div className="hero-side">
          <BunArt />
          <aside className="ticket">
            <p className="eyebrow">{open ? "Open now" : "Closed just now"}</p>
            <p className="ticket-hours">8am – 10pm</p>
            <p>Last seating 9pm</p>
            <p>Monday the room is dark.</p>
          </aside>
        </div>
      </section>
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...RIBBON, ...RIBBON].map((item, index) => (
            <span key={`${item}-${index}`}>{item}</span>
          ))}
        </div>
      </div>
      <section className="shell block">
        <div className="section-head">
          <p className="eyebrow">On the counter</p>
          <h2>Four things worth the walk.</h2>
        </div>
        <div className="signature-grid">
          {signatures.map((item) => (
            <article key={item.id} className="signature">
              <p className="price">{rupees(item.price)}</p>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="shell story">
        <div>
          <p className="eyebrow">The room</p>
          <h2>Thirty seats, one communal table, Mondays off.</h2>
          <p>
            Kesar & Crumb opened on Church Street in 2019, when a pastry cook from Malleswaram and a filter-coffee
            family from Basavanagudi decided the city needed a bun that tasted like a wedding sweet and a cup that
            tasted like a darshini.
          </p>
          <p>You have the table for {CAFE.seatingMinutes} minutes. We hold it for {CAFE.holdMinutes} after the time on the book.</p>
        </div>
        <ul className="facts">
          <li>
            <strong>6</strong>
            <span>two-tops</span>
          </li>
          <li>
            <strong>3</strong>
            <span>four-tops</span>
          </li>
          <li>
            <strong>1</strong>
            <span>communal six</span>
          </li>
          <li>
            <strong>90</strong>
            <span>minutes at the table</span>
          </li>
        </ul>
      </section>
      <section className="band">
        <div className="shell band-inner">
          <div>
            <p className="eyebrow">The book</p>
            <h2>Hold a table without calling through the lunch rush.</h2>
            <p>Pick a day we’re open, a half-hour seating, and a party of up to 8. The counter can start it for you.</p>
          </div>
          <Link className="button" to="/book">
            See seatings
          </Link>
        </div>
      </section>
    </>
  );
}
