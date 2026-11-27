/**
 * Shared pieces for the Q15 templates (number series, coding-decoding, odd man out): template
 * metadata, the convention sentences, letter positions, and the three "rule families" that keep
 * every question to one defensible answer:
 *
 * - `SERIES_RULES`: the common series rules (constant difference, second and third differences,
 *   constant ratio, multiply-then-add, successive multipliers, two alternating sub-series,
 *   alternating multiply and add, differences that are consecutive squares or primes, squares and
 *   cubes taken alternately), each needing enough terms to show it. A question is kept only when the answer is the one value any of them
 *   gives, and `verify` checks that no wrong option fits any of them.
 * - `codeRulesFitting`: the common letter codes (shift, opposite letter, a shift that grows letter by
 *   letter, the word reversed and shifted or reversed and taken opposite). A code question is kept
 *   only when every code that fits the example gives the same answer.
 * - `singledOut`: the common number properties (prime, square, cube, even, multiples of 3, 5, 7, 11,
 *   number of digits). An odd-one-out set is kept only when no property singles out any item but the answer.
 *
 * The option builder `textMcq` comes from `shared/objective`, as in every Paper 3 topic.
 */
import type { CommonError, Difficulty, McqQuestion } from '@/content/types';
import { textMcq, type McqBody } from '../shared/objective';
import type { Rng } from '../rng';

export { answerText, err, textMcq, withRetries, type McqBody } from '../shared/objective';
export { PEOPLE } from './Q05.shared';

export const TOPIC = 'Q15';

/** Static fields of a Q15 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const POSITIONS = 'Letters are numbered by their place in the alphabet: A = 1, B = 2, C = 3 and so on to Z = 26.';
export const NO_WRAP = 'No letter is moved past A or past Z: the alphabet does not wrap round.';
export const ONE_RULE = 'The series follows one rule all the way through.';
export const SAME_CODE = 'Every word is written in the same code.';
export const ORDER_OF_OPS =
  'After the signs are replaced, work the expression in the usual order: division and multiplication first, then addition and subtraction, each from left to right.';

// ---------------------------------------------------------------- letters

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Place of a capital letter in the alphabet, A = 1 to Z = 26 (NaN for anything else). */
export function pos(letter: string): number {
  const i = ALPHABET.indexOf(letter);
  return letter.length === 1 && i >= 0 ? i + 1 : NaN;
}

/** The letter at place n (1 to 26), or '' outside the alphabet. */
export function letterAt(n: number): string {
  return Number.isInteger(n) && n >= 1 && n <= 26 ? (ALPHABET[n - 1] ?? '') : '';
}

/** Places of the letters of a word. */
export const places = (word: string) => [...word].map(pos);

/** A word from places, or '' when any place falls outside 1 to 26. */
export function wordOf(ps: readonly number[]): string {
  const letters = ps.map(letterAt);
  return letters.every((l) => l !== '') ? letters.join('') : '';
}

/** True when the text would trip the harness text rules (a gendered pronoun or the to-do marker). */
export function unsafeText(s: string): boolean {
  return /\b(he|she|him|his|hers|her|himself|herself)\b/i.test(s) || s.includes('TODO') || /\bNaN\b/.test(s);
}

