import { describe, expect, it } from "vitest";
import { signViewToken, verifyViewToken } from "./view-token";

describe("bookings view token", () => {
  it("stores a signed expiry, not the secret", () => {
    const token = signViewToken("s3cret", 1_000);
    expect(token).not.toContain("s3cret");
    expect(verifyViewToken("s3cret", token, 1_000)).toBe(true);
    expect(verifyViewToken("s3cret", token, 1_000 + 13 * 60 * 60 * 1000)).toBe(false);
    expect(verifyViewToken("other", token, 1_000)).toBe(false);
  });
});
