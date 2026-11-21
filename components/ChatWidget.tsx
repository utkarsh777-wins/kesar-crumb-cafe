"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Language } from "@/lib/content";
import { getStoredLanguage, setStoredLanguage, LANGUAGE_EVENT } from "@/lib/use-language";

type Bubble = {
  id: number;
  from: "guest" | "counter";
  text: string;
  href?: string;
  label?: string;
  language: Language;
};

const CHIPS: Record<Language, string[]> = {
  en: ["Hours today", "Table for 2 tomorrow at 7pm", "Anything with nuts?"],
  hi: ["आज का समय", "कल शाम 7 बजे 2 लोगों के लिए टेबल", "मेवे किसमें हैं?"],
  pa: ["ਅੱਜ ਦਾ ਸਮਾਂ", "ਕੱਲ੍ਹ ਸ਼ਾਮ 7 ਵਜੇ 2 ਲੋਕਾਂ ਲਈ ਟੇਬਲ", "ਕਿਹੜੀਆਂ ਚੀਜ਼ਾਂ ਵਿੱਚ ਮੇਵੇ ਹਨ?"],
};

const GREETING: Record<Language, string> = {
  en: "Ask about a dish, the hours, or a table.",
  hi: "नमस्ते! मैं टेबल बुक करने, मेनू बताने और कैफ़े खुला है या नहीं, यह बताने में मदद कर सकता हूँ।",
  pa: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਟੇਬਲ ਬੁੱਕ ਕਰਨ, ਮੇਨੂ ਦੱਸਣ ਅਤੇ ਕੈਫੇ ਖੁੱਲ੍ਹਾ ਹੈ ਜਾਂ ਨਹੀਂ, ਇਹ ਦੱਸਣ ਵਿੱਚ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ।",
};

const PLACEHOLDER: Record<Language, string> = {
  en: "A table, a dish, an allergen",
  hi: "टेबल, डिश, या एलर्जी",
  pa: "ਟੇਬਲ, ਡਿਸ਼, ਜਾਂ ਐਲਰਜੀ",
};

const SEND: Record<Language, string> = { en: "Send", hi: "भेजें", pa: "ਭੇਜੋ" };
const LAUNCH: Record<Language, string> = { en: "Ask us", hi: "हमसे पूछें", pa: "ਸਾਨੂੰ ਪੁੱਛੋ" };
const CLOSE: Record<Language, string> = { en: "Close", hi: "बंद करें", pa: "ਬੰਦ ਕਰੋ" };

export function ChatWidget() {
  const [language, setLanguage] = useState<Language>("en");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Bubble[]>([{ id: 1, from: "counter", text: GREETING.en, language: "en" }]);
  const listRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(2);
  const languageRef = useRef(language);
  languageRef.current = language;

  useEffect(() => {
    const saved = getStoredLanguage();
    if (saved !== "en") setLanguage(saved);

    const onLanguageChange = (event: Event) => {
      const custom = event as CustomEvent<Language>;
      if ((custom.detail === "en" || custom.detail === "hi" || custom.detail === "pa") && custom.detail !== languageRef.current) {
        setLanguage(custom.detail);
      }
    };
    window.addEventListener(LANGUAGE_EVENT, onLanguageChange);
    return () => window.removeEventListener(LANGUAGE_EVENT, onLanguageChange);

  }, []);

  useEffect(() => {
    setStoredLanguage(language);
    setMessages((current) => {
      if (current.length === 1 && current[0].from === "counter") {
        return [{ id: current[0].id, from: "counter", text: GREETING[language], language }];
      }
      return current;
    });
  }, [language]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, open]);

  async function ask(text: string, forced?: Language) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const preference = forced ?? languageRef.current;
    const guestId = nextId.current++;
    const counterId = nextId.current++;
    setMessages((current) => [...current, { id: guestId, from: "guest", text: trimmed, language: preference }]);
    setDraft("");
    setOpen(true);
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: trimmed, language: preference }),
    });
    const payload = (await response.json()) as { text?: string; href?: string; label?: string; language?: Language };
    const replyLanguage = payload.language === "hi" || payload.language === "pa" ? payload.language : "en";
    setMessages((current) => [
      ...current,
      {
        id: counterId,
        from: "counter",
        text: payload.text || "Try that again in a moment.",
        href: payload.href,
        label: payload.label,
        language: replyLanguage,
      },
    ]);
  }

  useEffect(() => {
    const onAsk = (event: Event) => {
      const detail = (event as CustomEvent<{ en: string; hi: string; pa: string }>).detail;
      if (!detail) return;
      const preference = languageRef.current;
      void ask(detail[preference], preference);
    };
    window.addEventListener("kesar-ask", onAsk);
    return () => window.removeEventListener("kesar-ask", onAsk);
  }, []);

  return (
    <div className={open ? "chat-dock is-open" : "chat-dock"}>
      {open && (
        <section className={`chat-panel lang-${language}`} lang={language} aria-label="Ask us">
          <header className="chat-head">
            <div>
              <p className="eyebrow">Chat</p>
              <h2>Ask Kesar & Crumb</h2>
            </div>
            <button type="button" className="text-button" onClick={() => setOpen(false)}>
              {CLOSE[language]}
            </button>
          </header>
          <div className="lang-switch" role="group" aria-label="Language">
            {(
              [
                ["en", "English"],
                ["hi", "हिन्दी"],
                ["pa", "ਪੰਜਾਬੀ"],
              ] as const
            ).map(([code, label]) => (
              <button key={code} type="button" aria-pressed={language === code} onClick={() => setLanguage(code)}>
                {label}
              </button>
            ))}
          </div>
          <div className="chat-log" ref={listRef} role="log" aria-live="polite">
            {messages.map((message) => (
              <article key={message.id} className={`bubble ${message.from} lang-${message.language}`} lang={message.language}>
                <p>{message.text}</p>
                {message.href && message.label && (
                  <Link href={message.href} onClick={() => setOpen(false)}>
                    {message.label}
                  </Link>
                )}
              </article>
            ))}
          </div>
          <div className="chips">
            {CHIPS[language].map((chip) => (
              <button key={chip} type="button" onClick={() => void ask(chip)}>
                {chip}
              </button>
            ))}
          </div>
          <form
            className="chat-form"
            onSubmit={(event) => {
              event.preventDefault();
              void ask(draft);
            }}
          >
            <label htmlFor="counter-message" className="sr-only">
              Message the café
            </label>
            <input
              id="counter-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={PLACEHOLDER[language]}
              autoComplete="off"
            />
            <button type="submit">{SEND[language]}</button>
          </form>
        </section>
      )}
      <button type="button" className={`chat-launcher lang-${language}`} lang={language} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <svg className="launcher-icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
          <path
            fill="currentColor"
            d="M5 4.75h14A2.25 2.25 0 0 1 21.25 7v8A2.25 2.25 0 0 1 19 17.25H9.1L5.2 20.4a.75.75 0 0 1-1.2-.6v-2.55H5A2.25 2.25 0 0 1 2.75 15V7A2.25 2.25 0 0 1 5 4.75z"
          />
        </svg>
        <span className="launcher-label">{open ? CLOSE[language] : LAUNCH[language]}</span>
      </button>
    </div>
  );
}

export function askAboutDish(names: { en: string; hi: string; pa: string }) {
  window.dispatchEvent(new CustomEvent("kesar-ask", { detail: names }));
}