/** Words for coding questions: everyday words of four to six letters, all capitals. */
export const WORDS = [
  'BOOK', 'LAMP', 'ROSE', 'DESK', 'FISH', 'MILK', 'SALT', 'RICE', 'BELL', 'KITE', 'DRUM', 'SHIP', 'COAT', 'BOAT',
  'CARD', 'DOOR', 'GOLD', 'LEAF', 'MOON', 'NEST', 'POND', 'ROAD', 'SEED', 'TREE', 'WIND', 'FORT', 'CORN',
  'MANGO', 'TABLE', 'CHAIR', 'PLANT', 'RIVER', 'STONE', 'CLOUD', 'BREAD', 'HONEY', 'PAPER', 'MONEY', 'TRAIN',
  'FIELD', 'HOUSE', 'LIGHT', 'WATER', 'SUGAR', 'NIGHT', 'DREAM', 'GRAPE', 'LEMON', 'MELON', 'TIGER', 'FRAME',
  'BRICK', 'CHALK', 'SHIRT', 'PLATE', 'CANDLE', 'PENCIL', 'WINDOW', 'GARDEN', 'MARKET', 'POCKET', 'BASKET',
  'ORANGE', 'SILVER', 'COTTON', 'BUTTER', 'FLOWER', 'LADDER', 'BRIDGE', 'PARROT', 'TEMPLE', 'CARPET', 'RIBBON',
  'KETTLE', 'BUCKET', 'JACKET', 'PILLOW', 'MIRROR', 'SPOON', 'GLASS', 'CLOCK', 'BRUSH', 'TOWEL',
] as const;

/** Two different words, the second of a length from `lengths`. */
export function twoWords(rng: Rng, lengths: number[] = [4, 5, 6]): [string, string] {
  const first = rng.pick(WORDS);
  const pool = WORDS.filter((w) => w !== first && lengths.includes(w.length));
  return [first, rng.pick(pool)];
}

// ---------------------------------------------------------------- number helpers

export const PRIMES = (() => {
  const out: number[] = [];
  for (let n = 2; out.length < 80; n++) if (isPrime(n)) out.push(n);
  return out;
})();

export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}

export const isSquare = (n: number) => Number.isInteger(n) && n >= 0 && Math.round(Math.sqrt(n)) ** 2 === n;
export const isCube = (n: number) => Number.isInteger(n) && n >= 0 && Math.round(Math.cbrt(n)) ** 3 === n;

/** The smallest factor above 1 of a composite number, for "91 = 7 × 13" in the explanations. */
export function smallestFactor(n: number): number {
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return d;
  return n;
}

// ---------------------------------------------------------------- series rules

export type Seq = readonly number[];

export const diffs = (s: Seq): number[] => s.slice(1).map((x, i) => x - (s[i] ?? NaN));
const constant = (xs: Seq) => xs.length > 0 && xs.every((x) => x === xs[0]);
const ints = (s: Seq) => s.every((x) => Number.isInteger(x));

/** The next term by extending the k-th differences with their last value. */
function extendByDiffs(s: Seq, k: number): number {
  const table: number[][] = [[...s]];
  for (let i = 0; i < k; i++) table.push(diffs(table[i] ?? []));
  let add = table[k]?.at(-1) ?? NaN;
  for (let i = k - 1; i >= 0; i--) {
    add = (table[i]?.at(-1) ?? NaN) + add;
  }
  return add;
}

function isGP(s: Seq): boolean {
  if (s.length < 3 || s.some((x) => x === 0) || s[1] === s[0]) return false;
  for (let i = 1; i < s.length - 1; i++) if ((s[i] ?? 0) ** 2 !== (s[i - 1] ?? 0) * (s[i + 1] ?? 0)) return false;
  return true;
}

function isAP(s: Seq): boolean {
  return s.length >= 3 && constant(diffs(s));
}

/** Terms at even places (0, 2, 4 ...) and at odd places. */
export function split(s: Seq): [number[], number[]] {
  return [s.filter((_, i) => i % 2 === 0), s.filter((_, i) => i % 2 === 1)];
}

function altOpsFit(s: Seq, phase: number): boolean {
  // Steps at index i with i % 2 === phase multiply by a; the others add b. Six terms at least, so
  // each kind of step is seen at least twice and one of them three times.
  if (s.length < 6) return false;
  let a: number | null = null;
  let b: number | null = null;
  for (let i = 0; i < s.length - 1; i++) {
    const x = s[i] ?? NaN;
    const y = s[i + 1] ?? NaN;
    if (i % 2 === phase) {
      if (x === 0 || y % x !== 0) return false;
      const r = y / x;
      if (r < 2) return false;
      if (a === null) a = r;
      else if (a !== r) return false;
    } else {
      const d = y - x;
      if (d === 0) return false;
      if (b === null) b = d;
      else if (b !== d) return false;
    }
  }
  return true;
}

