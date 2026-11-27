/**
 * Shared pieces for the E06 theory of production templates: template metadata, the convention
 * sentences, the firms of the scenarios, the product schedule every table question is built from,
 * option formats and readers for `verify`. The theory banks use the recognition builders of E01
 * (term matcher, scene classifier, two-sided picker, statement bank, hand-made items) through `own`,
 * which gives a built template its E06 id; the option builders come from the shared objective-paper
 * module.
 */
import type { Difficulty, McqQuestion } from '@/content/types';
import { table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { count, type OptionFormat } from '../shared/objective';

export {
  answerText,
  count,
  err,
  numericMcq,
  readNumber,
  roundSafe,
  rupeesIn,
  shows,
  textMcq,
  withRetries,
  type McqBody,
} from '../shared/objective';

export const TOPIC = 'E06';

/** Static fields of an E06 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

/** A template made by a recognition builder of E01, under its E06 id. */
export function own(t: Template<McqQuestion>): Template<McqQuestion> {
  return { ...t, id: t.id.replace(/^E01\./, `${TOPIC}.`), topicId: TOPIC };
}

// ---------------------------------------------------------------- conventions

export const SHORT_RUN = 'The firm’s machines and building stay fixed, technology does not change and every worker is equally skilled.';
export const MP_MEANS = 'Marginal product of a worker = total product with that worker − total product without that worker.';
export const AP_MEANS = 'Average product = total product ÷ number of workers.';
export const AP_TWO_DP = 'Give average product correct to two decimal places.';
export const STAGE_LINES =
  'Stage 1 ends at the employment, beyond the first worker, where marginal product equals average product. Stage 2 ends at the employment where marginal product is zero. Stage 3 is where marginal product is negative.';
export const ALL_INPUTS = 'Technology does not change, and all inputs are varied in the same proportion.';
export const MRTS_MEANS = 'MRTS is the units of factor Y given up per extra unit of factor X, output staying the same. It is reported as a positive number.';
export const TWO_DP = 'Give the answer correct to two decimal places.';
export const SAME_OUTPUT = 'Every combination in the table gives the same output.';
export const WHOLE_OUTLAY = 'The firm spends the whole outlay and buys only these two factors.';

// ---------------------------------------------------------------- firms

export interface Workshop {
  firm: string;
  /** What is held fixed, as a phrase after 'has'. */
  fixed: string;
  /** The product, plural. */
  output: string;
}

export const WORKSHOPS: readonly Workshop[] = [
  { firm: 'Kaveri Garments', fixed: 'a fixed number of sewing machines', output: 'shirts' },
  { firm: 'Annapurna Bakers', fixed: 'one oven and a small kitchen', output: 'loaves' },
  { firm: 'Sahyadri Furniture', fixed: 'a rented workshop and its saws', output: 'chairs' },
  { firm: 'Teesta Tea Packers', fixed: 'two packing machines', output: 'cartons' },
  { firm: 'Godavari Rice Mill', fixed: 'one milling line', output: 'sacks' },
  { firm: 'Konark Print House', fixed: 'one printing press', output: 'booklets' },
  { firm: 'Nilgiri Soaps', fixed: 'one mixing vat and a cutting table', output: 'soap cartons' },
  { firm: 'Vindhya Bricks', fixed: 'one kiln', output: 'pallets of bricks' },
];

export const FACTORIES = ['Ganga Tiles', 'Deccan Pumps', 'Thar Textiles', 'Malabar Foods', 'Aravalli Cement', 'Narmada Plastics', 'Satpura Tools', 'Chilika Exports'] as const;

/** Paired factor names for isoquant questions; X and Y are kept in the wording for the formulas. */
export const FACTOR_PAIRS: readonly [string, string][] = [
  ['labour hours', 'machine hours'],
  ['skilled workers', 'unskilled workers'],
  ['workers', 'machines'],
  ['fertiliser bags', 'farm workers'],
];

// ---------------------------------------------------------------- the product schedule

/**
 * A short-run schedule that shows every stage. Arrays are indexed by workers − 1. `k` is where
 * marginal product meets average product (average product is highest there and at k − 1, as often
 * in a table), `peak` is where marginal product is highest, `z` is where marginal product is zero
 * (total product is highest there and at z − 1) and rows after `z` have negative marginal product.
 */
export interface Schedule {
  n: number;
  tp: number[];
  mp: number[];
  ap: number[];
  k: number;
  peak: number;
  z: number;
}

/** Marginal products of the workers before `k`, as offsets from the average product at `k`. */
const RISING: readonly (readonly number[])[] = [
  [-30, 10, 20],
  [-20, 5, 15],
  [-40, 10, 30],
  [-30, 25, 5],
  [-50, 40, 10],
  [-40, -10, 20, 30],
  [-30, -10, 10, 30],
  [-60, 10, 40, 10],
  [-50, -10, 45, 15],
];

export function makeSchedule(rng: Rng): Schedule | null {
  const offsets = rng.pick(RISING);
  const k = offsets.length + 1;
  const scale = rng.pick([1, 2]);
  const a = rng.step(80, 240, 10);
  const parts = rng.pick([3, 4, 5]);
  const cuts = new Set<number>();
  while (cuts.size < parts - 1) cuts.add(rng.step(10, a - 10, 10));
  const edges = [0, ...[...cuts].sort((x, y) => x - y), a];
  const drops = edges.slice(1).map((e, i) => e - (edges[i] ?? 0));
  if (drops.some((d) => d > 0.6 * a)) return null;

  const mp: number[] = offsets.map((o) => a + o * scale);
  mp.push(a);
  let last = a;
  for (const d of drops) {
    last -= d;
    mp.push(last);
  }
  const z = mp.length;
  const negatives = rng.pick([1, 2]);
  const first = rng.step(10, 30, 10);
  mp.push(-first);
  if (negatives === 2) mp.push(-(first + rng.step(10, 30, 10)));
  const n = mp.length;
  if (n > 11 || mp[0] === undefined || mp[0] < 20) return null;

  const tp: number[] = [];
  mp.reduce((sum, m) => {
    tp.push(sum + m);
    return sum + m;
  }, 0);
  const ap = tp.map((t, i) => t / (i + 1));

  // Average product rises to k − 1, and marginal product rises to one peak, then only falls.
  const peak = mp.indexOf(Math.max(...mp)) + 1;
  for (let i = 1; i < k - 1; i++) if ((ap[i] ?? 0) <= (ap[i - 1] ?? 0)) return null;
  for (let i = 1; i < n; i++) {
    const rising = i < peak;
    if (rising ? (mp[i] ?? 0) <= (mp[i - 1] ?? 0) : (mp[i] ?? 0) >= (mp[i - 1] ?? 0)) return null;
  }
  if (peak >= k || peak < 2) return null;
  return { n, tp, mp, ap, k, peak, z };
}

/** Workers against total product, the table a learner works from. */
export const scheduleTable = (s: Schedule, output: string) =>
  table(
    ['Workers', `Total product (${output})`],
    s.tp.map((t, i) => [String(i + 1), count(t)]),
  );

export const workshopLead = (w: Workshop) =>
  `${w.firm} has ${w.fixed} and adds workers one at a time. The table gives its daily output.`;

/** Rebuilds what `verify` needs from the printed table alone. */
export function readSchedule(q: McqQuestion): { tp: number[]; mp: number[]; ap: number[] } {
  const rows = q.prompt.tables?.[0]?.rows ?? [];
  const tp = rows.map((r) => Number((r[1] ?? '').replace(/,/g, '')));
  const mp = tp.map((t, i) => t - (i === 0 ? 0 : (tp[i - 1] ?? 0)));
  const ap = tp.map((t, i) => t / (i + 1));
  return { tp, mp, ap };
}

export const ordinal = (n: number) => {
  const tail = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${tail}`;
};

// ---------------------------------------------------------------- formats

export const unitsFormat = (output: string): OptionFormat => ({
  dp: 0,
  text: (n) => `${count(n)} ${output}`,
  roundingNote: 'Figures in the options are rounded to the nearest whole number.',
});

export const units2Format = (output: string): OptionFormat => ({
  dp: 2,
  text: (n) => `${roundTo(n, 2).toFixed(2)} ${output}`,
  roundingNote: 'Figures in the options are rounded to two decimal places.',
});

export const TIMES: OptionFormat = {
  dp: 0,
  text: (n) => `${count(n)} times`,
  roundingNote: 'Figures in the options are rounded to the nearest whole number.',
};

export const PLAIN2: OptionFormat = {
  dp: 2,
  text: (n) => roundTo(n, 2).toFixed(2),
  roundingNote: 'Figures in the options are rounded to two decimal places.',
};

/** All numbers in a string, in order (commas removed). */
export function numbersIn(s: string): number[] {
  return [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, '')));
}
