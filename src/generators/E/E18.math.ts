/**
 * E18 arithmetic: the money multiplier and the money stock it supports. Each figure has two routes,
 * the formula route used by `generate` and a balance-sheet route (deposits first, then currency and
 * reserves) used by `verify`, so a slip in one shows up against the other.
 */

/** Money multiplier m = (1 + c) ÷ (c + r). */
export function moneyMultiplier(c: number, r: number): number {
  return (1 + c) / (c + r);
}

/** Money supply M = H × (1 + c) ÷ (c + r). */
export function moneySupply(h: number, c: number, r: number): number {
  return h * moneyMultiplier(c, r);
}

/**
 * The same money supply built from the balance sheet: deposits D are what H can support once the
 * public's currency (c × D) and the banks' reserves (r × D) are both paid out of H, so
 * D = H ÷ (c + r), and M = currency + deposits.
 */
export function moneySupplyByBalances(h: number, c: number, r: number): number {
  const deposits = h / (c + r);
  const currency = c * deposits;
  return currency + deposits;
}

/** High-powered money H that supports money supply M: H = M × (c + r) ÷ (1 + c). */
export function highPoweredNeeded(m: number, c: number, r: number): number {
  return (m * (c + r)) / (1 + c);
}

/** Total deposits a first deposit becomes when nothing leaks into currency: X ÷ r. */
export function depositsNoDrain(x: number, r: number): number {
  return x / r;
}

/** The same total by adding the rounds of lending: X + X(1 − r) + X(1 − r)² + … (to convergence). */
export function depositsByRounds(x: number, r: number): number {
  let total = 0;
  let round = x;
  for (let i = 0; i < 5000 && round > 1e-9; i++) {
    total += round;
    round *= 1 - r;
  }
  return total;
}
