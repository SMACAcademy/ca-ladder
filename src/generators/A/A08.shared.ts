/**
 * Shared pieces for the A08 inventories templates: traders and their goods, dates, conventions,
 * rupee and rate formatting, error tidying and the bodies of numeric and true/false questions.
 * Multiple-choice option builders come from the shared MCQ module.
 */
import type { CommonError, Difficulty, NumericQuestion, NumericUnit, QuestionKind, TfQuestion } from '@/content/types';
import { formatRupees, isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err } from '../shared/objective';

export { answerText, err, near, numericMcq, readNumber, RUPEES, rupeesIn, shows, textMcq, withRetries } from '../shared/objective';
export type { McqBody } from '../shared/objective';

export const TOPIC = 'A08';

type StaticKeys = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
export type Body<Q> = Omit<Q, StaticKeys>;

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const FY_END = 'The financial year ends on 31 March.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const WHOLE = 'Amounts are in whole rupees.';
export const AS2 = 'Inventories are valued as per AS 2: at the lower of cost and net realisable value.';
export const ITEM_BY_ITEM = 'Cost and net realisable value are compared item by item.';
export const FIFO = 'Cost is worked out on the first-in, first-out (FIFO) method.';
export const WAM_PERIODIC = 'Cost is worked out on the weighted average method, with one average for the whole period (periodic).';
export const WAM_PERPETUAL = 'Cost is worked out on the weighted average method, with a new average after each receipt (perpetual).';
export const RATE_2DP = 'Work each weighted average rate to 2 decimal places, and round each value to the nearest rupee.';
export const RATE_ANSWER = 'Give the rate in rupees per unit to 2 decimal places.';

// ---------------------------------------------------------------- traders and goods

export interface Goods {
  firm: string;
  /** Plural noun: 'ceiling fans'. */
  item: string;
  /** Unit of count: 'units', 'kg', 'metres', 'cartons'. */
  unit: string;
  /** Singular of the unit for 'per ...': 'unit', 'kg', 'metre', 'carton'. */
  per: string;
  /** Purchase price range per unit in whole rupees. */
  lo: number;
  hi: number;
}

const GOODS: Goods[] = [
  { firm: 'Kaveri Traders', item: 'ceiling fans', unit: 'units', per: 'unit', lo: 1400, hi: 2600 },
  { firm: 'Sahyadri Steel Stores', item: 'TMT steel bars', unit: 'kg', per: 'kg', lo: 52, hi: 78 },
  { firm: 'Meera & Co.', item: 'cotton bedsheets', unit: 'units', per: 'unit', lo: 320, hi: 640 },
  { firm: 'Arjun Paints', item: 'emulsion paint', unit: 'drums', per: 'drum', lo: 1800, hi: 3200 },
  { firm: 'Nilgiri Tea Agency', item: 'packed tea', unit: 'kg', per: 'kg', lo: 180, hi: 340 },
  { firm: 'Lotus Garments', item: 'denim fabric', unit: 'metres', per: 'metre', lo: 140, hi: 260 },
  { firm: 'Narmada Agro Mart', item: 'urea fertiliser', unit: 'bags', per: 'bag', lo: 240, hi: 420 },
  { firm: 'Deccan Tiles Depot', item: 'vitrified tiles', unit: 'boxes', per: 'box', lo: 620, hi: 980 },
  { firm: 'Ganga Electricals', item: 'copper wire', unit: 'coils', per: 'coil', lo: 1500, hi: 2700 },
  { firm: 'Patil Stationers', item: 'A4 paper', unit: 'reams', per: 'ream', lo: 210, hi: 330 },
  { firm: 'Malabar Spice House', item: 'black pepper', unit: 'kg', per: 'kg', lo: 480, hi: 720 },
  { firm: 'Fatima Footwear', item: 'school shoes', unit: 'pairs', per: 'pair', lo: 380, hi: 690 },
  { firm: 'Imran Crockery House', item: 'dinner sets', unit: 'units', per: 'unit', lo: 900, hi: 1600 },
  { firm: 'Gurpreet Auto Spares', item: 'brake pads', unit: 'sets', per: 'set', lo: 450, hi: 820 },
];

export const pickGoods = (rng: Rng): Goods => rng.pick(GOODS);
export const GOODS_COUNT = GOODS.length;

/** A financial year starting 1 April, 2022 to 2025. */
export const pickYear = (rng: Rng) => rng.int(2022, 2025);
export const yearEnd = (y: number) => `31 March ${y + 1}`;
export const yearStart = (y: number) => `1 April ${y}`;

const MONTHS = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'] as const;
/** 'd Month yyyy' for month index i (0 = April) of the financial year starting y. */
export const dayIn = (y: number, i: number, d: number) => `${d} ${MONTHS[i]} ${i < 9 ? y : y + 1}`;

