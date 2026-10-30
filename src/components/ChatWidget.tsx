import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { reply } from "../lib/chat";
import { floorBookings } from "../lib/storage";
import { kolkataNow } from "../lib/time";

type Bubble = {
  id: number;
  from: "guest" | "counter";
  text: string;
  href?: string;
  label?: string;
};

const CHIPS = ["Hours today", "Table for 2 tomorrow at 7pm", "Anything with nuts?", "What's saffron today?"];

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Bubble[]>([
    {
      id: 1,
      from: "counter",
      text: "This is the counter. Ask about a dish, the hours, or a table for tonight.",
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(2);
  const submitRef = useRef<(text: string) => void>(() => {});

  submitRef.current = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const now = kolkataNow();
    const answer = reply(trimmed, now, floorBookings(now.date));
    const guestId = nextId.current++;
    const counterId = nextId.current++;
    setMessages((current) => [
      ...current,
      { id: guestId, from: "guest", text: trimmed },
      { id: counterId, from: "counter", text: answer.text, href: answer.href, label: answer.label },
    ]);
    setDraft("");
    setOpen(true);
  };

  useEffect(() => {
    const onAsk = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (typeof detail === "string") submitRef.current(detail);
    };
    window.addEventListener("kesar-ask", onAsk);
    return () => window.removeEventListener("kesar-ask", onAsk);
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    list.scrollTop = list.scrollHeight;
  }, [messages, open]);

  return (
    <div className="chat-dock">
      {open && (
        <section className="chat-panel" aria-label="Ask the counter">
          <header className="chat-head">
            <div>
              <p className="eyebrow">The counter</p>
              <h2>Ask Kesar & Crumb</h2>
            </div>
            <button type="button" className="text-button" onClick={() => setOpen(false)}>
              Close
            </button>
          </header>
          <div className="chat-log" ref={listRef} role="log" aria-live="polite">
            {messages.map((message) => (
              <article key={message.id} className={`bubble ${message.from}`}>
                <p>{message.text}</p>
                {message.href && message.label && (
                  <Link to={message.href} onClick={() => setOpen(false)}>
                    {message.label}
                  </Link>
                )}
              </article>
            ))}
          </div>
          <div className="chips">
            {CHIPS.map((chip) => (
              <button key={chip} type="button" onClick={() => submitRef.current(chip)}>
                {chip}
              </button>
            ))}
          </div>
          <form
            className="chat-form"
            onSubmit={(event) => {
              event.preventDefault();
              submitRef.current(draft);
            }}
          >
            <label htmlFor="counter-message" className="sr-only">
              Message the counter
            </label>
            <input
              id="counter-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="A table, a dish, an allergen"
              autoComplete="off"
            />
            <button type="submit">Send</button>
          </form>
        </section>
      )}
      <button type="button" className="chat-launcher" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {open ? "Close chat" : "Ask the counter"}
      </button>
    </div>
  );
}