function squareCubeFit(s: Seq): boolean {
  for (let n0 = 1; n0 <= 20; n0++) {
    for (const first of [2, 3]) {
      if (s.every((x, j) => x === (n0 + j) ** (j % 2 === 0 ? first : 5 - first))) return true;
    }
  }
  return false;
}

export interface SeriesRule {
  name: string;
  /** True when the whole series (every term known) follows the rule, with enough terms to show it. */
  fits(s: Seq): boolean;
  /** Candidate next terms after the given terms (each is checked with `fits` before it counts). */
  next(s: Seq): number[];
}

export const SERIES_RULES: SeriesRule[] = [
  {
    name: 'constant difference',
    fits: (s) => s.length >= 4 && ints(s) && constant(diffs(s)),
    next: (s) => [extendByDiffs(s, 1)],
  },
  {
    name: 'constant second difference',
    fits: (s) => s.length >= 5 && ints(s) && constant(diffs(diffs(s))),
    next: (s) => [extendByDiffs(s, 2)],
  },
  {
    name: 'constant third difference',
    fits: (s) => s.length >= 6 && ints(s) && constant(diffs(diffs(diffs(s)))),
    next: (s) => [extendByDiffs(s, 3)],
  },
  {
    name: 'constant ratio',
    fits: (s) => s.length >= 4 && ints(s) && isGP(s),
    next: (s) => {
      const a = s.at(-2) ?? 0;
      const b = s.at(-1) ?? 0;
      return a === 0 ? [] : [(b * b) / a];
    },
  },
  {
    name: 'multiply by a whole number, then add or subtract',
    fits: (s) => {
      if (s.length < 5 || !ints(s)) return false;
      for (let a = 2; a <= 9; a++) {
        const b = (s[1] ?? NaN) - a * (s[0] ?? NaN);
        if (s.every((x, i) => i === 0 || x === a * (s[i - 1] ?? NaN) + b)) return true;
      }
      return false;
    },
    next: (s) => {
      const out: number[] = [];
      for (let a = 2; a <= 9; a++) out.push(a * (s.at(-1) ?? NaN) + (s[1] ?? NaN) - a * (s[0] ?? NaN));
      return out;
    },
  },
  {
    name: 'multipliers that change by a fixed step',
    fits: (s) => {
      if (s.length < 4 || !ints(s) || s.some((x) => x === 0)) return false;
      const r = s.slice(1).map((x, i) => x / (s[i] ?? NaN));
      return r.every((x) => Number.isInteger(x)) && constant(diffs(r)) && (r[1] ?? 0) !== (r[0] ?? 0);
    },
    next: (s) => {
      if (s.length < 3) return [];
      const r = s.slice(1).map((x, i) => x / (s[i] ?? NaN));
      const nextR = 2 * (r.at(-1) ?? NaN) - (r.at(-2) ?? NaN);
      return [(s.at(-1) ?? NaN) * nextR];
    },
  },
  {
    name: 'two alternating sub-series',
    fits: (s) => {
      // Seven terms at least, so the sub-series holding the last term has four and shows its rule.
      if (s.length < 7 || !ints(s)) return false;
      return split(s).every((sub) => isAP(sub) || isGP(sub));
    },
    next: (s) => {
      const sub = split(s)[s.length % 2] ?? [];
      if (sub.length < 2) return [];
      const a = sub.at(-2) ?? 0;
      const b = sub.at(-1) ?? 0;
      return a === 0 ? [2 * b - a] : [2 * b - a, (b * b) / a];
    },
  },
  {
    name: 'multiply and add by turns',
    fits: (s) => ints(s) && (altOpsFit(s, 0) || altOpsFit(s, 1)),
    next: (s) => {
      const out: number[] = [];
      const n = s.length;
      if (n < 3) return out;
      // The next step has the same kind as the step two places before it.
      const x = s.at(-1) ?? NaN;
      const p = s.at(-3) ?? NaN;
      const q = s.at(-2) ?? NaN;
      if (p !== 0) out.push(x * (q / p));
      out.push(x + (q - p));
      return out;
    },
  },
  {
    name: 'differences that are consecutive squares',
    fits: (s) => {
      if (s.length < 4 || !ints(s)) return false;
      const d = diffs(s);
      const k = Math.round(Math.sqrt(d[0] ?? -1));
      return k >= 1 && d.every((x, i) => x === (k + i) ** 2);
    },
    next: (s) => {
      const d = diffs(s);
      const k = Math.round(Math.sqrt(d[0] ?? -1));
      return [(s.at(-1) ?? NaN) + (k + d.length) ** 2];
    },
  },
  {
    name: 'differences that are consecutive primes',
    fits: (s) => {
      if (s.length < 4 || !ints(s)) return false;
      const d = diffs(s);
      const at = PRIMES.indexOf(d[0] ?? -1);
      return at >= 0 && d.every((x, i) => x === PRIMES[at + i]);
    },
    next: (s) => {
      const d = diffs(s);
      const at = PRIMES.indexOf(d[0] ?? -1);
      return at < 0 ? [] : [(s.at(-1) ?? NaN) + (PRIMES[at + d.length] ?? NaN)];
    },
  },
  {
    name: 'squares and cubes of consecutive numbers by turns',
    fits: (s) => s.length >= 4 && ints(s) && squareCubeFit(s),
    next: (s) => {
      const out: number[] = [];
      for (let n0 = 1; n0 <= 20; n0++) {
        for (const first of [2, 3]) {
          if (s.every((x, j) => x === (n0 + j) ** (j % 2 === 0 ? first : 5 - first))) {
            const j = s.length;
            out.push((n0 + j) ** (j % 2 === 0 ? first : 5 - first));
          }
        }
      }
      return out;
    },
  },
];

