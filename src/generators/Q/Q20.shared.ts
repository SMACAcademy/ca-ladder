/**
 * Shared pieces for the Q20 central-tendency templates: the convention sentences every question
 * states, data contexts (raw figures, discrete and grouped frequency tables), option formats, small
 * statistics helpers and the readers that pull a table back out of a question for `verify`.
 *
 * The four-option builders (`numericMcq`, `textMcq`, `err`, `withRetries`) and the answer readers
 * are the shared objective-paper ones (shared/objective); they are re-exported here so every Q20 file imports from
 * one place.
 */
import type { Difficulty, McqQuestion, Table } from '@/content/types';
import { table } from '@/content/rich';
import { formatRupees, isWhole, roundTo } from '@/engine/math/money';
import type { Rng } from '../rng';
import type { OptionFormat } from '../shared/objective';

export {
  PEOPLE,
  TOWNS,
  TRADERS,
} from './Q05.shared';
export {
  answerText,
  err,
  near,
  numericMcq,
  readNumber,
  roundSafe,
  shows,
  textMcq,
  withRetries,
  type McqBody,
  type OptionFormat,
} from '../shared/objective';

export const TOPIC = 'Q20';

/** Static fields of a Q20 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const DP2 = 'Give the answer correct to two decimal places.';
export const DP1 = 'Give the answer correct to one decimal place.';
export const MID_VALUES = 'Each class is represented by its mid-value.';
export const CLASS_LIMITS = 'Each class includes its lower limit but not its upper limit, so the classes are continuous.';
export const MEDIAN_RAW =
  'The median of n values arranged in order is the ((n + 1)/2)-th value; when n is even it is the mean of the two middle values.';
export const MEDIAN_DISCRETE = 'The median is the ((N + 1)/2)-th value when all N observations are arranged in order.';
export const QUARTILE_RAW =
  'The k-th quartile of n values arranged in order is the (k(n + 1)/4)-th value; a fractional position is found by interpolating between the two neighbouring values.';
export const GROUPED_MEDIAN = 'For grouped data, the median class is located from N/2 and the median is found by interpolation within that class.';
export const GROUPED_MODE = 'For grouped data, the mode is found by interpolation, using the modal class and the classes on either side of it.';
export const EMPIRICAL = 'The distribution is moderately skewed, so the empirical relation between the mean, median and mode holds.';
export const SAME_RULE = 'The same rule is applied to every observation.';

// ---------------------------------------------------------------- numbers

export const sum = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);
export const mean = (xs: readonly number[]) => sum(xs) / xs.length;
export const sorted = (xs: readonly number[]) => [...xs].sort((a, b) => a - b);

/** True when `x` has at most `dp` decimal places (allowing for binary noise). */
export const exactTo = (x: number, dp: number) => isWhole(x * 10 ** dp);

/** Numbers from `from` to `to` in steps of `step`. */
export function range(from: number, to: number, step = 1): number[] {
  const out: number[] = [];
  for (let x = from; x <= to + 1e-9; x += step) out.push(roundTo(x, 6));
  return out;
}

