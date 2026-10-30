import "server-only";
import { menuPrices, type Cafe, type Language } from "./content";
import { pricesAreGrounded } from "./llm-guard";

export { pricesAreGrounded };

export type ProviderName = "none" | "openai" | "groq" | "gemini" | "openrouter";

const OPENAI_STYLE: Record<Exclude<ProviderName, "none" | "gemini">, string> = {
  openai: "https://api.openai.com/v1/chat/completions",
  groq: "https://api.groq.com/openai/v1/chat/completions",
  openrouter: "https://openrouter.ai/api/v1/chat/completions",
};

const DEFAULT_MODELS: Record<Exclude<ProviderName, "none">, string> = {
  openai: "gpt-4o-mini",
  groq: "llama-3.3-70b-versatile",
  gemini: "gemini-2.0-flash",
  openrouter: "openai/gpt-4o-mini",
};

export function readProvider(value: string | undefined): ProviderName {
  const name = (value ?? "none").trim().toLowerCase();
  if (name === "openai" || name === "groq" || name === "gemini" || name === "openrouter") return name;
  return "none";
}

export function resolveModel(provider: ProviderName, model: string | undefined): string {
  if (provider === "none") return "";
  const trimmed = model?.trim();
  return trimmed ? trimmed : DEFAULT_MODELS[provider];
}

export function buildSystemPrompt(source: Cafe, language: Language, groundedDraft: string): string {
  const languageName = language === "hi" ? "Hindi in Devanagari" : language === "pa" ? "Punjabi in Gurmukhi" : "English";
  return [
    "You are the counter at the café described by this JSON. Use only this content.",
    "Never invent dishes, prices, ingredients, allergens, hours, or addresses.",
    "If a dish is not in the menu, say it is not on the counter.",
    "Every ₹ price you mention must match a price in the menu exactly.",
    "Never say a table is booked or reserved. If the draft offers a time, tell the guest to confirm it on the booking page.",
    `Reply in ${languageName}.`,
    "A grounded draft follows. You may rephrase it, but you must not contradict it.",
    `Draft: ${groundedDraft}`,
    JSON.stringify({
      name: source.name,
      story: source.story,
      location: source.location,
      contact: source.contact,
      service: source.service,
      notes: source.notes,
      menu: source.menu.map((item) => ({
        name: item.name,
        nameHi: item.nameHi,
        namePa: item.namePa,
        price: item.price,
        category: item.category,
        description: item.description,
        diet: item.diet,
        allergens: item.allergens,
        tags: item.tags,
      })),
    }),
  ].join("\n");
}

export async function askModel(input: {
  provider: ProviderName;
  apiKey: string;
  model: string;
  system: string;
  user: string;
  allowedPrices: number[];
  fetchImpl?: typeof fetch;
}): Promise<string | null> {
  if (input.provider === "none" || !input.apiKey.trim()) return null;
  const fetchImpl = input.fetchImpl ?? fetch;
  const text =
    input.provider === "gemini"
      ? await askGemini(input, fetchImpl)
      : await askOpenAiStyle(
          { provider: input.provider, apiKey: input.apiKey, model: input.model, system: input.system, user: input.user },
          fetchImpl,
        );
  if (!text?.trim()) return null;
  if (!pricesAreGrounded(text, input.allowedPrices)) return null;
  return text.trim();
}

async function askOpenAiStyle(
  input: { provider: Exclude<ProviderName, "none" | "gemini">; apiKey: string; model: string; system: string; user: string },
  fetchImpl: typeof fetch,
): Promise<string | null> {
  const response = await fetchImpl(OPENAI_STYLE[input.provider], {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: {
      authorization: `Bearer ${input.apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: input.model,
      temperature: 0.2,
      messages: [
        { role: "system", content: input.system },
        { role: "user", content: input.user },
      ],
    }),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return payload.choices?.[0]?.message?.content ?? null;
}

async function askGemini(
  input: { apiKey: string; model: string; system: string; user: string },
  fetchImpl: typeof fetch,
): Promise<string | null> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(input.model)}:generateContent`;
  const response = await fetchImpl(url, {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": input.apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: input.system }] },
      contents: [{ role: "user", parts: [{ text: input.user }] }],
    }),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? null;
}

export function allowedPrices(source: Cafe): number[] {
  return menuPrices(source);
}
