import { NextResponse } from "next/server";
import { allowModelRewrite, reply, type Language } from "@/lib/chat";
import { cafe, rules } from "@/lib/content";
import { liveBookings } from "@/lib/live";
import { allowedPrices, askModel, buildSystemPrompt, readProvider, resolveModel } from "@/lib/llm";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { kolkataNow } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!rateLimit(`chat:${clientIp(request)}`, 30, 60_000)) {
    return NextResponse.json({ text: "Too many messages. Wait a minute and try again.", language: "en", source: "rules" }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as { message?: unknown; language?: unknown } | null;
  const message = typeof body?.message === "string" ? body.message.slice(0, 1000) : "";
  const preference: Language = body?.language === "hi" || body?.language === "pa" ? body.language : "en";
  const clock = kolkataNow();
  const bookings = await liveBookings();
  const grounded = reply(message, clock, bookings, rules, preference, cafe);
  const provider = readProvider(process.env.LLM_PROVIDER);
  const modelText = !allowModelRewrite(grounded)
    ? null
    : await askModel({
    provider,
    apiKey: process.env.LLM_API_KEY ?? "",
    model: resolveModel(provider, process.env.LLM_MODEL),
    system: buildSystemPrompt(cafe, grounded.language, grounded.text),
    user: message,
    allowedPrices: allowedPrices(cafe),
  }).catch(() => null);

  return NextResponse.json({
    text: modelText ?? grounded.text,
    href: grounded.href,
    label: grounded.label,
    language: grounded.language,
    source: modelText ? "llm" : "rules",
  });
}
