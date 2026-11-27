import { describe, expect, it } from 'vitest';
import {
  amortisation,
  changeOfMethodProspective,
  disposal,
  revisedLifeCharge,
  schedule,
  slmAnnual,
  slmRateFromLife,
  wdvAnnual,
  type DepAsset,
} from '@/engine/accounting/depreciation';

describe('annual charges', () => {
  it('SLM on 1,00,000 with no residual over 10 years is 10,000', () => {
    expect(slmAnnual(100000, 0, 10)).toBe(10000);
  });

  it('SLM deducts the residual value', () => {
    expect(slmAnnual(100000, 10000, 9)).toBe(10000);
  });

  it('WDV 15% on an opening balance of 28,54,000 is 4,28,100', () => {
    expect(wdvAnnual(2854000, 15)).toBeCloseTo(428100, 6);
  });

  it('SLM rate from life is a percentage of cost', () => {
    expect(slmRateFromLife(100000, 0, 10)).toBeCloseTo(10, 10);
    expect(slmRateFromLife(100000, 10000, 10)).toBeCloseTo(9, 10);
  });

  it('rejects a non-positive life', () => {
    expect(() => slmAnnual(100000, 0, 0)).toThrow();
    expect(() => slmRateFromLife(100000, 0, 0)).toThrow();
  });
});

describe('schedule', () => {
  const wdvAsset: DepAsset = { cost: 200000, residual: 0, ratePct: 10, purchasedMonth: 12 };

  it('WDV full years', () => {
    const lines = schedule(wdvAsset, 'wdv', 3);
    expect(lines).toHaveLength(3);
    expect(lines[0]).toEqual({ year: 1, opening: 0, addition: 200000, depreciation: 20000, closing: 180000 });
    expect(lines[1]).toEqual({ year: 2, opening: 180000, addition: 0, depreciation: 18000, closing: 162000 });
    expect(lines[2]?.depreciation).toBeCloseTo(16200, 6);
    expect(lines[2]?.closing).toBeCloseTo(145800, 6);
  });

  it('pro-rata for a 9-month first year (WDV)', () => {
    // year 1: 2,00,000 x 10% x 9/12 = 15,000; year 2: 1,85,000 x 10% = 18,500
    const lines = schedule({ ...wdvAsset, purchasedMonth: 9 }, 'wdv', 2);
    expect(lines[0]?.depreciation).toBeCloseTo(15000, 6);
    expect(lines[0]?.closing).toBeCloseTo(185000, 6);
    expect(lines[1]?.opening).toBeCloseTo(185000, 6);
    expect(lines[1]?.depreciation).toBeCloseTo(18500, 6);
  });

  it('pro-rata for a 9-month first year (SLM on life)', () => {
    // annual 12,000; year 1 is 9/12 of it = 9,000; later years are full
    const asset: DepAsset = { cost: 120000, residual: 0, lifeYears: 10, purchasedMonth: 9 };
    const lines = schedule(asset, 'slm', 3);
    expect(lines.map((l) => l.depreciation)).toEqual([9000, 12000, 12000]);
    expect(lines[2]?.closing).toBe(87000);
  });

  it('prorata false charges the full first-year amount', () => {
    const asset: DepAsset = { cost: 120000, residual: 0, lifeYears: 10, purchasedMonth: 9 };
    const lines = schedule(asset, 'slm', 2, { prorata: false });
    expect(lines.map((l) => l.depreciation)).toEqual([12000, 12000]);
  });

  it('SLM on a rate is charged on original cost', () => {
    const asset: DepAsset = { cost: 100000, residual: 0, ratePct: 10, purchasedMonth: 12 };
    const lines = schedule(asset, 'slm', 2);
    expect(lines.map((l) => l.depreciation)).toEqual([10000, 10000]);
  });

  it('SLM never takes book value below residual', () => {
    // annual 30,000; yr1 is 6/12 = 15,000; yrs 2-3 full -> book 25,000; yr4 capped at 15,000
    const asset: DepAsset = { cost: 100000, residual: 10000, lifeYears: 3, purchasedMonth: 6 };
    const lines = schedule(asset, 'slm', 5);
    expect(lines.map((l) => l.depreciation)).toEqual([15000, 30000, 30000, 15000, 0]);
    expect(lines[3]?.closing).toBe(10000);
    expect(lines[4]?.closing).toBe(10000);
  });

  it('returns no lines for zero years', () => {
    expect(schedule(wdvAsset, 'wdv', 0)).toEqual([]);
  });

  it('WDV without a rate throws a clear error', () => {
    const asset: DepAsset = { cost: 100000, residual: 0, lifeYears: 5, purchasedMonth: 12 };
    expect(() => schedule(asset, 'wdv', 2)).toThrow(/ratePct/);
  });

  it('SLM with neither life nor rate throws', () => {
    const asset: DepAsset = { cost: 100000, residual: 0, purchasedMonth: 12 };
    expect(() => schedule(asset, 'slm', 2)).toThrow();
  });

  it('rejects purchasedMonth outside 1..12', () => {
    expect(() => schedule({ ...wdvAsset, purchasedMonth: 0 }, 'wdv', 1)).toThrow();
    expect(() => schedule({ ...wdvAsset, purchasedMonth: 13 }, 'wdv', 1)).toThrow();
  });
});

