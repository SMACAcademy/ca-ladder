import { describe, expect, it } from 'vitest';
import { Fraction } from '@/engine/math/fraction';

describe('Fraction', () => {
  it('reduces to lowest terms', () => {
    expect(new Fraction(6, 4).toString()).toBe('3/2');
    expect(new Fraction(10, 5).toString()).toBe('2');
    expect(new Fraction(0, 7).toString()).toBe('0');
  });

  it('keeps the denominator positive', () => {
    const f = new Fraction(3, -6);
    expect(f.numerator).toBe(-1);
    expect(f.denominator).toBe(2);
    expect(f.toString()).toBe('-1/2');
    expect(new Fraction(-3, -6).toString()).toBe('1/2');
  });

  it('throws on a zero denominator or non-integer parts', () => {
    expect(() => new Fraction(1, 0)).toThrow();
    expect(() => new Fraction(1.5, 2)).toThrow();
    expect(() => new Fraction(1, 2.5)).toThrow();
  });

  it('adds, subtracts, multiplies and divides', () => {
    const a = new Fraction(1, 2);
    const b = new Fraction(1, 3);
    expect(a.add(b).toString()).toBe('5/6');
    expect(a.sub(b).toString()).toBe('1/6');
    expect(a.mul(b).toString()).toBe('1/6');
    expect(a.div(b).toString()).toBe('3/2');
    expect(a.sub(a).toString()).toBe('0');
  });

  it('throws when dividing by zero', () => {
    expect(() => new Fraction(1, 2).div(new Fraction(0, 5))).toThrow();
  });

  it('compares and converts', () => {
    expect(new Fraction(2, 4).eq(new Fraction(1, 2))).toBe(true);
    expect(new Fraction(1, 2).eq(new Fraction(1, 3))).toBe(false);
    expect(new Fraction(3, 4).toNumber()).toBe(0.75);
  });

  it('from() finds the simplest fraction by continued fractions', () => {
    expect(Fraction.from(0.75).toString()).toBe('3/4');
    expect(Fraction.from(1.5).toString()).toBe('3/2');
    expect(Fraction.from(3).toString()).toBe('3');
    expect(Fraction.from(0.1 + 0.2).toString()).toBe('3/10');
    expect(Fraction.from(-2.5).toString()).toBe('-5/2');
    expect(Fraction.from(0).toString()).toBe('0');
    expect(Fraction.from(1 / 3).toString()).toBe('1/3');
    expect(Fraction.from(Math.PI, 1000).toString()).toBe('355/113');
  });

  it('from() respects the maximum denominator', () => {
    expect(Fraction.from(Math.PI, 10).toString()).toBe('22/7');
    expect(Fraction.from(0.333333333, 10000).toString()).toBe('1/3');
    expect(() => Fraction.from(Number.NaN)).toThrow();
  });
});
