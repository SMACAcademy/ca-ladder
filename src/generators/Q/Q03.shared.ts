/**
 * Shared pieces for the Q03 equations templates: template metadata, the way equations and exact
 * values are printed, and a small evaluator. Each `verify` reads the equations back out of the
 * printed question and substitutes the options into them, so it shares no formula with `generate`.
 */
import type { Difficulty } from '@/content/types';
import { Fraction } from '@/engine/math/fraction';
import { textMcq, type McqBody } from '../shared/objective';
import type { Rng } from '../rng';

export { PEOPLE, person, twoPeople } from './Q05.shared';
export { answerText, err, numericMcq, textMcq, withRetries, type McqBody, type OptionFormat } from '../shared/objective';

export const TOPIC = 'Q03';

/** Static fields of a Q03 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const REAL = 'x stands for a real number.';
export const SQUARE_ROOT = '√ means the positive square root.';
export const WHOLE_ANSWER = 'The answer is a whole number.';
export const POWER = 'a^x means a raised to the power x.';
export const NOT_ZERO = 'x, y and z are not zero, so that every fraction in the question is defined.';
export const MONIC = 'Every equation in the options is written with the smallest whole-number coefficients.';

// ---------------------------------------------------------------- printing

const SUPERSCRIPT = ['', '', '²', '³'];

/** The whole number with a true minus sign. */
export const signed = (n: number) => (n < 0 ? `−${-n}` : `${n}`);

/** A whole number as a factor in working: negative numbers go in brackets. */
export const par = (n: number) => (n < 0 ? `(${signed(n)})` : `${n}`);

/** An exact value n/d in lowest terms with a true minus sign: '5', '−3/2'. Empty when d is zero or n is not a whole number. */
export function show(n: number, d = 1): string {
  if (d === 0 || !Number.isInteger(n) || !Number.isInteger(d)) return '';
  const f = new Fraction(n, d);
  const top = signed(f.numerator);
  return f.denominator === 1 ? top : `${top}/${f.denominator}`;
}

/** The exact value of a Fraction as `show` prints it. */
export const showFraction = (f: Fraction) => show(f.numerator, f.denominator);

/** A sum of terms: lin([[2, 'x'], [-3, 'y'], [5, '']]) is '2x − 3y + 5'. Zero terms are left out. */
export function lin(terms: readonly (readonly [number, string])[]): string {
  let out = '';
  for (const [c, v] of terms) {
    if (c === 0) continue;
    const size = Math.abs(c) === 1 && v !== '' ? '' : `${Math.abs(c)}`;
    if (out === '') out = `${c < 0 ? '−' : ''}${size}${v}`;
    else out += ` ${c < 0 ? '−' : '+'} ${size}${v}`;
  }
  return out === '' ? '0' : out;
}

/** A polynomial in x from its coefficients, highest power first: poly([1, -5, 6]) is 'x² − 5x + 6'. */
export function poly(coefficients: readonly number[]): string {
  const top = coefficients.length - 1;
  return lin(coefficients.map((c, i) => [c, top - i === 0 ? '' : top - i === 1 ? 'x' : `x${SUPERSCRIPT[top - i] ?? ''}`] as const));
}

/** The coefficients divided by their highest common factor, the first made positive. */
export function smallest(coefficients: readonly number[]): number[] {
  const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  const g = coefficients.reduce((h, c) => gcd(h, c), 0) * ((coefficients[0] ?? 1) < 0 ? -1 : 1);
  return coefficients.map((c) => c / (g === 0 ? 1 : g) + 0);
}

/** 'x = 3, y = −2' from printed values; empty when any value is empty. */
export function solution(names: readonly string[], values: readonly string[]): string {
  return values.some((v) => v === '') ? '' : names.map((n, i) => `${n} = ${values[i] ?? ''}`).join(', ');
}

/** 'x = 2 or x = 3' with the values in ascending order; empty when any is empty. */
export function eitherRoot(a: Fraction | number, b: Fraction | number): string {
  const f = (v: Fraction | number) => (typeof v === 'number' ? new Fraction(v, 1) : v);
  const [p, q] = [f(a), f(b)].sort((m, n) => m.toNumber() - n.toNumber()) as [Fraction, Fraction];
  return `x = ${showFraction(p)} or x = ${showFraction(q)}`;
}

/** Every value printed in a text, as numbers: 'x = 3/2, y = −2' gives [1.5, −2]. Variable names are skipped. */
export function valuesIn(text: string): number[] {
  return [...text.matchAll(/([−-]?)(\d+(?:\.\d+)?)(?:\/(\d+))?/g)].map((m) => {
    const size = Number(m[2]) / Number(m[3] ?? 1);
    return m[1] === '' ? size : -size;
  });
}

// ---------------------------------------------------------------- evaluator

/**
 * The value of a printed expression. Reads numbers, the letters in `vars`, + − × ÷ /, brackets,
 * ², ³, ^, √ and multiplication by placing side by side. Throws on anything else.
 */
