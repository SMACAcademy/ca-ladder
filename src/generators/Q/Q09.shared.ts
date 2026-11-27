/**
 * Shared pieces for the Q09 combination templates: template metadata, the convention sentences the
 * questions state, scenes, and the way nCr is written in prompts and working. Option builders and
 * readers come from `shared/objective`, so Q09 shows its options the same way as the other Paper 3 topics.
 */
import type { CommonError, Difficulty, RichText, WorkingStep } from '@/content/types';
import type { Rng } from '../rng';
import { count, textMcq, type McqBody } from '../shared/objective';
import { ncr } from './Q09.math';

export { PEOPLE, person, twoPeople } from './Q05.shared';
export {
  answerText,
  cellsOf,
  count,
  err,
  readNumber,
  rowNumbers,
  shows,
  textMcq,
  withRetries,
  type McqBody,
} from '../shared/objective';

export const TOPIC = 'Q09';

/** Static fields of a Q09 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const NOTATION = 'nCr is the number of selections of r things from n different things.';
export const DIFFERENT = 'All the people or things are different from one another.';
export const ONLY_WHO = 'Only who or what is chosen matters, not the order of choosing.';
export const SELECTION = [DIFFERENT, ONLY_WHO];

// ---------------------------------------------------------------- how nCr is written

export const c = (n: number | string, r: number | string) => `${n}C${r}`;

function falling(n: number, r: number): string {
  return Array.from({ length: r }, (_, k) => n - k).join(' × ');
}

/** '10C3 = 10 × 9 × 8 ÷ (3 × 2 × 1) = 120'; the smaller of r and n − r is worked. */
export function cWork(n: number, r: number): string {
  const name = c(n, r);
  const value = count(ncr(n, r));
  if (r === 0 || r === n) return `${name} = 1`;
  if (r === 1) return `${name} = ${n}`;
  const s = Math.min(r, n - r);
  const start = s === r ? name : `${name} = ${c(n, s)}`;
  if (s === 1) return `${start} = ${n}`;
  return `${start} = ${falling(n, s)} ÷ (${falling(s, s)}) = ${value}`;
}

/** Every nCr written in a text, as [n, r] pairs. */
export function cPairs(text: string): [number, number][] {
  return [...text.matchAll(/(\d+)C(\d+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
}

/** Every whole number in a text, in order; digit grouping commas are read as part of the number. */
export function wholeNumbers(text: string): number[] {
  return [...text.matchAll(/\d+(?:,\d+)*/g)].map((m) => Number(m[0].replace(/,/g, '')));
}

// ---------------------------------------------------------------- scenes

export const FIRMS = [
  'Kaveri Traders', 'Sai Krupa Stores', 'Mehta Hardware', 'Noor Textiles', 'Balaji Electricals', 'Ganga Fabrics',
  'Shree Ram Agencies', 'Patel Seeds', 'Nilgiri Bakery', 'Deccan Castings Ltd.', 'Teesta Tea Company', 'Konark Packaging Ltd.',
] as const;

/** A pool of one kind of person and the job some of them are chosen for. */
export const POOLS = [
  { plural: 'clerks', job: 'the year-end stock count' },
  { plural: 'accountants', job: 'the tax audit team' },
  { plural: 'branch managers', job: 'a training programme in Pune' },
  { plural: 'salespeople', job: 'the stall at a trade fair' },
  { plural: 'supervisors', job: 'the safety committee' },
  { plural: 'trainees', job: 'a factory visit' },
  { plural: 'drivers', job: 'the festival delivery run' },
  { plural: 'quality checkers', job: 'the quality review panel' },
] as const;

export type Pool = (typeof POOLS)[number];

/** Two pools of people and the panel chosen from them. */
export const PAIRS = [
  { first: 'engineers', second: 'accountants', panel: 'a project committee' },
  { first: 'managers', second: 'clerks', panel: 'a staff welfare committee' },
  { first: 'teachers', second: 'parents', panel: 'a school fee committee' },
  { first: 'doctors', second: 'nurses', panel: 'a hospital purchase committee' },
  { first: 'senior members', second: 'junior members', panel: 'a society managing committee' },
  { first: 'farmers', second: 'traders', panel: 'a market yard committee' },
] as const;

export const firm = (rng: Rng) => rng.pick(FIRMS);

// ---------------------------------------------------------------- the option builder

/**
 * A four-option question whose options are exact whole counts. It works like `numericMcq`, with one
 * difference: an option may sit 1 from the answer, because off-by-one slips (forgetting to reject
 * the empty choice, forgetting to add the line back) are the key mistakes of this topic and an exact
 * count carries no rounding. A slip is dropped when it is not a positive whole number, equals the
 * answer or an earlier slip, or lies outside ten times the answer either way. Null when the key slip
 * is dropped or fewer than three slips remain. The answer's place among the sorted options is drawn
 * from the places the pool allows.
 */
export function countMcq(
  rng: Rng,
  p: { prompt: RichText; conventions: string[]; hints: string[]; working: WorkingStep[]; explanation: string; answer: number; errors: CommonError<number>[] },
): McqBody | null {
  const { answer, errors, ...parts } = p;
  if (!Number.isInteger(answer) || answer <= 0) return null;
  const fits = (v: number) => Number.isInteger(v) && v > 0 && v !== answer && v <= 10 * answer && v >= answer / 10;
  const key = errors.find((e) => e.key === true);
  if (key === undefined || !fits(key.value)) return null;
  const plain: CommonError<number>[] = [];
  for (const e of errors) {
    if (e.key !== true && fits(e.value) && e.value !== key.value && !plain.some((x) => x.value === e.value)) plain.push(e);
  }
  if (plain.length < 2) return null;
  type Pair = [CommonError<number>, CommonError<number>];
  const pairs: Pair[] = plain.flatMap((x, i) => plain.slice(i + 1).map((y): Pair => [x, y]));
  const rankOf = ([x, y]: Pair) => [key, x, y].filter((e) => e.value < answer).length;
  const rank = rng.pick([...new Set(pairs.map(rankOf))].sort());
  const [x, y] = rng.pick(pairs.filter((pair) => rankOf(pair) === rank));
  return textMcq(rng, { ...parts, correct: count(answer), errors: [key, x, y].map((e) => ({ ...e, value: count(e.value) })) });
}
