/**
 * E13 national income identities as pure functions. Every template computes its answer here and
 * its verify recomputes the figure from the printed table by another route.
 *
 * The identities follow the house convention for Paper 4:
 * - net indirect taxes = indirect taxes − subsidies;
 * - net factor income from abroad (NFIA) = factor income received from abroad − factor income paid to abroad;
 * - GNP = GDP + NFIA; net = gross − depreciation; factor cost = market price − net indirect taxes;
 * - national income (NI) = NNP at factor cost.
 */

/** Net indirect taxes: indirect taxes less subsidies. */
export const nit = (indirectTaxes: number, subsidies: number) => indirectTaxes - subsidies;

/** Net factor income from abroad: received from abroad less paid to abroad. */
export const nfia = (receivedFromAbroad: number, paidToAbroad: number) => receivedFromAbroad - paidToAbroad;

/** NNP at factor cost (national income) from GDP at market prices. */
export function nnpFcFromGdpMp(p: { gdpMp: number; depreciation: number; nfia: number; nit: number }): number {
  return p.gdpMp + p.nfia - p.depreciation - p.nit;
}

/** Compensation of employees + operating surplus + mixed income = NDP at factor cost. */
export function ndpFcByIncome(p: { compensation: number; rent: number; interest: number; profit: number; mixedIncome: number }): number {
  return p.compensation + p.rent + p.interest + p.profit + p.mixedIncome;
}

/** GDP at market prices by expenditure: C + G + gross domestic capital formation + (X − M). */
export function gdpMpByExpenditure(p: { pfce: number; gfce: number; gfcf: number; stockChange: number; exports: number; imports: number }): number {
  return p.pfce + p.gfce + p.gfcf + p.stockChange + p.exports - p.imports;
}

/** Gross value added at market prices: value of output (sales + change in stock) − intermediate consumption. */
export const gvaMp = (sales: number, stockChange: number, intermediate: number) => sales + stockChange - intermediate;

/** Personal income from national income, as the question's convention states it. */
export function personalIncome(p: { ni: number; corporateTax: number; undistributed: number; socialSecurity: number; transfers: number }): number {
  return p.ni - p.corporateTax - p.undistributed - p.socialSecurity + p.transfers;
}

/** Real GDP = nominal GDP ÷ deflator × 100. */
export const realGdp = (nominal: number, deflator: number) => (nominal / deflator) * 100;

/** GDP deflator = nominal GDP ÷ real GDP × 100. */
export const deflator = (nominal: number, real: number) => (nominal / real) * 100;

/** Percentage growth from a to b. */
export const growthPct = (a: number, b: number) => ((b - a) / a) * 100;
