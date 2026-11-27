/**
 * Pure calculations for E17 demand for money. Each returns the exact value; the templates round.
 * Amounts are in one money unit throughout; the interest rate is a decimal (0.08 for 8%).
 */
import { mean } from '@/engine/stats';

/** Fisher: V = PT ÷ M. */
export const transactionsVelocity = (M: number, P: number, T: number) => (P * T) / M;

/** Fisher, expanded: P = (MV + M′V′) ÷ T. */
export const priceLevelExpanded = (M: number, V: number, credit: number, creditV: number, T: number) => (M * V + credit * creditV) / T;

/** Cambridge: Md = kPY. */
export const cashBalanceDemand = (k: number, P: number, Y: number) => k * P * Y;

/** Cambridge, with demand equal to the money stock: P = M ÷ kY. */
export const cambridgePrice = (M: number, k: number, Y: number) => M / (k * Y);

/** Square root rule: C = √(2bY ÷ r). */
export const squareRootWithdrawal = (b: number, Y: number, r: number) => Math.sqrt((2 * b * Y) / r);

/** Friedman: total wealth = permanent income ÷ the discount rate, the simple average of the asset returns. */
export const friedmanWealth = (permanentIncome: number, returnsPct: number[]) => permanentIncome / (mean(returnsPct) / 100);
