/**
 * Shared pieces for the Q25 regression templates: the topic's convention sentences, scenes for pairs
 * of variables, the signed option format, coefficient pairs, regression lines as equations (built,
 * printed, read back and told apart), and readers that pull figures back out of a printed question
 * for `verify`.
 *
 * Means, variances, the covariance and the regression coefficients of paired lists come from the
 * statistics engine (`src/engine/stats`); `covariance` and `coefficients` are re-exported here.
 */
import type { CommonError, Difficulty, McqQuestion } from '@/content/types';
import { roundTo } from '@/engine/math/money';
import type { Rng } from '../rng';
import { asShown, count, err, type FigureFormat } from '../shared/objective';

export { err };

export const TOPIC = 'Q25';

/** Static fields of a Q25 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const DP2 = 'Give the answer correct to two decimal places.';
export const EQ_DP2 = 'Figures in the equations are correct to two decimal places.';
export const NOTATION = 'byx is the regression coefficient of y on x, and bxy that of x on y.';
export const POP = 'Standard deviations and the covariance are in the population form: divide by the number of pairs, n.';
export const EXACT = 'The figures given are exact.';

// ---------------------------------------------------------------- people, places and pairs of variables

export const PEOPLE = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
] as const;

export const TOWNS = [
  'Hosapete', 'Karimnagar', 'Bhilwara', 'Sangli', 'Tezpur', 'Palakkad', 'Rewa', 'Jalna', 'Kurnool', 'Hisar',
] as const;

export const person = (rng: Rng): string => rng.pick(PEOPLE);

/** A pair of variables x and y, with the sign their correlation usually has. */
export interface PairScene {
  /** Sentence naming x and y, without figures. */
  lead(rng: Rng): string;
  sign: 1 | -1;
}

/**
 * Every scene reads naturally with means of about 5 to 60 in both variables, the range the templates
 * draw their means, estimates and standard deviations from.
 */
export const PAIR_SCENES: PairScene[] = [
  { lead: (rng) => `For the branches of a shop chain in ${rng.pick(TOWNS)}, x is the monthly advertising spend (in ₹ thousand) and y the monthly sales (in ₹ lakh).`, sign: 1 },
  { lead: (rng) => `${person(rng)} records, for the students of a class, x as the hours of study in a week and y as the marks in a weekly test.`, sign: 1 },
  { lead: (rng) => `At a snack counter in ${rng.pick(TOWNS)}, x is the price of a packet (in ₹) and y the number of packets sold in a day.`, sign: -1 },
  { lead: () => 'For the machines of a small factory, x is the age of a machine (in months) and y its monthly repair cost (in ₹ hundred).', sign: 1 },
  { lead: (rng) => `For the farms of a village near ${rng.pick(TOWNS)}, x is the rainfall in July (in cm) and y the yield of paddy (in quintals per hectare).`, sign: 1 },
  { lead: (rng) => `At a garment unit in ${rng.pick(TOWNS)}, x is the hours of training a tailor has had and y the faulty pieces in the tailor's week of work.`, sign: -1 },
  { lead: (rng) => `At a bottling plant in ${rng.pick(TOWNS)}, x is the number of workers on a shift and y the crates filled on that shift (in hundreds).`, sign: 1 },
  { lead: (rng) => `${person(rng)} compares used scooters, with x as the age of a scooter (in months) and y its resale price (in ₹ thousand).`, sign: -1 },
  { lead: () => 'Two variables x and y are observed in pairs.', sign: 1 },
  { lead: () => 'A bivariate distribution of x and y is studied.', sign: -1 },
];

export const scene = (rng: Rng): PairScene => rng.pick(PAIR_SCENES);

/** A pair of variables for a change of origin and scale, with origins and scales that suit its figures. */
export interface CodedScene extends PairScene {
  /** Origins and scales for x, and for y. */
  ax: readonly number[];
  hx: readonly number[];
  ay: readonly number[];
  ky: readonly number[];
}

const ANY_ORIGIN = [10, 20, 25, 30, 40, 50, 60, 100, 150, 200, 250] as const;
const ANY_SCALE = [2, 4, 5, 10, 20] as const;

