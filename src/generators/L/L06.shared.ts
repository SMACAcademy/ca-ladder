/**
 * Shared pieces for the L06 breach and remedies templates: parties, goods, dates, fill-in statement
 * patterns (written with %A%-style slots and read back by a pattern built from the same text), and
 * the bodies of multiple-choice, true/false, numeric and long questions.
 */
import type { CommonError, Difficulty, LongQuestion, McqQuestion, NumericQuestion, QuestionKind, TfQuestion } from '@/content/types';
import { formatRupees, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { err, TF_ASK, type Body, sumOf } from './law.shared';

export const TOPIC = 'L06';

export { err, TF_ASK, type Body, sumOf };

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 2) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

export const rupees = (n: number) => formatRupees(n);
/** A whole quantity with Indian digit grouping: 6000 becomes '6,000'. */
export const qtyText = (n: number) => formatRupees(n).slice(2);
export const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/** Read a rupee amount back out of text such as '₹ 1,20,000'. */
export function readRupees(s: string | undefined): number {
  const m = /₹ ([\d,]+)/.exec(s ?? '');
  return m ? Number((m[1] ?? '').replace(/,/g, '')) : NaN;
}

/** Every rupee amount in a text, in order. */
export function rupeesIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

// ---------------------------------------------------------------- conventions

export const ICA = 'Answer under the Indian Contract Act, 1872.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const NO_ADVANCE = 'The buyer had paid nothing in advance.';

// ---------------------------------------------------------------- parties

/** Trading concerns: referred to by name only, never by a pronoun. */
export const FIRMS = [
  'Shree Ganesh Traders',
  'Mehta and Sons',
  'Lakshmi Enterprises',
  'Patel Brothers',
  'Kiran Agencies',
  'Noor Trading Company',
  'Sai Wholesale Mart',
  'Bharat Commercial Corporation',
  'Anand and Company',
  'Vardhan Traders',
  'Sagar Enterprises',
  'Om Sakthi Agencies',
] as const;

export const PEOPLE = [
  'Kavya Rao',
  'Imran Shaikh',
  'Neha Kulkarni',
  'Arvind Menon',
  'Sunita Bhatt',
  'Rohan Das',
  'Farida Begum',
  'Gurpreet Sandhu',
  'Lalitha Iyer',
  'Manoj Tiwari',
  'Ritu Saxena',
  'Joseph Mathew',
] as const;

/** `n` distinct names from a list. */
export function pickNames(rng: Rng, list: readonly string[], n: number): string[] {
  return rng.shuffle(list).slice(0, n);
}

/** Goods traded by quantity, with a believable price band per unit (multiples of `step`). */
export interface Goods {
  name: string;
  unit: string;
  units: string;
  low: number;
  high: number;
  step: number;
  qty: [number, number, number];
}

export const GOODS: readonly Goods[] = [
  { name: 'basmati rice', unit: 'quintal', units: 'quintals', low: 6000, high: 9000, step: 100, qty: [100, 600, 50] },
  { name: 'cotton yarn', unit: 'bale', units: 'bales', low: 12000, high: 18000, step: 200, qty: [40, 200, 10] },
  { name: 'steel rods', unit: 'tonne', units: 'tonnes', low: 48000, high: 62000, step: 500, qty: [20, 120, 10] },
  { name: 'sugar', unit: 'quintal', units: 'quintals', low: 3600, high: 4600, step: 50, qty: [200, 800, 50] },
  { name: 'cement', unit: 'bag', units: 'bags', low: 340, high: 460, step: 5, qty: [2000, 8000, 500] },
  { name: 'black pepper', unit: 'quintal', units: 'quintals', low: 48000, high: 66000, step: 500, qty: [10, 60, 5] },
];

// ---------------------------------------------------------------- dates

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

export interface Day {
  d: number;
  /** 0-based month. */
  m: number;
  y: number;
}

