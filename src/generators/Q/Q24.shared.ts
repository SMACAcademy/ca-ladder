/**
 * Shared pieces for the Q24 correlation templates: the topic's convention sentences, scenes for
 * paired data, signed option formats, paired data drawn for a question, and readers that pull
 * figures back out of a printed question for `verify`.
 *
 * The correlation arithmetic (Pearson by deviations, by covariance and by sums, ranks with ties,
 * Spearman's coefficient with the tie correction and concurrent deviations) comes from the
 * statistics engine (src/engine/stats) and is re-exported here.
 */
import type { Difficulty, McqQuestion } from '@/content/types';
import { roundTo } from '@/engine/math/money';
import { pearson } from '@/engine/stats';
import type { Rng } from '../rng';
import { answerText, asShown, count, type FigureFormat, type OptionFormat } from '../shared/objective';

export const TOPIC = 'Q24';

/** Static fields of a Q24 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const DP2 = 'Give the answer correct to two decimal places.';
export const DP3 = 'Give the answer correct to three decimal places.';
export const DP4 = 'Give the answer correct to four decimal places.';
export const PCT_DP2 = 'Give the answer as a percentage correct to two decimal places.';
export const WHOLE_ANSWER = 'Give the answer as a whole number.';
export const POP = 'Covariance and standard deviation are in the population form: divide by the number of pairs, n.';
export const PEARSON = 'Use Karl Pearson’s coefficient of correlation, r = Cov(x, y) ÷ (σx × σy).';
export const SPEARMAN = 'Use Spearman’s rank correlation, R = 1 − 6Σd² ÷ (n(n² − 1)), where d is the difference between the two ranks of an item.';
export const RANK_HIGH = 'In each series, rank 1 goes to the highest value.';
export const TIES = 'Tied values share the average of the ranks they would take, and for each group of m tied values m(m² − 1) ÷ 12 is added to Σd².';
export const CONCURRENT =
  'Use r_c = ±√(±(2c − m) ÷ m), where c is the number of concurrent deviations and m the number of pairs of deviations (one fewer than the number of pairs of observations); both signs are the sign of 2c − m.';

// ---------------------------------------------------------------- people, firms, towns

export const PEOPLE = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
  'Manoj', 'Ritu', 'Anil', 'Shalini', 'Rohan', 'Priya', 'Kiran', 'Ayesha', 'Vikram', 'Divya',
] as const;

export const TOWNS = ['Hosapete', 'Karimnagar', 'Bhilwara', 'Sangli', 'Tezpur', 'Palakkad', 'Rewa', 'Jalna', 'Kurnool', 'Hisar', 'Ratlam', 'Udupi'] as const;

export const FIRMS = [
  'Kaveri Traders', 'Sai Krupa Stores', 'Mehta Hardware', 'Noor Textiles', 'Annapurna Foods',
  'Balaji Electricals', 'Sunrise Mobiles', 'Ganga Fabrics', 'Shree Ram Agencies', 'Patel Agro Products',
] as const;

export const person = (rng: Rng): string => rng.pick(PEOPLE);

/** `k` different names, in a random order. */
export const names = (rng: Rng, k: number): string[] => rng.shuffle(PEOPLE).slice(0, k);

// ---------------------------------------------------------------- paired-data scenes

export interface PairScene {
  /** Sentence that introduces the table. */
  intro(rng: Rng): string;
  /** Column heads for x and y. */
  x: string;
  y: string;
  /** Plain names of x and y for sentences. */
  xn: string;
  yn: string;
  /** +1 when y tends to rise with x, −1 when it tends to fall. */
  sign: 1 | -1;
}

export const PAIR_SCENES: PairScene[] = [
  { intro: (rng) => `${rng.pick(FIRMS)} recorded its advertising spend and its sales over a few months.`, x: 'Advertising (₹ thousand)', y: 'Sales (₹ lakh)', xn: 'advertising spend', yn: 'sales', sign: 1 },
  { intro: (rng) => `A tutor in ${rng.pick(TOWNS)} noted the hours of study and the test marks of a few students.`, x: 'Hours of study', y: 'Marks', xn: 'hours of study', yn: 'marks', sign: 1 },
  { intro: (rng) => `A vegetable vendor in ${rng.pick(TOWNS)} noted the price and the quantity sold on a few days.`, x: 'Price (₹ per kg)', y: 'Quantity sold (kg)', xn: 'price', yn: 'quantity sold', sign: -1 },
  { intro: (rng) => `An agricultural officer in ${rng.pick(TOWNS)} recorded the rainfall and the yield of a few plots.`, x: 'Rainfall (cm)', y: 'Yield (quintals)', xn: 'rainfall', yn: 'yield', sign: 1 },
  { intro: (rng) => `A juice stall in ${rng.pick(TOWNS)} recorded the afternoon temperature and the glasses sold on a few days.`, x: 'Temperature (°C)', y: 'Glasses sold', xn: 'temperature', yn: 'glasses sold', sign: 1 },
  { intro: (rng) => `${rng.pick(FIRMS)} compared the age of its sewing machines with their daily output.`, x: 'Age (months)', y: 'Output (pieces a day)', xn: 'age', yn: 'output', sign: -1 },
  { intro: (rng) => `A school in ${rng.pick(TOWNS)} compared the days a few students were absent with their marks in the final test.`, x: 'Days absent', y: 'Marks', xn: 'days absent', yn: 'marks', sign: -1 },
  { intro: (rng) => `${person(rng)} compared the number of salespersons on duty with the bills issued on a few days.`, x: 'Salespersons', y: 'Bills issued', xn: 'salespersons on duty', yn: 'bills issued', sign: 1 },
];