/** Names of the rules the whole series follows. */
export function rulesFitting(s: Seq): string[] {
  return SERIES_RULES.filter((r) => r.fits(s)).map((r) => r.name);
}

export const fitsAnyRule = (s: Seq) => SERIES_RULES.some((r) => r.fits(s));

/** Every next term that some common rule gives for the given terms. */
export function nextByAnyRule(given: Seq): Set<number> {
  const out = new Set<number>();
  for (const r of SERIES_RULES) {
    for (const v of r.next(given)) if (Number.isInteger(v) && r.fits([...given, v])) out.add(v);
  }
  return out;
}

/** The series with `v` put at place `at` (the question mark). */
export function filled(terms: readonly (number | null)[], v: number): number[] {
  return terms.map((t) => (t === null ? v : t));
}

/**
 * True when the series has one answer among the options: putting the answer at the question
 * mark makes the series follow a common rule, and putting any other option there does not.
 */
export function oneAnswer(terms: readonly (number | null)[], answer: number, others: readonly number[]): boolean {
  if (!fitsAnyRule(filled(terms, answer))) return false;
  if (others.some((v) => fitsAnyRule(filled(terms, v)))) return false;
  // When the gap is at the end, no common rule may lead anywhere but the answer.
  if (terms.at(-1) === null) {
    const given = terms.slice(0, -1) as number[];
    const all = nextByAnyRule(given);
    if (all.size !== 1 || !all.has(answer)) return false;
  }
  return true;
}

// ---------------------------------------------------------------- series questions

export const seriesText = (terms: readonly (number | string | null)[]) => terms.map((t) => (t === null ? '?' : String(t))).join(', ');

