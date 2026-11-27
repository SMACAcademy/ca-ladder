/**
 * Shared pieces for the L17 templates (registration and dissolution of firms under the Indian
 * Partnership Act, 1932): the Act convention, names, token filling, bank-driven multiple-choice and
 * true/false builders, long-answer and set builders.
 *
 * A bank entry is written with tokens such as `{firm}` or `{p}`; each seed fills them. The answer or
 * verdict is kept in a separate key table, so `verify` reads the statement back, finds the one entry
 * it matches and checks the shown answer against that key rather than against the generator.
 */
import type { CommonError, Difficulty, LongQuestion, McqQuestion, QuestionKind, TfQuestion } from '@/content/types';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { err, TF_ASK, type Body, bankBuilders, readBack as readBackFlags } from './law.shared';

export const TOPIC = 'L17';

export { err, TF_ASK, type Body };
export { fill, mcqBody, optionText, mcqOk, type TfEntry } from './law.shared';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const ACT = 'Answer under the Indian Partnership Act, 1932.';
/** Registration rules differ by State; every registration question sets them aside. */
export const CENTRAL = 'Apply the Act as passed by Parliament and ignore any State amendment.';
/** Stated where the rule applies only subject to the partners' contract. */
export const SILENT = 'The partnership contract says nothing on the point beyond what the facts state.';

// ---------------------------------------------------------------- the small-claims figure of Section 69(4)

/** The small-claims limit of Section 69(4)(b): fixed in the Act itself, so it stays a literal. */
export const SMALL_CLAIM_TEXT = formatRupees(100);

// ---------------------------------------------------------------- names and amounts

const PEOPLE = [
  'Arjun', 'Meera', 'Kabir', 'Farah', 'Rohit', 'Nandini', 'Vikram', 'Lakshmi', 'Imran', 'Gurpreet',
  'Anjali', 'Joseph', 'Tenzin', 'Priya', 'Suresh', 'Kavya', 'Harish', 'Zoya', 'Devika', 'Manoj',
] as const;

const FIRMS = [
  'Kaveri Traders', 'Sahyadri Agencies', 'Narmada Distributors', 'Lotus Enterprises', 'Deccan Supplies',
  'Malabar Stores', 'Konark Sales', 'Vindhya Marketing', 'Aravalli Agencies', 'Godavari Traders',
] as const;

const THIRD = ['Nilgiri Textiles Ltd.', 'Chilika Foods Ltd.', 'Shivalik Paper Mills', 'Thar Cements Ltd.', 'Konkan Packaging', 'Ganga Steels Ltd.'] as const;

export const rupees = (n: number) => formatRupees(n);

export interface Vars extends Record<string, string> {
  /** Partners. */
  p: string;
  q: string;
  r: string;
  /** A person outside the firm. */
  x: string;
  firm: string;
  /** A third party. */
  t: string;
  /** Rupee amounts, in lakhs and in thousands. */
  amt: string;
  amt2: string;
}

export function pickVars(rng: Rng): Vars {
  const [p, q, r, x] = rng.shuffle(PEOPLE) as [string, string, string, string];
  return { p, q, r, x, firm: rng.pick(FIRMS), t: rng.pick(THIRD), amt: rupees(rng.step(120000, 900000, 10000)), amt2: rupees(rng.step(20000, 90000, 5000)) };
}

// ---------------------------------------------------------------- reading back

/** `readBack` with tokens that may run across lines. */
export const readBack = (pattern: string, text: string) => readBackFlags(pattern, text, 's');

// ---------------------------------------------------------------- multiple choice

/** A scenario of a bank-driven multiple-choice template. Wrong options are named slips. */
export interface McqScenario {
  id: string;
  /** The facts, with tokens. */
  text: string;
  /** The correct option, with tokens; must equal the key table entry for `id`. */
  answer: string;
  /** Exactly three wrong options, with tokens; one is the key mistake. */
  wrong: CommonError<string>[];
  /** Why the answer is right: the explanation and the working. */
  rule: string;
}

