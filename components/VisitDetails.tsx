"use client";

import { useLanguage } from "@/lib/use-language";
import type { Cafe } from "@/lib/content";
import { weekHours, visitHeading, VISIT_TIP_KEYS } from "@/lib/content";
import { whatsAppHref, publicWhatsAppNumber } from "@/lib/whatsapp";
import { VisitMap } from "./VisitMap";

export function VisitDetails({ cafe }: { cafe: Cafe }) {
  const language = useLanguage();
  const whatsapp = whatsAppHref(publicWhatsAppNumber(), `Hello ${cafe.name}`);

  const eyebrow = cafe.notes.visitEyebrow[language];
  const heading = visitHeading(cafe, language);
  const hoursTitle = cafe.notes.hoursTitle[language];
  const hoursCaption = cafe.notes.hoursCaption[language];
  const seating = cafe.notes.seating[language].replace("{minutes}", String(cafe.service.seatingMinutes));
  const beforeYouCome = cafe.notes.beforeYouCome[language];
  const rows = weekHours(cafe, language);

  return (
    <div className={language !== "en" ? `lang-${language}` : undefined} lang={language}>
      <div className="section-head">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{heading}</h1>
      </div>
      <div className="visit-grid">
        <div>
          <h2>{hoursTitle}</h2>
          <table className="hours">
            <caption className="sr-only">{hoursCaption}</caption>
            <tbody>
              {rows.map((row) => (
                <tr key={row.day}>
                  <th scope="row">{row.day}</th>
                  <td>{row.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>{seating}</p>
          <h2>{beforeYouCome}</h2>
          <ul className="plain-list">
            {VISIT_TIP_KEYS.map((key) => (
              <li key={key}>{cafe.notes[key][language]}</li>
            ))}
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
        <VisitMap cafe={cafe} />
      </div>
    </div>
  );
}
