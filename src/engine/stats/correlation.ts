import { mean } from './averages';
import { standardDeviation } from './dispersion';

/**
 * Correlation of paired data: Karl Pearson's coefficient (by deviations from the means, by
 * covariance and by the raw sums), ranks with ties, Spearman's rank coefficient with the tie
 * correction, and the coefficient of concurrent deviation. Every function returns the exact value.
 */

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/** The raw sums of paired data: n, Σx, Σy, Σx², Σy² and Σxy. */
export interface Sums {
  n: number;
  sx: number;
  sy: number;
  sxx: number;
  syy: number;
  sxy: number;
}

export function sumsOf(xs: readonly number[], ys: readonly number[]): Sums {
  return {
    n: xs.length,
    sx: sum(xs),
    sy: sum(ys),
    sxx: sum(xs.map((x) => x * x)),
    syy: sum(ys.map((y) => y * y)),
    sxy: sum(xs.map((x, i) => x * (ys[i] as number))),
  };
}

/** Deviations from the means, with their sums of squares (Σdx², Σdy²) and of products (Σdxdy). */
export interface Deviations {
  dx: number[];
  dy: number[];
  sdx2: number;
  sdy2: number;
  sdxdy: number;
}

/** Deviations from the means (the engine's `mean`) and their sums of squares and products. */
export function deviationsOf(xs: readonly number[], ys: readonly number[]): Deviations {
  const mx = mean(xs);
  const my = mean(ys);
  const dx = xs.map((x) => x - mx);
  const dy = ys.map((y) => y - my);
  return {
    dx,
    dy,
    sdx2: sum(dx.map((d) => d * d)),
    sdy2: sum(dy.map((d) => d * d)),
    sdxdy: sum(dx.map((d, i) => d * (dy[i] as number))),
  };
}

/** Pearson's r by deviations from the means: Σdxdy ÷ √(Σdx² × Σdy²). */
export function pearson(xs: readonly number[], ys: readonly number[]): number {
  const d = deviationsOf(xs, ys);
  return d.sdxdy / Math.sqrt(d.sdx2 * d.sdy2);
}

/** Pearson's r as covariance ÷ (σx × σy), every term in the population form. */
export function pearsonByCovariance(xs: readonly number[], ys: readonly number[]): number {
  const mx = mean(xs);
  const my = mean(ys);
  const cov = mean(xs.map((x, i) => (x - mx) * ((ys[i] as number) - my)));
  return cov / (standardDeviation(xs) * standardDeviation(ys));
}

/** Pearson's r from the sums: (nΣxy − ΣxΣy) ÷ √((nΣx² − (Σx)²)(nΣy² − (Σy)²)). */
export function pearsonFromSums(s: Sums): number {
  const num = s.n * s.sxy - s.sx * s.sy;
  const a = s.n * s.sxx - s.sx * s.sx;
  const b = s.n * s.syy - s.sy * s.sy;
  return num / Math.sqrt(a * b);
}

/** Ranks with rank 1 for the highest value; tied values share the average of their places. */
export function ranksHighFirst(xs: readonly number[]): number[] {
  return xs.map((x) => {
    const above = xs.filter((y) => y > x).length;
    const same = xs.filter((y) => y === x).length;
    return above + (same + 1) / 2;
  });
}

/** Ranks with rank 1 for the lowest value. */
export function ranksLowFirst(xs: readonly number[]): number[] {
  return ranksHighFirst(xs.map((x) => -x));
}

/** Sizes of the groups of tied values (each 2 or more), in order of first appearance. */
export function tieGroups(xs: readonly number[]): number[] {
  const seen = new Map<number, number>();
  for (const x of xs) seen.set(x, (seen.get(x) ?? 0) + 1);
  return [...seen.values()].filter((m) => m > 1);
}

/** Σ m(m² − 1) ÷ 12 over the tie groups of a series. */
export const tieCorrection = (xs: readonly number[]) => sum(tieGroups(xs).map((m) => (m * (m * m - 1)) / 12));

/** Σd², d being the difference between the two ranks of an item. */
export const sumD2 = (rx: readonly number[], ry: readonly number[]) => sum(rx.map((r, i) => (r - (ry[i] as number)) ** 2));

/** Spearman's R = 1 − 6(Σd² + correction) ÷ (n(n² − 1)). */
export function spearman(d2: number, n: number, correction = 0): number {
  return 1 - (6 * (d2 + correction)) / (n * (n * n - 1));
}

/** The coefficient of concurrent deviation for c concurrent deviations out of m: ±√(±(2c − m) ÷ m). */
export function concurrent(c: number, m: number): number {
  const t = (2 * c - m) / m;
  return Math.sign(t) * Math.sqrt(Math.abs(t));
}

/** Signs of the changes of a series from one value to the next: +1 or −1 (0 for no change). */
export const changes = (xs: readonly number[]) => xs.slice(1).map((x, i) => Math.sign(x - (xs[i] as number)));
