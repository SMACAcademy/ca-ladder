/**
 * Shared pieces for the Q22 probability templates: people and settings, the convention sentences the
 * questions state, exact option formats (fractions in lowest terms, exact decimals, odds as ratios),
 * the builder that turns a correct value and a list of named slips into a four-option question, and
 * the small counting helpers that the `verify` functions use to work a question out by enumeration.
 */
import type { CommonError, Difficulty, McqQuestion, RichText, WorkingStep } from '@/content/types';
import { Fraction } from '@/engine/math/fraction';
import { formatRupees } from '@/engine/math/money';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';

export const TOPIC = 'Q22';

export type McqBody = Omit<McqQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

/** Static fields of a Q22 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const FAIR_COINS = 'The coins are fair, so each toss is equally likely to show a head or a tail.';
export const FAIR_DICE = 'The dice are fair six-sided dice, so each of the 36 ordered results is equally likely.';
export const FAIR_DIE = 'The die is a fair six-sided die.';
export const PACK =
  'A pack has 52 cards in four suits of 13: hearts and diamonds are red, clubs and spades are black. Each suit has an ace, the numbers 2 to 10, and the three face cards: jack, queen and king.';
export const SHUFFLED = 'The pack is well shuffled, so every card is equally likely to be drawn.';
export const AT_RANDOM = 'Every ball is equally likely to be drawn.';
export const NO_REPLACEMENT = 'A ball drawn is not put back.';
export const AS_FRACTION = 'Options are fractions in their lowest terms.';
export const INDEPENDENT = 'The attempts are independent of one another.';

// ---------------------------------------------------------------- people and settings

export const PEOPLE = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
  'Manoj', 'Ritu', 'Anil', 'Shalini', 'Rohan', 'Priya', 'Kiran', 'Ayesha', 'Vikram', 'Divya',
] as const;

export function person(rng: Rng): string {
  return rng.pick(PEOPLE);
}

/** `n` different people. */
export function people(rng: Rng, n: number): string[] {
  return rng.shuffle(PEOPLE).slice(0, n) as string[];
}

