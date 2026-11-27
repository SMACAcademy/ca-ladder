/**
 * Shared pieces for the Q13 differential calculus templates: template metadata, the convention
 * sentences, the way polynomials and terms are written, and a small reader that evaluates the
 * printed expressions. `verify` uses the reader to differentiate the printed function numerically,
 * a different route from the rules the generators apply, and `exprMcq` uses it to drop any slip that
 * is the right answer in another form, so no question can have a second defensible answer.
 */
import type { CommonError, Difficulty, McqQuestion } from '@/content/types';
import { answerText, textMcq, type McqBody } from '../shared/objective';
import type { Rng } from '../rng';
import { sup } from './Q02.shared';

export {
  answerText,
  count,
  err,
  numericMcq,
  textMcq,
  withRetries,
  COUNT,
  RUPEES,
  type McqBody,
  type OptionFormat,
} from '../shared/objective';
export { Fraction } from '@/engine/math/fraction';
export { exact, frac, readVal, sup, val, valueMcq, whole } from './Q02.shared';

export const TOPIC = 'Q13';

/** Static fields of a Q13 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const LN = 'In calculus, log means the natural logarithm, to base e.';
export const POSITIVE_X = 'x is positive, so that every term is defined.';
export const EXACT = 'Give the exact value.';
export const MARGINAL = 'Marginal cost is dC/dx, marginal revenue is dR/dx and marginal profit is dP/dx, each worked at the output named.';
export const RUPEES_ALL = 'All amounts are in rupees and x is the number of units.';

// ---------------------------------------------------------------- writing expressions

/** '−3' for a negative number, used wherever a number is printed. */
export const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);

/** A variable to a whole-number power: 'x³', 'x', or '' for power 0. */
export function xp(power: number, v = 'x'): string {
  if (power === 0) return '';
  return power === 1 ? v : `${v}${sup(power)}`;
}

/** A coefficient joined to what follows: 3 and 'x²' give '3x²', 1 gives 'x²', −1 gives '−x²'. */
export function coef(c: number, rest: string): string {
  if (rest === '') return num(c);
  if (c === 1) return rest;
  if (c === -1) return `−${rest}`;
  return `${num(c)}${rest}`;
}

/** Terms joined with spaced signs, zero terms left out: ['3x²', '−5x', '4'] gives '3x² − 5x + 4'. */
export function joinTerms(terms: string[]): string {
  const kept = terms.filter((t) => t !== '' && t !== '0');
  if (kept.length === 0) return '0';
  return kept
    .map((t, i) => {
      if (i === 0) return t;
      return t.startsWith('−') ? `− ${t.slice(1)}` : `+ ${t}`;
    })
    .join(' ');
}

/** A polynomial from [coefficient, power] pairs, in the order given. */
export function poly(terms: [number, number][], v = 'x'): string {
  return joinTerms(terms.filter(([c]) => c !== 0).map(([c, p]) => coef(c, xp(p, v))));
}

/** e to a power: 'eˣ', 'e^(2x)', 'e^(−3x)'. */
export function expOf(index: string): string {
  return index === 'x' ? 'eˣ' : `e^(${index})`;
}

// ---------------------------------------------------------------- the reader

type Vars = Record<string, number>;

const SUPER: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁻': '−',
  ˣ: 'x',
};

/** Superscripts into ^(...) so the reader sees one form of power. */
function plainPowers(s: string): string {
  return s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻ˣ]+/g, (m) => `^(${[...m].map((c) => SUPER[c] ?? '').join('')})`);
}

/**
 * Evaluate an expression as the templates print it: + − × · / powers, brackets (round or square),
 * √, log (base e), e and variables, with multiplication shown by writing side by side. A product reads left
 * to right, so 'a/bc' is (a/b)c; the templates bracket a denominator. log and √ take the next factor,
 * with its power: 'log x²' is log (x²), and '(log x)²' is the square of the logarithm.
 */
