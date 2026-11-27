/**
 * Shared pieces for the L02 templates (nature of contracts: offer and acceptance): the cast of a
 * scenario, dates for postal timelines, and template builders for law-style multiple-choice,
 * true/false, set and long questions. Every builder takes an independent `judge` that decides the
 * answer from the printed prompt alone, so `verify` never trusts what `generate` chose.
 */
import type { CommonError, LongQuestion, McqQuestion, Question, TfQuestion } from '@/content/types';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { err, TF_ASK } from './law.shared';

export const TOPIC = 'L02';

export { err, TF_ASK };

// ---------------------------------------------------------------- conventions and fixed wording

export const ACT = 'Answer under the Indian Contract Act, 1872.';
export const POST = 'Letters are sent by post, and each event happens on the date shown.';
export const PHONE = 'A message given by telephone is heard by the other party at once.';

// ---------------------------------------------------------------- the cast of a scenario

const PEOPLE = [
  'Arjun', 'Meera', 'Kabir', 'Farah', 'Rohit', 'Nandini', 'Vikram', 'Lakshmi', 'Imran', 'Gurpreet',
  'Anjali', 'Joseph', 'Tenzin', 'Priya', 'Suresh', 'Kavya', 'Harish', 'Zoya',
] as const;

const FIRMS = [
  'Kaveri Traders', 'Sahyadri Steels', 'Narmada Agencies', 'Lotus Garments', 'Deccan Tools',
  'Malabar Spices', 'Konark Furniture', 'Brahmaputra Tea Co.', 'Vindhya Tiles', 'Aravalli Motors',
] as const;

export interface Goods {
  /** With its article or quantity: 'a used delivery van'. */
  a: string;
  /** For 'the ...': 'used delivery van'. */
  the: string;
  min: number;
  max: number;
  step: number;
}

const goods = (a: string, min: number, max: number, step: number): Goods => ({ a, the: a.replace(/^(a|an) /, ''), min, max, step });

const GOODS: Goods[] = [
  goods('a used delivery van', 300000, 700000, 10000),
  goods('a printing machine', 150000, 450000, 5000),
  goods('a second-hand tractor', 250000, 600000, 10000),
  goods('200 bags of basmati rice', 150000, 300000, 5000),
  goods('50 office chairs', 60000, 150000, 2500),
  goods('a diesel generator', 90000, 250000, 5000),
  goods('a commercial refrigerator', 40000, 120000, 2000),
  goods('500 kg of cardamom', 400000, 900000, 10000),
];

export interface Cast {
  /** The proposer (or the first party). */
  p: string;
  /** The person to whom the offer is made (or the second party). */
  a: string;
  /** A third person. */
  c: string;
  firm: string;
  goods: Goods;
  /** The price offered. */
  price: number;
  /** A lower price, for counter-offers. */
  lower: number;
}

export function pickCast(rng: Rng): Cast {
  const [p, a, c] = rng.shuffle(PEOPLE) as [string, string, string];
  const g = rng.pick(GOODS);
  const price = rng.step(g.min, g.max, g.step);
  const lower = price - g.step * rng.int(2, 5);
  return { p, a, c, firm: rng.pick(FIRMS), goods: g, price, lower };
}

export const rupees = (n: number) => formatRupees(n);

/** The possessive of a name: 'Imran’s', but 'Kaveri Traders’' for a name ending in s. */
export const poss = (name: string) => (name.endsWith('s') ? `${name}’` : `${name}’s`);

// ---------------------------------------------------------------- dates

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

/** A day in a month of 2026, written '5 June 2026'. */
export interface Day {
  day: number;
  month: number;
  year: number;
}

export const dayText = (d: Day) => `${d.day} ${MONTHS[d.month]} ${d.year}`;
export const onDay = (base: Day, day: number): Day => ({ ...base, day });

/** A month of 2026 for a timeline (days 1 to 28 are always valid). */
export function pickMonth(rng: Rng): Day {
  return { day: 1, month: rng.int(0, 11), year: 2026 };
}

const DATE_RE = /(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})/;

/** A sortable number for a date written '5 June 2026'; NaN when there is none. */
export function readDate(s: string | undefined): number {
  const m = DATE_RE.exec(s ?? '');
  if (!m) return NaN;
  return Number(m[3]) * 400 + MONTHS.indexOf(m[2] as (typeof MONTHS)[number]) * 32 + Number(m[1]);
}

/** Every date in a string, in order, as sortable numbers. */
export function datesIn(s: string): number[] {
  return [...s.matchAll(new RegExp(DATE_RE.source, 'g'))].map((m) => readDate(m[0]));
}

// ---------------------------------------------------------------- errors

type StaticKeys = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
export type Body<Q extends Question> = Omit<Q, StaticKeys>;

function meta(id: string, conceptId: string, kind: Question['kind'], difficulty: Question['difficulty'], marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks };
}

export const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

/**
 * True when the answer option matches `re` and no other option does, and the errors cover every
 * other option with exactly one key mistake.
 */
