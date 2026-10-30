import { NavLink, Outlet } from "react-router-dom";
import { CAFE } from "../data/cafe";
import { ChatWidget } from "./ChatWidget";

export function Layout() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <div className="shell bar">
          <NavLink to="/" className="brand" end>
            <span className="brand-mark" aria-hidden="true" />
            <span>
              Kesar <em>&</em> Crumb
            </span>
          </NavLink>
          <nav className="nav-links" aria-label="Primary">
            <NavLink to="/menu">Menu</NavLink>
            <NavLink to="/book">Book</NavLink>
            <NavLink to="/visit">Visit</NavLink>
          </nav>
          <NavLink to="/book" className="nav-cta">
            Book a table
          </NavLink>
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="shell footer-grid">
          <div>
            <p className="brand footer-brand">
              Kesar <em>&</em> Crumb
            </p>
            <p>{CAFE.addressLines.join(", ")}</p>
          </div>
          <div>
            <p>{CAFE.hoursLabel}</p>
            <p>{CAFE.lastSeatingLabel}</p>
          </div>
          <div>
            <p>
              <a href={`tel:${CAFE.phoneTel}`}>{CAFE.phoneDisplay}</a>
            </p>
            <p>
              <a href={`mailto:${CAFE.email}`}>{CAFE.email}</a>
            </p>
          </div>
        </div>
        <p className="shell footnote">
          Table holds live in this browser. The counter answers from the menu and the booking book on this device.
        </p>
      </footer>
      <ChatWidget />
    </>
  );
}