/** Indian digit grouping of a whole number: 125000 becomes '1,25,000'. */
function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const head = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${head},${digits.slice(-3)}`;
}

/** A figure for a prompt or working: at most `dp` decimals, trailing zeros trimmed, Indian grouping. */
export function fig(x: number, dp = 2): string {
  const fixed = Math.abs(roundTo(x, dp)).toFixed(dp);
  const trimmed = fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed;
  const [whole = '0', frac] = trimmed.split('.');
  const body = `${groupIndian(whole)}${frac === undefined ? '' : `.${frac}`}`;
  return roundTo(x, dp) < 0 ? `−${body}` : body;
}

/** A figure shown with exactly `dp` decimals and Indian grouping. */
function fixedFig(x: number, dp: number): string {
  const [whole = '0', frac] = roundTo(x, dp).toFixed(dp).split('.');
  return `${groupIndian(whole)}${frac === undefined ? '' : `.${frac}`}`;
}

const ROUNDED_TO = ['the nearest whole number', 'one decimal place', 'two decimal places'];

/** Options shown as plain figures with a fixed number of decimals and an optional unit after them. */
export function valueFormat(dp: 0 | 1 | 2, unit = ''): OptionFormat {
  return {
    dp,
    text: (n) => `${fixedFig(n, dp)}${unit === '' ? '' : ` ${unit}`}`,
    roundingNote: `Figures in the options are rounded to ${ROUNDED_TO[dp]}.`,
  };
}

/** Options shown in rupees and paise. */
export const RUPEES_PAISE: OptionFormat = {
  dp: 2,
  text: (n) => formatRupees(n, { paise: true }),
  roundingNote: 'Amounts in the options are rounded to two decimal places.',
};

/** Options shown in whole rupees. */
export const RUPEES_WHOLE: OptionFormat = {
  dp: 0,
  text: (n) => formatRupees(n),
  roundingNote: 'Amounts in the options are rounded to the nearest whole number.',
};

/** Options shown as percentages with two decimals. */
export const PERCENT2: OptionFormat = {
  dp: 2,
  text: (n) => `${roundTo(n, 2).toFixed(2)}%`,
  roundingNote: 'Rates in the options are rounded to two decimal places.',
};

/** Pick uniformly among the items that satisfy `ok`, or null when none do. */
export function pickWhere<T>(rng: Rng, xs: readonly T[], ok: (x: T) => boolean): T | null {
  const fit = xs.filter(ok);
  return fit.length === 0 ? null : rng.pick(fit);
}

/** A list read the way it is written: '42, 37 and 51'. */
export function listText(xs: readonly (number | string)[]): string {
  const parts = xs.map(String);
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** Every number in a piece of text, grouping commas removed (a leading minus sign is kept). */
export function numbersIn(text: string): number[] {
  return [...text.matchAll(/[−-]?\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, '').replace('−', '-')));
}

/**
 * `total` observations spread over `k` cells, at least `min` in each, rising to a peak and falling
 * away like a believable frequency table. The peak is never at either end unless `peakAnywhere`.
 */
export function humpFreqs(rng: Rng, k: number, total: number, min = 1, peakAnywhere = false): number[] {
  const peak = peakAnywhere ? rng.int(0, k - 1) : rng.int(1, k - 2);
  const weight = Array.from({ length: k }, (_, i) => 1 / (1 + Math.abs(i - peak)) ** 1.3 + rng.next() * 0.25);
  const totalWeight = sum(weight);
  const f = Array.from({ length: k }, () => min);
  for (let left = total - k * min; left > 0; left--) {
    let r = rng.next() * totalWeight;
    let i = 0;
    while (i < k - 1 && r >= (weight[i] as number)) {
      r -= weight[i] as number;
      i++;
    }
    f[i] = (f[i] as number) + 1;
  }
  return f;
}

/** Index of the single largest value, or -1 when the largest value is shared. */
export function uniqueMaxIndex(xs: readonly number[]): number {
  const top = Math.max(...xs);
  const at = xs.indexOf(top);
  return xs.lastIndexOf(top) === at ? at : -1;
}

/** Running totals: [3, 5, 2] becomes [3, 8, 10]. */
export function cumulative(xs: readonly number[]): number[] {
  let run = 0;
  return xs.map((x) => (run += x));
}

// ---------------------------------------------------------------- raw figures

export interface RawContext {
  /** Sentence opening, e.g. 'The marks (out of 50) of 7 students in a class test at a Sangli school are'. */
  intro: (n: number, place: string) => string;
  unit: string;
  lo: number;
  hi: number;
}

export const RAW_CONTEXTS: RawContext[] = [
  { intro: (n, place) => `The marks (out of 50) scored by ${n} students in a class test at a school in ${place} are`, unit: 'marks', lo: 14, hi: 49 },
  { intro: (n, place) => `The numbers of customers served each day at a bank branch in ${place} over ${n} days are`, unit: 'customers', lo: 38, hi: 96 },
  { intro: (n, place) => `The daily output, in units, of ${n} workers at a workshop in ${place} is`, unit: 'units', lo: 24, hi: 78 },
  { intro: (n, place) => `The weekly overtime hours of ${n} employees of a warehouse in ${place} are`, unit: 'hours', lo: 4, hi: 31 },
  { intro: (n, place) => `The numbers of parcels a courier delivered each day in ${place} over ${n} days are`, unit: 'parcels', lo: 30, hi: 92 },
  { intro: (n, place) => `The numbers of passengers on ${n} trips of a ferry at ${place} are`, unit: 'passengers', lo: 26, hi: 88 },
];

// ---------------------------------------------------------------- discrete frequency tables

export interface DiscreteContext {
  xHead: string;
  fHead: string;
  /** Lowest value the table may start at, and the values it may run to. */
  first: number[];
  /** What the values describe, for the question sentence. */
  about: string;
  /** The mean asked for, e.g. 'the mean number of children per family'. */
  meanOf: string;
}

export const DISCRETE_CONTEXTS: DiscreteContext[] = [
  { xHead: 'Number of children', fHead: 'Number of families', first: [1], about: 'children in the families of a housing colony', meanOf: 'the mean number of children per family' },
  { xHead: 'Shoe size', fHead: 'Pairs sold', first: [4, 5, 6], about: 'sizes of the shoes a footwear shop sold in a week', meanOf: 'the mean shoe size' },
  { xHead: 'Number of rooms', fHead: 'Number of houses', first: [1, 2], about: 'rooms in the houses of a village', meanOf: 'the mean number of rooms per house' },
  { xHead: 'Members in the household', fHead: 'Number of households', first: [2, 3], about: 'members in the households of a ward', meanOf: 'the mean number of members per household' },
  { xHead: 'Days absent in the month', fHead: 'Number of employees', first: [1, 2], about: 'days employees of a factory were absent in a month', meanOf: 'the mean number of days absent per employee' },
  { xHead: 'Defective bulbs in a box', fHead: 'Number of boxes', first: [1, 2], about: 'defective bulbs in the boxes checked at a depot', meanOf: 'the mean number of defective bulbs per box' },
  { xHead: 'Wickets taken in a match', fHead: 'Number of matches', first: [1], about: 'wickets a district bowler took in a season’s matches', meanOf: 'the mean number of wickets per match' },
];

/** A vertical two-column table of values and their frequencies. */
export function discreteTable(ctx: { xHead: string; fHead: string }, xs: readonly number[], fs: readonly (number | string)[]): Table {
  return table([ctx.xHead, ctx.fHead], xs.map((x, i) => [fig(x), String(fs[i])]));
}

// ---------------------------------------------------------------- grouped frequency tables

export interface GroupedContext {
  xHead: string;
  fHead: string;
  /** Class widths and first lower limits that suit the variable. */
  widths: number[];
  starts: (width: number) => number[];
  /** Option format for a figure of this variable. */
  format: (dp: 0 | 1 | 2) => OptionFormat;
  /** Noun for the sentence, e.g. 'marks of the students'. */
  about: string;
  /** Short name of the variable for the question, e.g. 'marks'. */
  name: string;
}

const rupeeFormat = (dp: 0 | 1 | 2): OptionFormat => (dp === 0 ? RUPEES_WHOLE : RUPEES_PAISE);

export const GROUPED_CONTEXTS: GroupedContext[] = [
  { xHead: 'Marks', fHead: 'Number of students', widths: [10], starts: () => [0, 10, 20], format: (dp) => valueFormat(dp, 'marks'), about: 'marks of the students who sat a test', name: 'marks' },
  { xHead: 'Daily wages (₹)', fHead: 'Number of workers', widths: [50, 100], starts: (w) => (w === 50 ? [300, 350, 400] : [300, 400, 500]), format: rupeeFormat, about: 'daily wages of the workers at a site', name: 'daily wage' },
  { xHead: 'Weight (kg)', fHead: 'Number of persons', widths: [5, 10], starts: (w) => (w === 5 ? [40, 45, 50] : [30, 40]), format: (dp) => valueFormat(dp, 'kg'), about: 'weights of the people screened at a health camp', name: 'weight' },
  { xHead: 'Age (years)', fHead: 'Number of employees', widths: [5], starts: () => [20, 25], format: (dp) => valueFormat(dp, 'years'), about: 'ages of the employees of a firm', name: 'age' },
  { xHead: 'Monthly bill (₹)', fHead: 'Number of households', widths: [100, 200], starts: (w) => (w === 100 ? [200, 300, 400] : [200, 400]), format: rupeeFormat, about: 'monthly electricity bills of the households in a locality', name: 'monthly bill' },
  { xHead: 'Height (cm)', fHead: 'Number of students', widths: [5], starts: () => [135, 140, 145], format: (dp) => valueFormat(dp, 'cm'), about: 'heights of the students of a class', name: 'height' },
  { xHead: 'Time taken (minutes)', fHead: 'Number of customers', widths: [5, 10], starts: () => [0, 10], format: (dp) => valueFormat(dp, 'minutes'), about: 'times customers waited at a service counter', name: 'waiting time' },
];

export interface Grouped {
  start: number;
  width: number;
  freqs: number[];
}

export const lowerOf = (g: Grouped, i: number) => g.start + g.width * i;
export const midOf = (g: Grouped, i: number) => g.start + g.width * (i + 0.5);
export const classLabel = (g: Grouped, i: number) => `${fig(lowerOf(g, i))}–${fig(lowerOf(g, i + 1))}`;
export const totalOf = (g: Grouped) => sum(g.freqs);

/** A vertical table of classes and frequencies; `shown` replaces a frequency cell (for a missing one). */
export function groupedTable(ctx: { xHead: string; fHead: string }, g: Grouped, shown: Record<number, string> = {}): Table {
  return table(
    [ctx.xHead, ctx.fHead],
    g.freqs.map((f, i) => [classLabel(g, i), shown[i] ?? String(f)]),
  );
}

/** Pick a context, width, start and number of classes for a grouped table. */
export function groupedShape(rng: Rng, kMin = 5, kMax = 7): { ctx: GroupedContext; start: number; width: number; k: number } {
  const ctx = rng.pick(GROUPED_CONTEXTS);
  const width = rng.pick(ctx.widths);
  const start = rng.pick(ctx.starts(width));
  return { ctx, start, width, k: rng.int(kMin, kMax) };
}

/** Mean of a grouped table from its mid-values. */
export function groupedMean(g: Grouped): number {
  return sum(g.freqs.map((f, i) => f * midOf(g, i))) / totalOf(g);
}

/**
 * Interpolated value at cumulative position `pos` of a grouped table, with the class located as the
 * first whose cumulative frequency reaches `pos`. Also returns the class index and the cumulative
 * frequency before it.
 */
export function groupedAt(g: Grouped, pos: number): { value: number; i: number; before: number } {
  const cf = cumulative(g.freqs);
  const i = cf.findIndex((c) => c >= pos);
  const before = i <= 0 ? 0 : (cf[i - 1] as number);
  const f = g.freqs[i] as number;
  return { value: lowerOf(g, i) + ((pos - before) / f) * g.width, i, before };
}

/** The classes of a printed grouped table: lower and upper limits and frequencies (NaN where unknown). */
export function readGrouped(q: McqQuestion, t = 0): { lo: number[]; hi: number[]; f: number[] } {
  const rows = q.prompt.tables?.[t]?.rows ?? [];
  const lo: number[] = [];
  const hi: number[] = [];
  const f: number[] = [];
  for (const [label = '', freq = ''] of rows) {
    const m = /^([\d,.]+)–([\d,.]+)$/.exec(label);
    lo.push(m ? Number((m[1] ?? '').replace(/,/g, '')) : NaN);
    hi.push(m ? Number((m[2] ?? '').replace(/,/g, '')) : NaN);
    f.push(/^\d+$/.test(freq) ? Number(freq) : NaN);
  }
  return { lo, hi, f };
}

/** The rows of a printed two-column table, read as numbers (NaN where a cell is not a number). */
export function readPairs(q: McqQuestion, t = 0): { x: number[]; f: number[] } {
  const rows = q.prompt.tables?.[t]?.rows ?? [];
  const num = (s: string) => (/^[\d,.]+$/.test(s) ? Number(s.replace(/,/g, '')) : NaN);
  return { x: rows.map((r) => num(r[0] ?? '')), f: rows.map((r) => num(r[1] ?? '')) };
}

/** The value of an option as a number: the first figure in its text. */
export function optionNumber(text: string): number {
  const m = /\d[\d,]*(\.\d+)?/.exec(text);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}
