import { describe, expect, it } from 'vitest';
import { roundTo } from '@/engine/math/money';
import { binomialCoefficient, binomialTerm, binomialUpTo, normalArea, poissonTerm, poissonUpTo } from '@/engine/stats/distribution';

describe('binomial distribution', () => {
  it('the coefficient is nCr for whole r from 0 to n, and 0 otherwise', () => {
    expect(binomialCoefficient(10, 3)).toBe(120);
    expect(binomialCoefficient(10, 11)).toBe(0);
    expect(binomialCoefficient(10, -1)).toBe(0);
    expect(binomialCoefficient(10, 2.5)).toBe(0);
  });

  it('P(X = r) = nCr pʳ qⁿ⁻ʳ, and the terms add to 1', () => {
    expect(binomialTerm(4, 0.5, 2)).toBeCloseTo(6 / 16, 12);
    expect(binomialTerm(5, 0.2, 0)).toBeCloseTo(0.8 ** 5, 12);
    expect(binomialUpTo(8, 0.3, 8)).toBeCloseTo(1, 12);
  });

  it('P(X ≤ r) adds the terms up to r, and is 0 below 0', () => {
    expect(binomialUpTo(4, 0.5, 1)).toBeCloseTo(5 / 16, 12);
    expect(binomialUpTo(4, 0.5, -1)).toBe(0);
  });
});

describe('Poisson distribution', () => {
  it('P(X = r) = e mʳ ÷ r! from the given e^−m', () => {
    expect(poissonTerm(0.1353, 2, 0)).toBe(0.1353);
    expect(poissonTerm(0.1353, 2, 3)).toBeCloseTo((0.1353 * 8) / 6, 12);
  });

  it('P(X ≤ r) adds the terms up to r, and is 0 below 0', () => {
    expect(poissonUpTo(0.1353, 2, 2)).toBeCloseTo(0.1353 * 5, 12);
    expect(poissonUpTo(Math.exp(-3), 3, 40)).toBeCloseTo(1, 12);
    expect(poissonUpTo(0.1353, 2, -1)).toBe(0);
  });
});

describe('normal distribution', () => {
  it('the area from 0 to z agrees with the printed tables to four decimal places', () => {
    const known: [number, number][] = [
      [0.5, 0.1915], [1, 0.3413], [1.25, 0.3944], [1.5, 0.4332], [1.645, 0.45], [1.96, 0.475], [2, 0.4772], [2.33, 0.4901], [2.5, 0.4938], [3, 0.4987],
    ];
    for (const [z, a] of known) expect(roundTo(normalArea(z), 4), String(z)).toBe(a);
  });

  it('is 0 at z = 0 and approaches one half', () => {
    expect(normalArea(0)).toBe(0);
    expect(normalArea(4)).toBeCloseTo(0.5, 4);
  });
});