/** 'x for advertising spend and y for sales' */
export const xFor = (s: PairScene) => `x for ${s.xn} and y for ${s.yn}`;

/** Time series for concurrent deviation: the period column, its first label and the two series. */
export interface SeriesScene {
  intro(rng: Rng): string;
  period: 'Year' | 'Month';
  x: string;
  y: string;
  sign: 1 | -1;
}

export const SERIES_SCENES: SeriesScene[] = [
  { intro: (rng) => `${rng.pick(FIRMS)} recorded its advertising spend and its sales over several years.`, period: 'Year', x: 'Advertising (₹ thousand)', y: 'Sales (₹ lakh)', sign: 1 },
  { intro: (rng) => `A wholesale market in ${rng.pick(TOWNS)} recorded the arrivals and the price of tomatoes over several months.`, period: 'Month', x: 'Arrivals (tonnes)', y: 'Price (₹ per kg)', sign: -1 },
  { intro: (rng) => `A district office in ${rng.pick(TOWNS)} recorded the rainfall and the paddy output over several years.`, period: 'Year', x: 'Rainfall (cm)', y: 'Output (thousand tonnes)', sign: 1 },
  { intro: (rng) => `${rng.pick(FIRMS)} recorded the price of its product and the units sold over several months.`, period: 'Month', x: 'Price (₹)', y: 'Units sold', sign: -1 },
];

/** A figure for working lines, in brackets when negative: (−3). */
export const par = (v: number, dp = 2) => (v < 0 ? `(${fig(v, dp)})` : fig(v, dp));

/** Scenes for ranks given by two judges. */
export const JUDGE_SCENES = [
  (rng: Rng) => `Two judges at a rangoli contest in ${rng.pick(TOWNS)} ranked the entries as follows.`,
  (rng: Rng) => `Two interviewers at ${rng.pick(FIRMS)} ranked the candidates for a post as follows.`,
  (rng: Rng) => `Two food critics ranked the stalls at a food fair in ${rng.pick(TOWNS)} as follows.`,
  (rng: Rng) => `Two teachers in ${rng.pick(TOWNS)} ranked the students’ science projects as follows.`,
  (rng: Rng) => `Two buyers at ${rng.pick(FIRMS)} ranked the samples sent by suppliers as follows.`,
] as const;

/** Pairs of subjects or tests in which students are scored. */
export const SUBJECT_PAIRS: [string, string][] = [
  ['Accounts', 'Economics'],
  ['Mathematics', 'Statistics'],
  ['Reasoning', 'Law'],
  ['English', 'Business Studies'],
  ['Costing', 'Taxation'],
];

// ---------------------------------------------------------------- arithmetic

export const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

// `ranksLowFirst` is used only for the "ranked one series the other way" slip.
export {
  changes,
  concurrent,
  deviationsOf,
  pearson,
  pearsonByCovariance,
  pearsonFromSums,
  ranksHighFirst,
  ranksLowFirst,
  spearman,
  sumD2,
  sumsOf,
  tieCorrection,
  tieGroups,
  type Deviations,
  type Sums,
} from '@/engine/stats';

/**
 * `n` whole-number deviations in −spread..spread that add to 0 and are not all 0, or null when
 * the draw does not close (the last one would fall outside the range).
 */
export function zeroSumDeviations(rng: Rng, n: number, spread: number): number[] | null {
  for (let tries = 0; tries < 20; tries++) {
    const head = Array.from({ length: n - 1 }, () => rng.int(-spread, spread));
    const last = -sum(head);
    if (Math.abs(last) > spread) continue;
    const out = rng.shuffle([...head, last]);
    if (out.every((d) => d === 0)) continue;
    return out;
  }
  return null;
}

