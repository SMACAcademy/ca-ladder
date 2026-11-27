/**
 * Shared pieces for the E03 demand and elasticity templates: template metadata, the convention
 * sentences, names and goods, option formats and readers for `verify`. The figure builder that allows
 * signed values (income and cross elasticities can be negative), the text builder and the retry
 * wrapper come from the shared objective-paper module, so every objective paper builds its options
 * the same way.
 */
import type { Difficulty, McqQuestion } from '@/content/types';
import { formatRupees, roundTo } from '@/engine/math/money';
import type { Rng } from '../rng';
import { count, type FigureFormat } from '../shared/objective';

export {
  answerText,
  count,
  err,
  figureMcq,
  near,
  roundSafe,
  textMcq,
  withRetries,
  type FigureFormat,
  type McqBody,
} from '../shared/objective';

export const TOPIC = 'E03';

/** Static fields of an E03 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const ABSOLUTE = 'Price elasticity is reported as a positive number: ignore the minus sign.';
export const PERCENT_METHOD =
  'Use the percentage method: the change in quantity as a share of the original quantity, divided by the change in price as a share of the original price.';
export const ARC_METHOD =
  'Use the arc (mid-point) method: each change is divided by the sum (or average) of the old and new values.';
export const TWO_DP = 'Give the elasticity correct to two decimal places.';
export const SIGN_KEPT = 'The sign is kept: a negative elasticity is shown with a minus sign.';
export const OTHERS_FIXED = 'All other determinants of demand stay unchanged.';
export const ORIGINAL_BASE = 'Percentage changes are measured from the original values.';
export const NEAREST_UNIT = 'Quantities in the options are rounded to the nearest whole unit.';
export const NEAREST_RUPEE = 'Amounts in the options are rounded to the nearest rupee.';

// ---------------------------------------------------------------- names and goods

export const PEOPLE = [
  'Meera', 'Arjun', 'Farah', 'Rohan', 'Kavya', 'Imran', 'Lakshmi', 'Siddharth', 'Neha', 'Gurpreet',
  'Anil', 'Divya', 'Joseph', 'Pooja', 'Tenzin', 'Asha',
] as const;

export const SELLERS = [
  'Annapurna Stores', 'Kaveri Retail', 'Sahyadri Mart', 'Shree Ganesh Traders', 'Ganga Bazaar',
  'Konark Supermarket', 'Thar General Stores', 'Deccan Traders', 'Nilgiri Mart', 'Vindhya Stores',
  'Teesta Retail', 'Godavari Traders',
] as const;

/** A good with its selling unit and a believable price range in rupees. */
export interface Good {
  name: string;
  unit: string;
  units: string;
  /** Counted in its own name ('notebooks'), so an amount reads '200 notebooks', not '200 notebooks of notebooks'. */
  countable?: true;
  prices: readonly number[];
}

export const GOODS: readonly Good[] = [
  { name: 'biscuits', unit: 'packet', units: 'packets', prices: [20, 25, 30, 40, 50] },
  { name: 'milk', unit: 'litre', units: 'litres', prices: [40, 50, 60, 64, 80] },
  { name: 'rice', unit: 'kg', units: 'kg', prices: [40, 50, 60, 80, 100] },
  { name: 'sandals', unit: 'pair', units: 'pairs', prices: [200, 250, 400, 500, 800] },
  { name: 'notebooks', unit: 'notebook', units: 'notebooks', countable: true, prices: [20, 25, 40, 50, 60] },
  { name: 'tea', unit: 'cup', units: 'cups', prices: [10, 12, 15, 20, 25] },
  { name: 'fruit juice', unit: 'bottle', units: 'bottles', prices: [20, 25, 30, 40, 50] },
  { name: 'apples', unit: 'kg', units: 'kg', prices: [100, 120, 150, 160, 200] },
  { name: 'cinema tickets', unit: 'ticket', units: 'tickets', countable: true, prices: [100, 120, 150, 200, 250] },
  { name: 'phone covers', unit: 'cover', units: 'covers', countable: true, prices: [100, 150, 200, 250, 400] },
];

/** '1,250 litres of milk', or '1,250 notebooks' for a good counted in its own name. */
export const amountOf = (good: Good, n: number) => (good.countable ? `${count(n)} ${good.name}` : `${count(n)} ${good.units} of ${good.name}`);

export const person = (rng: Rng) => rng.pick(PEOPLE);
export const seller = (rng: Rng) => rng.pick(SELLERS);
export const rupees = (n: number) => formatRupees(n);

// ---------------------------------------------------------------- figures and formats

/** '1.25', '−0.80': two decimals with a true minus sign. */
export function signed(n: number, dp = 2): string {
  const v = roundTo(n, dp);
  const body = Math.abs(v).toFixed(dp);
  return v < 0 && Number(body) !== 0 ? `−${body}` : body;
}

export const ELASTICITY: FigureFormat = { dp: 2, text: (n) => signed(n), signed: false };
export const SIGNED_ELASTICITY: FigureFormat = { dp: 2, text: (n) => signed(n), signed: true };
export const PCT: FigureFormat = { dp: 2, text: (n) => `${signed(n)}%`, signed: false };
export const SIGNED_PCT: FigureFormat = { dp: 2, text: (n) => `${signed(n)}%`, signed: true };
export const RUPEES: FigureFormat = { dp: 0, text: (n) => formatRupees(n), signed: false, roundingNote: NEAREST_RUPEE };
export const unitsFormat = (units: string): FigureFormat => ({
  dp: 0,
  text: (n) => `${count(n)} ${units}`,
  signed: false,
  roundingNote: NEAREST_UNIT,
});

// ---------------------------------------------------------------- readers for verify

/** First signed number in a string: '−0.80', '1,250 units', '₹ 2,400', '12.50%'. */
export function readSigned(s: string | undefined): number {
  const m = /([−-])?(\d[\d,]*(?:\.\d+)?)/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number((m[2] ?? '').replace(/,/g, ''));
  return m[1] ? -v : v;
}

/** Every number in a string, unsigned, in order. */
export function numbersIn(s: string): number[] {
  return [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, '')));
}

/** Cells of row `r` of the first table, read as numbers. */
export function rowOf(q: McqQuestion, r = 0, t = 0): number[] {
  return (q.prompt.tables?.[t]?.rows[r] ?? []).map(readSigned);
}

/** Column `c` of every row of the first table, read as numbers. */
export function columnOf(q: McqQuestion, c: number, t = 0): number[] {
  return (q.prompt.tables?.[t]?.rows ?? []).map((row) => readSigned(row[c]));
}

/** True when the answer option shows `value` at the decimals it is printed with. */
export function showsSigned(q: McqQuestion, value: number): boolean {
  const text = q.options.find((o) => o.id === q.answer)?.text ?? '';
  const m = /\d[\d,]*(?:\.(\d+))?/.exec(text);
  if (!m || !Number.isFinite(value)) return false;
  const dp = (m[1] ?? '').length;
  return Math.abs(readSigned(text) - roundTo(value, dp)) < 1e-9;
}

/** Percentage change from `from` to `to`, as a percentage. */
export const pctChange = (from: number, to: number) => ((to - from) / from) * 100;

/** '20%' or '12.5%': a percentage printed with no trailing zeros. */
export const pctText = (x: number) => `${String(roundTo(x, 4))}%`;
