/**
 * Partnership arithmetic: profit shares and ratios, the new shares on a reconstitution, sacrifices and
 * gains, splitting an amount, goodwill, capitals and interest by months.
 *
 * Profit shares are `Fraction`s that add to one; ratios are whole-number terms. Nothing here rounds:
 * the exact functions return a `Fraction`, or null when a whole-rupee result is asked for and the
 * amount does not divide evenly, and the floating-point ones (`splitFloat`, `interestForMonths`) leave
 * any rounding to the caller.
 */
import { Fraction } from '../math/fraction';

export const frac = (n: number, d = 1) => new Fraction(n, d);
export const ZERO = frac(0);
export const ONE = frac(1);

export const sumFrac = (xs: readonly Fraction[]) => xs.reduce((a, b) => a.add(b), ZERO);
const sumInt = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/** Greatest common divisor of two numbers, ignoring signs: gcd(-12, 18) is 6, gcd(0, 0) is 0. */
export function gcd(a: number, b: number): number {
  let [x, y] = [Math.abs(a), Math.abs(b)];
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}

/** Least common multiple of whole numbers: lcm(4, 6, 10) is 60, and lcm() is 1. */
export function lcm(...xs: number[]): number {
  return xs.reduce((a, b) => (a / gcd(a, b)) * b, 1);
}

// ---------------------------------------------------------------- shares and ratios

/** Shares of a ratio: 3:2 gives 3/5 and 2/5. */
export function sharesOf(ratio: readonly number[]): Fraction[] {
  const total = sumInt(ratio);
  return ratio.map((t) => frac(t, total));
}

/**
 * Whole-number terms in lowest terms for a list of non-negative shares: 1/2, 1/3, 1/6 gives 3:2:1.
 * Null when a share is negative or all are zero.
 */
export function ratioOf(shares: readonly Fraction[]): number[] | null {
  if (shares.some((s) => s.numerator < 0) || shares.every((s) => s.numerator === 0)) return null;
  const den = shares.reduce((d, s) => lcm(d, s.denominator), 1);
  const terms = shares.map((s) => (s.numerator * den) / s.denominator);
  const g = terms.reduce((acc, t) => gcd(acc, t), 0);
  return terms.map((t) => t / g);
}

/**
 * Two fractions as a ratio of whole numbers in lowest terms: 1/10 and 3/20 give [2, 3]. Unlike `ratioOf`
 * this never returns null: signs are kept (a negative fraction gives a negative term), and two zeros
 * give [NaN, NaN].
 */
export function ratioOfPair(a: Fraction, b: Fraction): [number, number] {
  const n = a.numerator * b.denominator;
  const d = b.numerator * a.denominator;
  const g = gcd(n, d);
  return [n / g, d / g];
}

/** Whole numbers a:b reduced to lowest terms: 6:4 gives [3, 2]. Two zeros give [NaN, NaN]. */
export function reduced(a: number, b: number): [number, number] {
  const g = gcd(a, b);
  return [a / g, b / g];
}

// ---------------------------------------------------------------- new shares on admission

/** The new partner takes share `s` from the old partners in their old ratio. New shares, old partners first. */
export function newSharesOldRatio(old: readonly number[], s: Fraction): Fraction[] {
  return [...sharesOf(old).map((x) => x.mul(ONE.sub(s))), s];
}

/** The new partner takes share `s` equally from the old partners. */
export function newSharesEqual(old: readonly number[], s: Fraction): Fraction[] {
  const each = s.div(frac(old.length));
  return [...sharesOf(old).map((x) => x.sub(each)), s];
}

/** Each old partner gives up `parts[i]` of their own share; the new partner gets what is given up. */
export function newSharesSurrenderOwn(old: readonly number[], parts: readonly Fraction[]): Fraction[] {
  const shares = sharesOf(old);
  const given = shares.map((x, i) => x.mul(parts[i] ?? ZERO));
  return [...shares.map((x, i) => x.sub(given[i] ?? ZERO)), sumFrac(given)];
}

/** Each old partner gives up `parts[i]` of the firm's whole profit; the new partner gets the total. */
export function newSharesSurrenderWhole(old: readonly number[], parts: readonly Fraction[]): Fraction[] {
  return [...sharesOf(old).map((x, i) => x.sub(parts[i] ?? ZERO)), sumFrac(parts)];
}

// ---------------------------------------------------------------- sacrifices and gains

/** Old share less new share, for each old partner (the first `old.length` entries of `next`). */
export function sacrifices(old: readonly number[], next: readonly Fraction[]): Fraction[] {
  return sharesOf(old).map((x, i) => x.sub(next[i] ?? ZERO));
}

/** New share less old share, partner by partner: a gain is positive and a sacrifice negative. */
export function gains(before: readonly Fraction[], after: readonly Fraction[]): Fraction[] {
  return after.map((x, i) => x.sub(before[i] ?? ZERO));
}

// ---------------------------------------------------------------- splitting an amount

/**
 * Split `amount` in the given ratio (terms or shares). Null unless every part is a whole rupee.
 */
export function splitWhole(amount: number, weights: readonly (number | Fraction)[]): number[] | null {
  const ws = weights.map((w) => (typeof w === 'number' ? frac(w) : w));
  const total = sumFrac(ws);
  if (total.numerator === 0) return null;
  const parts = ws.map((w) => frac(amount).mul(w).div(total));
  return parts.every((p) => p.denominator === 1) ? parts.map((p) => p.numerator) : null;
}

/** Split `amount` in proportion to `weights` in floating point, unrounded: 1,000 in 2:1 gives 666.67 and 333.33. */
export const splitFloat = (amount: number, weights: readonly number[]) => weights.map((w) => (amount * w) / sumInt(weights));

/** `amount` times `share`, or null unless it is a whole rupee. */
export function wholeOf(amount: number, share: Fraction): number | null {
  const v = frac(amount).mul(share);
  return v.denominator === 1 ? v.numerator : null;
}

// ---------------------------------------------------------------- goodwill and capitals

/**
 * Hidden goodwill: the whole capital the new partner's contribution implies (capital / share) less the
 * capital the partners actually have (old partners' adjusted capitals plus the new partner's capital).
 */
export function hiddenGoodwill(oldCapitals: readonly number[], newCapital: number, s: Fraction): Fraction {
  const implied = frac(newCapital).div(s);
  return implied.sub(frac(sumInt(oldCapitals) + newCapital));
}

/** The new partner's capital in proportion to the old partners' combined capital: total x s / (1 - s). */
export function proportionateCapital(oldCapitals: readonly number[], s: Fraction): Fraction {
  return frac(sumInt(oldCapitals)).mul(s).div(ONE.sub(s));
}

/** Capitals of every partner in the new ratio, on the basis of the new partner's capital (capital / share). */
export function capitalsInNewRatio(newCapital: number, newShares: readonly Fraction[]): Fraction[] {
  const s = newShares[newShares.length - 1] ?? ONE;
  const total = frac(newCapital).div(s);
  return newShares.map((x) => total.mul(x));
}

// ---------------------------------------------------------------- interest by months

/**
 * Simple interest on `amount` for `months` months at `ratePct`% a year: amount x rate x months / 1200.
 * The same rule serves interest on capital, on drawings and on an outstanding balance; the caller
 * counts the months. Unrounded.
 */
export const interestForMonths = (amount: number, ratePct: number, months = 12) => (amount * ratePct * months) / 1200;
