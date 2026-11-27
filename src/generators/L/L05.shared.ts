/**
 * Shared pieces for the L05 performance of contract templates: conventions, names, dates, token
 * filling, and the bank-driven multiple-choice and true/false builders.
 *
 * A bank entry is written with tokens such as `{p}` or `{f}`; each seed fills them. The answer or
 * verdict is kept in a separate key table, so `verify` reads the statement back, finds the one entry
 * it matches and checks the shown answer against that key rather than against the generator.
 */
import type { CommonError, Difficulty, LongQuestion, McqQuestion, NumericQuestion, QuestionKind } from '@/content/types';
import { formatRupees, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, TF_ASK, type Body, sumOf, bankBuilders, fill, readBack, mcqBody, mcqOk, type McqScenario } from './law.shared';

export const TOPIC = 'L05';

export { err, TF_ASK, type Body, sumOf };
export { fill, readBack, mcqBody, optionText, mcqOk, type McqScenario, type TfEntry } from './law.shared';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

export const rupees = (n: number) => formatRupees(n);
export const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/** Every rupee amount in a text, in order. */
export function rupeesIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

// ---------------------------------------------------------------- conventions

export const ICA = 'Answer under the Indian Contract Act, 1872.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';

// ---------------------------------------------------------------- names

export const PEOPLE = [
  'Sanjana Pillai',
  'Tariq Ansari',
  'Bhavna Shah',
  'Devendra Yadav',
  'Priya Chatterjee',
  'Nikhil Gowda',
  'Shabnam Mirza',
  'Harpreet Gill',
  'Revathi Subramanian',
  'Vivek Pandey',
  'Aparna Deshmukh',
  'Thomas Kurian',
] as const;

export const FIRMS = [
  'Vaigai Paints',
  'Sharada Stores',
  'Mandovi Hardware',
  'Tapti Chemicals',
  'Bhavani Traders',
  'Saraswati Agencies',
  'Pennar Ceramics',
  'Damodar Steel Traders',
  'Kosi Agro Mart',
  'Hooghly Packaging',
  'Satpura Timber Depot',
  'Periyar Spices',
] as const;

/** Default token values: three people, three firms and two amounts, the second the smaller. */
export function pickVars(rng: Rng): Record<string, string> {
  const [p = '', q = '', r = ''] = rng.shuffle(PEOPLE);
  const [f = '', g = '', h = ''] = rng.shuffle(FIRMS);
  const big = rng.step(200000, 900000, 50000);
  return { p, q, r, f, g, h, s: rupees(big), t: rupees(big - rng.step(25000, 150000, 25000)) };
}

// ---------------------------------------------------------------- dates

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

export interface Day {
  d: number;
  /** 0-based month. */
  m: number;
  y: number;
}

export const dayText = (x: Day) => `${x.d} ${MONTHS[x.m]} ${x.y}`;
export const dayNum = (x: Day) => x.y * 10000 + (x.m + 1) * 100 + x.d;

/** Every date written as '12 May 2026' in a text, as sortable numbers, in order. */
export function datesIn(s: string): number[] {
  const names = MONTHS.join('|');
  return [...s.matchAll(new RegExp(`(\\d{1,2}) (${names}) (\\d{4})`, 'g'))].map(
    (m) => Number(m[3]) * 10000 + (MONTHS.indexOf(m[2] as (typeof MONTHS)[number]) + 1) * 100 + Number(m[1]),
  );
}

/** Two 2026 dates in order: the day of the contract and a day some months later. */
export function pickDates(rng: Rng): { made: Day; due: Day } {
  const made: Day = { d: rng.int(2, 26), m: rng.int(0, 5), y: 2026 };
  return { made, due: { d: rng.int(2, 26), m: made.m + rng.int(2, 5), y: 2026 } };
}

// ---------------------------------------------------------------- multiple choice

/**
 * A multiple-choice template drawn from a bank of scenarios. The prompt is the filled facts, a blank
 * line and the fixed question `ask`. `key` maps each scenario id to its correct option (with tokens),
 * written apart from the bank so verify does not simply echo the generator.
 */