describe('disposal', () => {
  it('WDV 15%, sold after 3 months of year 2 for 82,000 is a loss', () => {
    // Cost 2,16,000, full first year (purchasedMonth 12), WDV 15%, one full year held.
    // Year 1 charge: 2,16,000 x 15% = 32,400 -> book value 1,83,600.
    // Year 2 (sale year) annual charge: 1,83,600 x 15% = 27,540; for 3 months: 27,540 x 3/12 = 6,885.
    // Book value at sale: 1,83,600 - 6,885 = 1,76,715.
    // Result: 82,000 - 1,76,715 = -94,715 (a loss of 94,715).
    const asset: DepAsset = { cost: 216000, residual: 0, ratePct: 15, purchasedMonth: 12 };
    const d = disposal(asset, 'wdv', 1, 3, 82000, true);
    expect(d.depreciationToSale).toBeCloseTo(6885, 6);
    expect(d.bookValueAtSale).toBeCloseTo(176715, 6);
    expect(d.profitOrLoss).toBeCloseTo(-94715, 6);
  });

  it('no charge in the year of sale when prorata is false', () => {
    // Same asset: book value stays 1,83,600 after year 1; 82,000 - 1,83,600 = -1,01,600.
    const asset: DepAsset = { cost: 216000, residual: 0, ratePct: 15, purchasedMonth: 12 };
    const d = disposal(asset, 'wdv', 1, 3, 82000, false);
    expect(d.depreciationToSale).toBe(0);
    expect(d.bookValueAtSale).toBeCloseTo(183600, 6);
    expect(d.profitOrLoss).toBeCloseTo(-101600, 6);
  });

  it('SLM sale at a profit', () => {
    // Cost 1,00,000, life 10 -> 10,000 a year. Three full years held -> book 70,000.
    // Sale year: 10,000 x 4/12 = 3,333.33; book value 66,666.67; proceeds 75,000 -> profit 8,333.33.
    const asset: DepAsset = { cost: 100000, residual: 0, lifeYears: 10, purchasedMonth: 12 };
    const d = disposal(asset, 'slm', 3, 4, 75000, true);
    expect(d.depreciationToSale).toBeCloseTo(3333.3333, 3);
    expect(d.bookValueAtSale).toBeCloseTo(66666.6667, 3);
    expect(d.profitOrLoss).toBeCloseTo(8333.3333, 3);
  });

  it('honours a pro-rata first year in the years already booked', () => {
    // Cost 1,20,000, life 10, bought with 9 months in use: year 1 = 9,000 -> book 1,11,000.
    // Sale after 6 months of year 2: 12,000 x 6/12 = 6,000 -> book 1,05,000; proceeds 1,00,000 -> loss 5,000.
    const asset: DepAsset = { cost: 120000, residual: 0, lifeYears: 10, purchasedMonth: 9 };
    const d = disposal(asset, 'slm', 1, 6, 100000, true);
    expect(d.depreciationToSale).toBe(6000);
    expect(d.bookValueAtSale).toBe(105000);
    expect(d.profitOrLoss).toBe(-5000);
  });

  it('caps the SLM sale-year charge at the remaining depreciable amount', () => {
    // Cost 30,000, residual 6,000, life 2 -> 12,000 a year. After 2 years book = 6,000 = residual.
    const asset: DepAsset = { cost: 30000, residual: 6000, lifeYears: 2, purchasedMonth: 12 };
    const d = disposal(asset, 'slm', 2, 12, 5000, true);
    expect(d.depreciationToSale).toBe(0);
    expect(d.bookValueAtSale).toBe(6000);
    expect(d.profitOrLoss).toBe(-1000);
  });

  it('asset sold in its first year (no completed years)', () => {
    // Cost 1,00,000, life 10, sold after 6 months of use: 10,000 x 6/12 = 5,000 -> book 95,000.
    const asset: DepAsset = { cost: 100000, residual: 0, lifeYears: 10, purchasedMonth: 12 };
    const d = disposal(asset, 'slm', 0, 6, 98000, true);
    expect(d.depreciationToSale).toBe(5000);
    expect(d.bookValueAtSale).toBe(95000);
    expect(d.profitOrLoss).toBe(3000);
  });
});

describe('change of method, revised life and amortisation', () => {
  it('prospective change to SLM spreads the book value less residual', () => {
    expect(changeOfMethodProspective(60000, 'slm', { residual: 5000, remainingLife: 5 })).toBe(11000);
    expect(changeOfMethodProspective(60000, 'slm', { remainingLife: 4 })).toBe(15000);
  });

  it('prospective change to WDV applies the rate to book value', () => {
    expect(changeOfMethodProspective(60000, 'wdv', { ratePct: 20 })).toBe(12000);
  });

  it('requires the parameters of the new method', () => {
    expect(() => changeOfMethodProspective(60000, 'slm', {})).toThrow(/remainingLife/);
    expect(() => changeOfMethodProspective(60000, 'wdv', {})).toThrow(/ratePct/);
  });

  it('revised life charge', () => {
    expect(revisedLifeCharge(80000, 5000, 5)).toBe(15000);
    expect(() => revisedLifeCharge(80000, 5000, 0)).toThrow();
  });

  it('amortisation', () => {
    expect(amortisation(500000, 5)).toBe(100000);
    expect(amortisation(500000, 5, 50000)).toBe(90000);
    expect(() => amortisation(500000, 0)).toThrow();
  });
});
