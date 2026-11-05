"use client";

import { useEffect, useState } from "react";
import type { Language } from "./content";

const STORAGE_KEY = "kesar-language";
export const LANGUAGE_EVENT = "kesar-language";

export function getStoredLanguage(): Language {
  if (typeof window === "undefined") return "en";
  const saved = window.sessionStorage.getItem(STORAGE_KEY);
  return saved === "hi" || saved === "pa" || saved === "en" ? saved : "en";
}

export function setStoredLanguage(lang: Language) {
  if (typeof window === "undefined") return;
  const current = window.sessionStorage.getItem(STORAGE_KEY);
  window.sessionStorage.setItem(STORAGE_KEY, lang);
  if (current !== lang) {
    window.dispatchEvent(new CustomEvent(LANGUAGE_EVENT, { detail: lang }));
  }
}

export function useLanguage(): Language {
  const [language, setLanguage] = useState<Language>("en");

  useEffect(() => {
    setLanguage(getStoredLanguage());

    const onLanguageChange = (event: Event) => {
      const custom = event as CustomEvent<Language>;
      if (custom.detail === "en" || custom.detail === "hi" || custom.detail === "pa") {
        setLanguage(custom.detail);
      }
    };

    window.addEventListener(LANGUAGE_EVENT, onLanguageChange);
    return () => window.removeEventListener(LANGUAGE_EVENT, onLanguageChange);
  }, []);

  return language;
}
