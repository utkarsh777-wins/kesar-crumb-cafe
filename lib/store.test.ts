import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Booking } from "./booking";
import { createBookingStore } from "./store";

const dirs: string[] = [];

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

function sample(id = "KC-TEST"): Booking {
  return {
    id,
    name: "Asha Rao",
    phone: "9845012345",
    email: "asha@example.com",
    party: 2,
    date: "2026-10-31",
    time: "19:00",
    note: "window",
    tables: { two: 1, four: 0, six: 0 },
    status: "confirmed",
  };
}

describe("booking store", () => {
  it("round-trips a booking through a local JSON file and posts the webhook", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "kesar-"));
    dirs.push(dir);
    const fetchImpl = vi.fn(async () => new Response("ok", { status: 200 }));
    const store = createBookingStore({
      filePath: path.join(dir, "bookings.json"),
      webhookUrl: "https://script.google.com/macros/s/example/exec",
      fetchImpl,
    });
    const saved = await store.add(sample());
    expect(saved.webhook).toBe(true);
    expect(await store.list()).toEqual([sample()]);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("script.google.com");
    expect(JSON.parse(String(init.body)).event).toBe("booking.created");
    const released = sample();
    released.status = "cancelled";
    await store.replace(released);
    expect((await store.list())[0].status).toBe("cancelled");
  });

  it("keeps the local booking when the webhook fails", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "kesar-"));
    dirs.push(dir);
    const store = createBookingStore({
      filePath: path.join(dir, "bookings.json"),
      webhookUrl: "https://example.test/hook",
      fetchImpl: vi.fn(async () => {
        throw new Error("offline");
      }),
    });
    const saved = await store.add(sample("KC-KEEP"));
    expect(saved.webhook).toBe(false);
    expect((await store.list())[0].id).toBe("KC-KEEP");
  });
});
