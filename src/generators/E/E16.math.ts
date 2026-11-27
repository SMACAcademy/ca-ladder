/**
 * E16 deficit and multiplier arithmetic, kept pure so generators and tests share one definition.
 *
 * - Revenue receipts = tax revenue (net to the government) + non-tax revenue.
 * - Revenue deficit = revenue expenditure − revenue receipts.
 * - Effective revenue deficit = revenue deficit − grants for creation of capital assets.
 * - Fiscal deficit = total expenditure − (revenue receipts + non-debt capital receipts), where the
 *   non-debt capital receipts are recovery of loans and disinvestment proceeds. It equals the
 *   government's borrowing and other liabilities for the year.
 * - Primary deficit = fiscal deficit − net interest liabilities (interest payments − interest
 *   received). Where no interest received is printed, that is fiscal deficit − interest payments.
 */

export interface Budget {
  tax: number;
  nonTax: number;
  rec: number;
  dis: number;
  /** Market borrowings: one part of the borrowing that finances the fiscal deficit. */
  mb: number;
  revExp: number;
  /** Interest payments, included in revenue expenditure. */
  interest: number;
  /** Grants for creation of capital assets, included in revenue expenditure. */
  grants: number;
  capExp: number;
}

export const revenueReceipts = (b: Pick<Budget, 'tax' | 'nonTax'>) => b.tax + b.nonTax;
export const revenueDeficit = (b: Pick<Budget, 'tax' | 'nonTax' | 'revExp'>) => b.revExp - revenueReceipts(b);
export const effectiveRevenueDeficit = (b: Pick<Budget, 'tax' | 'nonTax' | 'revExp' | 'grants'>) => revenueDeficit(b) - b.grants;
export const nonDebtCapitalReceipts = (b: Pick<Budget, 'rec' | 'dis'>) => b.rec + b.dis;
export const fiscalDeficit = (b: Pick<Budget, 'tax' | 'nonTax' | 'rec' | 'dis' | 'revExp' | 'capExp'>) =>
  b.revExp + b.capExp - revenueReceipts(b) - nonDebtCapitalReceipts(b);
export const primaryDeficit = (b: Budget) => fiscalDeficit(b) - b.interest;

/** Percentage of GDP, unrounded. */
export const pctOfGdp = (x: number, gdp: number) => (x / gdp) * 100;

/**
 * Multipliers of the simple Keynesian model with lump-sum taxes, MPC given in hundredths
 * (75 means 0.75), so the arithmetic stays exact for the MPCs used.
 */
export const spendingMultiplier = (mpc100: number) => 100 / (100 - mpc100);
export const taxMultiplier = (mpc100: number) => mpc100 / (100 - mpc100);