/** 'Meera', 'Meera and Arjun', 'Meera, Arjun and Farhan'. */
export function listing(xs: readonly string[]): string {
  if (xs.length <= 1) return xs.join('');
  return `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const rupees = (n: number) => formatRupees(n);
export const paise = (n: number) => formatRupees(n, { paise: true });

/** Indian digit grouping without the rupee sign. */
export const count = (n: number) => formatRupees(n).replace(/^-?₹ /, '');

// ---------------------------------------------------------------- exact numbers

export const frac = (n: number, d: number) => new Fraction(n, d);
export const ONE = frac(1, 1);
export const ZERO = frac(0, 1);

/** n choose r, exact for the small numbers used here (the engine's). */
export { choose } from '@/engine/math/counting';

/** A decimal given in a question (at most 4 places) as an exact fraction: 0.35 becomes 7/20. */
export function dec(x: number): Fraction {
  return frac(Math.round(x * 10000), 10000);
}

/** Sum of fractions. */
export const sum = (xs: Fraction[]) => xs.reduce((a, b) => a.add(b), ZERO);
/** Product of fractions. */
export const product = (xs: Fraction[]) => xs.reduce((a, b) => a.mul(b), ONE);

/** 'a/b' text of a fraction, or the whole number when the denominator is 1. */
export const fracText = (f: Fraction) => f.toString();

/** '15/36 = 5/12', or just '5/12' when the count ratio is already in lowest terms. */
export function ratio(n: number, d: number): string {
  const raw = `${n}/${d}`;
  const low = frac(n, d).toString();
  return low === raw ? raw : `${raw} = ${low}`;
}

/** Exact decimal text of `f` at `dp` places, or null when `f` does not end within `dp` places. */
export function exactDecimal(f: Fraction, dp: number): string | null {
  const scaled = f.numerator * 10 ** dp;
  if (scaled % f.denominator !== 0) return null;
  const units = scaled / f.denominator;
  const sign = units < 0 ? '-' : '';
  const digits = String(Math.abs(units)).padStart(dp + 1, '0');
  return dp === 0 ? `${sign}${digits}` : `${sign}${digits.slice(0, -dp)}.${digits.slice(-dp)}`;
}

/** A decimal such as '0.35' or '0.135' as an exact fraction; null when it is not one. */
export function parseDecimal(s: string): Fraction | null {
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s.trim());
  if (!m) return null;
  const places = (m[3] ?? '').length;
  const units = Number(`${m[2]}${m[3] ?? ''}`);
  return frac(m[1] === '-' ? -units : units, 10 ** places);
}

/** A fraction such as '5/36' (or a whole number) as an exact fraction; null when it is not one. */
export function parseFraction(s: string): Fraction | null {
  const m = /^(\d+)(?:\/(\d+))?$/.exec(s.trim());
  if (!m) return null;
  const d = Number(m[2] ?? '1');
  return d === 0 ? null : frac(Number(m[1]), d);
}

/** Odds such as '3:5' read as the fraction 3/5; null when it is not a ratio. */
export function parseRatio(s: string): Fraction | null {
  const m = /^(\d+):(\d+)$/.exec(s.trim());
  return m && Number(m[2]) !== 0 ? frac(Number(m[1]), Number(m[2])) : null;
}

/** First decimal number in a text, such as '0.35' in 'P(A) = 0.35'. */
export function firstNumber(s: string | undefined): number {
  const m = /-?\d[\d,]*(\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

// ---------------------------------------------------------------- option formats

/** How the options of one question are written; every option uses the same format. */
export interface Show {
  /** The option text for a value, or null when the value cannot be written exactly this way. */
  text(f: Fraction): string | null;
  /** The value an option text stands for, or null. */
  parse(s: string): Fraction | null;
}

export const FRACTION: Show = {
  text: (f) => (f.numerator < 0 ? null : fracText(f)),
  parse: parseFraction,
};

/** Exact decimals at `dp` places: '0.35', '0.135'. */
export function decimals(dp: number): Show {
  return { text: (f) => exactDecimal(f, dp), parse: parseDecimal };
}

/** Odds written a:b in lowest terms, from the fraction a/b. */
export const RATIO: Show = {
  text: (f) => (f.numerator <= 0 ? null : `${f.numerator}:${f.denominator}`),
  parse: parseRatio,
};

/** Percentages at two decimals: '3.45%'. */
export const PERCENT2: Show = {
  text: (f) => {
    const t = exactDecimal(f, 2);
    return t === null || f.numerator < 0 ? null : `${t}%`;
  },
  parse: (s) => (s.endsWith('%') ? parseDecimal(s.slice(0, -1)) : null),
};

/** Expected gain in rupees and paise, as 'A gain of ₹ 1.50', 'A loss of ₹ 0.75' or 'No gain or loss'. */
export const GAIN: Show = {
  text: (f) => {
    const t = exactDecimal(f, 2);
    if (t === null) return null;
    if (f.numerator === 0) return 'No gain or loss';
    return f.numerator > 0 ? `A gain of ${paise(f.toNumber())}` : `A loss of ${paise(-f.toNumber())}`;
  },
  parse: (s) => {
    if (s === 'No gain or loss') return ZERO;
    const m = /^A (gain|loss) of ₹ ([\d,]+\.\d{2})$/.exec(s);
    if (!m) return null;
    const v = parseDecimal((m[2] ?? '').replace(/,/g, ''));
    return v === null ? null : m[1] === 'loss' ? ZERO.sub(v) : v;
  },
};

/** Plain numbers at `dp` places for expectations and variances: '3.45', '12'. */
export function plain(dp: number): Show {
  return decimals(dp);
}

// ---------------------------------------------------------------- builders

export function err<V>(value: V, mistake: string, why: string, key?: true): CommonError<V> {
  return key ? { value, mistake, why, key } : { value, mistake, why };
}

interface BodyParts {
  prompt: RichText;
  conventions: string[];
  hints: string[];
  working: WorkingStep[];
  explanation: string;
}

/**
 * A four-option question whose options are exact values written in one format. A slip is dropped
 * when it equals the answer, cannot be written exactly in the format, repeats an earlier value (a
 * key slip wins), or, for a probability, lies outside 0 to 1 (a wrong option is never 0 or 1). Null,
 * so the seed is rejected, when the answer cannot be written, the key slip is dropped or fewer than
 * two other slips remain. The two plain slips are chosen so the answer's place among the sorted
 * options is drawn evenly from the places this pool allows.
 */
export function fractionMcq(
  rng: Rng,
  p: BodyParts & { answer: Fraction; errors: CommonError<Fraction>[]; show: Show; probability?: boolean },
): McqBody | null {
  const answerText = p.show.text(p.answer);
  if (answerText === null) return null;
  const isProbability = p.probability !== false;
  if (isProbability && (p.answer.numerator <= 0 || p.answer.toNumber() > 1)) return null;

  const kept: CommonError<Fraction>[] = [];
  const texts: string[] = [];
  for (const e of p.errors) {
    const t = p.show.text(e.value);
    const v = e.value.toNumber();
    const fits = t !== null && t !== answerText && !e.value.eq(p.answer) && (!isProbability || (v > 0 && v < 1));
    if (!fits) {
      if (e.key === true) return null;
      continue;
    }
    const at = texts.indexOf(t);
    if (at === -1) {
      kept.push(e);
      texts.push(t);
    } else if (e.key === true && kept[at]?.key !== true) {
      kept[at] = e;
    }
  }
  const key = kept.find((e) => e.key === true);
  if (key === undefined) return null;
  const plainSlips = kept.filter((e) => e.key !== true);
  if (plainSlips.length < 2) return null;

  const answer = p.answer.toNumber();
  const pairs: [number, number][] = [];
  for (let i = 0; i < plainSlips.length; i++) for (let j = i + 1; j < plainSlips.length; j++) pairs.push([i, j]);
  const rankOf = ([i, j]: [number, number]) =>
    [key, plainSlips[i], plainSlips[j]].filter((e) => (e?.value.toNumber() ?? 0) < answer).length;
  const ranks = [...new Set(pairs.map(rankOf))].sort();
  const rank = rng.pick(ranks);
  const [i, j] = rng.pick(pairs.filter((pair) => rankOf(pair) === rank));
  const shown = [key, plainSlips[i], plainSlips[j]] as CommonError<Fraction>[];

  const built = mcqFromErrors(
    rng,
    answerText,
    shown.map((e) => ({ ...e, value: p.show.text(e.value) as string })),
  );
  return {
    prompt: p.prompt,
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    options: built.options,
    answer: built.answer,
    errors: built.errors,
  };
}

/**
 * A four-option question whose options are statements. Null when the key slip equals the correct
 * text or fewer than three distinct wrong texts are available.
 */
export function textMcq(rng: Rng, p: BodyParts & { correct: string; errors: CommonError<string>[] }): McqBody | null {
  if (p.errors.some((e) => e.key === true && e.value === p.correct)) return null;
  const wrong = new Set(p.errors.filter((e) => e.value !== p.correct).map((e) => e.value));
  if (wrong.size < 3 || !p.errors.some((e) => e.key === true && e.value !== p.correct)) return null;
  const built = mcqFromErrors(rng, p.correct, p.errors);
  return {
    prompt: p.prompt,
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    options: built.options,
    answer: built.answer,
    errors: built.errors,
  };
}

/**
 * Wrap a generator so one attempt draws fresh numbers up to `tries` times and keeps the first
 * question that passes the option rules.
 */
export function withRetries<T>(build: (rng: Rng) => T | null, tries = 12): (rng: Rng) => T | null {
  return (rng) => {
    for (let i = 0; i < tries; i++) {
      const out = build(rng);
      if (out !== null) return out;
    }
    return null;
  };
}

// ---------------------------------------------------------------- readers for verify

export const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

/** True when the answer option is exactly `value` in format `show`, and no other option is. */
export function showsExactly(q: McqQuestion, show: Show, value: Fraction): boolean {
  const hits = q.options.filter((o) => {
    const v = show.parse(o.text);
    return v !== null && v.eq(value);
  });
  return hits.length === 1 && hits[0]?.id === q.answer;
}

/** Cells of row `r` of table `t`. */
export function cellsOf(q: McqQuestion, r = 0, t = 0): string[] {
  return q.prompt.tables?.[t]?.rows[r] ?? [];
}

/** A cell such as '0.35', '3/10' or '35%' as an exact fraction (percent cells become hundredths). */
export function cellValue(s: string | undefined): Fraction | null {
  const text = (s ?? '').trim();
  if (text.endsWith('%')) {
    const v = parseDecimal(text.slice(0, -1));
    return v === null ? null : v.div(frac(100, 1));
  }
  return parseDecimal(text) ?? parseFraction(text);
}

// ---------------------------------------------------------------- counting helpers for verify

/** Every ordered sequence of `n` tosses, each 'H' or 'T'. */
export function tossSequences(n: number): string[] {
  let out = [''];
  for (let i = 0; i < n; i++) out = out.flatMap((s) => [`${s}H`, `${s}T`]);
  return out;
}

/** The 36 ordered results of two dice. */
export function dicePairs(): [number, number][] {
  const out: [number, number][] = [];
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) out.push([a, b]);
  return out;
}

export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
/** Ranks 1 (ace) to 13 (king); 11 jack, 12 queen. */
export interface Card {
  rank: number;
  suit: Suit;
}

/** The 52 cards of a pack. */
export function deck(): Card[] {
  return SUITS.flatMap((suit) => Array.from({ length: 13 }, (_, i) => ({ rank: i + 1, suit })));
}

export const isRed = (c: Card) => c.suit === 'hearts' || c.suit === 'diamonds';
export const isFace = (c: Card) => c.rank >= 11;

/** Fraction of `items` that satisfy `ok`. */
export function share<T>(items: readonly T[], ok: (x: T) => boolean): Fraction {
  return frac(items.filter(ok).length, items.length);
}

/** Every ordered draw of `k` different items from `items`, without replacement. */
export function orderedDraws<T>(items: readonly T[], k: number): T[][] {
  if (k === 0) return [[]];
  const out: T[][] = [];
  items.forEach((x, i) => {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const tail of orderedDraws(rest, k - 1)) out.push([x, ...tail]);
  });
  return out;
}

/** Every unordered choice of `k` different positions from 0 to n − 1. */
export function subsets(n: number, k: number): number[][] {
  const out: number[][] = [];
  const walk = (start: number, acc: number[]) => {
    if (acc.length === k) {
      out.push(acc);
      return;
    }
    for (let i = start; i < n; i++) walk(i + 1, [...acc, i]);
  };
  walk(0, []);
  return out;
}

/** Labelled balls: `counts` of each colour, in order, as a list of colour names. */
export function balls(counts: [string, number][]): string[] {
  return counts.flatMap(([colour, n]) => Array.from({ length: n }, () => colour));
}

/**
 * Probability that a set of independent people each succeed or fail, found by laying out a grid of
 * equally likely cells: person i succeeds in numerator_i of denominator_i columns. `event` is given
 * each pattern of successes.
 */
export function gridProbability(ps: Fraction[], event: (successes: boolean[]) => boolean): Fraction {
  let cells = 0;
  let hits = 0;
  const walk = (i: number, acc: boolean[]) => {
    if (i === ps.length) {
      cells += 1;
      if (event(acc)) hits += 1;
      return;
    }
    const p = ps[i] as Fraction;
    for (let c = 0; c < p.denominator; c++) walk(i + 1, [...acc, c < p.numerator]);
  };
  walk(0, []);
  return frac(hits, cells);
}

/** A fraction such as '2/3' or '1/4' written in a prompt after `label` and ' is '. */
export function fractionAfter(text: string, label: string): Fraction | null {
  const at = text.indexOf(label);
  if (at === -1) return null;
  const m = /(\d+)\/(\d+)/.exec(text.slice(at + label.length));
  return m ? frac(Number(m[1]), Number(m[2])) : null;
}
