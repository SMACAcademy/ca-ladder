/**
 * E14 arithmetic. The closed forms (k = 1 ÷ (1 − slope), Y = autonomous spending × k) are what the
 * generators use; `incomeByRounds` and `multiplierByRounds` reach the same figures by a different
 * route, running the income-spending process round by round, and are what `verify` uses.
 */

/** Simple investment multiplier: 1 ÷ (1 − MPC) = 1 ÷ MPS. */
export const multiplier = (mpc: number) => 1 / (1 - mpc);

/**
 * Multiplier when each rupee of extra income adds `slope` of extra spending on domestic output:
 * slope = b (two sectors), b(1 − t) (proportional tax), b − m (open, lump-sum tax), b(1 − t) − m.
 */
export const multiplierOf = (slope: number) => 1 / (1 - slope);

/** Slope of aggregate demand on domestic output: MPC × (1 − tax share) − marginal propensity to import. */
export const spendingSlope = (b: number, t = 0, m = 0) => b * (1 - t) - m;

/**
 * Equilibrium income found by letting output follow demand: start at zero and set each round's
 * output equal to the spending the previous round's income brings forth, until it settles.
 * Needs a demand slope below 1.
 */
export function incomeByRounds(demand: (y: number) => number, rounds = 20000): number {
  let y = 0;
  for (let i = 0; i < rounds; i++) {
    const next = demand(y);
    if (Math.abs(next - y) < 1e-13 * Math.max(1, Math.abs(next))) return next;
    y = next;
  }
  return y;
}

/** 1 + s + s² + ...: the total rise in income per rupee of new autonomous spending, summed round by round. */
export function multiplierByRounds(slope: number, rounds = 20000): number {
  let total = 0;
  let term = 1;
  for (let i = 0; i < rounds && Math.abs(term) > 1e-14; i++) {
    total += term;
    term *= slope;
  }
  return total;
}
