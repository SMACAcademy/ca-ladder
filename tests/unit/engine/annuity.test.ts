import { describe, expect, it } from 'vitest';
import {
  discount,
  fvAnnuity,
  fvAnnuityDue,
  growingPerpetuityPv,
  growth,
  instalmentFromPv,
  npv,
  perpetuityPv,
  pvAnnuity,
  pvAnnuityDue,
  sinkingFundPayment,
} from '@/engine/finance/annuity';

describe('growth and discount factors', () => {
  it('growth is (1 + r/100)^n and discount its reciprocal', () => {
    expect(growth(10, 2)).toBeCloseTo(1.21, 12);
    expect(discount(10, 2)).toBeCloseTo(1 / 1.21, 12);
    expect(growth(8, 0)).toBe(1);
  });
});

describe('annuities', () => {
  it('ordinary annuities by hand: 10,000 a year for 3 years at 10%', () => {
    expect(fvAnnuity(10000, 10, 3)).toBeCloseTo(33100, 6);
    expect(pvAnnuity(10000, 10, 3)).toBeCloseTo(24868.52, 2);
  });

  it('an annuity due is the ordinary value grown one period', () => {
    expect(fvAnnuityDue(10000, 10, 3)).toBeCloseTo(36410, 6);
    expect(pvAnnuityDue(10000, 10, 3)).toBeCloseTo(27355.37, 2);
  });

  it('the present value is the future value discounted over the term', () => {
    for (const [a, r, n] of [[10000, 10, 3], [25000, 8, 7], [4000, 1.5, 24]] as const) {
      expect(pvAnnuity(a, r, n)).toBeCloseTo(fvAnnuity(a, r, n) * discount(r, n), 6);
    }
  });
});

describe('sinking funds, loans, perpetuities and NPV', () => {
  it('sinking-fund payment and loan instalment invert the annuity values', () => {
    expect(sinkingFundPayment(331000, 10, 3)).toBeCloseTo(100000, 6);
    expect(instalmentFromPv(100000, 10, 3)).toBeCloseTo(40211.48, 2);
    expect(instalmentFromPv(pvAnnuity(5000, 12, 6), 12, 6)).toBeCloseTo(5000, 6);
  });

  it('perpetuities: A ÷ i and A1 ÷ (i − g)', () => {
    expect(perpetuityPv(6000, 8)).toBeCloseTo(75000, 6);
    expect(growingPerpetuityPv(6000, 8, 3)).toBeCloseTo(120000, 6);
  });

  it('NPV discounts each end-of-year flow and takes off the outlay', () => {
    expect(npv(10, 100000, [60000, 60000])).toBeCloseTo(4132.23, 2);
    expect(npv(10, 0, [])).toBe(0);
  });
});
