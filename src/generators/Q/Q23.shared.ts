/**
 * Shared pieces for the Q23 theoretical-distribution templates: the topic's convention sentences,
 * people and settings, the printed tables of e^−m and of normal areas, option formats, and readers
 * that pull figures back out of a printed question for `verify`.
 *
 * The distribution arithmetic (binomial and Poisson terms, the area under the standard normal curve)
 * comes from the statistics engine and is re-exported here, as is `factorial`; `choose` is the
 * engine's `binomialCoefficient`. Fitting a Poisson distribution takes its mean from the engine's
 * `mean`.
 *
 * The four-option builders (`numericMcq`, `textMcq`), `err`, `withRetries`, `roundSafe` and `shows`
 * come from the shared objective-paper module; options written as exact fractions use the
 * fraction builder of the probability topic.
 */
import type { Difficulty, McqQuestion, Table } from '@/content/types';
import { table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import { normalArea } from '@/engine/stats';
import type { Rng } from '../rng';
import { count, type OptionFormat } from '../shared/objective';

export const TOPIC = 'Q23';

/** Static fields of a Q23 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const TRIALS = 'The trials are independent, and the chance of success is the same in every trial.';
export const DP4 = 'Give the probability correct to four decimal places.';
export const DP2 = 'Give the answer correct to two decimal places.';
export const WHOLE_COUNT = 'Give the answer to the nearest whole number.';
export const AS_FRACTION = 'Options are fractions in their lowest terms.';
export const E_TABLE = 'Use the values of e^−m in the table, which are given to four decimal places.';
export const Z_TABLE =
  'The table gives the area under the standard normal curve between z = 0 and the value of z shown, to four decimal places. Work only with these values.';
export const QUARTILE_RULE = 'Take the quartiles of a normal distribution as μ − 0.6745σ and μ + 0.6745σ.';
export const MD_QD_RULE = 'Use the approximate relations quartile deviation = (2/3)σ and mean deviation = (4/5)σ.';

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

export const person = (rng: Rng): string => rng.pick(PEOPLE);
export const town = (rng: Rng): string => rng.pick(TOWNS);
/** Firms that fit what is made: bulbs, cloth, packed food. */
export const bulbFirm = (rng: Rng): string => rng.pick(['Balaji Electricals', 'Sunrise Bulbs', 'Jyoti Lighting Works']);
export const clothFirm = (rng: Rng): string => rng.pick(['Noor Textiles', 'Ganga Fabrics', 'Kaveri Weaving Mills']);
export const foodFirm = (rng: Rng): string => rng.pick(['Annapurna Foods', 'Patel Agro Products', 'Shree Ram Flour Mills']);

// ---------------------------------------------------------------- small arithmetic

export { factorial } from '@/engine/math/counting';
export { binomialCoefficient as choose, binomialTerm, binomialUpTo, normalArea, poissonTerm, poissonUpTo } from '@/engine/stats';

/** e^−m to four decimal places, as the question prints it. */
export const expTable = (m: number) => roundTo(Math.exp(-m), 4);

/** The table value for z: the area between 0 and z, to four decimal places. */
export const tableArea = (z: number) => roundTo(normalArea(roundTo(z, 2)), 4);

// ---------------------------------------------------------------- printed figures

/** A figure as printed: Indian grouping, up to `dp` decimals with trailing zeros dropped. */
export function fig(n: number, dp = 4): string {
  const r = roundTo(n, dp);
  const abs = Math.abs(r);
  const whole = Math.trunc(abs);
  const frac = roundTo(abs - whole, dp);
  const fracText = frac === 0 ? '' : frac.toFixed(dp).slice(1).replace(/0+$/, '');
  return `${r < 0 ? '−' : ''}${count(whole)}${fracText}`;
}

/** A printed figure back to a number: '1,250', '−36', '4.5'. */
export function num(s: string | undefined): number {
  const m = /([−-])?\d[\d,]*(\.\d+)?/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number(m[0].replace(/[−-]/, '').replace(/,/g, ''));
  return m[1] ? -v : v;
}

/** The number written just after `label` in `text` (for example after 'mean ' or 'p = '). */
export function after(text: string, label: string): number {
  const at = text.indexOf(label);
  return at === -1 ? NaN : num(text.slice(at + label.length));
}

/** A table of areas under the standard normal curve for the given values of z (2 decimals). */
export function zTable(zs: readonly number[]): Table {
  const unique = [...new Set(zs.map((z) => roundTo(z, 2)))].filter((z) => z > 0 && z <= 3.5).sort((a, b) => a - b);
  return table(
    ['z', 'Area from 0 to z'],
    unique.map((z) => [z.toFixed(2), tableArea(z).toFixed(4)]),
    'Areas under the standard normal curve',
  );
}

/** A table of e^−m for the given means. */
export function eTable(ms: readonly number[]): Table {
  const unique = [...new Set(ms.map((m) => roundTo(m, 4)))].sort((a, b) => a - b);
  return table(
    ['m', 'e^−m'],
    unique.map((m) => [fig(m), expTable(m).toFixed(4)]),
    'Values of e^−m',
  );
}

/** Rows of the first table whose head starts with `firstHead`, read as number pairs. */
function pairsOf(q: McqQuestion, firstHead: string): Map<number, number> {
  const t = q.prompt.tables?.find((x) => x.head[0] === firstHead);
  const out = new Map<number, number>();
  for (const r of t?.rows ?? []) out.set(num(r[0]), num(r[1]));
  return out;
}

/** The printed normal-area table as z → area. */
export const areasIn = (q: McqQuestion) => pairsOf(q, 'z');
/** The printed e^−m table as m → e^−m. */
export const expsIn = (q: McqQuestion) => pairsOf(q, 'm');

/** The z whose printed area is `area`, or NaN. */
export function zForArea(q: McqQuestion, area: number): number {
  for (const [z, a] of areasIn(q)) if (Math.abs(a - area) < 1e-9) return z;
  return NaN;
}

/** Every row of the first table of the prompt. */
export const rowsOfFirst = (q: McqQuestion): string[][] => q.prompt.tables?.[0]?.rows ?? [];

/** Cells of row `r` of table `t`. */
export const cellsOf = (q: McqQuestion, r = 0, t = 0): string[] => q.prompt.tables?.[t]?.rows[r] ?? [];

// ---------------------------------------------------------------- option formats

/** Keep only the slips that are believable probabilities: above 0 and below 1 as the options show them. */
export function probabilities<E extends { value: number }>(errors: E[]): E[] {
  return errors.filter((e) => roundTo(e.value, 4) > 0 && roundTo(e.value, 4) < 1);
}

/** A figure at exactly `dp` decimals with Indian grouping. */
export function fixed(n: number, dp: number): string {
  const [whole = '0', frac] = Math.abs(roundTo(n, dp)).toFixed(dp).split('.');
  return `${n < 0 ? '−' : ''}${count(Number(whole))}${frac === undefined ? '' : `.${frac}`}`;
}

export const DEC4: OptionFormat = {
  dp: 4,
  text: (n) => fixed(n, 4),
  roundingNote: 'Probabilities in the options are rounded to four decimal places.',
};

export const DEC2: OptionFormat = {
  dp: 2,
  text: (n) => fixed(n, 2),
  roundingNote: 'Figures in the options are rounded to two decimal places.',
};

export const WHOLE: OptionFormat = {
  dp: 0,
  text: (n) => count(roundTo(n, 0)),
  roundingNote: 'Figures in the options are rounded to the nearest whole number.',
};
