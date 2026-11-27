/**
 * Depreciation on a financial-year basis. All amounts are in rupees and nothing is rounded here.
 */

export type DepMethod = 'slm' | 'wdv';

export interface DepAsset {
  cost: number;
  residual: number;
  /** Useful life in years (SLM). When present it takes precedence over `ratePct` for SLM. */
  lifeYears?: number;
  /** Rate in percent: on opening book value for WDV, on original cost for SLM when no life is given. */
  ratePct?: number;
  /**
   * Months the asset is in use during its FIRST financial year, 1 to 12.
   * 12 means bought at the start of the year, so the first year carries a full year of charge.
   */
  purchasedMonth: number;
}

export interface YearLine {
  year: number;
  opening: number;
  addition: number;
  depreciation: number;
  closing: number;
}

export interface Disposal {
  bookValueAtSale: number;
  /** Depreciation charged in the year of sale only. */
  depreciationToSale: number;
  /** Positive is a profit on sale, negative a loss. */
  profitOrLoss: number;
}

function requireLife(lifeYears: number): void {
  if (!(lifeYears > 0)) throw new RangeError(`Life must be positive, got ${lifeYears}`);
}

/** Straight-line annual charge: (cost - residual) / life. */
export function slmAnnual(cost: number, residual: number, lifeYears: number): number {
  requireLife(lifeYears);
  return (cost - residual) / lifeYears;
}

/** Straight-line rate as a percentage of cost: (cost - residual) / life / cost x 100. */
export function slmRateFromLife(cost: number, residual: number, lifeYears: number): number {
  return (slmAnnual(cost, residual, lifeYears) / cost) * 100;
}

/** Written-down-value annual charge: opening book value x rate / 100. */
export function wdvAnnual(opening: number, ratePct: number): number {
  return (opening * ratePct) / 100;
}

/** Full-year charge for the asset, given the book value at the start of the year (used by WDV only). */
function annualCharge(asset: DepAsset, method: DepMethod, bookValue: number): number {
  if (method === 'wdv') {
    if (asset.ratePct === undefined) throw new Error('WDV depreciation needs ratePct on the asset');
    return wdvAnnual(bookValue, asset.ratePct);
  }
  if (asset.lifeYears !== undefined) return slmAnnual(asset.cost, asset.residual, asset.lifeYears);
  if (asset.ratePct !== undefined) return (asset.cost * asset.ratePct) / 100;
  throw new Error('SLM depreciation needs lifeYears or ratePct on the asset');
}

/** SLM never takes the book value below residual; WDV is not capped. */
function applyResidualCap(charge: number, method: DepMethod, bookValue: number, residual: number): number {
  if (method === 'wdv') return charge;
  return Math.min(charge, Math.max(0, bookValue - residual));
}

function requireMonths(months: number, what: string, min: number): void {
  if (!Number.isInteger(months) || months < min || months > 12) {
    throw new RangeError(`${what} must be a whole number from ${min} to 12, got ${months}`);
  }
}

/**
 * Year-by-year schedule. Year 1 has opening 0 and addition = cost; its charge is the full annual charge
 * times purchasedMonth/12 when `prorata` is true (the default), else the full annual charge.
 */
export function schedule(
  asset: DepAsset,
  method: DepMethod,
  years: number,
  opts: { prorata: boolean } = { prorata: true },
): YearLine[] {
  requireMonths(asset.purchasedMonth, 'purchasedMonth', 1);
  if (!Number.isInteger(years) || years < 0) throw new RangeError(`years must be a whole number, got ${years}`);
  const lines: YearLine[] = [];
  let closing = 0;
  for (let year = 1; year <= years; year++) {
    const opening = closing;
    const addition = year === 1 ? asset.cost : 0;
    const bookBefore = opening + addition;
    const annual = annualCharge(asset, method, bookBefore);
    const charge = year === 1 && opts.prorata ? (annual * asset.purchasedMonth) / 12 : annual;
    const depreciation = applyResidualCap(charge, method, bookBefore, asset.residual);
    closing = bookBefore - depreciation;
    lines.push({ year, opening, addition, depreciation, closing });
  }
  return lines;
}

/**
 * Sale of an asset. `yearsHeld` is the number of financial years already charged before the sale year
 * (using `schedule` rules). In the sale year the charge is that year's annual charge times
 * monthsInSaleYear/12 when `prorata` is true, otherwise nothing.
 */
export function disposal(
  asset: DepAsset,
  method: DepMethod,
  yearsHeld: number,
  monthsInSaleYear: number,
  saleProceeds: number,
  prorata: boolean,
): Disposal {
  requireMonths(monthsInSaleYear, 'monthsInSaleYear', 0);
  const lines = schedule(asset, method, yearsHeld, { prorata });
  const bookBefore = lines.at(-1)?.closing ?? asset.cost;
  const charge = prorata ? (annualCharge(asset, method, bookBefore) * monthsInSaleYear) / 12 : 0;
  const depreciationToSale = applyResidualCap(charge, method, bookBefore, asset.residual);
  const bookValueAtSale = bookBefore - depreciationToSale;
  return { bookValueAtSale, depreciationToSale, profitOrLoss: saleProceeds - bookValueAtSale };
}

/**
 * Next year's charge after a change of method applied prospectively to the current book value.
 * To SLM needs `remainingLife` (and optionally `residual`); to WDV needs `ratePct`.
 */
export function changeOfMethodProspective(
  bookValue: number,
  newMethod: DepMethod,
  p: { ratePct?: number; remainingLife?: number; residual?: number },
): number {
  if (newMethod === 'slm') {
    if (p.remainingLife === undefined) throw new Error('Changing to SLM needs remainingLife');
    return revisedLifeCharge(bookValue, p.residual ?? 0, p.remainingLife);
  }
  if (p.ratePct === undefined) throw new Error('Changing to WDV needs ratePct');
  return wdvAnnual(bookValue, p.ratePct);
}

/** Charge after a revision of useful life: (book value - residual) / remaining life. */
export function revisedLifeCharge(bookValue: number, residual: number, remainingLife: number): number {
  requireLife(remainingLife);
  return (bookValue - residual) / remainingLife;
}

/** Yearly amortisation of an intangible: (cost - residual) / life. */
export function amortisation(cost: number, lifeYears: number, residual = 0): number {
  return slmAnnual(cost, residual, lifeYears);
}
