/**
 * Shared pieces for the Q12 limits and continuity templates: metadata, convention sentences, the
 * way expressions and limits are printed, and the option builder for exact values. Every question
 * is a one-mark, four-option MCQ whose wrong options are named slips on exact values.
 */
import type { CommonError, Difficulty } from '@/content/types';
import { Fraction } from '@/engine/math/fraction';
import { textMcq, type McqBody } from '../shared/objective';
import type { Rng } from '../rng';

export { err, textMcq, withRetries, type McqBody } from '../shared/objective';
export { Fraction };

export const TOPIC = 'Q12';

/** Static fields of a Q12 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const NO_LIMIT = 'The limit does not exist';
export const FINITE = 'A limit exists only when it is one finite number, the same from both sides.';
export const SIDES = 'x→a⁻ means x comes to a from values below a; x→a⁺ means from values above a.';
export const NATURAL = 'log_e is the natural logarithm, to the base e.';
export const ROOT = '√ means the positive square root.';
export const AS_WRITTEN = 'A function is taken exactly as written: it has no value where its formula cannot be worked out.';

// ---------------------------------------------------------------- printing

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** The whole number `n` in superscript digits. */
export const sup = (n: number) => [...String(n)].map((d) => SUP[Number(d)] ?? '').join('');

/** A signed whole number with a true minus sign. */
export const int = (n: number) => (n < 0 ? `−${-n}` : `${n}`);

/** An exact value as an option shows it: '4', '−4', '3/8', '−3/8'. */
export const val = (f: Fraction) =>
  f.numerator < 0 ? `−${-f.numerator}${f.denominator === 1 ? '' : `/${f.denominator}`}` : f.toString();

/** A polynomial from its coefficients, highest power first: [2, −3, 1] prints 2x² − 3x + 1. */
export function poly(coefficients: number[], v = 'x'): string {
  const top = coefficients.length - 1;
  let out = '';
  coefficients.forEach((c, i) => {
    if (c === 0) return;
    const power = top - i;
    const size = Math.abs(c);
    const body = power === 0 ? `${size}` : `${size === 1 ? '' : size}${v}${power === 1 ? '' : sup(power)}`;
    if (out === '') out = c < 0 ? `−${body}` : body;
    else out += c < 0 ? ` − ${body}` : ` + ${body}`;
  });
  return out === '' ? '0' : out;
}

/** The limit as printed: 'lim x→3 (x² − 9)/(x − 3)'. `side` is '', '⁻' or '⁺'; `at` may be '∞'. */
export const lim = (at: number | string, expr: string, side = '', v = 'x') =>
  `lim ${v}→${typeof at === 'number' ? int(at) : at}${side} ${expr}`;

/** e raised to a whole number or fraction: 'e³' is avoided so that every index reads alike: e^3. */
export function ePow(index: Fraction): string {
  if (index.eq(new Fraction(1, 1))) return 'e';
  if (index.denominator === 1 && index.numerator > 0) return `e^${index.numerator}`;
  return `e^(${val(index)})`;
}

// ---------------------------------------------------------------- options

export const whole = (n: number) => new Fraction(n, 1);

/** 'n/d = 3/2' when the fraction reduces, and just 'n/d' when it is already in lowest terms. */
export const reduced = (n: number, d: number, f: Fraction) => {
  const raw = `${int(n)}/${int(d)}`;
  return raw === val(f) ? raw : `${raw} = ${val(f)}`;
};

/** A multiple of a letter: 'a' for 1, otherwise '3a'. */
export const times = (n: number, letter: string) => `${n === 1 ? '' : n}${letter}`;

/** n/d as an exact value; null when d is 0, so the slip is dropped. */
export const fr = (n: number, d = 1): Fraction | null => (d === 0 ? null : new Fraction(n, d));

type Shown = Fraction | string;
type Slip = CommonError<Shown | null>;

export const show = (v: Shown) => (typeof v === 'string' ? v : val(v));

interface Parts {
  prompt: McqBody['prompt'];
  conventions: string[];
  hints: string[];
  working: McqBody['working'];
  explanation: string;
}

/**
 * A question whose options are exact values or short texts. A slip is dropped when it has no value
 * or shows the same as the answer. Null, so the seed is drawn again, when the key slip goes or
 * fewer than three different slips stay.
 */
export function exactMcq(rng: Rng, p: Parts & { answer: Shown; errors: Slip[] }): McqBody | null {
  const { answer, errors, ...rest } = p;
  const correct = show(answer);
  const key = errors.find((e) => e.key === true);
  if (key === undefined || key.value === null || show(key.value) === correct) return null;
  const slips = errors.flatMap((e) =>
    e.value === null || show(e.value) === correct ? [] : [{ ...e, value: show(e.value) }],
  );
  return textMcq(rng, { ...rest, correct, errors: slips });
}
