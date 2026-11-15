"use client";

import { useLanguage } from "@/lib/use-language";
import type { Cafe } from "@/lib/content";

export function VisitMap({ cafe }: { cafe: Cafe }) {
  const language = useLanguage();
  const mapTitle = cafe.notes.mapTitle[language] ?? cafe.notes.mapTitle.en;
  const mapCaption = cafe.notes.mapCaption[language] ?? cafe.notes.mapCaption.en;

  return (
    <div className={language !== "en" ? `lang-${language}` : undefined} lang={language}>
      <h2>{mapTitle}</h2>
      <div className="map-card">
        <iframe
          title={mapTitle}
          src="https://maps.google.com/maps?ll=31.6232,74.8795&z=17&t=m&output=embed"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
        <div className="map-warning" role="note">
          <svg
            className="map-pin"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>{mapCaption}</span>
        </div>
      </div>
    </div>
  );
}
