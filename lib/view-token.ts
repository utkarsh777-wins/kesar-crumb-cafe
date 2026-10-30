import { createHmac, timingSafeEqual } from "node:crypto";

const TWELVE_HOURS = 12 * 60 * 60 * 1000;

export function signViewToken(secret: string, now = Date.now()): string {
  const expires = String(now + TWELVE_HOURS);
  const mac = createHmac("sha256", secret).update(expires).digest("hex");
  return `${expires}.${mac}`;
}

export function verifyViewToken(secret: string, token: string | undefined, now = Date.now()): boolean {
  if (!secret || !token) return false;
  const [expires, mac] = token.split(".");
  if (!expires || !mac || Number(expires) < now) return false;
  const expected = createHmac("sha256", secret).update(expires).digest("hex");
  const left = Buffer.from(mac);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