export function mcqOk(q: McqQuestion, re: RegExp | undefined): boolean {
  if (re === undefined) return false;
  const others = q.options.filter((o) => o.id !== q.answer);
  return (
    re.test(answerText(q)) &&
    others.every((o) => !re.test(o.text)) &&
    q.errors.filter((e) => e.key === true).length === 1 &&
    q.errors.every((e) => e.value !== q.answer)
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
  /** Optional table printed under the prompt (a timeline). */
  tables?: McqQuestion['prompt']['tables'];
}

export function caseMcqTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Question['difficulty'];
  cases: ((c: Cast, rng: Rng) => McqCase | null)[];
  hints: string[];
  conventions?: string[];
  /** Independent rule: the pattern only the right option matches, decided from the prompt. */
  judge: (prompt: string, q: McqQuestion) => RegExp | undefined;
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
        conventions: [ACT, ...(p.conventions ?? [])],
        hints: p.hints,
        working: [{ title: 'Apply the rule', text: k.working }],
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
  tables?: TfQuestion['prompt']['tables'];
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
  judge: (prompt: string, q: TfQuestion) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version),
    kind: 'tf',
    generate(rng): Body<TfQuestion> | null {
      const item = rng.pick(p.items)(pickCast(rng), rng);
      if (item === null) return null;
      const text = `${TF_ASK}\n\n${item.statement}`;
      return {
        prompt: item.tables ? { text, tables: item.tables } : { text },
        conventions: [ACT, ...(p.conventions ?? [])],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.reason }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [err(!item.answer, item.mistake, item.why, true)],
      };
    },
    verify(q) {
      return p.judge(q.prompt.text, q) === q.answer && q.errors.length === 1 && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

// ---------------------------------------------------------------- long answers

export interface LongBody {
  prompt: string;
  tables?: LongQuestion['prompt']['tables'];
  steps: { text: string; marks: number }[];
  hints: string[];
  working: string;
  explanation: string;
  conventions?: string[];
}

/**
 * A long answer marked by steps. `check` is the independent rule list: one pattern per step, in order,
 * built from the printed prompt (so a step that states the wrong verdict fails).
 */
export function longTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Question['difficulty'];
  marks: number;
  build: (c: Cast, rng: Rng) => LongBody | null;
  check: (prompt: string, q: LongQuestion) => RegExp[] | undefined;
  version?: number;
}): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.marks, p.version),
    kind: 'long',
    generate(rng): Body<LongQuestion> | null {
      const b = p.build(pickCast(rng), rng);
      if (b === null) return null;
      return {
        prompt: b.tables ? { text: b.prompt, tables: b.tables } : { text: b.prompt },
        conventions: [ACT, ...(b.conventions ?? [])],
        hints: b.hints,
        working: [{ title: 'Plan the answer', text: b.working }],
        explanation: b.explanation,
        steps: b.steps,
      };
    },
    verify(q) {
      const checks = p.check(q.prompt.text, q);
      return (
        checks !== undefined &&
        q.steps.length === checks.length &&
        q.steps.every((s, i) => s.marks > 0 && (checks[i]?.test(s.text) ?? false)) &&
        q.steps.reduce((sum, s) => sum + s.marks, 0) === q.marks
      );
    },
  };
}

/** Law-style step labels used by every case answer. */
export const PROVISION = 'Provision:';
export const FACTS = 'Facts applied:';
export const CONCLUSION = 'Conclusion:';
export const VARIATION = 'Variation:';

// ---------------------------------------------------------------- set items

export function setMeta(id: string, conceptId: string, difficulty: Question['difficulty'], marks: number, version = 1) {
  return meta(id, conceptId, 'set', difficulty, marks, version);
}

/** A multiple-choice item inside a set, with the item id `gen:<set>:<version>:<seed>#n`. */
export function mcqItem(
  rng: Rng,
  s: { setId: string; version: number; seed: number; n: number; conceptId: string; difficulty: Question['difficulty']; marks: number },
  text: string,
  correct: string,
  errors: CommonError<string>[],
  explanation: string,
): McqQuestion {
  const { options, answer, errors: optionErrors } = mcqFromErrors(rng, correct, errors);
  return {
    id: `gen:${s.setId}:${s.version}:${s.seed}#${s.n}`,
    templateId: s.setId,
    topicId: TOPIC,
    conceptId: s.conceptId,
    kind: 'mcq',
    difficulty: s.difficulty,
    marks: s.marks,
    prompt: { text },
    conventions: [],
    hints: [],
    working: [],
    explanation,
    options,
    answer,
    errors: optionErrors,
  };
}

/** A true/false item inside a set. */
export function tfItem(
  s: { setId: string; version: number; seed: number; n: number; conceptId: string; difficulty: Question['difficulty'] },
  item: TfItem,
): TfQuestion {
  return {
    id: `gen:${s.setId}:${s.version}:${s.seed}#${s.n}`,
    templateId: s.setId,
    topicId: TOPIC,
    conceptId: s.conceptId,
    kind: 'tf',
    difficulty: s.difficulty,
    marks: 2,
    prompt: { text: `${TF_ASK}\n\n${item.statement}` },
    conventions: [],
    hints: [],
    working: [],
    explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
    answer: item.answer,
    reason: item.reason,
    errors: [err(!item.answer, item.mistake, item.why, true)],
  };
}
