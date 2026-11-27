import { describe, expect, it } from 'vitest';
import { formatPercent, formatRupees, isWhole, roundTo } from '@/engine/math/money';

describe('formatRupees', () => {
  it('uses Indian grouping', () => {
    expect(formatRupees(0)).toBe('₹ 0');
    expect(formatRupees(999)).toBe('₹ 999');
    expect(formatRupees(1000)).toBe('₹ 1,000');
    expect(formatRupees(120000)).toBe('₹ 1,20,000');
    expect(formatRupees(2854000)).toBe('₹ 28,54,000');
    expect(formatRupees(123456789)).toBe('₹ 12,34,56,789');
  });

  it('prefixes negatives with a minus by default', () => {
    expect(formatRupees(-4500)).toBe('-₹ 4,500');
    expect(formatRupees(-123456)).toBe('-₹ 1,23,456');
  });

  it('uses brackets for negatives when asked', () => {
    expect(formatRupees(-4500, { brackets: true })).toBe('(₹ 4,500)');
    expect(formatRupees(4500, { brackets: true })).toBe('₹ 4,500');
  });

  it('rounds half away from zero to the rupee without paise', () => {
    expect(formatRupees(1234.5)).toBe('₹ 1,235');
    expect(formatRupees(1234.4)).toBe('₹ 1,234');
    expect(formatRupees(-1234.5)).toBe('-₹ 1,235');
    expect(formatRupees(-0.4)).toBe('₹ 0');
  });

  it('shows exactly two decimals with paise', () => {
    expect(formatRupees(120000, { paise: true })).toBe('₹ 1,20,000.00');
    expect(formatRupees(1234.5, { paise: true })).toBe('₹ 1,234.50');
    expect(formatRupees(0.07, { paise: true })).toBe('₹ 0.07');
    expect(formatRupees(-4500.25, { paise: true, brackets: true })).toBe('(₹ 4,500.25)');
    expect(formatRupees(-0.001, { paise: true })).toBe('₹ 0.00');
  });

  it('rejects non-finite input', () => {
    expect(() => formatRupees(Number.NaN)).toThrow();
    expect(() => formatRupees(Number.POSITIVE_INFINITY)).toThrow();
  });
});

describe('formatPercent', () => {
  it('trims trailing zeros', () => {
    expect(formatPercent(12.5)).toBe('12.5%');
    expect(formatPercent(12)).toBe('12%');
    expect(formatPercent(100)).toBe('100%');
    expect(formatPercent(6.0900000001)).toBe('6.09%');
    expect(formatPercent(0)).toBe('0%');
  });

  it('honours the decimal places argument', () => {
    expect(formatPercent(6.0937, 3)).toBe('6.094%');
    expect(formatPercent(12.5, 0)).toBe('13%');
    expect(formatPercent(10, 0)).toBe('10%');
    expect(formatPercent(-3.456)).toBe('-3.46%');
  });
});

describe('isWhole and roundTo', () => {
  it('isWhole tolerates float noise', () => {
    expect(isWhole(5)).toBe(true);
    expect(isWhole(5.5)).toBe(false);
    expect(isWhole(0.1 * 3 * 10)).toBe(true);
    expect(isWhole(Number.NaN)).toBe(false);
  });

  it('roundTo rounds half away from zero', () => {
    expect(roundTo(1.005, 2)).toBe(1.01);
    expect(roundTo(2.675, 2)).toBe(2.68);
    expect(roundTo(-2.5, 0)).toBe(-3);
    expect(roundTo(1234.5678, 2)).toBe(1234.57);
    expect(roundTo(7, 2)).toBe(7);
  });
});
