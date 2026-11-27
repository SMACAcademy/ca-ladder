/**
 * Q06's step-by-step routes for `verify` (one period at a time). The closed forms the generators use
 * (annuities, sinking funds, single sums, perpetuities and NPV) come from the engine
 * (`src/engine/finance/annuity`), so the two never share a formula. Rates are percentages for one
 * period.
 */

// ---------------------------------------------------------------- step-by-step routes for verify

/** Balance after n periods of payments, each grown period by period (payments at the start when `due`). */
export function fvBySteps(payment: number, ratePct: number, n: number, due = false): number {
  let balance = 0;
  for (let k = 0; k < n; k++) {
    if (due) balance += payment;
    balance += (balance * ratePct) / 100;
    if (!due) balance += payment;
  }
  return balance;
}

/** Sum of each payment discounted separately (payments at the start of each period when `due`). */
export function pvBySteps(payment: number, ratePct: number, n: number, due = false): number {
  let total = 0;
  let factor = due ? 1 : 1 / (1 + ratePct / 100);
  for (let k = 0; k < n; k++) {
    total += payment * factor;
    factor /= 1 + ratePct / 100;
  }
  return total;
}

/** A sum discounted one period at a time. */
export function discountBySteps(amount: number, ratePct: number, n: number): number {
  let v = amount;
  for (let k = 0; k < n; k++) v /= 1 + ratePct / 100;
  return v;
}

/** A sum grown one period at a time. */
export function growBySteps(amount: number, ratePct: number, n: number): number {
  let v = amount;
  for (let k = 0; k < n; k++) v *= 1 + ratePct / 100;
  return v;
}

/** Balance of a loan after k end-of-period instalments: grow, then pay, one period at a time. */
export function loanBalanceBySteps(loan: number, ratePct: number, instalment: number, k: number): number {
  let balance = loan;
  for (let j = 0; j < k; j++) balance = balance * (1 + ratePct / 100) - instalment;
  return balance;
}
