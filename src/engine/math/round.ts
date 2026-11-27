/** Scale `x` by 10^e using decimal-string arithmetic so values like 1.005 do not suffer binary error. */
function shift(x: number, e: number): number {
  const scaled = Number(`${x}e${e}`);
  return Number.isNaN(scaled) ? x * 10 ** e : scaled;
}

/**
 * True when `n` is a whole number, allowing for floating-point noise
 * (for example 0.1 * 3 * 10 is whole even though it is not exactly 3).
 */
export function isWhole(n: number): boolean {
  return Number.isFinite(n) && Math.abs(n - Math.round(n)) < 1e-9;
}

/** Round to `dp` decimal places, with halves rounded away from zero. Never returns negative zero. */
export function roundTo(n: number, dp: number): number {
  if (!Number.isFinite(n)) return n;
  const rounded = shift(Math.round(shift(Math.abs(n), dp)), -dp);
  if (rounded === 0) return 0;
  return n < 0 ? -rounded : rounded;
}
