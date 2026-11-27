/**
 * Q10's term-by-term routes for `verify` (write the terms out and add them). The closed forms the
 * generators use come from the engine (`src/engine/math/progression`), so the two never share a
 * formula.
 */

// ---------------------------------------------------------------- term-by-term routes for verify

/** The first n terms of an AP, each the one before plus d. */
export function apTerms(a: number, d: number, n: number): number[] {
  const out: number[] = [];
  let t = a;
  for (let k = 0; k < n; k++) {
    out.push(t);
    t += d;
  }
  return out;
}

/** The first n terms of a GP, each the one before times r. */
export function gpTerms(a: number, r: number, n: number): number[] {
  const out: number[] = [];
  let t = a;
  for (let k = 0; k < n; k++) {
    out.push(t);
    t *= r;
  }
  return out;
}

export const addUp = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);

/** 1^p + 2^p + … + n^p, added term by term. */
export function powerSum(n: number, p: number): number {
  let s = 0;
  for (let k = 1; k <= n; k++) s += k ** p;
  return s;
}

/** A GP added term by term until the terms are negligible (|r| < 1). */
export function addForEver(a: number, r: number): number {
  let s = 0;
  let t = a;
  for (let k = 0; k < 100000 && Math.abs(t) > 1e-12; k++) {
    s += t;
    t *= r;
  }
  return s;
}
