/**
 * E15 arithmetic for externalities and price controls with straight-line curves. Prices are in
 * rupees per unit. Two forms are used: price form (P = a − bQ for demand or marginal benefit,
 * P = c + dQ for marginal private cost) and quantity form (Qd = a − bP, Qs = c + dP).
 */

/** Output where demand (P = a − bQ) meets a cost curve (P = c + dQ) shifted up by `shift` per unit. */
export function meet(a: number, b: number, c: number, d: number, shift = 0): number {
  return (a - c - shift) / (b + d);
}

/** Market and efficient output with a constant marginal external cost per unit. */
export function externalCost(a: number, b: number, c: number, d: number, mec: number) {
  const market = meet(a, b, c, d);
  const efficient = meet(a, b, c, d, mec);
  return { market, efficient, buyersPay: a - b * efficient, sellersKeep: c + d * efficient, marketPrice: a - b * market };
}

/** Market and efficient output with a constant marginal external benefit per unit. */
export function externalBenefit(a: number, b: number, c: number, d: number, meb: number) {
  return { market: meet(a, b, c, d), efficient: meet(a, b, c, d, -meb) };
}

/** Quantity demanded and supplied at price p, and the gap (positive: shortage; negative: surplus). */
export function atPrice(a: number, b: number, c: number, d: number, p: number) {
  const demanded = a - b * p;
  const supplied = c + d * p;
  return { demanded, supplied, gap: demanded - supplied };
}

/** Equilibrium price and quantity for Qd = a − bP and Qs = c + dP. */
export function equilibrium(a: number, b: number, c: number, d: number) {
  const price = (a - c) / (b + d);
  return { price, quantity: a - b * price };
}
