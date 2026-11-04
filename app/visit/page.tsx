import { cafe, weekHours } from "@/lib/content";
import { whatsAppHref, publicWhatsAppNumber } from "@/lib/whatsapp";

export const metadata = { title: "Visit" };

export default function VisitPage() {
  const whatsapp = whatsAppHref(publicWhatsAppNumber(), `Hello ${cafe.name}`);
  return (
    <section className="shell block">
      <div className="section-head">
        <p className="eyebrow">Visit us</p>
        <h1>
          {cafe.location.road}, {cafe.location.city}.
        </h1>
        <p className="lede">On {cafe.location.road}, {cafe.location.landmark}.</p>
      </div>
      <div className="visit-grid">
        <div>
          <h2>Hours</h2>
          <table className="hours">
            <caption className="sr-only">Opening hours</caption>
            <tbody>
              {weekHours().map((row) => (
                <tr key={row.day}>
                  <th scope="row">{row.day}</th>
                  <td>{row.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>A seating lasts {cafe.service.seatingMinutes} minutes.</p>
          <h2>Before you come</h2>
          <ul className="plain-list">
            <li>{cafe.notes.parking.en}</li>
            <li>{cafe.notes.kids.en}</li>
            <li>{cafe.notes.dogs.en}</li>
            <li>{cafe.notes.payment.en}</li>
            <li>{cafe.notes.largeParty.en}</li>
          </ul>
          <p>
            {cafe.contact.phoneTel ? (
              <a href={`tel:${cafe.contact.phoneTel}`}>{cafe.contact.phoneDisplay}</a>
            ) : (
              <span>{cafe.contact.phoneDisplay}</span>
            )}
            <span aria-hidden="true"> · </span>
            <a href={`mailto:${cafe.contact.email}`}>{cafe.contact.email}</a>
            {whatsapp && (
              <>
                <span aria-hidden="true"> · </span>
                <a href={whatsapp}>WhatsApp</a>
              </>
            )}
          </p>
        </div>
        <div className="map-card">
          <iframe
            title={cafe.notes.mapTitle.en}
            src={`https://www.google.com/maps?q=${encodeURIComponent("GT Road, Phagwara, Punjab")}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <p>{cafe.notes.mapCaption.en}</p>
        </div>
      </div>
    </section>
  );
}
