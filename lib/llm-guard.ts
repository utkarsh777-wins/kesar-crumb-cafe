export function pricesAreGrounded(text: string, prices: number[]): boolean {
  const found = text.match(/₹\s?[\d,]+/g) ?? [];
  const allowed = new Set(prices);
  return found.every((token) => allowed.has(Number(token.replace(/[^\d]/g, ""))));
}
