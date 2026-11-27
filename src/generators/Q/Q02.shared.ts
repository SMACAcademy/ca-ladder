/**
 * Shared pieces for the Q02 indices and logarithms templates: template metadata, the convention
 * sentences, the way powers, surds and logarithms are written, and the option builders for exact
 * values and powers. Every question is a one-mark, four-option MCQ whose wrong options are named
 * slips on exact values; the general builders come from `shared/objective`.
 */
import type { CommonError, Difficulty, McqQuestion } from '@/content/types';
import { Fraction } from '@/engine/math/fraction';
import { answerText, textMcq, type McqBody } from '../shared/objective';
import type { Rng } from '../rng';

export {
  answerText,
  err,
  near,
  numericMcq,
  roundSafe,
  textMcq,
  withRetries,
  type McqBody,
  type OptionFormat,
} from '../shared/objective';
export { Fraction };

export const TOPIC = 'Q02';

/** Static fields of a Q02 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const BASE_10 = 'A logarithm with no base written is to base 10.';
export const POSITIVE = 'Every letter stands for a positive number other than 1.';
export const BAR =
  'A negative characteristic is written out: −2 + 0.6000 has characteristic −2 and mantissa 0.6000. Logarithm tables show the same thing with a bar over the 2. The mantissa is never negative.';
/** For a question that prints only logarithms to numeric bases and has no letter in it. */
export const BASE_SHOWN = 'Each logarithm is to the base shown.';
export const USE_GIVEN = 'Use the logarithm values given in the question.';

// ---------------------------------------------------------------- writing powers

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const SUB = '₀₁₂₃₄₅₆₇₈₉';

/** The integer `n` in superscript digits. */
export function sup(n: number): string {
  const digits = [...String(Math.abs(n))].map((d) => SUP[Number(d)] ?? '').join('');
  return n < 0 ? `⁻${digits}` : digits;
}

/** The whole number `n` in subscript digits. */
export const sub = (n: number) => [...String(n)].map((d) => SUB[Number(d)] ?? '').join('');

/** Superscript text back to a number; NaN when the text has other characters. */
export function unsup(s: string): number {
  const neg = s.startsWith('⁻');
  const body = neg ? s.slice(1) : s;
  if (body === '') return NaN;
  let v = 0;
  for (const c of body) {
    const d = SUP.indexOf(c);
    if (d < 0) return NaN;
    v = v * 10 + d;
  }
  return neg ? -v : v;
}

/** Subscript text back to a number; 10 when empty, as a logarithm with no base written. */
export function unsub(s: string): number {
  if (s === '') return 10;
  let v = 0;
  for (const c of s) {
    const d = SUB.indexOf(c);
    if (d < 0) return NaN;
    v = v * 10 + d;
  }
  return v;
}

/** An exact value as an option shows it: '4', '−4', '3/8', '−3/8'. */
export const val = (f: Fraction) =>
  f.numerator < 0 ? `−${-f.numerator}${f.denominator === 1 ? '' : `/${f.denominator}`}` : f.toString();

/** A text written by `val` back to a fraction, or null. */
export function readVal(s: string): Fraction | null {
  const m = /^(−?)(\d+)(?:\/(\d+))?$/.exec(s);
  if (!m) return null;
  const n = Number(m[2]) * (m[1] === '' ? 1 : -1);
  return new Fraction(n, Number(m[3] ?? 1));
}

/** 'x⁵', '2⁻³', '8^(2/3)', with an index of 1 left off and an index of 0 written. */
export function pow(base: string | number, index: Fraction | number): string {
  const f = typeof index === 'number' ? new Fraction(index, 1) : index;
  if (f.denominator !== 1) return `${base}^(${val(f)})`;
  return f.numerator === 1 ? `${base}` : `${base}${sup(f.numerator)}`;
}

