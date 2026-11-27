import { describe, expect, it } from 'vitest';
import {
  checkClasses,
  frequencyTable,
  geometricMean,
  harmonicMean,
  interpolate,
  meanGrouped,
  medianGrouped,
  modeGrouped,
  quartile,
  standardDeviation,
  toExclusive,
  variance,
} from '@/engine/stats';

// Worked by hand: classes 0–10 … 40–50 with frequencies 5, 8, 12, 10, 5 (N = 40).
const TABLE = [
  { lo: 0, hi: 10, f: 5, cf: 5 },
  { lo: 10, hi: 20, f: 8, cf: 13 },
  { lo: 20, hi: 30, f: 12, cf: 25 },
  { lo: 30, hi: 40, f: 10, cf: 35 },
  { lo: 40, hi: 50, f: 5, cf: 40 },
];

describe('frequencyTable', () => {
  it('counts each value in the class it falls in (lower limit included, upper excluded) with cumulative frequencies', () => {
    const classes = [
      { lo: 0, hi: 10 },
      { lo: 10, hi: 20 },
      { lo: 20, hi: 30 },
    ];
    expect(frequencyTable([0, 4, 9.9, 10, 15, 20, 25, 29], classes)).toEqual([
      { lo: 0, hi: 10, f: 3, cf: 3 },
      { lo: 10, hi: 20, f: 2, cf: 5 },
      { lo: 20, hi: 30, f: 3, cf: 8 },
    ]);
  });

  it('counts the upper limit of the last class in it, and throws for a value outside every class', () => {
    expect(frequencyTable([10], [{ lo: 0, hi: 5 }, { lo: 5, hi: 10 }]).map((r) => r.f)).toEqual([0, 1]);
    expect(() => frequencyTable([11], [{ lo: 0, hi: 10 }])).toThrow(RangeError);
    expect(() => frequencyTable([1], [])).toThrow(RangeError);
  });
});

describe('class checks', () => {
  it('turns inclusive classes into exclusive boundaries, keeping other fields', () => {
    expect(toExclusive([{ lo: 10, hi: 19 }, { lo: 20, hi: 29 }, { lo: 30, hi: 39 }])).toEqual([
      { lo: 9.5, hi: 19.5 },
      { lo: 19.5, hi: 29.5 },
      { lo: 29.5, hi: 39.5 },
    ]);
    expect(toExclusive([{ lo: 1, hi: 5, f: 3 }], 1)).toEqual([{ lo: 0.5, hi: 5.5, f: 3 }]);
    const tenths = toExclusive([{ lo: 1.0, hi: 1.9 }, { lo: 2.0, hi: 2.9 }]);
    expect(tenths[0]?.lo).toBeCloseTo(0.95, 10);
    expect(tenths[1]?.lo).toBeCloseTo(1.95, 10);
    expect(() => checkClasses(tenths)).not.toThrow();
  });

  it('refuses a missing, zero or uneven gap', () => {
    expect(() => toExclusive([{ lo: 1, hi: 5 }])).toThrow(RangeError);
    expect(() => toExclusive([{ lo: 0, hi: 10 }, { lo: 10, hi: 20 }])).toThrow(RangeError);
    expect(() => toExclusive([{ lo: 10, hi: 19 }, { lo: 20, hi: 29 }, { lo: 31, hi: 39 }])).toThrow(RangeError);
  });

  it('frequency tables and grouped measures need exclusive classes in ascending order', () => {
    const descending = [{ lo: 10, hi: 20 }, { lo: 0, hi: 10 }];
    expect(() => frequencyTable([5], descending)).toThrow(RangeError);
    expect(() => frequencyTable([5], [{ lo: 10, hi: 19 }, { lo: 20, hi: 29 }])).toThrow(/toExclusive/);
    expect(() => frequencyTable([5], [{ lo: 0, hi: 12 }, { lo: 10, hi: 20 }])).toThrow(RangeError);
    expect(() => frequencyTable([5], [{ lo: 10, hi: 10 }])).toThrow(RangeError);
    expect(() => meanGrouped(descending.map((c) => ({ ...c, f: 1 })))).toThrow(RangeError);
    expect(() => medianGrouped([{ lo: 10, hi: 19, f: 2 }, { lo: 20, hi: 29, f: 3 }])).toThrow(RangeError);
    // Converted, the same classes are fine: N/2 = 2.5 falls 0.5 into the second class (f 3, width 10).
    expect(medianGrouped(toExclusive([{ lo: 10, hi: 19, f: 2 }, { lo: 20, hi: 29, f: 3 }]))).toBeCloseTo(19.5 + (0.5 / 3) * 10, 10);
  });
});