/** The series printed after the last ': ' of a prompt, with null at the question mark. */
export function seriesIn(text: string): (number | null)[] {
  const tail = text.slice(text.lastIndexOf(': ') + 2);
  return tail.split(', ').map((t) => (t === '?' ? null : Number(t)));
}

/** The letter series printed after the last ': ' of a prompt, as places, with null at the question mark. */
export function letterSeriesIn(text: string): (number | null)[] {
  const tail = text.slice(text.lastIndexOf(': ') + 2);
  return tail.split(', ').map((t) => (t === '?' ? null : pos(t)));
}

interface Parts {
  prompt: McqQuestion['prompt'];
  conventions: string[];
  hints: string[];
  working: McqQuestion['working'];
  explanation: string;
}

/**
 * A four-option question whose options are whole numbers. Slips that are not positive whole
 * numbers, or that equal the answer, are dropped; null (so the seed is rejected) when the key slip
 * is dropped, fewer than three slips remain, or `accept` refuses the three wrong options shown.
 */
export function numberMcq(
  rng: Rng,
  p: Parts & { answer: number; errors: CommonError<number>[]; accept?: (wrong: number[]) => boolean },
): McqBody | null {
  const ok = (v: number) => Number.isInteger(v) && v > 0 && v !== p.answer;
  const key = p.errors.find((e) => e.key === true);
  if (key === undefined || !ok(key.value)) return null;
  const errors = p.errors.filter((e) => ok(e.value)).map((e) => ({ ...e, value: String(e.value) }));
  const built = textMcq(rng, { ...p, correct: String(p.answer), errors });
  if (built === null) return null;
  const wrong = built.options.filter((o) => o.id !== built.answer).map((o) => Number(o.text));
  if (p.accept !== undefined && !p.accept(wrong)) return null;
  return built;
}

/**
 * A four-option question whose options are words or codes. Slips that are empty (a letter fell
 * outside the alphabet) or would trip the text rules are dropped, as is a correct text that would.
 */
export function wordMcq(
  rng: Rng,
  p: Parts & { correct: string; errors: CommonError<string>[]; accept?: (wrong: string[]) => boolean },
): McqBody | null {
  if (p.correct === '' || unsafeText(p.correct)) return null;
  const errors = p.errors.filter((e) => e.value !== '' && !unsafeText(e.value));
  if (!errors.some((e) => e.key === true)) return null;
  const built = textMcq(rng, { ...p, errors });
  if (built === null) return null;
  const wrong = built.options.filter((o) => o.id !== built.answer).map((o) => o.text);
  if (p.accept !== undefined && !p.accept(wrong)) return null;
  return built;
}

/** Wrong options of a question, as texts. */
export const wrongTexts = (q: McqQuestion) => q.options.filter((o) => o.id !== q.answer).map((o) => o.text);

// ---------------------------------------------------------------- letter codes

/** A letter code: a way of writing a word as another string of capitals. */
export interface CodeRule {
  name: string;
  apply(word: string): string;
}

function shiftWord(word: string, by: (i: number) => number): string {
  return wordOf(places(word).map((p, i) => p + by(i)));
}

const opposite = (word: string) => wordOf(places(word).map((p) => 27 - p));
const reversed = (word: string) => [...word].reverse().join('');

/** Every common letter code, each with its settings (about 400 in all). */
export const CODE_RULES: CodeRule[] = (() => {
  const out: CodeRule[] = [];
  for (let k = -25; k <= 25; k++) {
    if (k !== 0) out.push({ name: `shift ${k}`, apply: (w) => shiftWord(w, () => k) });
    out.push({ name: `reverse, shift ${k}`, apply: (w) => shiftWord(reversed(w), () => k) });
    for (const d of [-3, -2, -1, 1, 2, 3]) {
      out.push({ name: `shift ${k} growing by ${d}`, apply: (w) => shiftWord(w, (i) => k + d * i) });
    }
  }
  out.push({ name: 'opposite letter', apply: opposite });
  out.push({ name: 'reverse, opposite letter', apply: (w) => opposite(reversed(w)) });
  for (const k of [-2, -1, 1, 2]) out.push({ name: `opposite letter, shift ${k}`, apply: (w) => shiftWord(opposite(w), () => k) });
  return out;
})();

