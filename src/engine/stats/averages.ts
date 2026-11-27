import { interpolate, totalFrequency, type GroupedRow } from './frequency';

function nonEmpty(xs: readonly number[], what: string): void {
  if (xs.length === 0) throw new RangeError(`The ${what} of an empty list is not defined`);
}

/** The arithmetic mean of a list. */
export function mean(xs: readonly number[]): number {
  nonEmpty(xs, 'mean');
  return xs.reduce((s, x) => s + x, 0) / xs.length;
}

/** The mean of grouped data: Σ f·x / N, with x the class midpoint. */
export function meanGrouped(rows: readonly GroupedRow[]): number {
  const n = totalFrequency(rows);
  return rows.reduce((s, r) => s + r.f * ((r.lo + r.hi) / 2), 0) / n;
}

/** The median of grouped data: L + (N/2 − cf) / f × h (see `interpolate`). */
export function medianGrouped(rows: readonly GroupedRow[]): number {
  return interpolate(rows, totalFrequency(rows) / 2);
}

/**
 * The mode of grouped data: L + (f1 − f0) / (2f1 − f0 − f2) × h, where the modal class is the first
 * with the highest frequency f1, and f0 and f2 are the frequencies of the classes before and after it
 * (0 when there is none). The formula assumes classes of equal width; with unequal widths, adjust the
 * frequencies to a common width first.
 */
export function modeGrouped(rows: readonly GroupedRow[]): number {
  totalFrequency(rows);
  let at = 0;
  rows.forEach((r, i) => {
    if (r.f > (rows[at] as GroupedRow).f) at = i;
  });
  const modal = rows[at] as GroupedRow;
  const f0 = rows[at - 1]?.f ?? 0;
  const f2 = rows[at + 1]?.f ?? 0;
  return modal.lo + ((modal.f - f0) / (2 * modal.f - f0 - f2)) * (modal.hi - modal.lo);
}

function positive(xs: readonly number[], what: string): void {
  nonEmpty(xs, what);
  if (xs.some((x) => !(x > 0))) throw new RangeError(`The ${what} needs every value above 0`);
}

/** The geometric mean: the n-th root of the product (worked through logarithms). Every value must be above 0. */
export function geometricMean(xs: readonly number[]): number {
  positive(xs, 'geometric mean');
  return Math.exp(xs.reduce((s, x) => s + Math.log(x), 0) / xs.length);
}

/** The harmonic mean: n / Σ (1/x). Every value must be above 0. */
export function harmonicMean(xs: readonly number[]): number {
  positive(xs, 'harmonic mean');
  return xs.length / xs.reduce((s, x) => s + 1 / x, 0);
}
