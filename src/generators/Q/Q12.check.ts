/**
 * The independent route for Q12's `verify`: a small reader for the expressions as printed, and a
 * numeric test of each limit close to the point. Generators work by algebra; these checks work from
 * the learner's text alone, with floating-point values, so an error in either route shows.
 */
import type { McqQuestion } from '@/content/types';
import { answerText } from '../shared/objective';
import { NO_LIMIT } from './Q12.shared';

export type Fn = (x: number) => number;

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** Read a printed expression in x (or n) into a function. Throws on anything it cannot read. */
export function parse(text: string): Fn {
  let i = 0;
  let inAbs = 0;
  const peek = () => {
    while (text[i] === ' ') i++;
    return text[i] ?? '';
  };
  const startsPrimary = (c: string) => /[\d.xne(\[√l]/.test(c) || (c === '|' && inAbs === 0);

  function expr(): Fn {
    let left: Fn;
    if (peek() === '−') {
      i++;
      const t = term();
      left = (x) => -t(x);
    } else left = term();
    for (;;) {
      const c = peek();
      if (c !== '+' && c !== '−') return left;
      i++;
      const l = left;
      const r = term();
      left = c === '+' ? (x) => l(x) + r(x) : (x) => l(x) - r(x);
    }
  }

  function term(): Fn {
    let left = factor();
    for (;;) {
      const c = peek();
      const l = left;
      if (c === '×') {
        i++;
        const r = factor();
        left = (x) => l(x) * r(x);
      } else if (c === '/') {
        i++;
        const r = factor();
        left = (x) => l(x) / r(x);
      } else if (startsPrimary(c)) {
        const r = factor();
        left = (x) => l(x) * r(x);
      } else return left;
    }
  }

  function factor(): Fn {
    if (peek() === '−') {
      i++;
      const f = factor();
      return (x) => -f(x);
    }
    const base = primary();
    let digits = '';
    while (SUP.includes(text[i] ?? ' ')) digits += String(SUP.indexOf(text[i++] ?? ''));
    if (digits !== '') {
      const n = Number(digits);
      return (x) => base(x) ** n;
    }
    if (text[i] === '^') {
      i++;
      const index = primary();
      return (x) => base(x) ** index(x);
    }
    return base;
  }

  function primary(): Fn {
    const c = peek();
    if (c === '(' || c === '[') {
      i++;
      const inner = expr();
      if (peek() !== (c === '(' ? ')' : ']')) throw new Error(`no closing bracket in ${text}`);
      i++;
      return inner;
    }
    if (c === '|') {
      i++;
      inAbs++;
      const inner = expr();
      inAbs--;
      if (peek() !== '|') throw new Error(`no closing bar in ${text}`);
      i++;
      return (x) => Math.abs(inner(x));
    }
    if (c === '√') {
      i++;
      const inner = primary();
      return (x) => Math.sqrt(inner(x));
    }
    if (text.startsWith('log_e', i)) {
      i += 5;
      const inner = primary();
      return (x) => Math.log(inner(x));
    }
    if (c === 'x' || c === 'n') {
      i++;
      return (x) => x;
    }
    if (c === 'e') {
      i++;
      return () => Math.E;
    }
    const m = /^\d+(\.\d+)?/.exec(text.slice(i));
    if (m === null) throw new Error(`cannot read '${text}' at ${i}`);
    i += m[0].length;
    const v = Number(m[0]);
    return () => v;
  }

  const out = expr();
  if (peek() !== '') throw new Error(`text left over in ${text}`);
  return out;
}

/** The number a printed option or figure stands for. */
export const number = (text: string) => parse(text)(0);

const STEP = 1e-6;
const FAR = 1e6;
const FARTHER = 1e7;
const SAME = 1e-3;
const HUGE = 1e9;

export const same = (a: number, b: number) => Math.abs(a - b) < SAME * Math.max(1, Math.abs(b));

export interface Sides {
  left: number;
  right: number;
}

/** The values just below and just above a, or two far values for ∞, which differ if f grows. */
export function sides(f: Fn, at: number | '∞'): Sides {
  if (at === '∞') return { left: f(FAR), right: f(FARTHER) };
  return { left: f(at - STEP), right: f(at + STEP) };
}

/** The limit as a number, or null when the sides differ or the values run away. */
export function limitOf(s: Sides): number | null {
  if (!Number.isFinite(s.left) || !Number.isFinite(s.right)) return null;
  if (Math.abs(s.left) > HUGE || Math.abs(s.right) > HUGE) return null;
  return same(s.left, s.right) ? (s.left + s.right) / 2 : null;
}

/** True when the answer option states this limit (null: no limit) and no other option also does. */
export function answerStates(q: McqQuestion, limit: number | null): boolean {
  const a = answerText(q);
  const others = q.options.filter((o) => o.id !== q.answer).map((o) => o.text);
  if (limit === null) return a === NO_LIMIT;
  if (a === NO_LIMIT || !same(number(a), limit)) return false;
  return others.every((t) => t === NO_LIMIT || !same(number(t), limit));
}

const PRINTED = /lim [xn]→(−?\d+|∞)([⁻⁺]?) (.+?)\.?$/;

/** The point, side and expression of the limit a prompt asks for. */
export function asked(q: McqQuestion): { at: number | '∞'; side: string; expr: string } {
  const m = PRINTED.exec(q.prompt.text);
  if (m === null) throw new Error(`no limit in ${q.prompt.text}`);
  const at = m[1] === '∞' ? ('∞' as const) : number(m[1] ?? '');
  return { at, side: m[2] ?? '', expr: m[3] ?? '' };
}

/** The limit of a function as asked, one-sided when the prompt says so. */
export function limitAsked(f: Fn, at: number | '∞', side: string): number | null {
  const s = sides(f, at);
  if (side === '⁻') return limitOf({ left: s.left, right: s.left });
  if (side === '⁺') return limitOf({ left: s.right, right: s.right });
  return limitOf(s);
}

/** Work the printed limit numerically and compare it with the answer option. */
export function checkPrintedLimit(q: McqQuestion): boolean {
  const { at, side, expr } = asked(q);
  return answerStates(q, limitAsked(parse(expr), at, side));
}

// ---------------------------------------------------------------- functions given in parts

const VALUE = '(−?[\\d.]+)';
const RULES: [RegExp, (m: RegExpExecArray) => (x: number) => boolean][] = [
  [new RegExp(`^${VALUE} (<|≤) x (<|≤) ${VALUE}$`), (m) => {
    const [lo, hi] = [number(m[1] ?? ''), number(m[4] ?? '')];
    return (x) => (m[2] === '<' ? x > lo : x >= lo) && (m[3] === '<' ? x < hi : x <= hi);
  }],
  [new RegExp(`^x (<|≤|=|>|≥) ${VALUE}$`), (m) => {
    const v = number(m[2] ?? '');
    return (x) => ({ '<': x < v, '≤': x <= v, '=': x === v, '>': x > v, '≥': x >= v })[m[1] as '<'];
  }],
];

function ruleOf(cell: string): (x: number) => boolean {
  for (const [re, make] of RULES) {
    const m = re.exec(cell);
    if (m !== null) return make(m);
  }
  throw new Error(`cannot read the range '${cell}'`);
}

/** The function given by the rows of the prompt's table (range, formula); NaN outside every range. */
export function pieces(q: McqQuestion): Fn {
  const rows = (q.prompt.tables?.[0]?.rows ?? []).map(([range, formula]) => ({
    within: ruleOf(range ?? ''),
    f: parse(formula ?? ''),
  }));
  return (x) => rows.find((r) => r.within(x))?.f(x) ?? NaN;
}

/** The sides and the value of a function at a point, for a continuity test. */
export function pointOf(f: Fn, a: number) {
  const value = f(a);
  const s = sides(f, a);
  const limit = limitOf(s);
  const continuous = limit !== null && Number.isFinite(value) && same(limit, value);
  return { value, limit, continuous };
}