export const CODED_SCENES: CodedScene[] = [
  { lead: (rng) => `For the branches of a shop chain in ${rng.pick(TOWNS)}, x is the monthly advertising spend (in ₹ thousand) and y the monthly sales (in ₹ thousand).`, sign: 1, ax: [50, 60, 80, 100], hx: [2, 5, 10], ay: [300, 400, 500, 600], ky: [10, 20, 25] },
  { lead: () => 'For a group of adults, x is the height (in cm) and y the weight (in kg).', sign: 1, ax: [155, 160, 165, 170], hx: [2, 4, 5], ay: [55, 60, 65, 70], ky: [2, 4, 5] },
  { lead: (rng) => `For the used scooters at a dealer in ${rng.pick(TOWNS)}, x is the distance a scooter has run (in hundred km) and y its resale price (in ₹ hundred).`, sign: -1, ax: [100, 150, 200, 250], hx: [5, 10, 20], ay: [250, 300, 400, 500], ky: [10, 20, 25] },
  { lead: (rng) => `At a fruit market in ${rng.pick(TOWNS)}, x is the price of mangoes (in ₹ per dozen) and y the dozens sold in a day.`, sign: -1, ax: [150, 200, 250, 300], hx: [5, 10, 20], ay: [100, 150, 200], ky: [2, 4, 5, 10] },
  { lead: () => 'Two variables x and y are observed in pairs.', sign: 1, ax: ANY_ORIGIN, hx: ANY_SCALE, ay: ANY_ORIGIN, ky: ANY_SCALE },
  { lead: () => 'A bivariate distribution of x and y is studied.', sign: -1, ax: ANY_ORIGIN, hx: ANY_SCALE, ay: ANY_ORIGIN, ky: ANY_SCALE },
];

export const codedScene = (rng: Rng): CodedScene => rng.pick(CODED_SCENES);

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

/** A figure at exactly `dp` decimals with a true minus sign: 0.75, −1.20, 12.00. */
export function fixed(n: number, dp = 2): string {
  const r = roundTo(n, dp);
  const text = Math.abs(r).toFixed(dp);
  const [whole = '0', frac] = text.split('.');
  return `${r < 0 ? '−' : ''}${count(Number(whole))}${frac === undefined ? '' : `.${frac}`}`;
}

/** Every option at two decimals; negative figures allowed (a coefficient or a constant can be negative). */
export const SIGNED2: FigureFormat = {
  dp: 2,
  text: (n) => fixed(n, 2),
  signed: true,
};

/** A figure for working lines, bracketed when negative so that '× (−0.4)' never reads '× −0.4'. */
export const paren = (n: number, dp = 4) => (n < 0 ? `(${fig(n, dp)})` : fig(n, dp));

/** A coefficient and its variable as written in an equation: 'x', '−y', '2.5x'. */
export const termOf = (k: number, v: string) => `${k === 1 ? '' : k === -1 ? '−' : fig(k, 4)}${v}`;

/** ' + 0.6' or ' − 0.6': the sign as an operator, then the size. */
export const op = (n: number, dp = 4) => `${n < 0 ? '−' : '+'} ${fig(Math.abs(n), dp)}`;

