/**
 * Shared MCQ machinery for the objective papers (Papers 3 and 4): option formats, the builders that
 * turn a correct value and a list of named slips into a four-option question, and readers that pull
 * figures back out of a question for `verify`. Every Quantitative Aptitude and Economics topic, and
 * the multiple-choice questions of some Accounts topics, build on this module.
 */
import type { CommonError, McqQuestion, RichText, WorkingStep } from '@/content/types';
import { formatRupees, roundTo } from '@/engine/math/money';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';

export type McqBody = Omit<McqQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

/** Indian digit grouping without the rupee sign: 125000 becomes '1,25,000'. */
export const count = (n: number) => formatRupees(n).replace(/^-?₹ /, '');

/**
 * Wrap a generator so one attempt draws fresh numbers up to `tries` times and keeps the first
 * question that passes the option rules (gap, ten-times cap, three slips), like picking from a
 * list of workable numbers.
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

/** Round to `dp` places, or null when the value sits so close to a half that the rounding is unsafe. */
export function roundSafe(x: number, dp: number, margin = 0.02): number | null {
  if (!Number.isFinite(x)) return null;
  const scaled = Math.abs(x) * 10 ** dp;
  const frac = scaled - Math.floor(scaled);
  if (Math.abs(frac - 0.5) < margin) return null;
  return roundTo(x, dp);
}

export const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol;

// ---------------------------------------------------------------- option formats

export interface OptionFormat {
  /** Decimals shown on every option of a question. */
  dp: number;
  text(n: number): string;
  /** Sentence added to the conventions when a shown option had to be rounded. */
  roundingNote: string;
}

export const RUPEES: OptionFormat = {
  dp: 0,
  text: (n) => formatRupees(n),
  roundingNote: 'Amounts in the options are rounded to the nearest rupee.',
};

export const COUNT: OptionFormat = {
  dp: 0,
  text: (n) => count(n),
  roundingNote: 'Figures in the options are rounded to the nearest whole number.',
};

export const PERCENT: OptionFormat = {
  dp: 2,
  text: (n) => `${roundTo(n, 2).toFixed(2)}%`,
  roundingNote: 'Rates in the options are rounded to two decimal places.',
};

export const YEARS: OptionFormat = {
  dp: 1,
  text: (n) => `${roundTo(n, 1).toFixed(1)} years`,
  roundingNote: 'Times in the options are rounded to one decimal place.',
};

const ROUNDING_STATED = /nearest rupee|nearest whole|decimal place/;

/** Smallest distance allowed between the answer and a wrong option: two display units or 0.5% of the answer. */
export function minimumGap(answer: number, dp: number, extra = 0): number {
  return Math.max(extra, 2 * 10 ** -dp, 0.005 * Math.abs(answer));
}

/** A wrong option is believable when it is within ten times the answer either way (zero answers and ₹ 0 slips excepted). */
export function withinTenTimes(value: number, answer: number): boolean {
  return answer === 0 || value === 0 || (value <= 10 * answer && value >= answer / 10);
}

// ---------------------------------------------------------------- builders

/**
 * Round as an option shows it. The value is first taken to six more places, so a figure that is an
 * exact half on paper (₹ 4,90,647.50) but a hair below it in binary still rounds up, as by hand.
 */
export function asShown(v: number, dp: number): number {
  return roundTo(roundTo(v, dp + 6), dp);
}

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
 * A four-option question whose options are figures, all shown at the format's decimals. Each slip's
 * value is rounded as the options show it. A slip is dropped when it is negative (or zero, unless
 * `allowZero`), repeats an earlier value (a key slip wins), sits closer to the answer than
 * `minimumGap`, or lies outside ten times the answer either way. The three wrong options shown are
 * also kept `minimumGap` apart from one another. Null, so the seed is rejected, when the key slip
 * is dropped or fewer than three slips remain. When a shown slip had to be rounded
 * and the question states no rounding, the format's rounding note is added to the conventions.
 */
