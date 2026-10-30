import { describe, expect, it, vi } from "vitest";
import { cafe } from "./content";
import { askModel, buildSystemPrompt, readProvider, resolveModel } from "./llm";
import { pricesAreGrounded } from "./llm-guard";

describe("llm provider", () => {
  it("treats a missing or unknown provider as none and does not call the network", async () => {
    const fetchImpl = vi.fn();
    expect(readProvider(undefined)).toBe("none");
    expect(readProvider("nope")).toBe("none");
    const text = await askModel({
      provider: "none",
      apiKey: "secret",
      model: "gpt-4o-mini",
      system: "system",
      user: "hello",
      allowedPrices: [180],
      fetchImpl,
    });
    expect(text).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("calls OpenAI-compatible hosts with the key only on the server request", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: "Pinni is ₹90." } }] }), { status: 200 }));
    const text = await askModel({
      provider: "groq",
      apiKey: "server-key",
      model: resolveModel("groq", ""),
      system: buildSystemPrompt(cafe, "en", "Pinni is ₹90."),
      user: "pinni?",
      allowedPrices: [90],
      fetchImpl,
    });
    expect(text).toContain("₹90");
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer server-key");
  });

  it("drops a model reply that invents a price", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: "Truffle pizza is ₹999." } }] }), { status: 200 }));
    const text = await askModel({
      provider: "openai",
      apiKey: "server-key",
      model: "gpt-4o-mini",
      system: "system",
      user: "pizza",
      allowedPrices: [90, 180],
      fetchImpl,
    });
    expect(text).toBeNull();
    expect(pricesAreGrounded("Truffle pizza is ₹999.", [90, 180])).toBe(false);
  });

  it("calls Gemini with the key in a header", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "केसर क्रम्ब बन ₹180 का है।" }] } }] }), { status: 200 }),
    );
    const text = await askModel({
      provider: "gemini",
      apiKey: "gemini-key",
      model: "gemini-2.0-flash",
      system: "system",
      user: "केसर",
      allowedPrices: [180],
      fetchImpl,
    });
    expect(text).toContain("₹180");
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("generativelanguage.googleapis.com");
    expect(url).not.toContain("gemini-key");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("gemini-key");
  });
});
