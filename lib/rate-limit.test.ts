import { describe, expect, it } from "vitest";
import { rateLimit } from "./rate-limit";

describe("rateLimit", () => {
  it("blocks a key after the limit inside the window", () => {
    expect(rateLimit("test-ip", 2, 1_000, 0)).toBe(true);
    expect(rateLimit("test-ip", 2, 1_000, 10)).toBe(true);
    expect(rateLimit("test-ip", 2, 1_000, 20)).toBe(false);
    expect(rateLimit("test-ip", 2, 1_000, 2_000)).toBe(true);
  });
});