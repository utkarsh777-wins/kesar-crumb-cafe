"use client";

import { useLanguage } from "@/lib/use-language";
import type { Cafe } from "@/lib/content";
import { weekHours, visitHeading, VISIT_TIP_KEYS } from "@/lib/content";
import { VisitMap } from "./VisitMap";

export function VisitDetails({ cafe }: { cafe: Cafe }) {
  const language = useLanguage();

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
        </div>
        <VisitMap cafe={cafe} />
      </div>
    </div>
  );
}