export function numericMcq(
  rng: Rng,
  p: BodyParts & {
    answer: number;
    errors: CommonError<number>[];
    format: OptionFormat;
    allowZero?: boolean;
    /** A wider minimum gap than the default, for answers that carry their own rounding. */
    minGap?: number;
  },
): McqBody | null {
  const f = p.format;
  const answer = asShown(p.answer, f.dp);
  const usable = (v: number) => Number.isFinite(v) && (v > 0 || (v === 0 && p.allowZero === true));
  if (!usable(answer)) return null;
  const gap = minimumGap(answer, f.dp, p.minGap);

  const kept: { e: CommonError<number>; rounded: boolean }[] = [];
  for (const e of p.errors) {
    const value = asShown(e.value, f.dp);
    const fits = usable(value) && Math.abs(value - answer) >= gap - 1e-9 && withinTenTimes(value, answer);
    if (!fits) {
      if (e.key === true) return null;
      continue;
    }
    const item = { e: { ...e, value }, rounded: Math.abs(value - e.value) > 1e-9 };
    const at = kept.findIndex((k) => Math.abs(k.e.value - value) < 1e-9);
    if (at === -1) kept.push(item);
    else if (e.key === true && kept[at]?.e.key !== true) kept[at] = item;
  }
  const key = kept.find((k) => k.e.key === true);
  if (key === undefined) return null;
  const apart = (a: number, b: number) => Math.abs(a - b) >= gap - 1e-9;
  const plain = kept.filter((k) => k.e.key !== true && apart(k.e.value, key.e.value));
  if (plain.length < 2) return null;

  // Choose the two plain slips so the answer's place among the sorted options is drawn evenly from
  // the places this pool allows, rather than always landing in the same place.
  const pairs: [number, number][] = [];
  for (let i = 0; i < plain.length; i++) {
    for (let j = i + 1; j < plain.length; j++) {
      if (apart(plain[i]?.e.value ?? 0, plain[j]?.e.value ?? 0)) pairs.push([i, j]);
    }
  }
  if (pairs.length === 0) return null;
  const rankOf = ([i, j]: [number, number]) =>
    [key, plain[i], plain[j]].filter((k) => (k?.e.value ?? 0) < answer).length;
  const ranks = [...new Set(pairs.map(rankOf))].sort();
  const rank = rng.pick(ranks);
  const [i, j] = rng.pick(pairs.filter((pair) => rankOf(pair) === rank));
  const shownSlips = [key, plain[i], plain[j]] as typeof kept;

  const rounded = new Map<string, boolean>(shownSlips.map((k) => [f.text(k.e.value), k.rounded]));
  const built = mcqFromErrors(
    rng,
    f.text(answer),
    shownSlips.map((k) => ({ ...k.e, value: f.text(k.e.value) })),
  );
  const conventions = [...p.conventions];
  if (built.options.some((o) => rounded.get(o.text) === true) && !conventions.some((c) => ROUNDING_STATED.test(c))) {
    conventions.push(f.roundingNote);
  }

  return {
    prompt: p.prompt,
    conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    options: built.options,
    answer: built.answer,
    errors: built.errors,
  };
}

/** The format of every option of a `figureMcq` question. */
export interface FigureFormat {
  dp: number;
  text(n: number): string;
  /** Allow zero and negative values among the options (signed elasticities and changes). */
  signed: boolean;
  roundingNote?: string;
}

/**
 * A four-option question whose options are figures in one format. Each slip is rounded as shown.
 * A slip is dropped when it is not finite, is not positive (unless the format is signed), sits
 * closer to the answer than two display units or 0.5% of the answer, or is more than ten times the
 * answer's size either way. The three wrong options are kept the same distance apart. Null, so the
 * seed is rejected, when the key slip is dropped or fewer than three slips remain. The answer's
 * place among the sorted options is drawn from the places the pool allows.
 */
