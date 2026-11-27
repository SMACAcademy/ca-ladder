/**
 * Counting arithmetic for Q09. `ncr` and the factorial route are what `generate` uses; `pascal` and
 * the enumerators are the second routes `verify` uses, so a question is never checked by the same
 * sum that built it. `factorial` and `npr` come from the engine.
 *
 * `ncr` stays here rather than using the engine's `choose`: it runs its product over the shorter side,
 * min(r, n − r), so its steps differ from `choose`, which runs over r.
 */

export { factorial, npr } from '@/engine/math/counting';

/** Greatest common divisor of two positive whole numbers. */
export function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** nCr by the running product, which stays whole at every step; 0 when r is outside 0 to n. */
export function ncr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  const s = Math.min(r, n - r);
  let out = 1;
  for (let k = 1; k <= s; k++) out = (out * (n - s + k)) / k;
  return Math.round(out);
}

const ROWS: number[][] = [[1]];

/** nCr read from Pascal's triangle, built by addition only. */
export function pascal(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  for (let i = ROWS.length; i <= n; i++) {
    const above = ROWS[i - 1] as number[];
    ROWS.push(Array.from({ length: i + 1 }, (_, k) => (above[k - 1] ?? 0) + (above[k] ?? 0)));
  }
  return ROWS[n]?.[r] ?? 0;
}

function bits(mask: number): number {
  let c = 0;
  for (let m = mask; m !== 0; m &= m - 1) c += 1;
  return c;
}

/** How many selections of exactly r from n numbered things (0 to n − 1) pass the test. Lists them all. */
export function countSelections(n: number, r: number, test: (has: (i: number) => boolean) => boolean = () => true): number {
  let out = 0;
  for (let mask = 0; mask < 2 ** n; mask++) {
    if (bits(mask) === r && test((i) => (mask & (1 << i)) !== 0)) out += 1;
  }
  return out;
}

/** How many of the things numbered from `from` up to `to` − 1 are in a selection. */
export function taken(has: (i: number) => boolean, from: number, to: number): number {
  let out = 0;
  for (let i = from; i < to; i++) if (has(i)) out += 1;
  return out;
}

/**
 * How many ways to take `size` things in all from kinds with the given stock, where things of one
 * kind are alike. Walks every count from every kind. With no size, counts every choice with at
 * least one thing.
 */
export function countAlike(stock: readonly number[], size?: number): number {
  const walk = (k: number, used: number): number => {
    if (k === stock.length) return (size === undefined ? used > 0 : used === size) ? 1 : 0;
    let out = 0;
    for (let c = 0; c <= (stock[k] ?? 0); c++) out += walk(k + 1, used + c);
    return out;
  };
  return walk(0, 0);
}

/** How many times each letter of a word appears, largest first. */
export function letterCounts(word: string): number[] {
  const seen = new Map<string, number>();
  for (const ch of word) seen.set(ch, (seen.get(ch) ?? 0) + 1);
  return [...seen.values()].sort((a, b) => b - a);
}

/** The whole number v when it is one, otherwise NaN, so a slip with no whole value is dropped. */
export function whole(v: number): number {
  const r = Math.round(v);
  return Number.isFinite(v) && Math.abs(v - r) < 1e-9 ? r : NaN;
}
