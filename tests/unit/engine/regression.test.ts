import { describe, expect, it } from 'vitest';
import { coefficients, covariance, pearson, variance } from '@/engine/stats';

// Worked by hand: x = 1..5, y = 2, 4, 5, 4, 5. Σdxdy = 6, Σdx² = 10, Σdy² = 6, n = 5.
const XS = [1, 2, 3, 4, 5];
const YS = [2, 4, 5, 4, 5];

describe('covariance', () => {
  it('is Σ(x − x̄)(y − ȳ) ÷ n', () => {
    expect(covariance(XS, YS)).toBeCloseTo(1.2, 12);
  });

  it('of a list with itself is its variance', () => {
    expect(covariance(XS, XS)).toBeCloseTo(variance(XS), 12);
  });
});

describe('regression coefficients', () => {
  it('byx = Cov ÷ σx², bxy = Cov ÷ σy², and r is Pearson’s', () => {
    const c = coefficients(XS, YS);
    expect(c.byx).toBeCloseTo(0.6, 12);
    expect(c.bxy).toBeCloseTo(1, 12);
    expect(c.r).toBeCloseTo(pearson(XS, YS), 12);
  });

  it('r² is the product of the two coefficients', () => {
    const c = coefficients([3, 7, 1, 9, 5, 4], [10, 4, 12, 2, 6, 9]);
    expect(c.r * c.r).toBeCloseTo(c.byx * c.bxy, 12);
    expect(c.r).toBeLessThan(0);
  });
});