// ---------------------------------------------------------------- numbers

export const rupees = (n: number) => formatRupees(n);
/** '₹ 52.37' or '₹ 52' : a per-unit rate shown to 2 decimals unless it is whole. */
export const rate = (n: number) => (isWhole(n) ? formatRupees(n) : formatRupees(n, { paise: true }));
/** '₹ 52.40' always with 2 decimals, for weighted average rates. */
export const rate2 = (n: number) => formatRupees(n, { paise: true });
export const qty = (n: number, unit: string) => `${formatRupees(n).replace(/^₹ /, '')} ${unit}`;
export const sumOf = (xs: Iterable<number>) => [...xs].reduce((a, b) => a + b, 0);
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** First number in a cell: '₹ 1,20,000', '450 kg', '₹ 52.37', 'Nil' (0). */
export function amountOf(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  if (cell.trim() === 'Nil') return 0;
  const m = /\d[\d,]*(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

/** Pick uniformly among the items that satisfy `ok`, or null when none do. */
export function pickWhere<T>(rng: Rng, xs: readonly T[], ok: (x: T) => boolean): T | null {
  const fit = xs.filter(ok);
  return fit.length === 0 ? null : rng.pick(fit);
}

/** Whole numbers from `from` to `to` in steps of `step`. */
export function range(from: number, to: number, step = 1): number[] {
  const out: number[] = [];
  for (let x = from; x <= to + 1e-9; x += step) out.push(x);
  return out;
}

/**
 * Wrap a generator so one attempt draws fresh numbers up to `tries` times and keeps the first
 * workable set, like picking from a list of workable numbers. The context is passed through.
 */
export function retrying<C, T>(build: (rng: Rng, ctx: C) => T | null, tries = 16): (rng: Rng, ctx: C) => T | null {
  return (rng, ctx) => {
    for (let i = 0; i < tries; i++) {
      const out = build(rng, ctx);
      if (out !== null) return out;
    }
    return null;
  };
}

// ---------------------------------------------------------------- numeric bodies

/**
 * Tidy numeric errors: round each value as it would be typed (whole rupees, or 2 decimals for a
 * rate), drop any that equal the answer or are not positive, keep the first of equal values (a key
 * mistake wins). Null when the key mistake is lost or fewer than three remain.
 */
export function tidyErrors(answer: number, errors: CommonError<number>[], dp = 0): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e of errors) {
    const value = roundTo(e.value, dp);
    if (!Number.isFinite(value) || Math.abs(value - answer) < 1e-9 || value <= 0) continue;
    const at = out.findIndex((x) => Math.abs(x.value - value) < 1e-9);
    const tidy = { ...e, value };
    if (at === -1) out.push(tidy);
    else if (e.key === true && out[at]?.key !== true) out[at] = tidy;
  }
  if (!out.some((e) => e.key === true) || out.length < 3) return null;
  return out;
}

type NumericBody = Body<NumericQuestion>;

/** Assemble a numeric body with zero tolerance; null when the answer is not clean or the errors cannot be tidied. */
export function numericBody(p: {
  prompt: NumericBody['prompt'];
  conventions: string[];
  hints: string[];
  working: NumericBody['working'];
  explanation: string;
  answer: number;
  errors: CommonError<number>[];
  unit?: NumericUnit;
  display?: string;
}): NumericBody | null {
  const unit = p.unit ?? 'rupees';
  const dp = unit === 'plain' ? 2 : 0;
  if (dp === 0 && !isWhole(p.answer)) return null;
  const answer = roundTo(p.answer, dp);
  if (!(answer > 0)) return null;
  const errors = tidyErrors(answer, p.errors, dp);
  if (errors === null) return null;
  return {
    prompt: p.prompt,
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    unit,
    answer,
    tolerance: 0,
    display: p.display ?? (unit === 'plain' ? rate2(answer) : rupees(answer)),
    errors,
  };
}

// ---------------------------------------------------------------- true/false templates

/** One true/false statement with its verdict, model reason and the misconception behind the wrong verdict. */
export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  mistake: string;
  why: string;
  working: string;
}

/**
 * A true/false template drawing one statement per seed from a fixed bank. `judge` is an independent
 * rule list that decides the verdict from the prompt text alone; verify fails when it disagrees.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  items: ((g: Goods, rng: Rng) => TfItem)[];
  hints: string[];
  judge: (prompt: string) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng) {
      const item = rng.pick(p.items)(pickGoods(rng), rng);
      return {
        prompt: { text: `State whether the statement is true or false, and give a reason.\n\n${item.statement}` },
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.working }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [err(!item.answer, item.mistake, item.why, true)],
      };
    },
    verify(q) {
      const verdict = p.judge(q.prompt.text);
      return verdict === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}
