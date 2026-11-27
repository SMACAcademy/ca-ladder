/**
 * Shared pieces for the Q06 time-value templates: template metadata, the convention sentences every
 * question states, people and purposes, a four-decimal factor format, and readers for `verify`.
 * The option builders (`numericMcq`, `textMcq`) and the plain number formats come from Q05's shared
 * file, so both finance topics show their options the same way.
 */
import type { Difficulty } from '@/content/types';
import { roundTo } from '@/engine/math/money';
import type { OptionFormat } from '../shared/objective';
import type { Rng } from '../rng';

export {
  LENDERS,
  NEAREST_RUPEE,
  TRADERS,
  capital,
  pct,
  person,
  rupees,
  twoPeople,
  yearRate,
  years,
} from './Q05.shared';
export {
  PERCENT,
  RUPEES,
  YEARS,
  answerText,
  cellsOf,
  count,
  err,
  near,
  numericMcq,
  readNumber,
  roundSafe,
  rowNumbers,
  rupeesIn,
  shows,
  textMcq,
  withRetries,
  type McqBody,
  type OptionFormat,
} from '../shared/objective';

export const TOPIC = 'Q06';

/** Static fields of a Q06 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const ORDINARY = 'Each payment is made at the end of its period (an ordinary annuity).';
export const DUE = 'Each payment is made at the beginning of its period (an annuity due).';
export const YEARLY = 'Interest is compounded annually.';
export const FACTOR_GIVEN = 'Use the value given in the question, which is rounded to four decimal places.';
export const FACTORS_GIVEN = 'Use the factors given in the question, which are rounded to four decimal places.';
export const FLOWS_AT_YEAR_END = 'The outlay is paid now; every other cash flow arises at the end of its year.';
export const ACCEPT_RULE = 'A project is accepted when its net present value is positive and rejected when it is negative.';
export const ROUND_STEPS = 'Round each step of the working to the nearest rupee.';
export const PERPETUITY_END = 'The first payment is made one year from now, and the payments go on for ever.';
export const PERPETUITY_TODAY = 'The first payment is made today, and the payments go on for ever.';

/** Words for the payment interval. */
export type Freq = 1 | 2 | 4 | 12;
export const EVERY: Record<Freq, string> = { 1: 'year', 2: 'half-year', 4: 'quarter', 12: 'month' };
export const ADVERB: Record<Freq, string> = { 1: 'annually', 2: 'half-yearly', 4: 'quarterly', 12: 'monthly' };
export const PLURAL: Record<Freq, string> = { 1: 'years', 2: 'half-years', 4: 'quarters', 12: 'months' };
export const periods = (n: number, m: Freq) => `${n} ${n === 1 ? EVERY[m] : PLURAL[m]}`;
/** 'Interest is compounded half-yearly, at the same times as the payments.' */
export const compoundedWithPayments = (m: Freq) =>
  m === 1 ? 'Interest is compounded annually, at the same times as the payments.' : `Interest is compounded ${ADVERB[m]}, at the same times as the payments.`;

// ---------------------------------------------------------------- names and purposes

export const FIRMS = [
  'Narmada Polymers Ltd.', 'Sahyadri Foods Ltd.', 'Kaveri Traders', 'Malabar Spices Ltd.', 'Deccan Castings Ltd.',
  'Ganga Fabrics', 'Shree Ram Agencies', 'Teesta Tea Company', 'Vindhya Cement Works', 'Konark Packaging Ltd.',
  'Godavari Agro Mills', 'Thar Solar Ltd.',
] as const;

export const ASSETS = [
  'a delivery van', 'a packing machine', 'a printing press', 'a cold-storage unit', 'a tractor',
  'a lathe', 'a diesel generator', 'a dyeing machine',
] as const;

export const firm = (rng: Rng) => rng.pick(FIRMS);

// ---------------------------------------------------------------- option formats

/** Four-decimal factors, as in a table of present or future value factors. */
export const FACTOR: OptionFormat = {
  dp: 4,
  text: (n) => roundTo(n, 4).toFixed(4),
  roundingNote: 'Factors in the options are rounded to four decimal places.',
};

/** A factor as printed in a prompt or working line: four decimals. */
export const f4 = (x: number) => roundTo(x, 4).toFixed(4);
/** A factor as a number, rounded as printed. */
export const r4 = (x: number) => roundTo(x, 4);

/** '(1.08)^5' for a rate of 8% and 5 periods; the rate shown with up to two decimals. */
export function power(ratePct: number, n: number): string {
  const base = roundTo(1 + ratePct / 100, 6);
  return `(${String(base)})^${n}`;
}

/** Every '(1.08)^5 = 1.4693' in a text, as {base, n, value}. */
export function powersIn(text: string): { base: number; n: number; value: number }[] {
  return [...text.matchAll(/\((\d+\.\d+)\)\^(-?\d+) = (\d+\.\d+)/g)].map((m) => ({
    base: Number(m[1]),
    n: Number(m[2]),
    value: Number(m[3]),
  }));
}

/** The printed value of (base)^n in a text, or NaN. */
export function powerValue(text: string, ratePct: number, n: number): number {
  const base = roundTo(1 + ratePct / 100, 6);
  const hit = powersIn(text).find((x) => Math.abs(x.base - base) < 1e-9 && x.n === n);
  return hit ? hit.value : NaN;
}
