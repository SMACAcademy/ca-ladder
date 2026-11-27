import { describe, expect, it } from 'vitest';
import {
  ciMinusSi,
  compoundAmount,
  compoundInterest,
  effectiveRate,
  nominalFromEffective,
  rateFromReducingBalance,
  reducingBalanceValue,
  simpleInterest,
  yearsToReach,
} from '@/engine/finance/interest';

describe('simple and compound interest', () => {
  it('simple interest is P r t / 100', () => {
    expect(simpleInterest(10000, 10, 2)).toBe(2000);
    expect(simpleInterest(5000, 8, 1.5)).toBeCloseTo(600, 8);
  });

  it('compound interest on 10,000 at 10% for 2 years is 2,100', () => {
    expect(compoundAmount(10000, 10, 2)).toBeCloseTo(12100, 8);
    expect(compoundInterest(10000, 10, 2)).toBeCloseTo(2100, 8);
  });

  it('compounds half-yearly', () => {
    // 10,000 at 10% half-yearly for 1 year: 10,000 x 1.05^2 = 11,025
    expect(compoundAmount(10000, 10, 1, 2)).toBeCloseTo(11025, 8);
    expect(compoundInterest(10000, 10, 1, 2)).toBeCloseTo(1025, 8);
  });

  it('compounds quarterly', () => {
    // 7,000 x 1.025^12 = 7,000 x 1.344889 = 9,414.22
    expect(compoundAmount(7000, 10, 3, 4)).toBeCloseTo(9414.22, 1);
    expect(compoundAmount(7000, 10, 3, 4)).toBeCloseTo(7000 * 1.025 ** 12, 8);
  });

  it('compounds monthly', () => {
    // 12,000 at 12% for 1 year monthly: 12,000 x 1.01^12
    expect(compoundAmount(12000, 12, 1, 12)).toBeCloseTo(12000 * 1.01 ** 12, 8);
  });
});

describe('effective and nominal rates', () => {
  it('6% half-yearly is 6.09% effective', () => {
    expect(effectiveRate(6, 2)).toBeCloseTo(6.09, 8);
  });

  it('annual compounding leaves the rate unchanged', () => {
    expect(effectiveRate(9, 1)).toBeCloseTo(9, 10);
  });

  it('quarterly 8% is 8.2432% effective', () => {
    expect(effectiveRate(8, 4)).toBeCloseTo(8.243216, 6);
  });

  it('nominalFromEffective inverts effectiveRate', () => {
    expect(nominalFromEffective(6.09, 2)).toBeCloseTo(6, 8);
    expect(nominalFromEffective(effectiveRate(8, 4), 4)).toBeCloseTo(8, 9);
    expect(nominalFromEffective(effectiveRate(12, 12), 12)).toBeCloseTo(12, 9);
  });
});

describe('ciMinusSi', () => {
  it('two years is P (r/100)^2', () => {
    expect(ciMinusSi(10000, 10, 2)).toBeCloseTo(100, 8);
  });

  it('three years is P (r/100)^2 (3 + r/100)', () => {
    // 10,000 x 0.01 x 3.1 = 310
    expect(ciMinusSi(10000, 10, 3)).toBeCloseTo(310, 8);
  });

  it('matches compoundInterest minus simpleInterest', () => {
    for (const [p, r] of [
      [10000, 10],
      [25000, 8],
      [64000, 12.5],
      [7500, 5],
    ] as const) {
      for (const y of [2, 3] as const) {
        const diff = compoundInterest(p, r, y) - simpleInterest(p, r, y);
        expect(ciMinusSi(p, r, y)).toBeCloseTo(diff, 6);
      }
    }
  });
});

describe('yearsToReach', () => {
  it('money doubles in ln2 / ln1.1 years at 10%', () => {
    expect(yearsToReach(1000, 2000, 10)).toBeCloseTo(7.2725, 4);
  });

  it('round-trips with compoundAmount', () => {
    const y = yearsToReach(5000, 8000, 9, 4);
    expect(compoundAmount(5000, 9, y, 4)).toBeCloseTo(8000, 6);
  });

  it('rejects impossible inputs', () => {
    expect(() => yearsToReach(1000, 2000, 0)).toThrow();
    expect(() => yearsToReach(0, 2000, 10)).toThrow();
    expect(() => yearsToReach(1000, -5, 10)).toThrow();
  });
});

describe('reducing balance', () => {
  it('value after n years is cost (1 - r/100)^n', () => {
    expect(reducingBalanceValue(100000, 20, 2)).toBeCloseTo(64000, 8);
    expect(reducingBalanceValue(100000, 10, 0)).toBe(100000);
  });

  it('rate is recovered from the final value', () => {
    expect(rateFromReducingBalance(100000, 64000, 2)).toBeCloseTo(20, 8);
    expect(rateFromReducingBalance(500000, reducingBalanceValue(500000, 15, 3), 3)).toBeCloseTo(15, 8);
  });
});
