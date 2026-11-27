/**
 * Shared pieces for the Q11 sets, relations and functions templates: template metadata, the
 * convention sentences, set and pair notation (how a set or a relation is printed and read back),
 * a small expression evaluator for the function templates, and survey groups for the counting
 * templates. The option builders come from `shared/objective`.
 */
import type { Difficulty } from '@/content/types';
import type { Rng } from '../rng';

export { PEOPLE, person, twoPeople } from './Q05.shared';
export {
  COUNT,
  answerText,
  count,
  err,
  near,
  numericMcq,
  readNumber,
  textMcq,
  withRetries,
  type McqBody,
} from '../shared/objective';

export const TOPIC = 'Q11';

/** Static fields of a Q11 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const COMPLEMENT = 'A′ is the complement of A: every element of the universal set U that is not in A.';
export const DIFFERENCE = 'A − B is the set of elements of A that are not in B.';
export const SYM_DIFF = 'A Δ B is the set of elements in exactly one of A and B: (A − B) ∪ (B − A).';
export const SUBSETS_OF_U = 'A, B and C are subsets of a universal set U.';
export const COMPOSE = '(f∘g)(x) means f(g(x)): apply g first, then f.';
export const INVERSE = 'f⁻¹ is the inverse function of f: f⁻¹(y) is the x for which f(x) = y.';
export const PAIRS_ORDERED = 'An ordered pair (x, y) has its first entry from the first set named.';
export const BOTH_INCLUDES_ALL =
  'A figure for two groups together counts everyone in both of them, including anyone who is also in the third group.';
export const RELATION_FROM = 'A relation from A to B is any subset of A × B, the empty set included.';

// ---------------------------------------------------------------- sets as text

export type Elem = number | string;

const byValue = (a: Elem, b: Elem) =>
  typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b));

/** '{1, 3, 5}', numbers ascending and letters in alphabetical order; '∅' for the empty set. */
export function setText(xs: readonly Elem[]): string {
  if (xs.length === 0) return '∅';
  return `{${[...new Set(xs)].sort(byValue).join(', ')}}`;
}

/** Elements of a printed set ('{1, 3}' or '∅'), or null when the text is not a set. */
export function parseSet(s: string): string[] | null {
  const t = s.trim();
  if (t === '∅') return [];
  const m = /^\{([^{}()]*)\}$/.exec(t);
  if (!m) return null;
  return (m[1] ?? '').split(',').map((x) => x.trim()).filter((x) => x !== '');
}

/** Every 'X = {…}' or 'X = ∅' in a text, by its one-letter name. */
export function setsIn(text: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const m of text.matchAll(/\b([A-Z]) = (\{[^{}()]*\}|∅)/g)) {
    const parsed = parseSet(m[2] ?? '');
    if (parsed && m[1] !== undefined && !out.has(m[1])) out.set(m[1], parsed);
  }
  return out;
}

export const sameSet = (a: readonly string[], b: readonly string[]) => {
  const x = new Set(a);
  const y = new Set(b);
  return x.size === y.size && [...x].every((v) => y.has(v));
};

export const pairText = (x: Elem, y: Elem) => `(${x}, ${y})`;

/** '{(1, 2), (2, 3)}' with the pairs in a fixed order; '∅' when there are none. */
export function relationText(pairs: readonly (readonly [Elem, Elem])[]): string {
  if (pairs.length === 0) return '∅';
  const sorted = [...pairs].sort((p, q) => byValue(p[0], q[0]) || byValue(p[1], q[1]));
  return `{${sorted.map(([x, y]) => pairText(x, y)).join(', ')}}`;
}

/** Every '(x, y)' in a text, as strings. */
export function pairsIn(s: string): [string, string][] {
  return [...s.matchAll(/\(([^(),\s]+), ([^(),\s]+)\)/g)].map((m) => [m[1] ?? '', m[2] ?? '']);
}

/** The relation printed as 'R = {…}' in a text. */
export function relationIn(text: string, name = 'R'): [string, string][] | null {
  const m = new RegExp(`\\b${name} = (\\{(?:\\([^()]*\\)(?:, )?)*\\}|∅)`).exec(text);
  if (!m) return null;
  return m[1] === '∅' ? [] : pairsIn(m[1] ?? '');
}

/** k distinct values drawn from xs, in the order drawn. */
export function sample<T>(rng: Rng, xs: readonly T[], k: number): T[] {
  return rng.shuffle(xs).slice(0, k);
}

/** 2 raised to a whole power, by doubling. */
export function twoTo(n: number): number {
  let v = 1;
  for (let i = 0; i < n; i++) v *= 2;
  return v;
}

