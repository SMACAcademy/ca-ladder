/**
 * Shared pieces for the Q21 dispersion templates: the topic's convention sentences, scenes for raw
 * data, option formats, small statistics helpers (kept here until the platform has a statistics
 * engine), and readers that pull figures back out of a printed question for `verify`.
 *
 * The four-option builders (`numericMcq`, `textMcq`), `err`, `withRetries`, `roundSafe` and `shows`
 * come from the shared objective-paper MCQ module (shared/objective).
 */
import type { Difficulty, McqQuestion } from '@/content/types';
import { roundTo } from '@/engine/math/money';
import type { Rng } from '../rng';
import { count, type OptionFormat } from '../shared/objective';

export const TOPIC = 'Q21';

/** Static fields of a Q21 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const SD_POP = 'Standard deviation and variance are in the population form: divide by the number of observations, n.';
export const DP2 = 'Give the answer correct to two decimal places.';
export const PCT_DP2 = 'Give the answer as a percentage correct to two decimal places.';
export const QUARTILE_RAW = 'For raw data, Q1 is the ((n + 1) ÷ 4)th value and Q3 the (3(n + 1) ÷ 4)th value.';
export const QUARTILE_GROUPED = 'For grouped data, Q1 and Q3 are found by interpolation at the (N ÷ 4)th and (3N ÷ 4)th values.';
export const RANGE_GROUPED = 'The range of a grouped distribution is measured between class boundaries.';
export const RELATION = 'Take the approximate relation 4 × SD = 5 × MD = 6 × QD between the standard deviation, the mean deviation about the mean and the quartile deviation.';

// ---------------------------------------------------------------- people and places

export const PEOPLE = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
  'Manoj', 'Ritu', 'Anil', 'Shalini', 'Rohan', 'Priya', 'Kiran', 'Ayesha', 'Vikram', 'Divya',
] as const;

export const TOWNS = [
  'Hosapete', 'Karimnagar', 'Bhilwara', 'Sangli', 'Tezpur', 'Palakkad', 'Rewa', 'Jalna', 'Kurnool', 'Hisar',
  'Ratlam', 'Udupi', 'Haldwani', 'Bokaro',
] as const;

export const FIRMS = [
  'Kaveri Traders', 'Sai Krupa Stores', 'Mehta Hardware', 'Noor Textiles', 'Annapurna Foods',
  'Balaji Electricals', 'Sunrise Mobiles', 'Ganga Fabrics', 'Shree Ram Agencies', 'Patel Agro Products',
] as const;

export const person = (rng: Rng): string => rng.pick(PEOPLE);

export function twoPeople(rng: Rng): [string, string] {
  const [a, b] = rng.shuffle(PEOPLE);
  return [a as string, b as string];
}

// ---------------------------------------------------------------- raw-data scenes

export interface Scene {
  /** Caption of the data line, for n observations. */
  caption(rng: Rng, n: number): string;
  lo: number;
  hi: number;
  /** What one observation is, for explanations: 'runs', 'cups', 'marks'. */
  unit: string;
}

export const SCENES: Scene[] = [
  { caption: (rng, n) => `Runs scored by ${person(rng)} in ${n} innings`, lo: 6, hi: 95, unit: 'runs' },
  { caption: (rng, n) => `Cups of tea sold at a stall in ${rng.pick(TOWNS)} on ${n} days`, lo: 60, hi: 180, unit: 'cups' },
  { caption: (_rng, n) => `Marks out of 50 scored by ${n} students in a class test`, lo: 12, hi: 49, unit: 'marks' },
  { caption: (rng, n) => `Daily wages (in ₹) of ${n} workers at ${rng.pick(FIRMS)}`, lo: 380, hi: 820, unit: 'rupees' },
  { caption: (rng, n) => `Weights (in kg) of ${n} parcels booked at a courier office in ${rng.pick(TOWNS)}`, lo: 2, hi: 40, unit: 'kg' },
  { caption: (_rng, n) => `Electricity used (in units) by ${n} households in a month`, lo: 60, hi: 320, unit: 'units' },
  { caption: (rng, n) => `Waiting times (in minutes) of ${n} patients at a clinic in ${rng.pick(TOWNS)}`, lo: 4, hi: 45, unit: 'minutes' },
  { caption: (rng, n) => `Calls handled by ${person(rng)} on ${n} working days`, lo: 20, hi: 90, unit: 'calls' },
];

