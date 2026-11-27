/**
 * Shared pieces for the E14 Keynesian income-determination templates: template metadata, the
 * convention sentences every question states, option formats (₹ crore, two-decimal ratios),
 * model-economy names, printing and reading of linear functions, and readers for `verify`.
 * The option builders (`numericMcq`, `textMcq`) come from the shared MCQ file, so this topic shows
 * its options the same way as the Paper 3 numeric topics.
 */
import type { Difficulty } from '@/content/types';
import { roundTo } from '@/engine/math/money';
import { count, type OptionFormat } from '../shared/objective';
import type { Rng } from '../rng';

export {
  answerText,
  cellsOf,
  count,
  err,
  near,
  numericMcq,
  readNumber,
  roundSafe,
  rowNumbers,
  shows,
  textMcq,
  withRetries,
  type McqBody,
  type OptionFormat,
} from '../shared/objective';

export const TOPIC = 'E14';

/** Static fields of an E14 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const CRORE_UNITS = 'All amounts are in ₹ crore, and Y stands for national income.';
export const FIXED_PRICES = 'Prices are constant and the economy has unused capacity, so a change in spending changes output.';
export const AUTONOMOUS_I = 'Investment is autonomous: it does not change with income.';
export const AUTONOMOUS_IG = 'Investment and government purchases are autonomous: they do not change with income.';
export const AUTONOMOUS_IGX = 'Investment, government purchases and exports are autonomous: they do not change with income.';
export const LUMP_SUM_TAX = 'Taxes are a lump sum that does not change with income, and C depends on disposable income Yd = Y − T.';
export const PROPORTIONAL_TAX = 'Taxes are a fixed share t of income (T = tY), and C depends on disposable income Yd = Y − T.';
export const NO_TAX = 'There are no taxes, so C depends on national income Y.';
export const TWO_SECTOR = 'The economy has two sectors only: households and firms, with no government and no foreign trade.';
export const THREE_SECTOR = 'The economy is closed: there is no foreign trade.';
export const TWO_DP = 'Figures in the options are rounded to two decimal places.';

// ---------------------------------------------------------------- names

export const ANALYSTS = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
] as const;

/** Imaginary economies, so no figure is mistaken for a real statistic. */
export const ECONOMIES = [
  'Ratnadesh', 'Sonapur', 'Neelgiri', 'Chandranagar', 'Suryavati', 'Kesarbagh', 'Tamrapur', 'Hiranya Island',
  'Vasantpur', 'Meghvan', 'Indrapuri', 'Kanakpur',
] as const;

/** 'Kavya models the economy of Sonapur' and the like, for variety across seeds. */
export function opener(rng: Rng): string {
  const who = rng.pick(ANALYSTS);
  const land = rng.pick(ECONOMIES);
  return rng.pick([
    `${who} is studying the imaginary economy of ${land}.`,
    `${who} uses the model economy of ${land} for revision.`,
    `${who} builds a simple model of the economy of ${land}.`,
    `An economics class led by ${who} uses the imaginary economy of ${land}.`,
  ]);
}

// ---------------------------------------------------------------- formats

/** '₹ 1,200 crore'. */
export const crore = (n: number) => `₹ ${count(n)} crore`;

/** Amounts in ₹ crore, whole crores. */
export const CRORE: OptionFormat = {
  dp: 0,
  text: (n) => crore(n),
  roundingNote: 'Amounts in the options are rounded to the nearest crore, which is a whole number.',
};

/** Ratios and multipliers to two decimals: '0.75', '2.50'. */
export const DEC: OptionFormat = {
  dp: 2,
  text: (n) => roundTo(n, 2).toFixed(2),
  roundingNote: TWO_DP,
};

/** A decimal as printed in a function or table: 0.8, 0.75, 0.05 (no trailing zeros). */
export const dec = (x: number) => String(roundTo(x, 6));

/** 'C = 100 + 0.8Y' (or with Yd). */
export const consumptionFn = (a: number, b: number, income = 'Y') => `C = ${count(a)} + ${dec(b)}${income}`;
/** 'S = −100 + 0.2Y'. */
export const savingFn = (a: number, s: number, income = 'Y') => `S = −${count(a)} + ${dec(s)}${income}`;
/** 'M = 40 + 0.1Y'. */
export const importFn = (m0: number, m: number) => `M = ${count(m0)} + ${dec(m)}Y`;

/**
 * Read a linear function written as 'C = 100 + 0.8Y', 'S = −100 + 0.2Y', 'S = 100 + 0.2Y' or
 * 'S = −100 + 0.2Yd': returns the intercept (signed) and the slope, or null.
 */
export function readLinear(s: string): { a: number; b: number } | null {
  const m = /^[A-Z] = (−?)([\d,]+(?:\.\d+)?) ([+−]) ([\d.]+)Y(?:d)?$/.exec(s.trim());
  if (!m) return null;
  const a = Number((m[2] ?? '').replace(/,/g, '')) * (m[1] === '−' ? -1 : 1);
  const b = Number(m[4]) * (m[3] === '−' ? -1 : 1);
  return Number.isFinite(a) && Number.isFinite(b) ? { a, b } : null;
}

/** Figures of a 'label | value' table, by label (first number in each value cell; '−' read as minus). */
export function tableValues(rows: string[][]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [label, value] of rows) {
    if (label === undefined || value === undefined) continue;
    const m = /(−?)(\d[\d,]*(?:\.\d+)?)/.exec(value);
    if (m) out[label] = Number((m[2] ?? '').replace(/,/g, '')) * (m[1] === '−' ? -1 : 1);
  }
  return out;
}

/** True when x is a whole number (to floating error). */
export const whole = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