export function figureMcq(
  rng: Rng,
  p: BodyParts & { answer: number; errors: CommonError<number>[]; format: FigureFormat },
): McqBody | null {
  const f = p.format;
  const answer = asShown(p.answer, f.dp);
  const usable = (v: number) => Number.isFinite(v) && (f.signed || v > 0);
  if (!usable(answer) || answer === 0) return null;
  const size = Math.abs(answer);
  const gap = Math.max(2 * 10 ** -f.dp, 0.005 * size);
  const believable = (v: number) => Math.abs(v) <= 10 * size && Math.abs(v) >= size / 10;

  const kept: { e: CommonError<number>; rounded: boolean }[] = [];
  for (const e of p.errors) {
    const value = asShown(e.value, f.dp);
    const fits = usable(value) && Math.abs(value - answer) >= gap - 1e-9 && believable(value);
    if (!fits) {
      if (e.key === true) return null;
      continue;
    }
    const item = { e: { ...e, value }, rounded: Math.abs(value - e.value) > 1e-9 };
    const at = kept.findIndex((k) => Math.abs(k.e.value - value) < 1e-9);
    if (at === -1) kept.push(item);
    else if (e.key === true && kept[at]?.e.key !== true) kept[at] = item;
  }
  const key = kept.find((k) => k.e.key === true);
  if (key === undefined) return null;
  const apart = (a: number, b: number) => Math.abs(a - b) >= gap - 1e-9;
  const plain = kept.filter((k) => k.e.key !== true && apart(k.e.value, key.e.value));
  const pairs: [number, number][] = [];
  for (let i = 0; i < plain.length; i++) {
    for (let j = i + 1; j < plain.length; j++) {
      if (apart(plain[i]?.e.value ?? 0, plain[j]?.e.value ?? 0)) pairs.push([i, j]);
    }
  }
  if (pairs.length === 0) return null;
  const rankOf = ([i, j]: [number, number]) => [key, plain[i], plain[j]].filter((k) => (k?.e.value ?? 0) < answer).length;
  const ranks = [...new Set(pairs.map(rankOf))].sort();
  const rank = rng.pick(ranks);
  const [i, j] = rng.pick(pairs.filter((pair) => rankOf(pair) === rank));
  const shown = [key, plain[i], plain[j]] as typeof kept;

  const built = mcqFromErrors(
    rng,
    f.text(answer),
    shown.map((k) => ({ ...k.e, value: f.text(k.e.value) })),
  );
  const conventions = [...p.conventions];
  const note = f.roundingNote;
  if (note !== undefined && shown.some((k) => k.rounded) && !conventions.includes(note)) conventions.push(note);
  return {
    prompt: p.prompt,
    conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    options: built.options,
    answer: built.answer,
    errors: built.errors,
  };
}

/**
 * A four-option question whose options are words, expressions or ratios. Null when the key slip
 * equals the correct text or fewer than three distinct wrong texts are available.
 */
export function textMcq(rng: Rng, p: BodyParts & { correct: string; errors: CommonError<string>[] }): McqBody | null {
  if (p.errors.some((e) => e.key === true && e.value === p.correct)) return null;
  const wrong = new Set(p.errors.filter((e) => e.value !== p.correct).map((e) => e.value));
  if (wrong.size < 3 || !p.errors.some((e) => e.key === true)) return null;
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

// ---------------------------------------------------------------- readers for verify

/** First number in a string such as '₹ 1,20,000', '7.5% a year', '18 months' or '10.25%'. */
export function readNumber(s: string | undefined): number {
  const m = /\d[\d,]*(\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

/** Every amount written as '₹ 1,20,000' in a string, in order. */
export function rupeesIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+(\.\d+)?)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

/** Cells of row `r` of table `t`. */
export function cellsOf(q: McqQuestion, r = 0, t = 0): string[] {
  return q.prompt.tables?.[t]?.rows[r] ?? [];
}

/** Cells of row `r` of table `t`, read as numbers. */
export function rowNumbers(q: McqQuestion, r = 0, t = 0): number[] {
  return cellsOf(q, r, t).map(readNumber);
}

export const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

/** True when the answer option shows `value` at the decimals it is printed with. */
export function shows(q: McqQuestion, value: number): boolean {
  const text = answerText(q);
  const m = /\d[\d,]*(?:\.(\d+))?/.exec(text);
  if (!m || !Number.isFinite(value)) return false;
  const dp = (m[1] ?? '').length;
  return Math.abs(Number(m[0].replace(/,/g, '')) - roundTo(value, dp)) < 1e-9;
}