/** The base and index of a text written by `pow`. */
export function readPow(s: string): { base: string; index: Fraction } | null {
  const fr = /^(.+)\^\((−?\d+\/\d+)\)$/.exec(s);
  if (fr) {
    const f = readVal(fr[2] ?? '');
    return f && { base: fr[1] ?? '', index: f };
  }
  const m = /^(.*?)([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/.exec(s);
  if (m) return { base: m[1] ?? '', index: new Fraction(unsup(m[2] ?? ''), 1) };
  return s === '' ? null : { base: s, index: new Fraction(1, 1) };
}

/** A logarithm as printed: 'log₂ 64', or 'log 64' for base 10. */
export const logOf = (base: number, arg: string | number) => `log${base === 10 ? '' : sub(base)} ${arg}`;

/** The base and the number of every logarithm in a text written by `logOf`. */
export function logsIn(text: string): { base: number; arg: number }[] {
  return [...text.matchAll(/log([₀-₉]*) (\(1\/[\d]+\)|[\d.]*\d)/g)].map((m) => {
    const raw = m[2] ?? '';
    const arg = raw.startsWith('(') ? 1 / Number(raw.slice(3, -1)) : Number(raw);
    return { base: unsub(m[1] ?? ''), arg };
  });
}

// ---------------------------------------------------------------- exact values

export const whole = (n: number) => new Fraction(n, 1);
export const frac = (n: number, d: number) => new Fraction(n, d);

/** The answer option read as an exact value, or null. */
export const answerVal = (q: McqQuestion) => readVal(answerText(q));

/** True when the answer option is the float `v`, to a tiny tolerance. */
export function answerIs(q: McqQuestion, v: number): boolean {
  const a = answerVal(q);
  return a !== null && Math.abs(a.toNumber() - v) < 1e-7 * Math.max(1, Math.abs(v));
}

interface Parts {
  prompt: McqBody['prompt'];
  conventions: string[];
  hints: string[];
  working: McqBody['working'];
  explanation: string;
}

type Slip = CommonError<Fraction | null>;

/** The usable slips as option texts; null when the key slip has gone. */
function kept(slips: Slip[], answer: Fraction, text: (f: Fraction) => string): CommonError<string>[] | null {
  const key = slips.find((e) => e.key === true);
  if (key === undefined || key.value === null || key.value.eq(answer)) return null;
  return slips.flatMap((e) => (e.value === null || e.value.eq(answer) ? [] : [{ ...e, value: text(e.value) }]));
}

/**
 * A question whose options are exact values. A slip is dropped when it has no exact value (null)
 * or equals the answer; null, so the seed is drawn again, when the key slip goes or fewer than
 * three different slips stay.
 */
export function valueMcq(rng: Rng, p: Parts & { answer: Fraction; errors: Slip[] }): McqBody | null {
  const { answer, errors, ...rest } = p;
  const slips = kept(errors, answer, val);
  return slips === null ? null : textMcq(rng, { ...rest, correct: val(answer), errors: slips });
}

/** A question whose options are powers of one base, told apart by their indices. */
export function powerMcq(
  rng: Rng,
  p: Parts & { base: string | number; answer: Fraction; errors: Slip[] },
): McqBody | null {
  const { answer, errors, base, ...rest } = p;
  const slips = kept(errors, answer, (f) => pow(base, f));
  return slips === null ? null : textMcq(rng, { ...rest, correct: pow(base, answer), errors: slips });
}

/** n/d as a fraction only when both parts are whole; otherwise null, so the slip is dropped. */
export function exact(n: number, d = 1): Fraction | null {
  return Number.isSafeInteger(n) && Number.isSafeInteger(d) && d !== 0 ? new Fraction(n, d) : null;
}

/** The first capture of a pattern in a text, as a number. */
export function numIn(text: string, re: RegExp, group = 1): number {
  return Number(re.exec(text)?.[group]?.replace(/,/g, '').replace('−', '-'));
}