export function evaluate(text: string, vars: Readonly<Record<string, number>>): number {
  const s = text.replace(/\s+/g, '');
  let i = 0;

  const atom = (): number => {
    const c = s[i];
    if (c === '(') {
      i += 1;
      const v = sum();
      if (s[i] !== ')') throw new Error(`no closing bracket in ${text}`);
      i += 1;
      return v;
    }
    if (c === '√') {
      i += 1;
      return Math.sqrt(atom());
    }
    const digits = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (digits) {
      i += digits[0].length;
      return Number(digits[0]);
    }
    if (c !== undefined && c in vars) {
      i += 1;
      return vars[c] as number;
    }
    throw new Error(`cannot read "${s.slice(i)}" in ${text}`);
  };

  const power = (): number => {
    let v = atom();
    for (;;) {
      if (s[i] === '²') {
        v **= 2;
        i += 1;
      } else if (s[i] === '³') {
        v **= 3;
        i += 1;
      } else if (s[i] === '^') {
        i += 1;
        v **= atom();
      } else return v;
    }
  };

  const unary = (): number => {
    if (s[i] === '−' || s[i] === '-') {
      i += 1;
      return -unary();
    }
    return power();
  };

  const product = (): number => {
    let v = unary();
    for (;;) {
      const c = s[i];
      if (c === '×') {
        i += 1;
        v *= unary();
      } else if (c === '/' || c === '÷') {
        i += 1;
        v /= unary();
      } else if (c !== undefined && (c === '(' || c === '√' || /\d/.test(c) || c in vars)) {
        v *= unary();
      } else return v;
    }
  };

  const sum = (): number => {
    let v = product();
    for (;;) {
      const c = s[i];
      if (c === '+') {
        i += 1;
        v += product();
      } else if (c === '−' || c === '-') {
        i += 1;
        v -= product();
      } else return v;
    }
  };

  const out = sum();
  if (i !== s.length) throw new Error(`stopped at "${s.slice(i)}" in ${text}`);
  return out;
}

/** True when the two sides of a printed equation agree for these values. */
export function holds(equation: string, vars: Readonly<Record<string, number>>): boolean {
  const [left, right] = equation.split('=');
  if (left === undefined || right === undefined) return false;
  const gap = evaluate(left, vars) - evaluate(right, vars);
  return Number.isFinite(gap) && Math.abs(gap) < 1e-7;
}

const MATHS = String.raw`[\dxyzk²³^()+\-−×÷/√ ]`;
const EQUATION = new RegExp(`(?<![A-Za-z])${MATHS}+=${MATHS}+`, 'g');

/** Every equation printed in a text, as far as the characters of an equation run. */
export function equationsIn(text: string): string[] {
  return [...text.matchAll(EQUATION)].map((m) => m[0].trim());
}

/** Left side minus right side of an equation, as a function of x (and of k when given). */
export function gapOf(equation: string, k?: number): (x: number) => number {
  const [left = '', right = ''] = equation.split('=');
  const extra = k === undefined ? {} : { k };
  return (x) => evaluate(left, { x, ...extra }) - evaluate(right, { x, ...extra });
}

/** The coefficients [a, b, c] of an equation of degree two at most, read from its values at 0, 1 and −1. */
export function quadraticOf(equation: string, k?: number): [number, number, number] {
  const f = gapOf(equation, k);
  const c = f(0);
  return [(f(1) + f(-1)) / 2 - c, (f(1) - f(-1)) / 2, c];
}

/** The real roots of ax² + bx + c = 0 by the formula, smaller first; empty when they are imaginary. */
export function realRoots(a: number, b: number, c: number): number[] {
  const d = b * b - 4 * a * c;
  if (d < 0) return [];
  const r = Math.sqrt(d);
  return [(-b - r) / (2 * a), (-b + r) / (2 * a)].sort((p, q) => p - q);
}

// ---------------------------------------------------------------- questions

type TextMcqParts = Parameters<typeof textMcq>[1];

/**
 * Equations and systems that well-known worked examples use. A draw that lands on one is dropped,
 * so the figures a learner meets here stay our own.
 */
const WELL_KNOWN = [
  'x² − 5x + 6 = 0',
  'x² − 8x + 16 = 0',
  'x² + 7x + 12 = 0',
  '3x² − 8x + 4 = 0',
  '5x² − 4x + 2 = 0',
  '2x² − 6x − 3 = 0',
  '2x² − 4x − 3 = 0',
  '2x² − 4x − 1 = 0',
  '3x² − 14x + 8 = 0',
  '3x² − 14x + 16 = 0',
  '5x² + 13x + k = 0',
  'x³ − 7x + 6 = 0',
  'x³ − 6x² + 11x − 6 = 0',
  'x³ − 7x² + 14x − 8 = 0',
  'x³ − 12x² + 47x − 60 = 0',
  'x³ − 6x² + 5x + 12 = 0',
  'x³ − 5x² − 2x + 24 = 0',
  '4^x − 12 × 2^x + 32 = 0',
  'x − √x = 12',
  '2 − √3',
  '2 + √3',
  '2x + 5y = 9 and 3x − y = 5',
  '6x + 5y = 16 and 3x − y = 1',
  '3x + 2y + 17 = 0 and 5x − 6y − 9 = 0',
  '2x − y + z = 3, x + 3y − 2z = 11 and 3x − 2y + 4z = 1',
];

/**
 * A four-option question whose options are printed values or equations. Slips that came out empty
 * are dropped, and so is any slip for which `isRight` is true, so a wrong option can never satisfy
 * the question. Null when the key slip is one of those.
 */
export function slipMcq(rng: Rng, p: TextMcqParts, isRight: (option: string) => boolean): McqBody | null {
  if (WELL_KNOWN.some((w) => p.prompt.text.includes(w))) return null;
  const key = p.errors.find((e) => e.key === true);
  if (key === undefined || key.value === '' || key.value === p.correct || isRight(key.value)) return null;
  if (!isRight(p.correct)) return null;
  return textMcq(rng, { ...p, errors: p.errors.filter((e) => e.value !== '' && !isRight(e.value)) });
}

/** A whole number other than zero, at most `size` either way. */
export function nonZero(rng: Rng, size: number): number {
  const v = rng.int(1, size);
  return rng.bool() ? v : -v;
}