export const dayText = (x: Day) => `${x.d} ${MONTHS[x.m]} ${x.y}`;
export const dayNum = (x: Day) => x.y * 10000 + (x.m + 1) * 100 + x.d;

/** A day `months` months after `x` (day of month kept, at most 28). */
export function addMonths(x: Day, months: number): Day {
  const total = x.m + months;
  return { d: x.d, m: ((total % 12) + 12) % 12, y: x.y + Math.floor(total / 12) };
}

/** Every date written as '12 May 2026' in a text, as sortable numbers, in order. */
export function datesIn(s: string): number[] {
  const names = MONTHS.join('|');
  return [...s.matchAll(new RegExp(`(\\d{1,2}) (${names}) (\\d{4})`, 'g'))].map(
    (m) => Number(m[3]) * 10000 + (MONTHS.indexOf(m[2] as (typeof MONTHS)[number]) + 1) * 100 + Number(m[1]),
  );
}

/** Three increasing dates in 2026: the contract, an event `gap` months later and a due date after it. */
export function pickDates(rng: Rng): { made: Day; mid: Day; mid2: Day; due: Day } {
  const made: Day = { d: rng.int(2, 26), m: rng.int(0, 4), y: 2026 };
  const mid = addMonths(made, 1);
  const mid2 = addMonths(made, 2);
  const due = addMonths(made, rng.int(3, 5));
  return { made, mid: { ...mid, d: rng.int(1, 28) }, mid2: { ...mid2, d: rng.int(1, 28) }, due };
}

// ---------------------------------------------------------------- fill-in statements

/** Slots used in statement and scenario patterns. */
export type Slots = Partial<Record<'A' | 'B' | 'C' | 'G' | 'S', string>>;

/** Replace each %X% slot; slots left unfilled stay visible, so verify rejects them. */
export function fill(pattern: string, slots: Slots): string {
  return pattern.replace(/%([A-Z])%/g, (whole, k: string) => slots[k as keyof Slots] ?? whole);
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A regular expression matching any filling of `pattern` (each slot stands for a non-empty name). */
export function patternOf(pattern: string): RegExp {
  const parts = pattern.split(/%[A-Z]%/);
  return new RegExp(`^${parts.map(escape).join('(.+?)')}$`);
}

/** True when `text` is a filling of `pattern`. */
export const fills = (pattern: string, text: string) => patternOf(pattern).test(text);

// ---------------------------------------------------------------- multiple choice

export function mcqBody(
  rng: Rng,
  p: Omit<Body<McqQuestion>, 'options' | 'answer' | 'errors'> & { correct: string; errors: CommonError<string>[] },
): Body<McqQuestion> | null {
  try {
    const { options, answer, errors } = mcqFromErrors(rng, p.correct, p.errors);
    return { prompt: p.prompt, conventions: p.conventions, hints: p.hints, working: p.working, explanation: p.explanation, options, answer, errors };
  } catch {
    return null;
  }
}

export const optionText = (q: Pick<McqQuestion, 'options'>, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

/** The answer text is `expected`, the four options are distinct, a key mistake is shown and no error is the answer. */
export function mcqOk(q: McqQuestion, expected: string): boolean {
  return (
    q.options.length === 4 &&
    optionText(q, q.answer) === expected &&
    new Set(q.options.map((o) => o.text)).size === q.options.length &&
    q.errors.some((e) => e.key === true) &&
    q.errors.every((e) => e.value !== q.answer) &&
    q.errors.length === 3
  );
}

// ---------------------------------------------------------------- true/false

/** A statement of the law in a true and a false form, with the rule that decides it. */
export interface TfPair {
  truth: string;
  lie: string;
  /** One precise sentence: the model reason, right for both verdicts. */
  rule: string;
  /** The misconception that makes the false form look true. */
  slip: string;
  slipWhy: string;
}

/** Fill `pair` for one verdict; the body of a true/false question. */
export function tfBody(pair: TfPair, slots: Slots, truth: boolean, hints: string[], conventions: string[] = []): Body<TfQuestion> {
  const statement = fill(truth ? pair.truth : pair.lie, slots);
  return {
    prompt: { text: `${TF_ASK}\n\n${statement}` },
    conventions,
    hints,
    working: [{ title: 'The rule', text: pair.rule }],
    explanation: `${truth ? 'True' : 'False'}. ${pair.rule}`,
    answer: truth,
    reason: pair.rule,
    errors: [
      truth
        ? err(false, 'Rejected a correct statement of the law.', pair.rule, true)
        : err(true, pair.slip, pair.slipWhy, true),
    ],
  };
}

/** The verdict of a printed statement: true or false when it fills a form of one pair, undefined otherwise. */
export function judgeStatement(pairs: readonly TfPair[], statement: string): boolean | undefined {
  for (const p of pairs) {
    if (fills(p.truth, statement)) return true;
    if (fills(p.lie, statement)) return false;
  }
  return undefined;
}

/** A true/false template over a bank of pairs; each seed draws the verdict first so both are common. */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  pairs: readonly TfPair[];
  slots: (rng: Rng) => Slots;
  hints: string[];
  conventions?: string[];
  version?: number;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 2),
    generate(rng): Body<TfQuestion> {
      const truth = rng.bool();
      const pair = rng.pick(p.pairs);
      return tfBody(pair, p.slots(rng), truth, p.hints, p.conventions ?? [ICA]);
    },
    verify(q) {
      const statement = q.prompt.text.startsWith(`${TF_ASK}\n\n`) ? q.prompt.text.slice(TF_ASK.length + 2) : '';
      return (
        !/%[A-Z]%/.test(statement) &&
        judgeStatement(p.pairs, statement) === q.answer &&
        q.errors.length > 0 &&
        q.errors.every((e) => e.value !== q.answer)
      );
    },
  };
}

