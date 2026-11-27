import { describe, expect, it } from 'vitest';
import {
  ONE,
  ZERO,
  capitalsInNewRatio,
  frac,
  gains,
  gcd,
  hiddenGoodwill,
  interestForMonths,
  lcm,
  newSharesEqual,
  newSharesOldRatio,
  newSharesSurrenderOwn,
  newSharesSurrenderWhole,
  proportionateCapital,
  ratioOf,
  ratioOfPair,
  reduced,
  sacrifices,
  sharesOf,
  splitFloat,
  splitWhole,
  sumFrac,
  wholeOf,
} from '@/engine/accounting/partnership';
import type { Fraction } from '@/engine/math/fraction';

/** Fractions as 'a/b' text, so a whole list compares in one assertion. */
const text = (xs: readonly Fraction[]) => xs.map((x) => x.toString());

describe('fraction helpers', () => {
  it('frac builds a fraction in lowest terms, a whole number by default', () => {
    expect(frac(3, 6).toString()).toBe('1/2');
    expect(frac(4).toString()).toBe('4');
    expect(ZERO.toString()).toBe('0');
    expect(ONE.toString()).toBe('1');
  });

  it('sumFrac adds exactly: 1/2 + 1/3 + 1/6 = 1, and an empty list is 0', () => {
    expect(sumFrac([frac(1, 2), frac(1, 3), frac(1, 6)]).eq(ONE)).toBe(true);
    expect(sumFrac([frac(1, 3), frac(1, 3)]).toString()).toBe('2/3');
    expect(sumFrac([]).eq(ZERO)).toBe(true);
  });

  it('gcd ignores signs and gcd(0, 0) is 0', () => {
    expect(gcd(12, 18)).toBe(6);
    expect(gcd(-12, 18)).toBe(6);
    expect(gcd(0, 5)).toBe(5);
    expect(gcd(0, 0)).toBe(0);
    expect(gcd(7, 5)).toBe(1);
  });

  it('lcm takes any number of whole numbers, and lcm() is 1', () => {
    expect(lcm(4, 6, 10)).toBe(60);
    expect(lcm(1000, 6)).toBe(3000);
    expect(lcm(7)).toBe(7);
    expect(lcm()).toBe(1);
  });
});

describe('shares and ratios', () => {
  it('sharesOf turns a ratio into shares: 3:2 is 3/5 and 2/5, 3:2:1 is 1/2, 1/3, 1/6', () => {
    expect(text(sharesOf([3, 2]))).toEqual(['3/5', '2/5']);
    expect(text(sharesOf([3, 2, 1]))).toEqual(['1/2', '1/3', '1/6']);
    expect(text(sharesOf([1, 1]))).toEqual(['1/2', '1/2']);
  });

  it('ratioOf gives whole terms in lowest terms over unlike denominators', () => {
    expect(ratioOf([frac(1, 2), frac(1, 3), frac(1, 6)])).toEqual([3, 2, 1]);
    // 3/10 and 1/5 over 10: 3 and 2.
    expect(ratioOf([frac(3, 10), frac(1, 5)])).toEqual([3, 2]);
    // 2/7, 3/14, 1/2 over 14: 4, 3, 7.
    expect(ratioOf([frac(2, 7), frac(3, 14), frac(1, 2)])).toEqual([4, 3, 7]);
    // 12/25, 8/25, 1/5 over 25: 12, 8, 5.
    expect(ratioOf([frac(12, 25), frac(8, 25), frac(1, 5)])).toEqual([12, 8, 5]);
    expect(ratioOf([ZERO, frac(1, 3)])).toEqual([0, 1]);
  });

  it('ratioOf is null for a negative share or when every share is zero', () => {
    expect(ratioOf([frac(1, 2), frac(-1, 4)])).toBeNull();
    expect(ratioOf([ZERO, ZERO])).toBeNull();
  });

  it('ratioOfPair cross-multiplies two fractions and keeps signs', () => {
    // 1/10 : 3/20 = 20 : 30 = 2 : 3.
    expect(ratioOfPair(frac(1, 10), frac(3, 20))).toEqual([2, 3]);
    expect(ratioOfPair(frac(3, 42), frac(4, 42))).toEqual([3, 4]);
    // 1/6 : -1/4 = 4 : -6 = 2 : -3 (where ratioOf would give null).
    expect(ratioOfPair(frac(1, 6), frac(-1, 4))).toEqual([2, -3]);
    expect(ratioOfPair(ZERO, ZERO)).toEqual([NaN, NaN]);
  });

  it('reduced brings two whole terms to lowest terms', () => {
    expect(reduced(6, 4)).toEqual([3, 2]);
    expect(reduced(7, 5)).toEqual([7, 5]);
    expect(reduced(0, 3)).toEqual([0, 1]);
    expect(reduced(0, 0)).toEqual([NaN, NaN]);
  });
});

