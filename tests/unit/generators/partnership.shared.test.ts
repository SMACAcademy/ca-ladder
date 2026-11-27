import { describe, expect, it } from 'vitest';
import { andList, near, readAmount, rupeesIn } from '@/generators/A/partnership.shared';

describe('andList', () => {
  it('joins names with commas and a closing "and"', () => {
    expect(andList([])).toBe('');
    expect(andList(['Asha'])).toBe('Asha');
    expect(andList(['Asha', 'Bimal'])).toBe('Asha and Bimal');
    expect(andList(['Asha', 'Bimal', 'Chitra'])).toBe('Asha, Bimal and Chitra');
    expect(andList(['Asha', 'Bimal', 'Chitra', 'Deepak'])).toBe('Asha, Bimal, Chitra and Deepak');
  });
});

describe('near', () => {
  it('treats amounts closer than a millionth as equal', () => {
    expect(near(1, 1 + 1e-9)).toBe(true);
    expect(near(1, 1.001)).toBe(false);
  });
});

describe('rupeesIn', () => {
  it('reads every rupee amount in order', () => {
    expect(rupeesIn('Paid ₹ 1,20,000 and then ₹ 4,500; no other amount, 12%.')).toEqual([120000, 4500]);
    expect(rupeesIn('Nothing here')).toEqual([]);
  });
});

describe('readAmount', () => {
  it('reads an amount back from a cell', () => {
    expect(readAmount('₹ 1,20,000')).toBe(120000);
    expect(readAmount('8%')).toBe(8);
    expect(readAmount('6 months')).toBe(6);
    expect(readAmount('₹ 1,250.50')).toBe(1250.5);
  });

  it('reads Nil and a dash as zero, and a missing cell as not a number', () => {
    expect(readAmount('Nil')).toBe(0);
    expect(readAmount(' — ')).toBe(0);
    expect(readAmount(undefined)).toBeNaN();
    expect(readAmount('no figure')).toBeNaN();
  });

  it('reads a debit, a minus sign before the rupee sign and a minus sign before the figure as negative', () => {
    expect(readAmount('(Dr) ₹ 4,000')).toBe(-4000);
    expect(readAmount('-₹ 4,000')).toBe(-4000);
    expect(readAmount('-4,000')).toBe(-4000);
  });
});
