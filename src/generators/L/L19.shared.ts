/**
 * Shared pieces for the L19 Companies Act, 2013 templates: the governing-Act convention, names of
 * companies and people, multiple-choice and true/false bodies, and two bank-driven template builders.
 *
 * A bank entry is written with tokens such as `{co}` or `{p}`; each seed fills them with names. The
 * verdict or answer is kept in a separate key table, so `verify` reads the statement back, finds the
 * one entry it matches and checks the shown answer against that key rather than against the generator.
 */
import { factEntry } from '@/content/facts';
import type { CommonError, Difficulty, McqQuestion, QuestionKind } from '@/content/types';
import type { Rng } from '../rng';
import { err, TF_ASK, type Body, sumOf, bankBuilders, optionText } from './law.shared';

export const TOPIC = 'L19';

export { err, TF_ASK, type Body, sumOf };
export { fill, readBack, mcqBody, optionText, type TfEntry } from './law.shared';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

/** Every L19 question names the governing Act. */
export const ACT = 'Answer under the Companies Act, 2013.';

/** The date the small company limits are read for: the first paper of the January 2027 sitting (`src/content/exams.ts`). */
export const SMALL_ON = '2027-01-03';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A 'YYYY-MM-DD' date in words, such as 1 December 2025. */
export function dateWords(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/**
 * The small company limits every question that depends on them states (Section 2(85) with the rules),
 * read from the facts module for the exam date and printed with the date they took effect.
 */
const smallCapital = factEntry('smallCompanyPaidUpMaxCrore', SMALL_ON);
const smallTurnover = factEntry('smallCompanyTurnoverMaxCrore', SMALL_ON);
export const SMALL_CAPITAL_CRORE = smallCapital.value;
export const SMALL_TURNOVER_CRORE = smallTurnover.value;
const SMALL_FROM =
  smallCapital.from === smallTurnover.from
    ? `the limits in force from ${dateWords(smallCapital.from)}`
    : `the capital limit in force from ${dateWords(smallCapital.from)} and the turnover limit from ${dateWords(smallTurnover.from)}`;
export const SMALL_LIMITS = `Take the prescribed limits for a small company as paid-up share capital not exceeding ₹ ${SMALL_CAPITAL_CRORE} crore and turnover not exceeding ₹ ${SMALL_TURNOVER_CRORE} crore, ${SMALL_FROM}.`;

// ---------------------------------------------------------------- names

export const COMPANIES = [
  'Nilgiri Textiles',
  'Kaveri Agro',
  'Sahyadri Polymers',
  'Ganga Foods',
  'Deccan Tiles',
  'Malabar Spices',
  'Thar Solar',
  'Konkan Marine',
  'Vindhya Cement',
  'Aravalli Pharma',
  'Narmada Steel',
  'Godavari Paper',
  'Chilika Fisheries',
  'Shivalik Motors',
  'Sundarban Herbals',
  'Tapti Garments',
] as const;

export const PEOPLE = [
  'Ritu Sharma',
  'Anil Mehta',
  'Farhan Qureshi',
  'Lakshmi Iyer',
  'Gurpreet Singh',
  'Meenakshi Rao',
  'Arjun Nair',
  'Sneha Kulkarni',
  'Vikram Joshi',
  'Zoya Khan',
  'Harish Patel',
  'Deepa Menon',
  'Kunal Bose',
  'Nirmala Das',
] as const;

/** Two different picks from a list. */
export function pickTwo<T>(rng: Rng, xs: readonly T[]): [T, T] {
  const [a, b] = rng.shuffle(xs);
  if (a === undefined || b === undefined) throw new Error('pickTwo needs two items');
  return [a, b];
}

/** Default token values: two companies (`co`, `co2`) and two people (`p`, `q`). */
export function pickVars(rng: Rng): Record<string, string> {
  const [co, co2] = pickTwo(rng, COMPANIES);
  const [p, q] = pickTwo(rng, PEOPLE);
  return { co, co2, p, q };
}

// ---------------------------------------------------------------- small helpers

/** A label in running text: first letter lowered, except that "Section" keeps its capital. */
export const lowerFirst = (s: string) => (s.startsWith('Section') ? s : s.charAt(0).toLowerCase() + s.slice(1));

// ---------------------------------------------------------------- multiple choice

/** The answer text is `expected`, the four options are distinct, a key mistake is shown and no error points at the answer. */
export function mcqOk(q: Pick<McqQuestion, 'options' | 'answer' | 'errors'>, expected: string): boolean {
  const ids = new Set(q.options.map((o) => o.id));
  return (
    optionText(q, q.answer) === expected &&
    q.options.length === 4 &&
    new Set(q.options.map((o) => o.text)).size === 4 &&
    q.errors.length === 3 &&
    q.errors.some((e) => e.key === true) &&
    q.errors.every((e) => e.value !== q.answer && ids.has(e.value))
  );
}

/** A scenario of a bank-driven multiple-choice template. Wrong options are named slips. */
export interface McqScenario {
  id: string;
  /** The facts, with tokens. */
  text: string;
  /** The correct option, with tokens; must equal the key table entry for `id`. */
  answer: string;
  /** At least three wrong options, with tokens; one is the key mistake. */
  wrong: CommonError<string>[];
  /** Why the answer is right: the explanation and the working. */
  rule: string;
}

/** Bank-driven templates from law.shared's `bankBuilders`, with this topic's frame and names. */
export const { bankMcq, bankTf } = bankBuilders({ topic: TOPIC, frame: ACT, pickVars, mcqOk });

// ---------------------------------------------------------------- long answers

/** The five steps of a law-style long answer and their marks (7 in all). */
export const LONG_MARKS = [2, 2, 1, 1, 1] as const;
export const LONG_TITLES = ['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion'] as const;

/**
 * The marking steps and working of a long answer in the house pattern: each step is led by its label
 * (Provision, Facts applied, Conclusion, Variation, Variation conclusion) and marked 2/2/1/1/1.
 */
export function longParts(texts: readonly string[]) {
  return {
    working: texts.map((text, i) => ({ title: LONG_TITLES[i] ?? '', text })),
    steps: texts.map((text, i) => ({ text: `${LONG_TITLES[i] ?? ''}: ${text}`, marks: LONG_MARKS[i] ?? 1 })),
  };
}