/** Two distinct trading concerns as slots A and B. */
export function firmSlots(rng: Rng): Slots {
  const [A = '', B = ''] = pickNames(rng, FIRMS, 2);
  return { A, B };
}

/** Two distinct people as slots A and B. */
export function peopleSlots(rng: Rng): Slots {
  const [A = '', B = ''] = pickNames(rng, PEOPLE, 2);
  return { A, B };
}

// ---------------------------------------------------------------- numeric

/**
 * Tidy numeric errors: drop any that equal the answer or are not positive whole rupees, keep the first
 * of equal values (a key mistake wins). Null when the key mistake is lost or fewer than `min` remain.
 */
export function tidyErrors(answer: number, errors: CommonError<number>[], min = 2): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e of errors) {
    const value = roundTo(e.value, 0);
    if (!Number.isFinite(value) || near(value, answer) || value <= 0) continue;
    const at = out.findIndex((x) => near(x.value, value));
    const tidy = { ...e, value };
    if (at === -1) out.push(tidy);
    else if (e.key === true && out[at]?.key !== true) out[at] = tidy;
  }
  if (!out.some((e) => e.key === true) || out.length < min) return null;
  return out;
}

/** A numeric body in whole rupees with zero tolerance; null when the errors cannot be tidied. */
export function numericBody(p: Omit<Body<NumericQuestion>, 'unit' | 'tolerance' | 'display' | 'errors'> & { errors: CommonError<number>[] }): Body<NumericQuestion> | null {
  const errors = tidyErrors(p.answer, p.errors);
  if (errors === null || p.answer <= 0) return null;
  return {
    prompt: p.prompt,
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    unit: 'rupees',
    answer: p.answer,
    tolerance: 0,
    display: rupees(p.answer),
    errors,
  };
}

// ---------------------------------------------------------------- long answers

export const stepMarks = (q: LongQuestion) => sumOf(q.steps.map((s) => s.marks));