/** Bank-driven templates from law.shared's `bankBuilders`, with this topic's frame and names. */
export const { bankMcq, bankTf } = bankBuilders({ topic: TOPIC, frame: ACT, pickVars, readBack, ruleOnly: true });

// ---------------------------------------------------------------- ordering

export const ROMAN = ['(i)', '(ii)', '(iii)', '(iv)', '(v)', '(vi)'] as const;

/** The labels of `shown` (items in prompt order) listed in the order of `sequence`. */
export function sequenceText(shown: readonly string[], sequence: readonly string[]): string {
  return sequence.map((s) => ROMAN[shown.indexOf(s)] ?? '?').join(', ');
}

export function readLabelled(text: string): string[] {
  return [...text.matchAll(/^\((?:i|ii|iii|iv|v|vi)\) (.+)$/gm)].map((m) => m[1] ?? '');
}

/** Sequences made by swapping two neighbours of `order`. */
export function neighbourSwaps<T>(order: readonly T[]): { at: number; seq: T[] }[] {
  return order.slice(0, -1).map((_, at) => {
    const seq = [...order];
    [seq[at], seq[at + 1]] = [seq[at + 1] as T, seq[at] as T];
    return { at, seq };
  });
}

// ---------------------------------------------------------------- long answers

export interface LongBody {
  prompt: string;
  steps: { text: string; marks: number }[];
  hints: string[];
  working: string;
  explanation: string;
}

/** A long answer marked by steps. `check` gives one pattern per step, built from the printed prompt. */
export function longTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  marks: number;
  build: (v: Vars, rng: Rng) => LongBody;
  check: (prompt: string) => RegExp[] | undefined;
  conventions?: string[];
  version?: number;
}): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.marks, p.version ?? 1),
    generate(rng): Body<LongQuestion> {
      const b = p.build(pickVars(rng), rng);
      return {
        prompt: { text: b.prompt },
        conventions: [ACT, ...(p.conventions ?? [])],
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

/** The five steps of a 7-mark case answer: provision 2, facts 2, conclusion 1, variation 1, variation conclusion 1. */
export function caseSteps(a: { provision: string; facts: string; conclusion: string; variation: string; variationConclusion: string }) {
  return [
    { text: `Provision: ${a.provision}`, marks: 2 },
    { text: `Facts applied: ${a.facts}`, marks: 2 },
    { text: `Conclusion: ${a.conclusion}`, marks: 1 },
    { text: `Variation: ${a.variation}`, marks: 1 },
    { text: `Variation conclusion: ${a.variationConclusion}`, marks: 1 },
  ];
}

// ---------------------------------------------------------------- set items

export interface ItemSpec {
  setId: string;
  version: number;
  seed: number;
  n: number;
  conceptId: string;
  difficulty: Difficulty;
}

export function mcqItem(rng: Rng, s: ItemSpec, marks: number, text: string, correct: string, errors: CommonError<string>[], explanation: string): McqQuestion {
  const { options, answer, errors: optionErrors } = mcqFromErrors(rng, correct, errors);
  return {
    id: `gen:${s.setId}:${s.version}:${s.seed}#${s.n}`,
    templateId: s.setId,
    topicId: TOPIC,
    conceptId: s.conceptId,
    kind: 'mcq',
    difficulty: s.difficulty,
    marks,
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

export function tfItem(s: ItemSpec, statement: string, answer: boolean, reason: string, mistake: string, why: string): TfQuestion {
  return {
    id: `gen:${s.setId}:${s.version}:${s.seed}#${s.n}`,
    templateId: s.setId,
    topicId: TOPIC,
    conceptId: s.conceptId,
    kind: 'tf',
    difficulty: s.difficulty,
    marks: 2,
    prompt: { text: `${TF_ASK}\n\n${statement}` },
    conventions: [],
    hints: [],
    working: [],
    explanation: `${answer ? 'True' : 'False'}. ${reason}`,
    answer,
    reason,
    errors: [err(!answer, mistake, why, true)],
  };
}
