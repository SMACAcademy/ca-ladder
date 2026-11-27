import { describe, expect, it } from 'vitest';
import {
  changes,
  concurrent,
  deviationsOf,
  pearson,
  pearsonByCovariance,
  pearsonFromSums,
  ranksHighFirst,
  ranksLowFirst,
  spearman,
  sumD2,
  sumsOf,
  tieCorrection,
  tieGroups,
} from '@/engine/stats';

// Worked by hand: x = 1..5, y = 2, 4, 5, 4, 5. x̄ = 3, ȳ = 4; Σdx² = 10, Σdy² = 6, Σdxdy = 6.
const XS = [1, 2, 3, 4, 5];
const YS = [2, 4, 5, 4, 5];
const R = 6 / Math.sqrt(60);

describe('Pearson’s coefficient', () => {
  it('sums and deviations of paired data', () => {
    expect(sumsOf(XS, YS)).toEqual({ n: 5, sx: 15, sy: 20, sxx: 55, syy: 86, sxy: 66 });
    const d = deviationsOf(XS, YS);
    expect(d.dx).toEqual([-2, -1, 0, 1, 2]);
    expect(d.dy).toEqual([-2, 0, 1, 0, 1]);
    expect([d.sdx2, d.sdy2, d.sdxdy]).toEqual([10, 6, 6]);
  });

  it('the three routes give the same r', () => {
    expect(pearson(XS, YS)).toBeCloseTo(R, 12);
    expect(pearsonByCovariance(XS, YS)).toBeCloseTo(R, 12);
    expect(pearsonFromSums(sumsOf(XS, YS))).toBeCloseTo(R, 12);
  });

  it('is ±1 on a straight line', () => {
    expect(pearson([1, 2, 3, 4], [3, 5, 7, 9])).toBeCloseTo(1, 12);
    expect(pearson([1, 2, 3, 4], [9, 7, 5, 3])).toBeCloseTo(-1, 12);
  });
});

describe('ranks and Spearman’s coefficient', () => {
  it('ranks the highest value 1, and tied values share the average of their places', () => {
    expect(ranksHighFirst([50, 70, 60, 70, 40])).toEqual([4, 1.5, 3, 1.5, 5]);
    expect(ranksLowFirst([50, 70, 60, 70, 40])).toEqual([2, 4.5, 3, 4.5, 1]);
  });

  it('finds the tie groups in order of first appearance and their correction', () => {
    expect(tieGroups([5, 3, 5, 3, 3, 1])).toEqual([2, 3]);
    expect(tieGroups([1, 2, 3])).toEqual([]);
    expect(tieCorrection([5, 3, 5, 3, 3, 1])).toBeCloseTo(0.5 + 2, 12);
  });

  it('R = 1 − 6(Σd² + correction) ÷ (n(n² − 1))', () => {
    expect(sumD2([1, 2, 3, 4, 5], [2, 1, 4, 3, 5])).toBe(4);
    expect(spearman(4, 5)).toBeCloseTo(0.8, 12);
    expect(spearman(4, 5, 1)).toBeCloseTo(0.75, 12);
    expect(spearman(sumD2([1, 2, 3], [3, 2, 1]), 3)).toBeCloseTo(-1, 12);
  });
});

describe('concurrent deviation', () => {
  it('signs of the changes from one value to the next', () => {
    expect(changes([10, 12, 12, 9, 15])).toEqual([1, 0, -1, 1]);
  });

  it('r_c = ±√(±(2c − m) ÷ m), with the sign of 2c − m', () => {
    expect(concurrent(8, 9)).toBeCloseTo(Math.sqrt(7 / 9), 12);
    expect(concurrent(2, 8)).toBeCloseTo(-Math.sqrt(0.5), 12);
    expect(concurrent(4, 8)).toBe(0);
  });
});