export function evalExpr(text: string, vars: Vars): number {
  const s = plainPowers(text).replace(/\s+/g, '');
  let i = 0;
  const peek = () => s[i] ?? '';

  function sum(): number {
    let v = peek() === '−' ? (i++, -product()) : product();
    while (peek() === '+' || peek() === '−') {
      const sign = s[i++] === '+' ? 1 : -1;
      v += sign * product();
    }
    return v;
  }
  function startsFactor(): boolean {
    return /[\d.(\[√a-zA-Z]/.test(peek());
  }
  function product(): number {
    let v = power();
    for (;;) {
      if (peek() === '×' || peek() === '·') {
        i++;
        v *= power();
      } else if (peek() === '/') {
        i++;
        v /= power();
      } else if (startsFactor()) {
        v *= power();
      } else return v;
    }
  }
  function power(): number {
    const base = atom();
    if (peek() !== '^') return base;
    i++;
    return base ** bracketed();
  }
  function bracketed(): number {
    i++; // the opening bracket
    const v = sum();
    i++; // the closing bracket
    return v;
  }
  function atom(): number {
    const c = peek();
    if (c === '(' || c === '[') return bracketed();
    if (c === '√') {
      i++;
      return Math.sqrt(power());
    }
    if (s.startsWith('log', i)) {
      i += 3;
      return Math.log(power());
    }
    const m = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (m) {
      i += m[0].length;
      return Number(m[0]);
    }
    i++;
    if (c === 'e') return Math.E;
    const v = vars[c];
    if (v === undefined) throw new Error(`unknown symbol ${c} in ${text}`);
    return v;
  }

  const out = sum();
  if (i !== s.length) throw new Error(`stopped early in ${text}`);
  return out;
}

const SAMPLES = [1.37, 2.19, 3.41];

const close = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));

/** True when two printed expressions in x agree at every sample point. */
export function sameExpr(a: string, b: string, vars: Vars = {}): boolean {
  return SAMPLES.every((x) => close(evalExpr(a, { ...vars, x }), evalExpr(b, { ...vars, x })));
}

/** The central-difference slope of `f` at `at`. */
export const slopeOf = (f: (v: number) => number, at: number, h = 1e-4) => (f(at + h) - f(at - h)) / (2 * h);

/** True when `derivative`, as printed, is the derivative of `f`, as printed, at each sample point. */
export function isDerivative(f: string, derivative: string): boolean {
  return SAMPLES.every((x) => {
    const slope = slopeOf((v) => evalExpr(f, { x: v }), x);
    return Math.abs(slope - evalExpr(derivative, { x })) <= 1e-4 * Math.max(1, Math.abs(slope));
  });
}

/** The text after the last `mark` of a prompt, without its closing full stop. */
export function after(text: string, mark: string): string {
  return text.slice(text.lastIndexOf(mark) + mark.length).replace(/[.?]$/, '');
}

/** The text between `from` and `to`. */
export function between(text: string, from: string, to: string): string {
  const start = text.indexOf(from) + from.length;
  return text.slice(start, text.indexOf(to, start));
}

/** The first capture of a pattern in a text, as a number with − and grouping commas handled. */
export function numIn(text: string, re: RegExp): number {
  return Number(re.exec(text)?.[1]?.replace(/,/g, '').replace('−', '-'));
}

/** The answer option read as a figure with − handled. */
export const answerFigure = (q: McqQuestion) => {
  const t = answerText(q).replace(/[₹,\s]/g, '').replace('−', '-');
  const [n, d] = t.split('/');
  return Number(n) / Number(d ?? 1);
};

interface Parts {
  prompt: McqBody['prompt'];
  conventions: string[];
  hints: string[];
  working: McqBody['working'];
  explanation: string;
}

/**
 * A question whose options are expressions in x. A slip equal to the answer at the sample points, so
 * the answer in another form, is dropped; null, so the seed is drawn again, when the key slip goes or
 * fewer than three different slips stay. All slips must evaluate, which the tests rely on.
 */
export function exprMcq(rng: Rng, p: Parts & { correct: string; errors: CommonError<string>[]; vars?: Vars }): McqBody | null {
  const { errors, vars, ...rest } = p;
  const distinct: CommonError<string>[] = [];
  for (const e of errors) {
    if (sameExpr(e.value, p.correct, vars)) {
      if (e.key === true) return null;
      continue;
    }
    if (distinct.some((d) => sameExpr(d.value, e.value, vars))) continue;
    distinct.push(e);
  }
  return textMcq(rng, { ...rest, errors: distinct });
}

/** A value only when it is a whole number, so a slip is never shown rounded; otherwise NaN, which drops it. */
export const wholeOnly = (v: number) => (Number.isInteger(Math.round(v * 1e6) / 1e6) ? Math.round(v) : NaN);

/** A firm name for a business scene. */
export const FIRMS = [
  'Sahyadri Foods',
  'Narmada Plastics',
  'Kaveri Lamps',
  'Aravalli Tiles',
  'Godavari Pens',
  'Malabar Soaps',
  'Vindhya Bags',
  'Konark Fans',
] as const;
