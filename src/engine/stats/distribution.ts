import { choose, factorial } from '../math/counting';

/**
 * Theoretical distributions: binomial and Poisson probabilities, and the area under the standard
 * normal curve. Poisson terms take e^−m as a given value, so a caller can use the figure a table
 * prints rather than Math.exp.
 */

/** nCr as the binomial distribution uses it: 0 unless r is a whole number from 0 to n. */
export const binomialCoefficient = (n: number, r: number) => (Number.isInteger(r) ? choose(n, r) : 0);

/** P(X = r) for a binomial distribution with n trials and chance of success p: nCr pʳ qⁿ⁻ʳ. */
export const binomialTerm = (n: number, p: number, r: number) => binomialCoefficient(n, r) * p ** r * (1 - p) ** (n - r);

/** P(X ≤ r) for a binomial distribution; 0 when r < 0. */
export function binomialUpTo(n: number, p: number, r: number): number {
  let s = 0;
  for (let k = 0; k <= r; k++) s += binomialTerm(n, p, k);
  return s;
}

/** P(X = r) for a Poisson distribution with mean m, from the given value e of e^−m: e mʳ / r!. */
export const poissonTerm = (e: number, m: number, r: number) => (e * m ** r) / factorial(r);

/** P(X ≤ r) for a Poisson distribution from the given value of e^−m; 0 when r < 0. */
export function poissonUpTo(e: number, m: number, r: number): number {
  let s = 0;
  for (let k = 0; k <= r; k++) s += poissonTerm(e, m, k);
  return s;
}

/**
 * The exact area under the standard normal curve between 0 and z (z ≥ 0), by the power series of
 * the integral of e^(−t²/2) ÷ √(2π). Accurate to well beyond four decimal places for z up to 4.
 */
export function normalArea(z: number): number {
  let term = z;
  let s = 0;
  for (let k = 0; k < 200; k++) {
    const add = term / (2 * k + 1);
    s += add;
    if (Math.abs(add) < 1e-17) break;
    term *= (-z * z) / (2 * (k + 1));
  }
  return s / Math.sqrt(2 * Math.PI);
}