/**
 * Paired data with whole-number means: x deviations drawn freely, y deviations following
 * sign × slope × dx plus a little noise, then centred. Null when the y deviations do not centre on a
 * whole number, the correlation is weaker than `minR` either way, or a value is not positive.
 */
export function pairedWithWholeMeans(
  rng: Rng,
  p: { n: number; sign: 1 | -1; mx: number; my: number; spread: number; slope: number; noise: number; minR?: number },
): { xs: number[]; ys: number[] } | null {
  const dx = zeroSumDeviations(rng, p.n, p.spread);
  if (dx === null) return null;
  const dy = dx.map((d) => Math.round(p.sign * p.slope * d) + rng.int(-p.noise, p.noise));
  // Centre the y deviations by moving the whole excess onto one of them, so ȳ stays whole.
  const at = rng.int(0, p.n - 1);
  dy[at] = (dy[at] as number) - sum(dy);
  const xs = dx.map((d) => p.mx + d);
  const ys = dy.map((d) => p.my + d);
  if (xs.some((x) => x <= 0) || ys.some((y) => y <= 0)) return null;
  if (new Set(xs).size < 3 || new Set(ys).size < 3) return null;
  const r = pearson(xs, ys);
  if (!Number.isFinite(r) || Math.abs(r) < (p.minR ?? 0.3) || Math.abs(r) > 0.99) return null;
  return { xs, ys };
}

// ---------------------------------------------------------------- numbers in prompts and options

/** A figure as printed in a prompt: Indian grouping, up to `dp` decimals, a true minus sign. */
export function fig(n: number, dp = 2): string {
  const r = roundTo(n, dp);
  const abs = Math.abs(r);
  const whole = Math.trunc(abs);
  const frac = roundTo(abs - whole, dp);
  const fracText = frac === 0 ? '' : frac.toFixed(dp).slice(1).replace(/0+$/, '');
  return `${r < 0 ? '−' : ''}${count(whole)}${fracText}`;
}

/** A figure at exactly `dp` decimals with Indian grouping and a true minus sign: −0.75, 1,356.36. */
export function fixed(n: number, dp: number): string {
  const r = roundTo(n, dp);
  const [whole = '0', frac] = Math.abs(r).toFixed(dp).split('.');
  return `${r < 0 ? '−' : ''}${count(Number(whole))}${frac === undefined ? '' : `.${frac}`}`;
}

/** Options that may be negative (correlation coefficients, covariances), at `dp` decimals. */
export const signed = (dp: number): FigureFormat => ({
  dp,
  signed: true,
  text: (n) => fixed(n, dp),
  roundingNote: `Figures in the options are rounded to ${dp === 2 ? 'two' : dp === 3 ? 'three' : 'four'} decimal places.`,
});

export const R2 = signed(2);
export const R3 = signed(3);

/** Positive figures at four decimals (coefficients of non-determination). */
export const POS4: FigureFormat = { dp: 4, signed: false, text: (n) => fixed(n, 4), roundingNote: 'Figures in the options are rounded to four decimal places.' };

export const PCT2: OptionFormat = {
  dp: 2,
  text: (n) => `${roundTo(n, 2).toFixed(2)}%`,
  roundingNote: 'Percentages in the options are rounded to two decimal places.',
};

export const WHOLE: OptionFormat = {
  dp: 0,
  text: (n) => count(roundTo(n, 0)),
  roundingNote: 'Figures in the options are rounded to the nearest whole number.',
};

// ---------------------------------------------------------------- readers for verify

/** A printed figure back to a number: '1,250', '−0.36', '4.5'. NaN when there is none. */
export function num(s: string | undefined): number {
  const m = /([−-])?\d[\d,]*(\.\d+)?/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number(m[0].replace(/[−-]/, '').replace(/,/g, ''));
  return m[1] ? -v : v;
}

/** The figure after a label such as 'Σdx² = ' in the prompt text. */
export function after(q: McqQuestion, label: string): number {
  const at = q.prompt.text.indexOf(label);
  return at === -1 ? NaN : num(q.prompt.text.slice(at + label.length));
}

/** Every row of table `t`. */
export const rowsOf = (q: McqQuestion, t = 0): string[][] => q.prompt.tables?.[t]?.rows ?? [];

/** Column `c` of table `t`, read as numbers. */
export const column = (q: McqQuestion, c: number, t = 0): number[] => rowsOf(q, t).map((r) => num(r[c]));

/** True when the answer option shows `value` (sign included) at the decimals it is printed with. */
export function showsSigned(q: McqQuestion, value: number): boolean {
  const text = answerText(q);
  const m = /([−-])?\d[\d,]*(?:\.(\d+))?/.exec(text);
  if (!m || !Number.isFinite(value)) return false;
  const dp = (m[2] ?? '').length;
  return Math.abs(num(m[0]) - asShown(value, dp)) < 1e-9;
}
