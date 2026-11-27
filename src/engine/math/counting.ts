/**
 * Counting for small whole numbers: factorials, ordered selections (nPr) and unordered selections
 * (nCr). The values are exact while they stay below 2^53, which covers every count the topics print.
 */

/** n! for small whole n; 1 for n below 2. */
export function factorial(n: number): number {
  let out = 1;
  for (let i = 2; i <= n; i++) out *= i;
  return out;
}

/** nPr: n × (n − 1) × ... with r factors; 0 when r is outside 0 to n. */
export function npr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  let out = 1;
  for (let i = 0; i < r; i++) out *= n - i;
  return out;
}

/** nCr by the running product over r factors, which stays whole at every step; 0 when r is outside 0 to n. */
export function choose(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  let out = 1;
  for (let i = 1; i <= r; i++) out = (out * (n - r + i)) / i;
  return Math.round(out);
}