/** Number of subsets of size r of a set of size n (n choose r), from the engine. */
export { choose } from '@/engine/math/counting';

// ---------------------------------------------------------------- expressions in x

/**
 * Value at `x` of a printed expression such as '6x + 11', '(3x − 4)/2', '2x² + 12x + 19', '5/(2x + 3)',
 * 'x/3 − 4' or '(x + 1)²'. Multiplication may be written by placing a number before x or a bracket.
 * NaN when the text is not such an expression.
 */
export function evalExpr(s: string, x: number): number {
  const tokens = s.replace(/\s+/g, '').match(/\d+(?:\.\d+)?|[x()+\-−/÷×²]/g);
  if (!tokens || tokens.join('') !== s.replace(/\s+/g, '')) return NaN;
  let i = 0;
  const peek = () => tokens[i];
  const factor = (): number => {
    const t = tokens[i++];
    let v: number;
    if (t === undefined) return NaN;
    if (t === '(') {
      v = expr();
      if (tokens[i++] !== ')') return NaN;
    } else if (t === 'x') v = x;
    else if (/^\d/.test(t)) v = Number(t);
    else if (t === '−' || t === '-') v = -factor();
    else return NaN;
    while (peek() === '²') {
      i++;
      v = v * v;
    }
    return v;
  };
  const term = (): number => {
    let v = factor();
    for (;;) {
      const t = peek();
      if (t === '/' || t === '÷') {
        i++;
        v /= factor();
      } else if (t === '×') {
        i++;
        v *= factor();
      } else if (t === 'x' || t === '(') v *= factor();
      else return v;
    }
  };
  const expr = (): number => {
    let v = term();
    for (;;) {
      const t = peek();
      if (t === '+') {
        i++;
        v += term();
      } else if (t === '−' || t === '-') {
        i++;
        v -= term();
      } else return v;
    }
  };
  const v = expr();
  return i === tokens.length ? v : NaN;
}

/** 'ax + b' written plainly: '3x + 4', 'x + 4', '3x − 4', '3x'. */
export function linear(a: number, b: number): string {
  const ax = a === 1 ? 'x' : `${a}x`;
  if (b === 0) return ax;
  return b > 0 ? `${ax} + ${b}` : `${ax} − ${-b}`;
}

/** 'px² + qx + r' written plainly, leaving out zero terms. */
export function poly(p: number, q: number, r: number): string {
  const parts: string[] = [];
  const term = (c: number, v: string) => {
    if (c === 0) return;
    const mag = Math.abs(c) === 1 && v !== '' ? v : `${Math.abs(c)}${v}`;
    if (parts.length === 0) parts.push(c < 0 ? `−${mag}` : mag);
    else parts.push(c < 0 ? `− ${mag}` : `+ ${mag}`);
  };
  term(p, 'x²');
  term(q, 'x');
  term(r, '');
  return parts.length === 0 ? '0' : parts.join(' ');
}

// ---------------------------------------------------------------- survey groups

/** Two groups that a survey counts, with the people surveyed. */
export interface TwoGroups {
  people: string;
  a: string;
  b: string;
}

export const TWO_GROUPS: TwoGroups[] = [
  { people: 'students of a commerce college', a: 'play cricket', b: 'play football' },
  { people: 'families in a housing society', a: 'read a Hindi newspaper', b: 'read an English newspaper' },
  { people: 'employees of a bank branch', a: 'drink tea', b: 'drink coffee' },
  { people: 'shoppers at a weekly market', a: 'pay by UPI', b: 'pay by card' },
  { people: 'students of a coaching centre', a: 'study French', b: 'study German' },
  { people: 'members of a gym', a: 'take the yoga class', b: 'take the dance class' },
  { people: 'customers of a sweet shop', a: 'buy rasgulla', b: 'buy jalebi' },
  { people: 'workers in a textile mill', a: 'travel by bus', b: 'travel by train' },
];

/** Three groups that a survey counts. */
export interface ThreeGroups {
  people: string;
  names: [string, string, string];
}

export const THREE_GROUPS: ThreeGroups[] = [
  { people: 'students of a commerce college', names: ['Accounts club', 'Economics club', 'Quiz club'] },
  { people: 'families in a housing society', names: ['Hindi paper', 'English paper', 'Marathi paper'] },
  { people: 'customers of a bank', names: ['savings account', 'fixed deposit', 'locker'] },
  { people: 'shoppers at a mall', names: ['UPI', 'debit card', 'cash'] },
  { people: 'students of a school', names: ['music', 'painting', 'chess'] },
  { people: 'viewers polled by a channel', names: ['news', 'sport', 'films'] },
  { people: 'farmers in a block', names: ['wheat', 'mustard', 'gram'] },
];
