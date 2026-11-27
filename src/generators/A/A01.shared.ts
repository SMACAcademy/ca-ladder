/**
 * Shared pieces for the A01 templates (meaning and scope of accounting; concepts, principles and
 * conventions): the cast of a scenario, amount helpers, and template builders for scenario
 * multiple-choice, true/false, numeric and long questions. Every builder takes an independent
 * `judge` (or `check`) that decides the answer from the printed prompt alone, so `verify` never
 * trusts what `generate` chose.
 */
import type { CommonError, LongQuestion, McqQuestion, NumericQuestion, Question, Table, TfQuestion } from '@/content/types';
import { formatRupees, isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';

export const TOPIC = 'A01';

export const TF_ASK = 'State whether the statement is true or false, and give a reason.';

// ---------------------------------------------------------------- conventions

export const FY_END = 'The financial year runs from 1 April 2026 to 31 March 2027.';
export const ACCRUAL_BASIS = 'The business keeps its accounts on the accrual basis.';
export const WHOLE_RUPEES = 'Give the answer in whole rupees.';
export const AS1 = 'AS 1 here means the Accounting Standard on disclosure of accounting policies.';
export const LOWER_OF = 'Inventory is valued at the lower of cost and net realisable value.';

// ---------------------------------------------------------------- the cast of a scenario

const PEOPLE = [
  'Arjun', 'Meera', 'Kabir', 'Farah', 'Rohit', 'Nandini', 'Vikram', 'Lakshmi', 'Imran', 'Gurpreet',
  'Anjali', 'Joseph', 'Tenzin', 'Priya', 'Suresh', 'Kavya', 'Harish', 'Zoya',
] as const;

const FIRMS = [
  'Kaveri Traders', 'Sahyadri Hardware', 'Narmada Electricals', 'Lotus Garments', 'Konark Furnishings',
  'Malabar Spice House', 'Vindhya Tiles', 'Godavari Stationers', 'Tapti Footwear', 'Gomti Book Depot',
] as const;

const COMPANIES = [
  'Nilgiri Textiles Ltd.', 'Deccan Polymers Ltd.', 'Sundarban Foods Ltd.', 'Aravalli Ceramics Ltd.',
  'Satpura Packaging Ltd.', 'Konkan Agro Ltd.', 'Vindhya Paper Ltd.', 'Shivalik Tools Ltd.',
] as const;

export interface Cast {
  /** The proprietor of the firm. */
  owner: string;
  /** Another person (an accountant, a customer). */
  other: string;
  /** A sole proprietor's firm. */
  firm: string;
  /** A company. */
  company: string;
}

export function pickCast(rng: Rng): Cast {
  const [owner, other] = rng.shuffle(PEOPLE) as [string, string];
  return { owner, other, firm: rng.pick(FIRMS), company: rng.pick(COMPANIES) };
}

export const rupees = (n: number) => formatRupees(n);

/** The possessive of a name: 'Imran’s', but 'Kaveri Traders’' for a name ending in s. */
export const poss = (name: string) => (name.endsWith('s') ? `${name}’` : `${name}’s`);

/** Every amount written as '₹ 1,20,000' in a string, in order. */
export function rupeesIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

/** The amount in a table row whose first cell matches `re`; NaN when there is none. */
export function rowAmount(t: Table | undefined, re: RegExp): number {
  const row = t?.rows.find((r) => re.test(r[0] ?? ''));
  const n = rupeesIn(row?.[1] ?? '')[0];
  return n === undefined ? NaN : n;
}

// ---------------------------------------------------------------- errors and rules

export function err<V>(value: V, mistake: string, why: string, key?: true): CommonError<V> {
  return key ? { value, mistake, why, key } : { value, mistake, why };
}

type StaticKeys = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
export type Body<Q extends Question> = Omit<Q, StaticKeys>;

export function meta(id: string, conceptId: string, kind: Question['kind'], difficulty: Question['difficulty'], marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks };
}

export const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

/**
 * True when the answer option reads exactly `expected` and no other option does, and the errors
 * cover every other option with exactly one key mistake.
 */
export function mcqOk(q: McqQuestion, expected: string | undefined): boolean {
  if (expected === undefined) return false;
  const others = q.options.filter((o) => o.id !== q.answer);
  const errorIds = q.errors.map((e) => e.value).sort();
  return (
    answerText(q) === expected &&
    others.every((o) => o.text !== expected) &&
    q.errors.filter((e) => e.key === true).length === 1 &&
    errorIds.join() === others.map((o) => o.id).sort().join()
  );
}

/** First rule whose pattern matches decides; undefined when none matches. */
export function byRules<T>(rules: [RegExp, T | ((text: string) => T | undefined)][]) {
  return (text: string): T | undefined => {
    for (const [re, out] of rules) if (re.test(text)) return typeof out === 'function' ? (out as (t: string) => T | undefined)(text) : out;
    return undefined;
  };
}

