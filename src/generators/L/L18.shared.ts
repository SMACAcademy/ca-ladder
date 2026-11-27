/**
 * Shared pieces for the L18 Limited Liability Partnership Act, 2008 templates: the governing-Act
 * convention, the dated figures, names, multiple-choice and true/false bodies, and two bank-driven
 * template builders.
 *
 * A bank entry is written with tokens such as `{llp}` or `{p}`; each seed fills them with names. The
 * verdict or answer is kept in a separate key table, so `verify` reads the statement back, finds the
 * one entry it matches and checks the shown answer against that key rather than against the generator.
 */
import { factEntry } from '@/content/facts';
import type { CommonError, Difficulty, McqQuestion, QuestionKind } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, TF_ASK, type Body, sumOf, bankBuilders, fill, readBack, mcqBody, optionText } from './law.shared';

export const TOPIC = 'L18';

export { err, TF_ASK, type Body, sumOf };
export { fill, readBack, mcqBody, optionText, type TfEntry } from './law.shared';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions and dated figures

/** Every L18 question names the governing Act. */
export const ACT = 'Answer under the Limited Liability Partnership Act, 2008.';

/** The date the figures are read for: the first paper of the January 2027 sitting (`src/content/exams.ts`). */
export const LAW_ON = '2027-01-03';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A 'YYYY-MM-DD' date in words, such as 1 April 2022. */
export function dateWords(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

const contribution = factEntry('smallLlpContributionMaxLakh', LAW_ON);
const turnover = factEntry('smallLlpTurnoverMaxLakh', LAW_ON);
const resident = factEntry('llpResidentMinDays', LAW_ON);

export const CONTRIBUTION_LAKH = contribution.value;
export const TURNOVER_LAKH = turnover.value;
export const RESIDENT_DAYS = resident.value;

/**
 * Figures fixed in the Act itself, which no rule can move, so they stay literal under the house rule:
 * Section 6(1), Section 7(1) and the two ceilings in Section 2(1)(ta). Only the limits a rule can raise
 * and the resident stay, which the 2021 amendment changed, come from the facts module.
 */
export const MIN_PARTNERS = 2;
export const MIN_DESIGNATED = 2;
export const CONTRIBUTION_CEILING_CRORE = 5;
export const TURNOVER_CEILING_CRORE = 50;

const LIMITS_FROM =
  contribution.from === turnover.from
    ? `the limits in force from ${dateWords(contribution.from)}`
    : `the contribution limit in force from ${dateWords(contribution.from)} and the turnover limit from ${dateWords(turnover.from)}`;

/** The small LLP limits every question that depends on them states, read from the facts module. */
export const SMALL_LIMITS = `Take the limits for a small limited liability partnership as contribution not exceeding ₹ ${CONTRIBUTION_LAKH} lakh and turnover, as per the Statement of Account and Solvency for the immediately preceding financial year, not exceeding ₹ ${TURNOVER_LAKH} lakh, ${LIMITS_FROM}. Take it that no other requirement has been prescribed.`;

/** The designated partner rule every question that depends on it states, read from the facts module. */
export const DESIGNATED_RULE = `Take the rule as at least ${MIN_DESIGNATED} designated partners who are individuals, at least one of them resident in India; a person is resident in India on a stay of not less than ${RESIDENT_DAYS} days during the financial year (in force from ${dateWords(resident.from)}).`;

export const lakh = (n: number) => `₹ ${n} lakh`;

// ---------------------------------------------------------------- names

/** Business names; `{llp} LLP` is a limited liability partnership, `{co} Limited` a company. */
export const FIRMS = [
  'Nilgiri Exports',
  'Kaveri Design',
  'Sahyadri Consulting',
  'Ganga Logistics',
  'Deccan Interiors',
  'Malabar Trading',
  'Thar Renewables',
  'Konkan Seafoods',
  'Vindhya Engineers',
  'Aravalli Wellness',
  'Narmada Software',
  'Godavari Packaging',
  'Chilika Tours',
  'Shivalik Advisors',
  'Sundarban Organics',
  'Tapti Fabrics',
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

/** Default token values: two businesses (`llp`, `co`) and two people (`p`, `q`). */
export function pickVars(rng: Rng): Record<string, string> {
  const [llp, co] = pickTwo(rng, FIRMS);
  const [p, q] = pickTwo(rng, PEOPLE);
  return { llp, co, p, q };
}

// ---------------------------------------------------------------- small helpers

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
  version?: number;
}): Template<McqQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'mcq', p.difficulty, 1, p.version ?? 1),
    generate(rng): Body<McqQuestion> | null {
      const s = rng.pick(p.scenarios);
      const v = pickVars(rng);
      return mcqBody(rng, {
        prompt: { text: `${fill(s.text, v)}\n\n${p.ask}` },
        conventions: [ACT, ...(p.conventions ?? [])],
        hints: p.hints,
        working: [{ title: 'Apply the rule', text: `${fill(s.rule, v)}.` }],
        explanation: `${fill(s.answer, v)}. ${fill(s.rule, v)}.`,
        correct: fill(s.answer, v),
        errors: s.wrong.map((e) => ({ ...e, value: fill(e.value, v), mistake: fill(e.mistake, v), why: fill(e.why, v) })),
      });
    },
    verify(q) {
      const suffix = `\n\n${p.ask}`;
      if (!q.prompt.text.endsWith(suffix) || q.conventions[0] !== ACT) return false;
      const facts = q.prompt.text.slice(0, -suffix.length);
      const hits = p.scenarios.flatMap((s) => {
        const v = readBack(s.text, facts);
        return v === null ? [] : [{ s, v }];
      });
      const hit = hits[0];
      const answer = hit === undefined ? undefined : p.key[hit.s.id];
      if (hits.length !== 1 || hit === undefined || answer === undefined) return false;
      return mcqOk(q, fill(answer, hit.v));
    },
  };
}

// ---------------------------------------------------------------- true/false

/** Bank-driven templates from law.shared's `bankBuilders`, with this topic's frame and names. */
export const { bankTf } = bankBuilders({ topic: TOPIC, frame: ACT, pickVars });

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
