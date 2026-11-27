import { describe, expect, it } from 'vitest';
import { parseNumber, parseRatio, ratioEquals } from '@/play/parse';

describe('parseNumber', () => {
  it.each([
    ['1,20,000', 120000],
    ['120,000', 120000],
    ['₹ 12,000', 12000],
    ['₹12,000', 12000],
    ['Rs. 1,50,000', 150000],
    ['Rs 500', 500],
    ['rs.500.50', 500.5],
    ['12.5%', 12.5],
    ['12.5 %', 12.5],
    ['(4,500)', -4500],
    ['−7', -7],
    ['-7', -7],
    ['+7', 7],
    ['-₹1,250', -1250],
    ['₹-1,250', -1250],
    ['  42  ', 42],
    ['0.5', 0.5],
    ['.5', 0.5],
    ['5,000/-', 5000],
    ['1,23,45,678', 12345678],
    ['-0', 0],
  ])('parses %j as %j', (input, expected) => {
    expect(parseNumber(input)).toBe(expected);
  });

  it.each([
    'abc',
    '',
    '   ',
    '12abc',
    'abc12',
    '1,2,3',
    '12,34',
    '1,2000',
    '--5',
    '+-5',
    '(4,500',
    '-(4,500)',
    '1e5',
    'Infinity',
    'NaN',
    '5%%',
    '12 000',
    '1.2.3',
    '$500',
  ])('rejects %j', (input) => {
    expect(parseNumber(input)).toBeNull();
  });
});

describe('parseRatio', () => {
  it('parses ratios', () => {
    expect(parseRatio('3:2')).toEqual([3, 2]);
    expect(parseRatio('3 : 2')).toEqual([3, 2]);
    expect(parseRatio('3/2')).toEqual([3, 2]);
    expect(parseRatio('6:4')).toEqual([6, 4]);
    expect(parseRatio('1,500:1,000')).toEqual([1500, 1000]);
    expect(parseRatio('1.5:1')).toEqual([1.5, 1]);
  });

  it.each(['3', '3:', ':2', '3:2:1', 'a:b', '0:5', '5:0', '-3:2', '', '3-2'])('rejects %j', (input) => {
    expect(parseRatio(input)).toBeNull();
  });
});

describe('ratioEquals', () => {
  it('ratio 6:4 equals 3:2', () => {
    expect(ratioEquals([6, 4], [3, 2])).toBe(true);
    expect(ratioEquals([3, 2], [6, 4])).toBe(true);
    expect(ratioEquals([1.5, 1], [3, 2])).toBe(true);
  });

  it('distinguishes different ratios and reversed order', () => {
    expect(ratioEquals([3, 2], [2, 3])).toBe(false);
    expect(ratioEquals([7, 5], [3, 2])).toBe(false);
  });
});
