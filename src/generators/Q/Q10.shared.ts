/**
 * Shared pieces for the Q10 progression templates: template metadata, the convention sentences the
 * questions state, signed and fraction formats, ordinals, people, and readers for `verify`. The
 * option builders come from `shared/objective`, as for every Paper 3 topic.
 */
import type { CommonError, Difficulty, McqQuestion } from '@/content/types';
import type { FigureFormat, OptionFormat } from '../shared/objective';
import { count } from '../shared/objective';
import type { Rng } from '../rng';

export {
  COUNT,
  RUPEES,
  answerText,
  cellsOf,
  count,
  err,
  figureMcq,
  near,
  numericMcq,
  readNumber,
  roundSafe,
  shows,
  textMcq,
  withRetries,
  type McqBody,
} from '../shared/objective';
export { PEOPLE, TOWNS, TRADERS, person, rupees } from './Q05.shared';

export const TOPIC = 'Q10';

/** Static fields of a Q10 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const AP_RULE = 'The progression is arithmetic: each term is the one before it plus the same common difference.';
export const GP_RULE = 'The progression is geometric: each term is the one before it times the same common ratio.';
export const TERMS_CONTINUE = 'The terms shown continue in the same pattern.';
export const FOR_EVER = 'The terms go on for ever.';
export const POSITIVE_X = 'x is a positive real number.';

// ---------------------------------------------------------------- numbers as shown

/** A whole number with Indian grouping and a true minus sign: −1,250. */
export const signed = (n: number) => (n < 0 ? `−${count(-n)}` : count(n));

/** '5, 9, 13, 17, …': the first terms of a progression. */
export const seqText = (terms: readonly number[]) => `${terms.map(signed).join(', ')}, …`;

/** '1st', '2nd', '3rd', '11th', '22nd'. */
export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  const unit = n % 10;
  return `${n}${unit === 1 ? 'st' : unit === 2 ? 'nd' : unit === 3 ? 'rd' : 'th'}`;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}

export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

/** A fraction p/q in lowest terms, with a true minus sign; a whole number when q divides p. */
export function frac(p: number, q: number): string {
  if (q === 0) throw new RangeError('frac needs a non-zero denominator');
  const g = gcd(p, q);
  let num = p / g;
  let den = q / g;
  if (den < 0) [num, den] = [-num, -den];
  const sign = num < 0 ? '−' : '';
  return den === 1 ? `${sign}${Math.abs(num)}` : `${sign}${Math.abs(num)}/${den}`;
}

/** A signed whole-number option format (terms of a progression can be negative). */
export const SIGNED: FigureFormat = {
  dp: 0,
  text: signed,
  signed: true,
  roundingNote: 'Figures in the options are rounded to the nearest whole number.',
};

export const METRES: OptionFormat = {
  dp: 0,
  text: (n) => `${count(n)} m`,
  roundingNote: 'Lengths in the options are rounded to the nearest whole number.',
};

export const SQ_METRES: OptionFormat = {
  dp: 0,
  text: (n) => `${count(n)} sq m`,
  roundingNote: 'Areas in the options are rounded to the nearest whole number.',
};

// ---------------------------------------------------------------- readers for verify

/** Every signed number in a text, in order: '5, −3, 1,250' gives [5, −3, 1250]. Fractions read as one number. */
export function numbersIn(s: string): number[] {
  return [...s.matchAll(/([−-]?)(\d[\d,]*(?:\.\d+)?)(?:\/(\d+))?/g)].map((m) => {
    const v = Number((m[2] ?? '').replace(/,/g, '')) / (m[3] === undefined ? 1 : Number(m[3]));
    return m[1] === '' ? v : -v;
  });
}

/** The first signed number (or fraction) in a text, or NaN. */
export const readSigned = (s: string | undefined) => numbersIn(s ?? '')[0] ?? NaN;

/** The value of the option marked as the answer. */
export function answerValue(q: McqQuestion): number {
  return readSigned(q.options.find((o) => o.id === q.answer)?.text);
}

/** Pick uniformly among the items that satisfy `ok`, or null when none do. */
export function pickWhere<T>(rng: Rng, xs: readonly T[], ok: (x: T) => boolean): T | null {
  const fit = xs.filter(ok);
  return fit.length === 0 ? null : rng.pick(fit);
}

/** The terms printed before '…' in a text, such as '5, 9, 13, …' or '3 + 6 + 12 + …'. */
export function seqIn(s: string): number[] {
  const m = /((?:[−-]?\d+(?:,\d{2,3})*(?:\.\d+)?(?:, | \+ ))+)…/.exec(s);
  return m ? numbersIn((m[1] ?? '').replace(/ \+ /g, ', ')) : [];
}

/**
 * Keep only the slips whose value is a whole number, so that a question with a whole answer shows
 * exact wrong options rather than rounded ones. When the key slip is not whole it is dropped too,
 * and the option builder then rejects the numbers so that fresh ones are drawn.
 */
export function wholeSlips(errors: CommonError<number>[]): CommonError<number>[] {
  return errors.filter((e) => Math.abs(e.value - Math.round(e.value)) < 1e-9);
}