/** A printed figure back to a number: '1,250', '−0.36', '4.5'. */
export function num(s: string | undefined): number {
  const m = /([−-])?\d[\d,]*(\.\d+)?/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number(m[0].replace(/[−-]/, '').replace(/,/g, ''));
  return m[1] ? -v : v;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The figure printed after `label = ` in a text, for labels such as 'r', 'σx', 'byx', 'x̄', 'Σuv'. */
export function valueOf(text: string, label: string): number {
  const m = new RegExp(`(?<![\\wσΣ])${escape(label)} = ([−-]?\\d[\\d,]*(?:\\.\\d+)?)`).exec(text);
  return m ? num(m[1]) : NaN;
}

export const answerText = (q: McqQuestion): string => q.options.find((o) => o.id === q.answer)?.text ?? '';

/** True when the answer option is `value` as the signed format prints it, and no other option is. */
export function showsSigned(q: McqQuestion, value: number): boolean {
  if (!Number.isFinite(value)) return false;
  const want = SIGNED2.text(asShown(value, 2));
  return answerText(q) === want && q.options.filter((o) => o.text === want).length === 1;
}

/** True when the answer option is exactly `text` and no other option is. */
export function showsText(q: McqQuestion, text: string): boolean {
  return answerText(q) === text && q.options.filter((o) => o.text === text).length === 1;
}

/** True when x has at most `dp` decimals. */
export const exactAt = (x: number, dp: number) => Math.abs(x * 10 ** dp - Math.round(x * 10 ** dp)) < 1e-9;

// ---------------------------------------------------------------- statistics on top of the engine

export { coefficients, covariance } from '@/engine/stats';

export const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/** `n` distinct whole numbers from lo to hi in a random order. */
export function distinctValues(rng: Rng, n: number, lo: number, hi: number): number[] {
  const pool: number[] = [];
  for (let x = lo; x <= hi; x++) pool.push(x);
  return rng.shuffle(pool).slice(0, n);
}

// ---------------------------------------------------------------- coefficient pairs

/** Decimals a regression coefficient is given as when a question prints it. */
export const DECIMALS = [0.2, 0.25, 0.3, 0.4, 0.45, 0.5, 0.6, 0.64, 0.75, 0.8, 0.9, 1.2, 1.25, 1.5, 1.6, 1.8, 2, 2.4] as const;

/** Two coefficients of the same sign whose product (r²) lies between 0.15 and 0.85. */
export function decimalPair(rng: Rng, sign: 1 | -1): { byx: number; bxy: number } | null {
  const p = rng.pick(DECIMALS);
  const q = rng.pick(DECIMALS);
  const pq = p * q;
  if (p === q || pq < 0.15 || pq > 0.85) return null;
  return { byx: sign * p, bxy: sign * q };
}

export interface Frac {
  n: number;
  d: number;
}

export const gcd = (a: number, b: number): number => {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) [x, y] = [y, x % y];
  return x;
};

/** Fractions a coefficient read off an equation with small whole coefficients can take. */
export const FRACS: Frac[] = [
  [1, 5], [1, 4], [3, 10], [2, 5], [1, 2], [3, 5], [2, 3], [3, 4], [4, 5], [9, 10],
  [6, 5], [5, 4], [4, 3], [3, 2], [8, 5], [2, 1], [5, 2], [9, 4],
].map(([n, d]) => ({ n: n as number, d: d as number }));

export const val = (f: Frac) => f.n / f.d;

/** Two fractional coefficients p = byx and q = bxy of the same sign, with r² = pq between 0.12 and 0.8. */
export function fractionPair(rng: Rng, sign: 1 | -1): { p: Frac; q: Frac } | null {
  const p = rng.pick(FRACS);
  const q = rng.pick(FRACS);
  const pq = val(p) * val(q);
  if ((p.n === q.n && p.d === q.d) || pq < 0.12 || pq > 0.8) return null;
  return { p: { n: sign * p.n, d: p.d }, q: { n: sign * q.n, d: q.d } };
}

// ---------------------------------------------------------------- regression lines as equations

/** The line ax + by = c, with whole coefficients in lowest terms and a > 0. */
export interface Line {
  a: number;
  b: number;
  c: number;
}

function normal(a: number, b: number, c: number): Line {
  const g = gcd(gcd(a, b), c) || 1;
  const s = a < 0 ? -1 : 1;
  return { a: (s * a) / g, b: (s * b) / g, c: (s * c) / g };
}

/** The line of y on x through the means, y − ȳ = p(x − x̄), as nx − dy = nx̄ − dȳ. */
export const yOnX = (p: Frac, mx: number, my: number): Line => normal(p.n, -p.d, p.n * mx - p.d * my);

/** The line of x on y through the means, x − x̄ = q(y − ȳ), as dx − ny = dx̄ − nȳ. */
export const xOnY = (q: Frac, mx: number, my: number): Line => normal(q.d, -q.n, q.d * mx - q.n * my);

const term = (k: number, v: string) => `${Math.abs(k) === 1 ? '' : String(Math.abs(k))}${v}`;
const signedInt = (k: number) => `${k < 0 ? '−' : ''}${Math.abs(k)}`;

/** '3x − 4y = −10', 'x + 2y = 26'. */
export const lineText = (l: Line) => `${term(l.a, 'x')} ${l.b < 0 ? '−' : '+'} ${term(l.b, 'y')} = ${signedInt(l.c)}`;

