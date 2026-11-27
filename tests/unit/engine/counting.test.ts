import { describe, expect, it } from 'vitest';
import { choose, factorial, npr } from '@/engine/math/counting';

describe('factorial', () => {
  it('is 1 for 0 and 1, and the product up to n otherwise', () => {
    expect([0, 1, 2, 5, 10].map(factorial)).toEqual([1, 1, 2, 120, 3628800]);
  });
});

describe('npr', () => {
  it('multiplies r factors down from n', () => {
    expect(npr(7, 3)).toBe(210);
    expect(npr(6, 0)).toBe(1);
    expect(npr(5, 5)).toBe(factorial(5));
  });

  it('is 0 when r is outside 0 to n', () => {
    expect(npr(3, 4)).toBe(0);
    expect(npr(3, -1)).toBe(0);
  });

  it('nPr = (n − 1)Pr + r × (n − 1)P(r − 1)', () => {
    for (let n = 2; n <= 9; n++) for (let r = 1; r <= n; r++) expect(npr(n, r)).toBe(npr(n - 1, r) + r * npr(n - 1, r - 1));
  });
});

describe('choose', () => {
  it('agrees with n! ÷ (r!(n − r)!) and with Pascal’s rule', () => {
    for (let n = 0; n <= 20; n++) {
      for (let r = 0; r <= n; r++) {
        expect(choose(n, r), `${n}C${r}`).toBe(factorial(n) / (factorial(r) * factorial(n - r)));
        if (n > 0 && r > 0) expect(choose(n, r)).toBe(choose(n - 1, r) + choose(n - 1, r - 1));
      }
    }
  });

  it('is 0 when r is outside 0 to n', () => {
    expect(choose(5, 6)).toBe(0);
    expect(choose(5, -1)).toBe(0);
  });

  it('nPr = nCr × r!', () => {
    for (let n = 1; n <= 10; n++) for (let r = 0; r <= n; r++) expect(npr(n, r)).toBe(choose(n, r) * factorial(r));
  });
});
