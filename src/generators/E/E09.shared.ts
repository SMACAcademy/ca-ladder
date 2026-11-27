/**
 * Shared pieces for the E09 perfect competition templates: template metadata, conventions, names,
 * the U-shaped cost schedules every figure question is built on, and the builder for word questions.
 * A schedule is held as marginal cost per unit for each step of output, so total cost, average
 * variable cost and average total cost all follow from one list and the printed table can be
 * reworked from scratch by `verify`.
 */
import type { CommonError, Difficulty, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { formatRupees, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, count, textMcq, withRetries, type FigureFormat, type McqBody } from '../shared/objective';

export {
  answerText,
  count,
  err,
  figureMcq,
  shows,
  textMcq,
  withRetries,
  type FigureFormat,
  type McqBody,
} from '../shared/objective';

export const TOPIC = 'E09';

/** Static fields of an E09 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const PRICE_TAKER = 'The firm is a price taker in a perfectly competitive market: it can sell any quantity at the market price.';
export const MC_PER_UNIT = 'Marginal cost is per unit, over the step of output from the row above.';
export const MR_EQUALS_MC = 'Where marginal cost equals the price on a row, that row’s output is the equilibrium output, even if the row above gives the same profit.';
export const TC_COMPLETE = 'Total cost includes normal profit. Total cost at zero output is the fixed cost.';
export const LONG_RUN = 'All firms are identical and the prices of factors stay unchanged as firms enter or leave.';
export const TWO_DP = 'Amounts in the options are rounded to two decimal places.';

// ---------------------------------------------------------------- names and goods

export const FIRMS = [
  'Annapurna Agro', 'Kaveri Farms', 'Sahyadri Growers', 'Shree Ganesh Mills', 'Ganga Produce',
  'Konark Traders', 'Thar Agro', 'Deccan Growers', 'Nilgiri Farms', 'Vindhya Mills', 'Teesta Produce',
  'Godavari Agro',
] as const;

/** A homogeneous good with its selling unit. */
export interface Good {
  name: string;
  unit: string;
  units: string;
}

export const GOODS: readonly Good[] = [
  { name: 'wheat', unit: 'quintal', units: 'quintals' },
  { name: 'raw cotton', unit: 'bale', units: 'bales' },
  { name: 'maize', unit: 'quintal', units: 'quintals' },
  { name: 'bajra', unit: 'quintal', units: 'quintals' },
  { name: 'soybean', unit: 'quintal', units: 'quintals' },
  { name: 'raw jute', unit: 'bale', units: 'bales' },
  { name: 'mustard seed', unit: 'quintal', units: 'quintals' },
];

export const firm = (rng: Rng) => rng.pick(FIRMS);
export const rupees = (n: number) => formatRupees(n);
/** '₹ 8.25': two decimals, for averages. */
export const rupees2 = (n: number) => formatRupees(n, { paise: true });

export const RUPEE_FIGURE: FigureFormat = { dp: 0, text: (n) => formatRupees(n), signed: false };
export const RUPEE2_FIGURE: FigureFormat = { dp: 2, text: (n) => rupees2(n), signed: false, roundingNote: TWO_DP };
export const unitsFigure = (units: string): FigureFormat => ({ dp: 0, text: (n) => `${count(n)} ${units}`, signed: false });

// ---------------------------------------------------------------- cost schedules

/** Marginal cost per unit for seven steps of output: falling, then rising. */
const SHAPES: readonly (readonly number[])[] = [
  [12, 8, 6, 7, 10, 15, 22],
  [15, 10, 7, 8, 11, 16, 24],
  [10, 7, 5, 6, 9, 14, 20],
  [14, 9, 6, 9, 13, 18, 25],
  [9, 6, 4, 5, 8, 12, 18],
];

/**
 * Shapes in which the second step's marginal cost comes back on the rising stretch (at step 6), at a
 * price above minimum average variable cost: the marginal cost curve crosses that price twice.
 */
const TWICE_SHAPES: readonly (readonly number[])[] = [
  [18, 12, 7, 6, 8, 12, 20],
  [20, 13, 8, 6, 9, 13, 21],
  [16, 11, 6, 5, 7, 11, 19],
  [22, 15, 9, 7, 10, 15, 24],
];

export interface Schedule {
  /** Output after each step. */
  q: number[];
  /** Marginal cost per unit of each step. */
  mc: number[];
  fc: number;
  /** Total variable cost after each step. */
  tvc: number[];
  /** Total cost after each step. */
  tc: number[];
  avc: number[];
  atc: number[];
}

/** Every figure of a schedule from its marginal costs, step size and fixed cost. */
export function scheduleFrom(mc: readonly number[], step: number, fc: number): Schedule {
  const q = mc.map((_, i) => (i + 1) * step);
  const tvc: number[] = [];
  mc.reduce((sum, m, i) => {
    const next = sum + m * step;
    tvc[i] = next;
    return next;
  }, 0);
  const tc = tvc.map((v) => v + fc);
  return { q, mc: [...mc], fc, tvc, tc, avc: tvc.map((v, i) => v / (q[i] as number)), atc: tc.map((v, i) => v / (q[i] as number)) };
}

function buildSchedule(rng: Rng, shapes: readonly (readonly number[])[]): Schedule {
  const k = rng.pick([1, 2, 3, 4, 5, 10]);
  const shape = rng.pick(shapes).map((m) => m * k * 10);
  const step = rng.pick([10, 20, 25, 50]);
  const fc = rng.pick([6, 8, 10, 12, 15, 20]) * k * step * 10;
  return scheduleFrom(shape, step, fc);
}

export const schedule = (rng: Rng) => buildSchedule(rng, SHAPES);
export const twiceSchedule = (rng: Rng) => buildSchedule(rng, TWICE_SHAPES);

/** Index of the smallest value; the first when values tie. */
export const indexOfMin = (xs: readonly number[]) => xs.reduce((best, x, i) => (x < (xs[best] as number) ? i : best), 0);

/** Equilibrium output by the marginal rule: the last output at which MC is rising and no higher than the price. */
export function equilibriumIndex(s: Pick<Schedule, 'mc'>, price: number): number {
  const low = indexOfMin(s.mc);
  let at = -1;
  s.mc.forEach((m, i) => {
    if (i >= low && m <= price) at = i;
  });
  return at;
}

/** Profit at each output when the price is `price`. */
export const profits = (s: Pick<Schedule, 'q' | 'tc'>, price: number) => s.q.map((q, i) => price * q - (s.tc[i] as number));

/** Rebuilds a schedule's outputs and total costs from cost-table columns. */
export function rowsOf(q: McqQuestion, t = 0): string[][] {
  return q.prompt.tables?.[t]?.rows ?? [];
}

/** First number in a string such as '₹ 1,250', '₹ 8.25' or '30 quintals'. */
export function amount(s: string | undefined): number {
  const m = /\d[\d,]*(?:\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

/** Every rupee amount in a string, in order. */
export function amountsIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+(?:\.\d+)?)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

/** Column `c` of a table, read as numbers. */
export const columnOf = (q: McqQuestion, c: number, t = 0) => rowsOf(q, t).map((r) => amount(r[c]));

export const closeTo = (a: number, b: number) => Math.abs(a - b) < 1e-6;
export const roundedAs = (x: number, dp: number) => roundTo(roundTo(x, dp + 6), dp);

// ---------------------------------------------------------------- word questions

/** One word question: a stem, its right option and at least three wrong ones, each a named slip. */
export interface WordItem {
  stem: string;
  correct: string;
  wrong: CommonError<string>[];
  hints: string[];
  working: string;
  explanation: string;
}

/**
 * A template over a list of word questions. Each stem is printed exactly, so `verify` finds the
 * stem again and checks that the marked option is that stem's own right answer.
 */
export function wordTemplate(
  name: string,
  conceptId: string,
  difficulty: Difficulty,
  items: readonly WordItem[],
  conventions: readonly string[] = [],
  version = 1,
): Template<McqQuestion> {
  return {
    ...mcqMeta(name, conceptId, difficulty, version),
    generate: withRetries((rng): McqBody | null => {
      const item = rng.pick(items);
      return textMcq(rng, {
        prompt: rich(item.stem),
        conventions: [...conventions],
        hints: item.hints,
        working: [{ title: 'Reasoning', text: item.working }],
        explanation: item.explanation,
        correct: item.correct,
        errors: item.wrong,
      });
    }),
    verify(q) {
      const item = items.find((i) => i.stem === q.prompt.text);
      return item !== undefined && answerText(q) === item.correct && q.options.filter((o) => o.text === item.correct).length === 1;
    },
  };
}