// ---------------------------------------------------------------- multiple choice from a bank of cases

/** One multiple-choice case: the scenario and question, the right option and the named slips. */
export interface McqCase {
  text: string;
  correct: string;
  errors: CommonError<string>[];
  working: string;
  explanation: string;
  tables?: Table[];
}

export function caseMcqTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Question['difficulty'];
  cases: ((c: Cast, rng: Rng) => McqCase | null)[];
  hints: string[];
  conventions?: string[];
  /** Independent rule: the text of the right option, decided from the printed prompt. */
  judge: (prompt: string, q: McqQuestion) => string | undefined;
  version?: number;
}): Template<McqQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'mcq', p.difficulty, 1, p.version),
    kind: 'mcq',
    generate(rng): Body<McqQuestion> | null {
      const k = rng.pick(p.cases)(pickCast(rng), rng);
      if (k === null) return null;
      const { options, answer, errors } = mcqFromErrors(rng, k.correct, k.errors);
      return {
        prompt: k.tables ? { text: k.text, tables: k.tables } : { text: k.text },
        conventions: p.conventions ?? [],
        hints: p.hints,
        working: [{ title: 'Apply the idea', text: k.working }],
        explanation: k.explanation,
        options,
        answer,
        errors,
      };
    },
    verify(q) {
      return mcqOk(q, p.judge(q.prompt.text, q));
    },
  };
}

// ---------------------------------------------------------------- true/false

export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
}

export const tf = (statement: string, answer: boolean, reason: string, mistake: string, why: string): TfItem => ({
  statement,
  answer,
  reason,
  mistake,
  why,
});

export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Question['difficulty'];
  items: ((c: Cast, rng: Rng) => TfItem | null)[];
  hints: string[];
  conventions?: string[];
  judge: (prompt: string) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version),
    kind: 'tf',
    generate(rng): Body<TfQuestion> | null {
      const item = rng.pick(p.items)(pickCast(rng), rng);
      if (item === null) return null;
      return {
        prompt: { text: `${TF_ASK}\n\n${item.statement}` },
        conventions: p.conventions ?? [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.reason }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [err(!item.answer, item.mistake, item.why, true)],
      };
    },
    verify(q) {
      return p.judge(q.prompt.text) === q.answer && q.errors.length === 1 && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

// ---------------------------------------------------------------- numeric bodies

/**
 * Keep the numeric slips a learner could type: drop any equal to the answer, keep the first of
 * equal values (a key mistake wins). Null when the key mistake is lost or fewer than two remain.
 */
export function tidyErrors(answer: number, errors: CommonError<number>[]): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e of errors) {
    if (!isWhole(e.value) || e.value === answer) continue;
    const at = out.findIndex((x) => x.value === e.value);
    if (at === -1) out.push(e);
    else if (e.key === true && out[at]?.key !== true) out[at] = e;
  }
  if (!out.some((e) => e.key === true) || out.length < 2) return null;
  return out;
}

/** Assemble a whole-rupee numeric body with zero tolerance; null when the errors cannot be tidied. */
export function numericBody(p: {
  prompt: Body<NumericQuestion>['prompt'];
  conventions: string[];
  hints: string[];
  working: Body<NumericQuestion>['working'];
  explanation: string;
  answer: number;
  errors: CommonError<number>[];
}): Body<NumericQuestion> | null {
  if (!isWhole(p.answer)) return null;
  const errors = tidyErrors(p.answer, p.errors);
  if (errors === null) return null;
  return {
    prompt: p.prompt,
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    unit: 'rupees',
    answer: p.answer,
    tolerance: 0,
    display: rupees(p.answer),
    errors,
  };
}

// ---------------------------------------------------------------- long answers

export interface LongBody {
  prompt: string;
  steps: { text: string; marks: number }[];
  hints: string[];
  working: string;
  explanation: string;
  conventions?: string[];
}

/**
 * A long answer marked by steps. `check` is the independent rule list: one pattern per step, in
 * order, built from the printed prompt.
 */
export function longTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Question['difficulty'];
  marks: number;
  build: (c: Cast, rng: Rng) => LongBody | null;
  check: (prompt: string) => RegExp[] | undefined;
  version?: number;
}): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.marks, p.version),
    kind: 'long',
    generate(rng): Body<LongQuestion> | null {
      const b = p.build(pickCast(rng), rng);
      if (b === null) return null;
      return {
        prompt: { text: b.prompt },
        conventions: b.conventions ?? [],
        hints: b.hints,
        working: [{ title: 'Plan the answer', text: b.working }],
        explanation: b.explanation,
        steps: b.steps,
      };
    },
    verify(q) {
      const checks = p.check(q.prompt.text);
      return (
        checks !== undefined &&
        q.steps.length === checks.length &&
        q.steps.every((s, i) => s.marks > 0 && (checks[i]?.test(s.text) ?? false)) &&
        q.steps.reduce((sum, s) => sum + s.marks, 0) === q.marks
      );
    },
  };
}
