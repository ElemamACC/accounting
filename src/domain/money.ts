export function checkedMinor(value: bigint): number {
  const n = Number(value);
  if (!Number.isSafeInteger(n)) throw new RangeError('Amount exceeds integer limits');
  return n;
}
export function parseMinor(raw: string, decimals: number, signed = false): number | null {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 6) return null;
  const normalized = raw.trim().replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) - (c >= '۰' ? 0x6f0 : 0x660))).replace(/٫/g, '.');
  if (!/^-?\d+(?:\.\d+)?$/.test(normalized) || (!signed && normalized.startsWith('-'))) return null;
  const negative = normalized.startsWith('-');
  const [whole, fraction = ''] = normalized.replace(/^-/, '').split('.');
  if (fraction.length > decimals) return null;
  try { return checkedMinor((negative ? -1n : 1n) * (BigInt(whole!) * 10n ** BigInt(decimals) + BigInt(fraction.padEnd(decimals, '0') || '0'))); }
  catch { return null; }
}
export function mulDivHalfAway(amount: number, numerator: number, denominator: number): number {
  if (![amount,numerator,denominator].every(Number.isSafeInteger) || denominator <= 0) throw new RangeError('Invalid integer ratio');
  const value = BigInt(amount) * BigInt(numerator);
  const d = BigInt(denominator);
  return checkedMinor((value < 0n ? -1n : 1n) * ((2n * (value < 0n ? -value : value) + d) / (2n * d)));
}
export const sumMinor = (a: number, b: number): number => {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) throw new RangeError('Invalid minor units');
  return checkedMinor(BigInt(a)+BigInt(b));
};