describe('grouped averages', () => {
  it('mean is Σfx / N with class midpoints', () => {
    expect(meanGrouped(TABLE)).toBeCloseTo(1020 / 40, 10);
  });

  it('median is L + (N/2 − cf) / f × h', () => {
    expect(medianGrouped(TABLE)).toBeCloseTo(20 + (7 / 12) * 10, 10);
  });

  it('mode is L + (f1 − f0) / (2f1 − f0 − f2) × h', () => {
    expect(modeGrouped(TABLE)).toBeCloseTo(20 + (4 / 6) * 10, 10);
  });

  it('mode of a first or last modal class takes the missing neighbour as 0', () => {
    expect(modeGrouped([{ lo: 0, hi: 10, f: 9 }, { lo: 10, hi: 20, f: 3 }])).toBeCloseTo((9 / 15) * 10, 10);
    expect(modeGrouped([{ lo: 0, hi: 10, f: 3 }, { lo: 10, hi: 20, f: 9 }])).toBeCloseTo(10 + (6 / 15) * 10, 10);
  });

  it('interpolate finds the value at a cumulative frequency, so N/4 gives the first quartile', () => {
    expect(interpolate(TABLE, 10)).toBeCloseTo(10 + (5 / 8) * 10, 10);
    expect(interpolate(TABLE, 30)).toBeCloseTo(30 + (5 / 10) * 10, 10);
    expect(interpolate(TABLE, 0)).toBe(0);
    expect(interpolate(TABLE, 40)).toBe(50);
    expect(() => interpolate(TABLE, 41)).toThrow(RangeError);
    expect(() => interpolate(TABLE, -1)).toThrow(RangeError);
  });

  it('ignores the cf the rows carry and works from f', () => {
    const noCf = TABLE.map(({ lo, hi, f }) => ({ lo, hi, f }));
    expect(medianGrouped(noCf)).toBeCloseTo(medianGrouped(TABLE), 10);
  });

  it('throws for an empty table', () => {
    expect(() => meanGrouped([])).toThrow(RangeError);
    expect(() => medianGrouped([{ lo: 0, hi: 10, f: 0 }])).toThrow(RangeError);
  });
});

describe('means of a list', () => {
  it('GM of 2 and 8 is 4', () => {
    expect(geometricMean([2, 8])).toBeCloseTo(4, 10);
    expect(geometricMean([1, 3, 9])).toBeCloseTo(3, 10);
  });

  it('HM of 2 and 6 is 3', () => {
    expect(harmonicMean([2, 6])).toBeCloseTo(3, 10);
  });

  it('GM and HM need positive values', () => {
    expect(() => geometricMean([2, 0])).toThrow(RangeError);
    expect(() => harmonicMean([-1, 2])).toThrow(RangeError);
    expect(() => geometricMean([])).toThrow(RangeError);
  });
});

describe('dispersion', () => {
  const xs = [2, 4, 4, 4, 5, 5, 7, 9];

  it('population variance of 2, 4, 4, 4, 5, 5, 7, 9 is 4 and its SD is 2', () => {
    expect(variance(xs)).toBeCloseTo(4, 10);
    expect(standardDeviation(xs)).toBeCloseTo(2, 10);
  });

  it('sample variance divides by n − 1', () => {
    expect(variance(xs, false)).toBeCloseTo(32 / 7, 10);
    expect(standardDeviation(xs, false)).toBeCloseTo(Math.sqrt(32 / 7), 10);
    expect(() => variance([3], false)).toThrow(RangeError);
    expect(() => variance([])).toThrow(RangeError);
  });

  it('quartiles of a 9-item list are the (n + 1)q/4-th items, interpolated', () => {
    const nine = [21, 3, 14, 7, 12, 5, 18, 8, 13]; // sorted: 3 5 7 8 12 13 14 18 21
    expect(quartile(nine, 1)).toBeCloseTo(6, 10); // 2.5th item: (5 + 7) / 2
    expect(quartile(nine, 2)).toBe(12); // 5th item
    expect(quartile(nine, 3)).toBeCloseTo(16, 10); // 7.5th item: (14 + 18) / 2
    expect(nine[0]).toBe(21); // the list is not sorted in place
  });

  it('quartile positions outside the list take its first or last item', () => {
    expect(quartile([4, 10], 1)).toBe(4); // the 0.75th item
    expect(quartile([4, 10], 3)).toBe(10); // the 2.25th item
    expect(quartile([7], 3)).toBe(7);
    expect(() => quartile([], 1)).toThrow(RangeError);
  });
});
