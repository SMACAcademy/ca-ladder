/**
 * Shared pieces for the Q08 permutation templates: template metadata, the convention sentences, the
 * place names used as words, and the counting helpers. `fact` and `P` (the engine's `factorial` and
 * `npr`) are the formulas the generators use; `walk` and `countArrangements` list arrangements one by one, so each `verify` counts by
 * enumeration from the printed question instead of by the formula. The option builders and readers
 * come from `shared/objective`, so Q08 shows its options the same way as the other Paper 3 topics.
 */
import type { Difficulty, McqQuestion, RichText } from '@/content/types';
import { factorial as fact, npr as P } from '@/engine/math/counting';
import { COUNT, numericMcq, type McqBody } from '../shared/objective';
import type { Rng } from '../rng';

export { PEOPLE, person } from './Q05.shared';
export { answerText, count, err, shows, textMcq, withRetries, type McqBody } from '../shared/objective';

export const TOPIC = 'Q08';

/** Static fields of a Q08 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const WORD = 'Here a word is any order of letters; it need not mean anything.';
export const AS_WRITTEN = 'The name as written counts as one of the arrangements.';
export const VOWELS = 'A, E, I, O and U are the vowels; every other letter is a consonant.';
export const LEADING_ZERO = 'A number cannot begin with 0.';
export const ROW = 'People in a row stand in numbered places, so a different order is a different arrangement.';
export const DIFFERENT = 'All the people or things are different from one another.';
export const ROUND =
  'Turning the whole table gives the same seating; only each person’s place relative to the others counts. Clockwise and anticlockwise orders count as different.';
export const POSITIVE_N = 'n is a positive whole number.';

// ---------------------------------------------------------------- places used as words

/** Names with no repeated letter and no letter Y. */
export const PLAIN_WORDS = [
  'JAIPUR', 'PUNJAB', 'BHOPAL', 'INDORE', 'RANCHI', 'SHIMLA', 'NAGPUR', 'KANPUR', 'LUCKNOW', 'BIKANER', 'MANIPUR', 'SOLAPUR',
  'RAJKOT', 'NASHIK',
] as const;

/** Names with at least two letters repeated. */
export const REPEAT_WORDS = ['KOLKATA', 'NAGALAND', 'TIRUPATI', 'ASSAM', 'VADODARA', 'SIKKIM', 'KANNAUJ', 'CUTTACK', 'NAGAON'] as const;

/** Short names with no repeated letter, for dictionary order. */
export const RANK_WORDS = ['DELHI', 'KOCHI', 'NOIDA', 'HUBLI', 'SALEM', 'SURAT', 'SHIMLA', 'RANCHI', 'BHOPAL', 'JAIPUR'] as const;

export const isVowel = (c: string) => 'AEIOU'.includes(c);
export const vowelsOf = (w: string) => [...w].filter(isVowel).length;

/** Letter counts of a word, in order of first appearance. */
export function letterCounts(w: string): Map<string, number> {
  const m = new Map<string, number>();
  for (const c of w) m.set(c, (m.get(c) ?? 0) + 1);
  return m;
}

// ---------------------------------------------------------------- formulas

export { fact, P };

/** The count of unordered choices, used only for the slip of ignoring order. */
export const unordered = (n: number, r: number) => P(n, r) / fact(r);

/** 'n × (n − 1) × ...' for `r` factors, written out: 7 × 6 × 5. */
export const product = (n: number, r: number) =>
  Array.from({ length: r }, (_, i) => n - i).join(' × ');

/** The whole number `v` is, or NaN so that a slip with no exact whole value is dropped. */
export const whole = (v: number) => (Number.isInteger(v) ? v : NaN);

export const WORD_FOR: Record<number, string> = { 2: 'two', 3: 'three', 4: 'four', 5: 'five' };
export const NUMBER_FOR: Record<string, number> = { two: 2, three: 3, four: 4, five: 5 };

// ---------------------------------------------------------------- enumeration for verify

/**
 * Visit every different arrangement of `length` items taken from `items` (equal strings are alike),
 * in sorted order. `keep` sees each partial arrangement, so a rule can cut a branch early.
 */
export function walk(
  items: readonly string[],
  length: number,
  leaf: (seq: readonly string[]) => void,
  keep: (seq: readonly string[]) => boolean = () => true,
): void {
  const left = new Map<string, number>();
  for (const x of items) left.set(x, (left.get(x) ?? 0) + 1);
  const keys = [...left.keys()].sort();
  const seq: string[] = [];
  const go = () => {
    if (seq.length === length) {
      leaf(seq);
      return;
    }
    for (const k of keys) {
      const c = left.get(k) ?? 0;
      if (c === 0) continue;
      left.set(k, c - 1);
      seq.push(k);
      if (keep(seq)) go();
      seq.pop();
      left.set(k, c);
    }
  };
  go();
}

export function countArrangements(items: readonly string[], length: number, keep?: (seq: readonly string[]) => boolean): number {
  let n = 0;
  walk(items, length, () => { n += 1; }, keep);
  return n;
}

/** `n` different labels 'p0', 'p1', ...; labels with a prefix mark a group. */
export const labels = (n: number, prefix = 'p') => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

// ---------------------------------------------------------------- readers for verify

export const promptText = (q: McqQuestion | { prompt: RichText }) => q.prompt.text;

/** Every whole number printed in a text, in order; digit commas are read as grouping only inside a number. */
export const numbersIn = (s: string) => [...s.matchAll(/\d+(?:,\d{2,3})*/g)].map((m) => Number(m[0].replace(/,/g, '')));

/** The name in capitals in a prompt. */
export const wordIn = (s: string) => /\b[A-Z]{4,}\b/.exec(s)?.[0] ?? '';

/** The digits listed after the word 'digits', as strings. */
export const digitsIn = (s: string) => (/digits ((?:\d, )+\d)/.exec(s)?.[1] ?? '').split(', ');

/** The number of letters or digits named by 'three-letter', 'four-digit' and the like. */
export function lengthIn(s: string): number {
  const m = /\b(two|three|four|five)-(?:letter|digit)/.exec(s);
  return NUMBER_FOR[m?.[1] ?? ''] ?? NaN;
}

/** A four-option question whose options are whole counts. */
export function countMcq(rng: Rng, p: Omit<Parameters<typeof numericMcq>[1], 'format'>): McqBody | null {
  return numericMcq(rng, { ...p, format: COUNT });
}