/** Every equation 'ax ± by = c' in a text, in order. */
export function linesIn(text: string): Line[] {
  return [...text.matchAll(/(\d*)x ([+−]) (\d*)y = (−?\d+)/g)].map((m) => ({
    a: m[1] === '' ? 1 : Number(m[1]),
    b: (m[2] === '−' ? -1 : 1) * (m[3] === '' ? 1 : Number(m[3])),
    c: num(m[4]),
  }));
}

/** Slope of y on x if the line is taken as the line of y on x: y = (c − ax) ÷ b. */
export const asByx = (l: Line) => -l.a / l.b;
/** Coefficient of x on y if the line is taken as the line of x on y: x = (c − by) ÷ a. */
export const asBxy = (l: Line) => -l.b / l.a;

/**
 * Tell two regression lines apart: the assignment whose coefficients multiply to at most 1 (and
 * share a sign). Null when neither assignment works.
 */
export function identify(l1: Line, l2: Line): { yx: Line; xy: Line; byx: number; bxy: number } | null {
  const fits = (byx: number, bxy: number) => byx * bxy > 0 && byx * bxy <= 1 + 1e-12;
  if (fits(asByx(l1), asBxy(l2))) return { yx: l1, xy: l2, byx: asByx(l1), bxy: asBxy(l2) };
  if (fits(asByx(l2), asBxy(l1))) return { yx: l2, xy: l1, byx: asByx(l2), bxy: asBxy(l1) };
  return null;
}

/** Where two lines cross: the means (x̄, ȳ) for a pair of regression lines. */
export function meet(l1: Line, l2: Line): { x: number; y: number } {
  const det = l1.a * l2.b - l2.a * l1.b;
  return { x: (l1.c * l2.b - l2.c * l1.b) / det, y: (l1.a * l2.c - l2.a * l1.c) / det };
}

/** The two lines of a scene in a random order, with means and coefficients. */
export interface LinePair {
  lines: [Line, Line];
  yx: Line;
  xy: Line;
  p: Frac;
  q: Frac;
  mx: number;
  my: number;
}

/** Means are whole numbers from the given ranges; null when the pair is unusable. */
export function linePair(rng: Rng, sign: 1 | -1, mxRange: [number, number], myRange: [number, number]): LinePair | null {
  const pair = fractionPair(rng, sign);
  if (pair === null) return null;
  const mx = rng.int(...mxRange);
  const my = rng.int(...myRange);
  const yx = yOnX(pair.p, mx, my);
  const xy = xOnY(pair.q, mx, my);
  if (Math.max(Math.abs(yx.c), Math.abs(xy.c)) > 999 || yx.c === 0 || xy.c === 0) return null;
  const lines: [Line, Line] = rng.bool() ? [yx, xy] : [xy, yx];
  return { lines, yx, xy, p: pair.p, q: pair.q, mx, my };
}

// ---------------------------------------------------------------- solved-form lines

/** 'y = 4.2 + 0.6x', 'x = −3 − 0.25y': the constant first, figures to two decimals at most. */
export function solvedText(lhs: 'x' | 'y', constant: number, slope: number): string {
  const v = lhs === 'y' ? 'x' : 'y';
  return `${lhs} = ${fig(constant)} ${slope < 0 ? '−' : '+'} ${fig(Math.abs(slope))}${v}`;
}

/** Every solved-form line 'y = a ± bx' or 'x = a ± by' in a text. */
export function solvedIn(text: string): { lhs: 'x' | 'y'; constant: number; slope: number }[] {
  return [...text.matchAll(/\b([xy]) = (−?[\d.,]+) ([+−]) ([\d.,]+)([xy])\b/g)].map((m) => ({
    lhs: m[1] as 'x' | 'y',
    constant: num(m[2]),
    slope: (m[3] === '−' ? -1 : 1) * num(m[4]),
  }));
}

// ---------------------------------------------------------------- shared slips

/** The plain-words slip of dropping a minus sign, offered only when the answer is negative. */
export function signSlip(answer: number, what: string): CommonError<number>[] {
  return answer < 0 ? [err(-answer, `Dropped the minus sign of ${what}.`, `Here ${what} is negative, so the answer keeps the minus sign.`)] : [];
}