describe('new shares on admission (old partners first, the new partner last)', () => {
  it('in the old ratio: 3:2 admitting a 1/5 partner gives 12/25, 8/25, 1/5', () => {
    const next = newSharesOldRatio([3, 2], frac(1, 5));
    expect(text(next)).toEqual(['12/25', '8/25', '1/5']);
    expect(sumFrac(next).eq(ONE)).toBe(true);
  });

  it('in the old ratio when the share does not divide evenly: 2:1 admitting 2/7 gives 10/21, 5/21, 2/7', () => {
    // 2/3 x 5/7 = 10/21 and 1/3 x 5/7 = 5/21.
    expect(text(newSharesOldRatio([2, 1], frac(2, 7)))).toEqual(['10/21', '5/21', '2/7']);
  });

  it('equally: 3:2 admitting 1/5 takes 1/10 from each, giving 1/2, 3/10, 1/5', () => {
    expect(text(newSharesEqual([3, 2], frac(1, 5)))).toEqual(['1/2', '3/10', '1/5']);
  });

  it('equally among three when the share does not divide evenly: 3:2:1 admitting 1/4 takes 1/12 from each', () => {
    // 1/2 - 1/12 = 5/12, 1/3 - 1/12 = 1/4, 1/6 - 1/12 = 1/12.
    expect(text(newSharesEqual([3, 2, 1], frac(1, 4)))).toEqual(['5/12', '1/4', '1/12', '1/4']);
  });

  it('by surrender of a part of each own share: 3:2 giving up 1/3 and 1/4 gives 2/5, 3/10, 3/10', () => {
    // Given up: 3/5 x 1/3 = 1/5 and 2/5 x 1/4 = 1/10; the new partner gets 3/10.
    expect(text(newSharesSurrenderOwn([3, 2], [frac(1, 3), frac(1, 4)]))).toEqual(['2/5', '3/10', '3/10']);
  });

  it('by surrender of a part of the whole profit: 3:2 giving up 1/10 and 1/20 gives 1/2, 7/20, 3/20', () => {
    expect(text(newSharesSurrenderWhole([3, 2], [frac(1, 10), frac(1, 20)]))).toEqual(['1/2', '7/20', '3/20']);
  });

  it('a missing surrender part counts as nothing given up', () => {
    expect(text(newSharesSurrenderOwn([1, 1], [frac(1, 2)]))).toEqual(['1/4', '1/2', '1/4']);
    expect(text(newSharesSurrenderWhole([1, 1], [frac(1, 4)]))).toEqual(['1/4', '1/2', '1/4']);
  });
});

describe('sacrifices and gains', () => {
  it('sacrifices are old share less new share for each old partner', () => {
    // 3:2 to 12/25, 8/25, 1/5: 3/5 - 12/25 = 3/25 and 2/5 - 8/25 = 2/25, a sacrificing ratio of 3:2.
    const sac = sacrifices([3, 2], [frac(12, 25), frac(8, 25), frac(1, 5)]);
    expect(text(sac)).toEqual(['3/25', '2/25']);
    expect(ratioOf(sac)).toEqual([3, 2]);
  });

  it('sacrifices can be uneven fractions and negative for a partner who gains', () => {
    // 5:3 with a 1/4 partner taken equally: each gives 1/8.
    expect(text(sacrifices([5, 3], newSharesEqual([5, 3], frac(1, 4))))).toEqual(['1/8', '1/8']);
    // 1:1 to 3/5, 1/5, 1/5: the first partner gains 1/10.
    expect(text(sacrifices([1, 1], [frac(3, 5), frac(1, 5), frac(1, 5)]))).toEqual(['-1/10', '3/10']);
  });

  it('gains are new share less old share: 5:3:2 with the second retiring and the others agreeing 3:2', () => {
    // Old shares of the continuing partners 1/2 and 1/5; new shares 3/5 and 2/5.
    const g = gains([frac(1, 2), frac(1, 5)], sharesOf([3, 2]));
    expect(text(g)).toEqual(['1/10', '1/5']);
    expect(ratioOfPair(g[0] ?? ZERO, g[1] ?? ZERO)).toEqual([1, 2]);
  });

  it('a gain is negative for a partner who gives up share, and zero when the share is unchanged', () => {
    // Old 1/2 and 1/3; agreed 2:3 gives 2/5 and 3/5.
    expect(text(gains([frac(1, 2), frac(1, 3)], sharesOf([2, 3])))).toEqual(['-1/10', '4/15']);
    expect(text(gains([frac(1, 2), frac(1, 3)], sharesOf([1, 1])))).toEqual(['0', '1/6']);
  });
});

