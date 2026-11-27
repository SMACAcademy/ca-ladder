/**
 * Time value of money by the closed forms: growth and discount factors, annuities (ordinary and
 * due), sinking funds, loan instalments, perpetuities and NPV. Rates are percentages for one period;
 * every function returns the exact value and callers round.
 */

/** (1 + r/100)^n. */
export const growth = (ratePct: number, n: number) => (1 + ratePct / 100) ** n;

/** 1 ÷ (1 + r/100)^n. */
export const discount = (ratePct: number, n: number) => 1 / growth(ratePct, n);

/** Future value of an ordinary annuity: A × [(1 + i)^n − 1] ÷ i. */
export function fvAnnuity(payment: number, ratePct: number, n: number): number {
  const i = ratePct / 100;
  return (payment * ((1 + i) ** n - 1)) / i;
}

/** Present value of an ordinary annuity: A × [1 − (1 + i)^−n] ÷ i. */
export function pvAnnuity(payment: number, ratePct: number, n: number): number {
  const i = ratePct / 100;
  return (payment * (1 - (1 + i) ** -n)) / i;
}

/** Future value of an annuity due: the ordinary value grown one more period. */
export const fvAnnuityDue = (payment: number, ratePct: number, n: number) => fvAnnuity(payment, ratePct, n) * (1 + ratePct / 100);

/** Present value of an annuity due: the ordinary value grown one period. */
export const pvAnnuityDue = (payment: number, ratePct: number, n: number) => pvAnnuity(payment, ratePct, n) * (1 + ratePct / 100);

/** Payment at the end of each period that accumulates to `target`: target × i ÷ [(1 + i)^n − 1]. */
export function sinkingFundPayment(target: number, ratePct: number, n: number): number {
  const i = ratePct / 100;
  return (target * i) / ((1 + i) ** n - 1);
}

/** End-of-period instalment that repays `loan` in n periods: loan × i ÷ [1 − (1 + i)^−n]. */
export function instalmentFromPv(loan: number, ratePct: number, n: number): number {
  const i = ratePct / 100;
  return (loan * i) / (1 - (1 + i) ** -n);
}

/** Present value of a perpetuity whose first payment is one period away: A ÷ i. */
export const perpetuityPv = (payment: number, ratePct: number) => payment / (ratePct / 100);

/** Present value of a growing perpetuity, next payment A1 one period away: A1 ÷ (i − g). */
export const growingPerpetuityPv = (next: number, ratePct: number, growthPct: number) => next / ((ratePct - growthPct) / 100);

/** NPV: present value of end-of-year flows at `ratePct`, less the outlay made now. */
export function npv(ratePct: number, outlay: number, flows: readonly number[]): number {
  return flows.reduce((sum, cf, k) => sum + cf * discount(ratePct, k + 1), 0) - outlay;
}
