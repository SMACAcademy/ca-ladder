/** Compounding periods per year: yearly, half-yearly, quarterly, monthly. */
export type Compounding = 1 | 2 | 4 | 12;

/** Simple interest: P x r x t / 100. */
export function simpleInterest(p: number, ratePct: number, years: number): number {
  return (p * ratePct * years) / 100;
}

/** Amount after compounding `m` times a year (default yearly): P (1 + r/100m)^(m x years). */
export function compoundAmount(p: number, ratePct: number, years: number, m: Compounding = 1): number {
  return p * (1 + ratePct / (100 * m)) ** (m * years);
}

/** Compound interest earned: amount less principal. */
export function compoundInterest(p: number, ratePct: number, years: number, m: Compounding = 1): number {
  return compoundAmount(p, ratePct, years, m) - p;
}

/** Effective annual rate, in percent and unrounded: ((1 + r/100m)^m - 1) x 100. */
export function effectiveRate(nominalPct: number, m: Compounding): number {
  return ((1 + nominalPct / (100 * m)) ** m - 1) * 100;
}

/** Nominal annual rate (percent, unrounded) that compounds `m` times a year to the given effective rate. */
export function nominalFromEffective(effectivePct: number, m: Compounding): number {
  return m * ((1 + effectivePct / 100) ** (1 / m) - 1) * 100;
}

/**
 * Compound interest minus simple interest over 2 or 3 years, from the closed forms
 * P (r/100)^2 and P (r/100)^2 (3 + r/100).
 */
export function ciMinusSi(p: number, ratePct: number, years: 2 | 3): number {
  const r = ratePct / 100;
  if (years === 2) return p * r * r;
  if (years === 3) return p * r * r * (3 + r);
  throw new RangeError(`ciMinusSi supports 2 or 3 years, got ${String(years)}`);
}

/** Years (a real number) for `p` to grow to `target` at the given rate, via logarithms. */
export function yearsToReach(p: number, target: number, ratePct: number, m: Compounding = 1): number {
  if (p <= 0 || target <= 0) throw new RangeError('yearsToReach needs a positive principal and target');
  if (ratePct <= 0) throw new RangeError('yearsToReach needs a positive rate');
  return Math.log(target / p) / (m * Math.log(1 + ratePct / (100 * m)));
}

/** Value after `years` of reducing-balance decline: cost (1 - r/100)^years. */
export function reducingBalanceValue(cost: number, ratePct: number, years: number): number {
  return cost * (1 - ratePct / 100) ** years;
}

/** Yearly reducing-balance rate (percent, unrounded) that takes `cost` to `value` in `years`. */
export function rateFromReducingBalance(cost: number, value: number, years: number): number {
  if (cost <= 0 || value <= 0 || years <= 0) {
    throw new RangeError('rateFromReducingBalance needs a positive cost, value and number of years');
  }
  return (1 - (value / cost) ** (1 / years)) * 100;
}
