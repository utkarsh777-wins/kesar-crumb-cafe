import Link from "next/link";
import { cafe } from "@/lib/content";
import { whatsAppHref, publicWhatsAppNumber } from "@/lib/whatsapp";
import { NavLinks } from "./NavLinks";

export function SiteHeader() {
  const whatsapp = whatsAppHref(publicWhatsAppNumber(), `Hello ${cafe.name}, I'd like a table.`);
  return (
    <header className="topbar">
      <div className="shell bar">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <span>
            Kesar <em>&</em> Crumb
          </span>
        </Link>
        <NavLinks />
        <div className="header-actions">
          {whatsapp && (
            <a className="text-button whatsapp" href={whatsapp}>
              WhatsApp
            </a>
          )}
          <Link href="/book" className="nav-cta">
            Book a table
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div>
          <p className="brand footer-brand">
            Kesar <em>&</em> Crumb
          </p>
          <p>{cafe.location.address.en}</p>
        </div>
        <div>
          <p>
            {cafe.location.road}, {cafe.location.city}
          </p>
          <p>Closed {cafe.service.closedDay}s</p>
        </div>
        <div>
          <p>{cafe.contact.phoneTel ? <a href={`tel:${cafe.contact.phoneTel}`}>{cafe.contact.phoneDisplay}</a> : cafe.contact.phoneDisplay}</p>
          <p>
            <a href={`mailto:${cafe.contact.email}`}>{cafe.contact.email}</a>
          </p>
        </div>
      </div>
      {cafe.sampleNote && <p className="shell footnote">{cafe.sampleNote}</p>}
    </footer>
  );
}