export function bankMcq(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  ask: string;
  scenarios: McqScenario[];
  key: Record<string, string>;
  hints: string[];
  conventions?: string[];
  vars?: (rng: Rng) => Record<string, string>;
  version?: number;
}): Template<McqQuestion> {
  const vars = p.vars ?? pickVars;
  return {
    ...meta(p.id, p.conceptId, 'mcq', p.difficulty, 1, p.version ?? 1),
    generate(rng): Body<McqQuestion> | null {
      const s = rng.pick(p.scenarios);
      const v = vars(rng);
      return mcqBody(rng, {
        prompt: { text: `${fill(s.text, v)}\n\n${p.ask}` },
        conventions: [ICA, ...(p.conventions ?? [])],
        hints: p.hints,
        working: [{ title: 'Apply the rule', text: fill(s.rule, v) }],
        explanation: `${fill(s.answer, v)}. ${fill(s.rule, v)}`,
        correct: fill(s.answer, v),
        errors: s.wrong.map((e) => ({ ...e, value: fill(e.value, v), mistake: fill(e.mistake, v), why: fill(e.why, v) })),
      });
    },
    verify(q) {
      const suffix = `\n\n${p.ask}`;
      if (!q.prompt.text.endsWith(suffix) || q.conventions[0] !== ICA) return false;
      const facts = q.prompt.text.slice(0, -suffix.length);
      const hits = p.scenarios.flatMap((s) => {
        const v = readBack(s.text, facts);
        return v === null ? [] : [{ s, v }];
      });
      const hit = hits[0];
      const answer = hit === undefined ? undefined : p.key[hit.s.id];
      if (hits.length !== 1 || hit === undefined || answer === undefined) return false;
      return mcqOk(q, fillKnown(answer, hit.v, q));
    },
  };
}

/**
 * Fill a key entry with the tokens read back from the facts. A token that the facts do not carry
 * leaves the entry unmatched, so verify fails rather than throws.
 */
function fillKnown(answer: string, v: Record<string, string>, q: Pick<McqQuestion, 'options'>): string {
  try {
    return fill(answer, v);
  } catch {
    return `${q.options.length}`;
  }
}

// ---------------------------------------------------------------- true/false

/** Bank-driven templates from law.shared's `bankBuilders`, with this topic's frame and names. */
export const { bankTf } = bankBuilders({ topic: TOPIC, frame: ICA, pickVars });

// ---------------------------------------------------------------- ordering

export const ROMAN = ['(i)', '(ii)', '(iii)', '(iv)'] as const;

/** The labels of `shown` (items in prompt order) listed in the order of `sequence`. */
export function sequenceText(shown: readonly string[], sequence: readonly string[]): string {
  return sequence.map((s) => ROMAN[shown.indexOf(s)] ?? '?').join(', ');
}

/** The labelled list of a prompt, read back: label text in prompt order. */
export function readLabelled(text: string): string[] {
  return [...text.matchAll(/^\((?:i|ii|iii|iv)\) (.+)$/gm)].map((m) => m[1] ?? '');
}

// ---------------------------------------------------------------- numeric

/**
 * Tidy numeric errors: drop any that equal the answer or are not positive whole rupees, keep the first
 * of equal values (a key mistake wins). Null when the key mistake is lost or fewer than `min` remain.
 */
export function tidyErrors(answer: number, errors: CommonError<number>[], min = 2): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e of errors) {
    const value = roundTo(e.value, 0);
    if (!Number.isFinite(value) || near(value, answer) || value <= 0) continue;
    const at = out.findIndex((x) => near(x.value, value));
    const tidy = { ...e, value };
    if (at === -1) out.push(tidy);
    else if (e.key === true && out[at]?.key !== true) out[at] = tidy;
  }
  if (!out.some((e) => e.key === true) || out.length < min) return null;
  return out;
}

/** A numeric body in whole rupees with zero tolerance; null when the errors cannot be tidied. */
export function numericBody(p: Omit<Body<NumericQuestion>, 'unit' | 'tolerance' | 'display' | 'errors'> & { errors: CommonError<number>[] }): Body<NumericQuestion> | null {
  const errors = tidyErrors(p.answer, p.errors);
  if (errors === null || p.answer <= 0) return null;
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

export const stepMarks = (q: LongQuestion) => sumOf(q.steps.map((s) => s.marks));

/** The house pattern of a seven-mark case: five steps in order, marked 2/2/1/1/1. */
export function housePattern(q: LongQuestion): boolean {
  const heads = ['Provision: ', 'Facts applied: ', 'Conclusion: ', 'Variation: ', 'Variation conclusion: '];
  return (
    q.steps.length === 5 &&
    q.steps.every((s, i) => s.text.startsWith(heads[i] ?? '?')) &&
    q.steps.map((s) => s.marks).join('/') === '2/2/1/1/1' &&
    stepMarks(q) === q.marks
  );
}
