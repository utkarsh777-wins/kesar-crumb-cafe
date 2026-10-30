import Link from "next/link";
import { BunArt } from "@/components/Marks";
import { OpenTicket } from "@/components/OpenTicket";
import { cafe, rupees } from "@/lib/content";

export default function HomePage() {
  const signatures = cafe.menu.filter((item) => item.signature).slice(0, 4);
  const ribbon = cafe.menu.filter((item) => item.signature || item.tags.includes("punjabi")).map((item) => item.name);

  return (
    <>
      <section className="hero shell">
        <div className="hero-copy">
          <p className="eyebrow">{cafe.hero.eyebrow}</p>
          <h1>
            {cafe.hero.title}
            <em> {cafe.hero.titleEmphasis}</em>
          </h1>
          <p className="lede">{cafe.hero.lede}</p>
          <div className="hero-actions">
            <Link className="button" href="/book">
              Book a table
            </Link>
            <Link className="button button-quiet" href="/menu">
              Read the menu
            </Link>
          </div>
        </div>
        <div className="hero-side">
          <BunArt />
          <OpenTicket />
        </div>
      </section>
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...ribbon, ...ribbon].map((item, index) => (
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
          <h2>
            {cafe.service.seats} seats, one communal table, {cafe.service.closedDay}s off.
          </h2>
          <p>{cafe.story.en}</p>
          <p>
            You have the table for {cafe.service.seatingMinutes} minutes. We hold it for {cafe.service.holdMinutes} minutes
            after the time on the book.
          </p>
        </div>
        <ul className="facts">
          <li>
            <strong>{cafe.service.tables.two}</strong>
            <span>two-tops</span>
          </li>
          <li>
            <strong>{cafe.service.tables.four}</strong>
            <span>four-tops</span>
          </li>
          <li>
            <strong>{cafe.service.tables.six}</strong>
            <span>communal six</span>
          </li>
          <li>
            <strong>{cafe.service.seatingMinutes}</strong>
            <span>minutes at the table</span>
          </li>
        </ul>
      </section>
      <section className="band">
        <div className="shell band-inner">
          <div>
            <p className="eyebrow">The book</p>
            <h2>Hold a table without calling through the lunch rush.</h2>
            <p>Pick a day we’re open, a half-hour seating, and a party of up to {cafe.service.maxParty}. The counter can start it for you.</p>
          </div>
          <Link className="button" href="/book">
            See seatings
          </Link>
        </div>
      </section>
    </>
  );
}