/** Scenes whose figures sit in a narrow band, so the standard deviation stays below 10. */
export const NARROW_SCENES: Scene[] = [
  { caption: (_rng, n) => `Marks out of 20 scored by ${n} students in a quiz`, lo: 4, hi: 20, unit: 'marks' },
  { caption: (rng, n) => `Hours of overtime worked by ${person(rng)} in ${n} weeks`, lo: 2, hi: 18, unit: 'hours' },
  { caption: (rng, n) => `Defective bulbs found in ${n} boxes at ${rng.pick(FIRMS)}`, lo: 1, hi: 16, unit: 'bulbs' },
  { caption: (rng, n) => `Goals scored by a football club in ${rng.pick(TOWNS)} in ${n} seasons`, lo: 8, hi: 26, unit: 'goals' },
  { caption: (rng, n) => `Late arrivals of a bus in ${rng.pick(TOWNS)} (in minutes) on ${n} days`, lo: 2, hi: 19, unit: 'minutes' },
];

/** `n` distinct whole numbers from lo to hi, in a random order. */
export function distinctValues(rng: Rng, n: number, lo: number, hi: number): number[] {
  const pool: number[] = [];
  for (let x = lo; x <= hi; x++) pool.push(x);
  return rng.shuffle(pool).slice(0, n);
}

/**
 * `n` distinct whole numbers from lo to hi whose mean is a whole number, in a random order: n - 1
 * are drawn freely and the last is chosen among the values that make the total a multiple of n.
 * Null when no last value fits.
 */
export function valuesWithWholeMean(rng: Rng, n: number, lo: number, hi: number): number[] | null {
  const head = distinctValues(rng, n - 1, lo, hi);
  const s = sum(head);
  const fits: number[] = [];
  for (let x = lo; x <= hi; x++) if ((s + x) % n === 0 && !head.includes(x)) fits.push(x);
  if (fits.length === 0) return null;
  return rng.shuffle([...head, rng.pick(fits)]);
}

// ---------------------------------------------------------------- statistics helpers

export const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
export const mean = (xs: readonly number[]) => sum(xs) / xs.length;
export const ascending = (xs: readonly number[]) => [...xs].sort((a, b) => a - b);

/** Mean of squared deviations from the mean (population variance). */
export function variance(xs: readonly number[]): number {
  const m = mean(xs);
  return sum(xs.map((x) => (x - m) ** 2)) / xs.length;
}
export const sd = (xs: readonly number[]) => Math.sqrt(variance(xs));
/** Sample standard deviation: squared deviations divided by n - 1. */
export function sampleSd(xs: readonly number[]): number {
  const m = mean(xs);
  return Math.sqrt(sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1));
}

export function median(xs: readonly number[]): number {
  const s = ascending(xs);
  const n = s.length;
  return n % 2 === 1 ? (s[(n - 1) / 2] as number) : ((s[n / 2 - 1] as number) + (s[n / 2] as number)) / 2;
}

/** Mean of absolute deviations from `about`. */
export const meanDeviation = (xs: readonly number[], about: number) => sum(xs.map((x) => Math.abs(x - about))) / xs.length;

/** Value at a 1-based position of a sorted list, interpolating between neighbours. */
export function valueAt(sorted: readonly number[], position: number): number {
  const i = Math.floor(position);
  const lo = sorted[Math.max(0, i - 1)] as number;
  const hi = (sorted[i] ?? lo) as number;
  return lo + (position - i) * (hi - lo);
}

/** Weighted mean and population variance of values with frequencies. */
export function weightedStats(xs: readonly number[], fs: readonly number[]): { n: number; mean: number; variance: number } {
  const n = sum(fs);
  const m = sum(xs.map((x, i) => x * (fs[i] as number))) / n;
  const v = sum(xs.map((x, i) => (fs[i] as number) * (x - m) ** 2)) / n;
  return { n, mean: m, variance: v };
}