describe('splitting an amount', () => {
  it('splitWhole splits by terms or by shares when every part is a whole rupee', () => {
    expect(splitWhole(90000, [3, 2, 1])).toEqual([45000, 30000, 15000]);
    expect(splitWhole(6000, [frac(1, 3), frac(1, 6)])).toEqual([4000, 2000]);
    expect(splitWhole(-3000, [2, 1])).toEqual([-2000, -1000]);
  });

  it('splitWhole is null when a part is not a whole rupee or the weights add to zero', () => {
    // 10,000 in 2:1 is 6,666.67 and 3,333.33.
    expect(splitWhole(10000, [2, 1])).toBeNull();
    // 1/3 and 1/6 add to 1/2, so 1,000 splits as 666.67 and 333.33.
    expect(splitWhole(1000, [frac(1, 3), frac(1, 6)])).toBeNull();
    expect(splitWhole(1000, [0, 0])).toBeNull();
  });

  it('splitFloat splits in floating point without rounding', () => {
    expect(splitFloat(90000, [3, 2, 1])).toEqual([45000, 30000, 15000]);
    const [a = NaN, b = NaN] = splitFloat(1000, [2, 1]);
    expect(a).toBeCloseTo(666.6667, 4);
    expect(b).toBeCloseTo(333.3333, 4);
  });

  it('wholeOf is amount x share, or null when that is not a whole rupee', () => {
    expect(wholeOf(60000, frac(1, 6))).toBe(10000);
    expect(wholeOf(70000, frac(3, 7))).toBe(30000);
    expect(wholeOf(10000, frac(1, 3))).toBeNull();
  });
});

describe('goodwill and capitals on admission', () => {
  it('hidden goodwill is the implied capital less the capital the partners have', () => {
    // 50,000 for 1/4 implies 2,00,000; the partners have 80,000 + 60,000 + 50,000 = 1,90,000.
    expect(hiddenGoodwill([80000, 60000], 50000, frac(1, 4)).toString()).toBe('10000');
    // 30,000 for 2/7 implies 1,05,000 against 1,05,000: none.
    expect(hiddenGoodwill([45000, 30000], 30000, frac(2, 7)).eq(ZERO)).toBe(true);
  });

  it('hidden goodwill can be a fraction of a rupee or negative; nothing is rounded', () => {
    // 10,000 for 3/7 implies 70,000/3; less 20,000 leaves 10,000/3.
    expect(hiddenGoodwill([10000], 10000, frac(3, 7)).toString()).toBe('10000/3');
    // 25,000 for 2/7 implies 87,500 against 1,15,000.
    expect(hiddenGoodwill([50000, 40000], 25000, frac(2, 7)).toString()).toBe('-27500');
  });

  it('proportionate capital is the old total x s / (1 - s)', () => {
    // 1,50,000 x 1/4 / 3/4 = 50,000.
    expect(proportionateCapital([90000, 60000], frac(1, 4)).toString()).toBe('50000');
    // 1,00,000 x 2/7 / 5/7 = 40,000.
    expect(proportionateCapital([100000], frac(2, 7)).toString()).toBe('40000');
    // 1,00,000 x 1/4 / 3/4 = 1,00,000/3.
    expect(proportionateCapital([100000], frac(1, 4)).toString()).toBe('100000/3');
  });

  it('capitals in the new ratio are grossed up from the new partner, who is last', () => {
    // 40,000 for 1/5 gives a total of 2,00,000.
    expect(text(capitalsInNewRatio(40000, [frac(1, 2), frac(3, 10), frac(1, 5)]))).toEqual(['100000', '60000', '40000']);
    // 10,000 for 1/5 gives 50,000: 12/25 and 8/25 of it.
    expect(text(capitalsInNewRatio(10000, [frac(12, 25), frac(8, 25), frac(1, 5)]))).toEqual(['24000', '16000', '10000']);
    // 10,000 for 1/3 gives 30,000; 4/9 and 2/9 of it are not whole rupees.
    expect(text(capitalsInNewRatio(10000, [frac(4, 9), frac(2, 9), frac(1, 3)]))).toEqual(['40000/3', '20000/3', '10000']);
  });
});

describe('interest by months', () => {
  it('a full year by default: 1,20,000 at 8% is 9,600 (interest on capital)', () => {
    expect(interestForMonths(120000, 8)).toBe(9600);
  });

  it('part of a year: 50,000 at 9% for 7 months is 2,625 (a drawing)', () => {
    expect(interestForMonths(50000, 9, 7)).toBe(2625);
  });

  it('an outstanding balance: 3,00,000 at 6% for 9 months is 13,500', () => {
    expect(interestForMonths(300000, 6, 9)).toBe(13500);
  });

  it('is not rounded: 25,000 at 10% for 6.5 months is 1,354.17', () => {
    expect(interestForMonths(25000, 10, 6.5)).toBeCloseTo(1354.1667, 4);
  });
});
