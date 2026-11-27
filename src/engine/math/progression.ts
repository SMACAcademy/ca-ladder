/**
 * Arithmetic and geometric progressions by their closed forms, and the sums of the first n natural
 * numbers, squares and cubes. Every function returns the exact value; callers round.
 */

/** n-th term of an AP: a + (n − 1)d. */
export const apTerm = (a: number, d: number, n: number) => a + (n - 1) * d;

/** Sum of the first n terms of an AP: n[2a + (n − 1)d] ÷ 2. */
export const apSum = (a: number, d: number, n: number) => (n * (2 * a + (n - 1) * d)) / 2;

/** n-th term of a GP: a × r^(n − 1). */
export const gpTerm = (a: number, r: number, n: number) => a * r ** (n - 1);

/** Sum of the first n terms of a GP: a(r^n − 1) ÷ (r − 1), or na when r = 1. */
export const gpSum = (a: number, r: number, n: number) => (r === 1 ? a * n : (a * (r ** n - 1)) / (r - 1));

/** Sum to infinity of a GP with |r| < 1: a ÷ (1 − r). */
export const gpInfinite = (a: number, r: number) => a / (1 - r);

/** 1 + 2 + … + n. */
export const sumNatural = (n: number) => (n * (n + 1)) / 2;
/** 1² + 2² + … + n². */
export const sumSquares = (n: number) => (n * (n + 1) * (2 * n + 1)) / 6;
/** 1³ + 2³ + … + n³. */
export const sumCubes = (n: number) => sumNatural(n) ** 2;