/**
 * A quantile of a continuous grouped distribution by interpolation: l + (p × N - cf) ÷ f × c,
 * where the class is the first whose cumulative frequency reaches p × N.
 */
export function groupedQuantile(lowers: readonly number[], width: number, fs: readonly number[], p: number): number {
  const n = sum(fs);
  const target = p * n;
  let cf = 0;
  for (let i = 0; i < fs.length; i++) {
    const f = fs[i] as number;
    if (cf + f >= target) return (lowers[i] as number) + ((target - cf) / f) * width;
    cf += f;
  }
  return NaN;
}

export interface Group {
  n: number;
  mean: number;
  sd: number;
}

/** Combined mean and variance of groups from their sizes, means and standard deviations. */
export function combine(groups: readonly Group[]): { n: number; mean: number; variance: number } {
  const n = sum(groups.map((g) => g.n));
  const m = sum(groups.map((g) => g.n * g.mean)) / n;
  const v = sum(groups.map((g) => g.n * (g.sd ** 2 + (g.mean - m) ** 2))) / n;
  return { n, mean: m, variance: v };
}

// ---------------------------------------------------------------- numbers in prompts

/** A figure as printed in a prompt: Indian grouping, up to `dp` decimals, a true minus sign. */
export function fig(n: number, dp = 2): string {
  const r = roundTo(n, dp);
  const abs = Math.abs(r);
  const whole = Math.trunc(abs);
  const frac = roundTo(abs - whole, dp);
  const fracText = frac === 0 ? '' : frac.toFixed(dp).slice(1).replace(/0+$/, '');
  return `${r < 0 ? '−' : ''}${count(whole)}${fracText}`;
}

/** 1st, 2nd, 3rd, 4th, …, 11th, 12th, 13th, 21st. */
export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

/** A data line: 'Caption: 12, 15, 9, 20'. Raw values stay below 1,000 so no grouping comma appears. */
export const dataLine = (caption: string, xs: readonly number[]) => `${caption}: ${xs.map((x) => fig(x)).join(', ')}`;

/** The figures of the data line (the last line of the prompt text). */
export function dataIn(q: McqQuestion): number[] {
  const lines = q.prompt.text.split('\n');
  const last = lines[lines.length - 1] ?? '';
  const body = last.slice(last.lastIndexOf(': ') + 2);
  return body.split(', ').map(num);
}

/** A printed figure back to a number: '1,250', '−36', '4.5'. */
export function num(s: string | undefined): number {
  const m = /([−-])?\d[\d,]*(\.\d+)?/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number(m[0].replace(/[−-]/, '').replace(/,/g, ''));
  return m[1] ? -v : v;
}

/** Cells of row `r` of table `t`. */
export const cellsOf = (q: McqQuestion, r = 0, t = 0): string[] => q.prompt.tables?.[t]?.rows[r] ?? [];
/** Every row of table `t`. */
export const rowsOf = (q: McqQuestion, t = 0): string[][] => q.prompt.tables?.[t]?.rows ?? [];

// ---------------------------------------------------------------- option formats

/** A figure at exactly `dp` decimals with Indian grouping: 1,356.36, 750.00, 9.5. */
export function fixed(n: number, dp: number): string {
  const [whole = '0', frac] = Math.abs(roundTo(n, dp)).toFixed(dp).split('.');
  return `${n < 0 ? '−' : ''}${count(Number(whole))}${frac === undefined ? '' : `.${frac}`}`;
}

export const DEC2: OptionFormat = {
  dp: 2,
  text: (n) => fixed(n, 2),
  roundingNote: 'Figures in the options are rounded to two decimal places.',
};

export const DEC1: OptionFormat = {
  dp: 1,
  text: (n) => fixed(n, 1),
  roundingNote: 'Figures in the options are rounded to one decimal place.',
};

export const WHOLE: OptionFormat = {
  dp: 0,
  text: (n) => count(roundTo(n, 0)),
  roundingNote: 'Figures in the options are rounded to the nearest whole number.',
};

export const PCT2: OptionFormat = {
  dp: 2,
  text: (n) => `${roundTo(n, 2).toFixed(2)}%`,
  roundingNote: 'Percentages in the options are rounded to two decimal places.',
};