/** The common codes that turn the example word into the example code. */
export function codeRulesFitting(word: string, code: string): CodeRule[] {
  return CODE_RULES.filter((r) => r.apply(word) === code);
}

/** Every code for `target` that a common code fitting the example gives. */
export function codesFor(word: string, code: string, target: string): Set<string> {
  const out = new Set<string>();
  for (const r of codeRulesFitting(word, code)) {
    const c = r.apply(target);
    if (c !== '') out.add(c);
  }
  return out;
}

/** Every word among `candidates` that a common code fitting the example turns into `code`. */
export function wordsCodedAs(word: string, exampleCode: string, code: string, candidates: readonly string[]): string[] {
  const rules = codeRulesFitting(word, exampleCode);
  return candidates.filter((c) => rules.some((r) => r.apply(c) === code));
}

// ---------------------------------------------------------------- number codes for letters

/** A rule that writes each letter as a number. */
export interface NumberRule {
  name: string;
  of(place: number): number;
}

export const NUMBER_RULES: NumberRule[] = (() => {
  const out: NumberRule[] = [];
  for (let m = 1; m <= 4; m++) {
    for (let k = -10; k <= 10; k++) {
      out.push({ name: `place × ${m} + ${k}`, of: (p) => m * p + k });
      out.push({ name: `place from Z × ${m} + ${k}`, of: (p) => m * (27 - p) + k });
    }
  }
  out.push({ name: 'place squared', of: (p) => p * p });
  return out;
})();

export const numberCode = (word: string, rule: (p: number) => number) => places(word).map(rule).join('-');

/** Every number code for `target` that a common rule fitting the example gives. */
export function numberCodesFor(word: string, code: string, target: string): Set<string> {
  const out = new Set<string>();
  for (const r of NUMBER_RULES) {
    if (numberCode(word, r.of) === code) out.add(numberCode(target, r.of));
  }
  return out;
}

// ---------------------------------------------------------------- odd one out

export interface Property {
  /** The property, as the explanation names it: 'a prime number'. */
  name: string;
  has(n: number): boolean;
}

export const NUMBER_PROPERTIES: Property[] = [
  { name: 'a prime number', has: isPrime },
  { name: 'a perfect square', has: isSquare },
  { name: 'a perfect cube', has: isCube },
  { name: 'an even number', has: (n) => n % 2 === 0 },
  { name: 'a multiple of 3', has: (n) => n % 3 === 0 },
  { name: 'a multiple of 5', has: (n) => n % 5 === 0 },
  { name: 'a multiple of 7', has: (n) => n % 7 === 0 },
  { name: 'a multiple of 11', has: (n) => n % 11 === 0 },
  { name: 'a two-digit number', has: (n) => n >= 10 && n <= 99 },
];

/**
 * The items each property sets apart: an item is singled out when it is the only one with the
 * property, or the only one without it.
 */
export function singledOut<T>(items: readonly T[], props: readonly { has(x: T): boolean }[]): Set<number> {
  const out = new Set<number>();
  for (const p of props) {
    const flags = items.map((x) => p.has(x));
    const yes = flags.filter(Boolean).length;
    if (yes === 1) out.add(flags.indexOf(true));
    if (yes === items.length - 1) out.add(flags.indexOf(false));
  }
  return out;
}

/** True when the properties single out the item at `odd` and no other item. */
export function onlyOdd<T>(items: readonly T[], odd: number, props: readonly { has(x: T): boolean }[]): boolean {
  const s = singledOut(items, props);
  return s.size === 1 && s.has(odd);
}
