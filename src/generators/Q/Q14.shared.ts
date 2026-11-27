/**
 * Shared pieces for the Q14 integration templates: template metadata, the convention sentences, the
 * way expressions are printed, and the checks every `verify` uses. Every question is a one-mark,
 * four-option MCQ whose wrong options are named slips. An option that is an indefinite integral
 * always ends ' + c'; no option drops it, so leaving out c is never what tells two options apart.
 */
import type { Difficulty, McqQuestion } from '@/content/types';
import { Fraction, sup, val, valueMcq } from './Q02.shared';
import { answerText, count, err, numericMcq, RUPEES, rupeesIn, textMcq, withRetries, type McqBody } from '../shared/objective';
import { isAntiderivative, readExpression, simpson } from './Q14.math';

export { Fraction, err, numericMcq, RUPEES, rupeesIn, sup, textMcq, val, valueMcq, withRetries, answerText, count };
export { isAntiderivative, readExpression, simpson };
export type { McqBody };

export const TOPIC = 'Q14';

/** Static fields of a Q14 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const CONSTANT = 'c is the constant of integration.';
export const LOG_E = 'In calculus, log means the natural logarithm, to base e.';
export const DEFINED = 'x takes only values for which every expression here is defined.';
export const NO_CONSTANT = 'A definite integral carries no constant of integration.';
export const UNITS = 'x is the number of units, and all money is in rupees.';
export const NIL_REVENUE = 'Revenue is nil when nothing is sold.';
export const FIXED_AT_ZERO = 'Fixed cost is the total cost when x = 0.';

/** The conventions of an indefinite integral whose options carry logarithms. */
export const WITH_LOG = [CONSTANT, LOG_E, DEFINED];

// ---------------------------------------------------------------- printing

export const F = (n: number, d = 1) => new Fraction(n, d);

/** A coefficient and what it multiplies; an empty body is a plain number. */
export type Term = [Fraction | number, string];

const isLog = (body: string) => body.startsWith('log');

function magnitude(c: Fraction, body: string): string {
  const p = Math.abs(c.numerator);
  const q = c.denominator;
  if (body === '') return q === 1 ? count(p) : `${count(p)}/${q}`;
  if (q === 1) {
    if (p === 1) return body;
    return isLog(body) ? `${count(p)} ${body}` : `${count(p)}${body}`;
  }
  if (isLog(body)) return `(${p}/${q}) ${body}`;
  return `${p === 1 ? '' : count(p)}${body}/${q}`;
}

/** Terms joined with their signs: sum([[3, 'x²'], [-2, 'x'], [F(1, 2), '']]) is '3x² − 2x + 1/2'. */
export function sum(terms: Term[]): string {
  let out = '';
  for (const [raw, body] of terms) {
    const c = typeof raw === 'number' ? F(raw) : raw;
    if (c.numerator === 0) continue;
    const text = magnitude(c, body);
    if (out === '') out = c.numerator < 0 ? `−${text}` : text;
    else out += c.numerator < 0 ? ` − ${text}` : ` + ${text}`;
  }
  return out === '' ? '0' : out;
}

/** Ends an indefinite integral. */
export const plusC = (s: string) => `${s} + c`;

/** x to a whole index: '', 'x' or 'x⁴'. */
export const xp = (n: number) => (n === 0 ? '' : n === 1 ? 'x' : `x${sup(n)}`);

/** x to a fractional index: '√x' for one half, otherwise 'x^(3/2)'. */
export function xf(m: Fraction): string {
  if (m.denominator === 1) return m.numerator < 0 ? `x^(${val(m)})` : xp(m.numerator);
  return m.numerator === 1 && m.denominator === 2 ? '√x' : `x^(${val(m)})`;
}

export const linear = (a: number, b: number) => sum([[a, 'x'], [b, '']]);
/** '(2x + 3)⁴', with an index of 1 left bare. */
export const bracketPow = (inside: string, n: number) => (n === 1 ? `(${inside})` : `(${inside})${sup(n)}`);
/** 'e^(3x)', 'e^(−2x)' or 'eˣ'. */
export const eax = (a: number) => (a === 1 ? 'eˣ' : `e^(${sum([[a, 'x']])})`);

// ---------------------------------------------------------------- checks for verify

/** The printed integrand of the first '∫ ... dx' in a text. */
export function integrandIn(text: string): string {
  const m = /∫ (.+?) dx/.exec(text);
  if (!m) throw new Error(`no integral in: ${text}`);
  return m[1] ?? '';
}

const wrongTexts = (q: McqQuestion) => q.options.filter((o) => o.id !== q.answer).map((o) => o.text);

/**
 * An indefinite-integral question is right when every option ends in ' + c', the answer
 * differentiates to the printed integrand, and no wrong option does.
 */
export function verifyIndefinite(q: McqQuestion, points?: readonly number[]): boolean {
  const f = readExpression(integrandIn(q.prompt.text));
  if (!q.options.every((o) => o.text.endsWith(' + c'))) return false;
  if (!isAntiderivative(readExpression(answerText(q)), f, points)) return false;
  return wrongTexts(q).every((t) => !isAntiderivative(readExpression(t), f, points));
}

/** A definite-integral question is right when Simpson's rule on the printed integrand lands on the answer and on no wrong option. */
export function verifyDefinite(q: McqQuestion): boolean {
  const m = /∫ (.+?) dx from x = (−?\d+) to x = (−?\d+)/.exec(q.prompt.text);
  if (!m) return false;
  const num = (s: string | undefined) => Number((s ?? '').replace('−', '-'));
  const value = simpson(readExpression(m[1] ?? ''), num(m[2]), num(m[3]));
  const close = (t: string) => Math.abs(readExpression(t)(0) - value) < 2e-5 * Math.max(1, Math.abs(value));
  return close(answerText(q)) && !wrongTexts(q).some(close);
}

/** Two values of a printed option are the same to a tiny tolerance. */
export const same = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));

/** True when a drawn set of parameters is one that must not appear. */
export const blocked = (draw: number[], ...banned: number[][]) => banned.some((b) => b.every((v, i) => v === draw[i]));

/** Fractions of whole numbers, for exact option values. */
export const frac = (n: number, d = 1) => new Fraction(n, d);
