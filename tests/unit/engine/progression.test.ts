import { describe, expect, it } from 'vitest';
import { apSum, apTerm, gpInfinite, gpSum, gpTerm, sumCubes, sumNatural, sumSquares } from '@/engine/math/progression';

describe('arithmetic progressions', () => {
  it('the n-th term is a + (n − 1)d', () => {
    expect(apTerm(7, 5, 30)).toBe(152);
    expect(apTerm(50, -4, 15)).toBe(-6);
  });

  it('the sum of n terms is n[2a + (n − 1)d] ÷ 2', () => {
    expect(apSum(4, 6, 20)).toBe(1220);
    expect(apSum(3, 4, 12)).toBe(300);
  });
});

describe('geometric progressions', () => {
  it('the n-th term is a × r^(n − 1)', () => {
    expect(gpTerm(4, 2, 7)).toBe(256);
    expect(gpTerm(3, 2, 9)).toBe(768);
  });

  it('the sum of n terms is a(r^n − 1) ÷ (r − 1), and na when r = 1', () => {
    expect(gpSum(2, 3, 6)).toBe(728);
    expect(gpSum(5, 1, 4)).toBe(20);
  });

  it('the sum to infinity is a ÷ (1 − r)', () => {
    expect(gpInfinite(18, 1 / 3)).toBeCloseTo(27, 9);
    expect(gpInfinite(48, 1 / 4)).toBeCloseTo(64, 9);
  });
});

describe('special series', () => {
  it('sums the first n natural numbers, squares and cubes', () => {
    expect(sumNatural(40)).toBe(820);
    expect(sumSquares(15)).toBe(1240);
    expect(sumCubes(10)).toBe(3025);
  });

  it('agrees with adding the terms one by one', () => {
    for (let n = 1; n <= 30; n++) {
      let s1 = 0;
      let s2 = 0;
      let s3 = 0;
      for (let k = 1; k <= n; k++) {
        s1 += k;
        s2 += k * k;
        s3 += k ** 3;
      }
      expect([sumNatural(n), sumSquares(n), sumCubes(n)]).toEqual([s1, s2, s3]);
    }
  });
});
