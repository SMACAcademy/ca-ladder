/**
 * Shared pieces for the A13 not-for-profit templates: organisations, dates, conventions, the template
 * metadata helper, and the true/false, multiple-choice and long-answer builders. The generic bodies of
 * numeric, entry and format questions (whole rupees, distinct named mistakes, sides that agree) come
 * from the shared accounts module the A11 final accounts templates also use, so both topics mark alike.
 */
import type { CommonError, Difficulty, LongQuestion, McqQuestion, QuestionKind, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { err, sumOf, type Body } from '../shared/accountsBody';

export {
  entryBody,
  entryOk,
  err,
  formatBody,
  formatOk,
  line,
  near,
  numericBody,
  readAmount,
  rupees,
  rupeesIn,
  sameRows,
  sidesAgree,
  sumOf,
  type Body,
} from '../shared/accountsBody';

export const TOPIC = 'A13';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const FY_END = 'The financial year ends on 31 March.';
export const WHOLE = 'Amounts are in whole rupees.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const T_FORM = 'Prepare the statements in the horizontal (T) form.';
export const LEGACY_RULE = 'A legacy is a capital receipt and is added to the capital fund.';
export const LIFE_RULE = 'Life membership fees are a capital receipt and are added to the capital fund.';
export const ENTRANCE_REVENUE = 'The organisation treats entrance fees as revenue income of the year.';
export const ENTRANCE_CAPITAL = 'The organisation capitalises entrance fees: they are added to the capital fund.';
export const GENERAL_DONATION_REVENUE = 'General donations (not given for any stated purpose) are treated as income of the year.';
export const FUND_RULE =
  'Income from the investments of a special fund is added to that fund, and expenses on the purpose of the fund are charged to it.';

// ---------------------------------------------------------------- organisations

export type OrgKind = 'club' | 'dispensary' | 'school' | 'library' | 'society';

export interface Org {
  /** 'Nilgiri Sports Club' */
  name: string;
  /** 'Ooty' */
  city: string;
  kind: OrgKind;
  /** The consumable it buys and uses up, as an account head: 'Sports Material' */
  consumable: string;
  /** Who pays subscriptions: 'members' */
  payers: string;
}

const ORGS: Org[] = [
  { name: 'Nilgiri Sports Club', city: 'Ooty', kind: 'club', consumable: 'Sports Material', payers: 'members' },
  { name: 'Ganga Recreation Club', city: 'Varanasi', kind: 'club', consumable: 'Sports Material', payers: 'members' },
  { name: 'Sahyadri Cricket Club', city: 'Satara', kind: 'club', consumable: 'Sports Material', payers: 'members' },
  { name: 'Brahmaputra Rowing Club', city: 'Guwahati', kind: 'club', consumable: 'Sports Material', payers: 'members' },
  { name: 'Malabar Badminton Club', city: 'Kozhikode', kind: 'club', consumable: 'Sports Material', payers: 'members' },
  { name: 'Seva Charitable Dispensary', city: 'Nashik', kind: 'dispensary', consumable: 'Medicines', payers: 'members' },
  { name: 'Arogya Charitable Clinic', city: 'Mangaluru', kind: 'dispensary', consumable: 'Medicines', payers: 'members' },
  { name: 'Narmada Free Health Centre', city: 'Jabalpur', kind: 'dispensary', consumable: 'Medicines', payers: 'members' },
  { name: 'Vidya Jyoti Education Society', city: 'Bhopal', kind: 'school', consumable: 'Stationery', payers: 'members' },
  { name: 'Gyan Deep Night School Society', city: 'Ajmer', kind: 'school', consumable: 'Stationery', payers: 'members' },
  { name: 'Jyoti Public Library', city: 'Patna', kind: 'library', consumable: 'Stationery', payers: 'members' },
  { name: 'Kaveri Senior Citizens Forum', city: 'Mysuru', kind: 'society', consumable: 'Stationery', payers: 'members' },
  { name: 'Rangmanch Drama Society', city: 'Cuttack', kind: 'society', consumable: 'Stationery', payers: 'members' },
  { name: 'Lotus Yoga Society', city: 'Haridwar', kind: 'society', consumable: 'Sports Material', payers: 'members' },
];

export const ORG_COUNT = ORGS.length;
export const pickOrg = (rng: Rng): Org => rng.pick(ORGS);
/** An organisation that buys the given consumable. */
export const pickOrgWith = (rng: Rng, consumable: string): Org => rng.pick(ORGS.filter((o) => o.consumable === consumable));
export const CONSUMABLES = ['Sports Material', 'Medicines', 'Stationery'] as const;
/** 'sports material', 'medicines'. */
export const lower = (s: string) => s.toLowerCase();

// ---------------------------------------------------------------- dates

/** A financial year starting 1 April, 2022 to 2025. */
export const pickYear = (rng: Rng) => rng.int(2022, 2025);
export const yearStart = (y: number) => `1 April ${y}`;
export const yearEnd = (y: number) => `31 March ${y + 1}`;
/** '2025-26' */
export const yearLabel = (y: number) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;

// ---------------------------------------------------------------- multiple choice

export type McqBody = Body<McqQuestion>;

/** Assemble a multiple-choice body from the correct text and named mistakes; null when fewer than three distinct wrong options remain. */
export function mcqBody(
  rng: Rng,
  p: Omit<McqBody, 'options' | 'answer' | 'errors'> & { correct: string; errors: CommonError<string>[] },
): McqBody | null {
  try {
    const { options, answer, errors } = mcqFromErrors(rng, p.correct, p.errors);
    return { prompt: p.prompt, conventions: p.conventions, hints: p.hints, working: p.working, explanation: p.explanation, options, answer, errors };
  } catch {
    return null;
  }
}

export const textOf = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

// ---------------------------------------------------------------- true/false

export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
  working: string;
}

/**
 * A true/false template drawing one statement builder per seed. `judge` is an independent rule list that
 * decides the verdict from the prompt text alone; verify fails when it disagrees or cannot decide.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  items: ((o: Org, rng: Rng) => TfItem | null)[];
  hints: string[];
  conventions?: string[];
  judge: (prompt: string) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng): Body<TfQuestion> | null {
      const item = rng.pick(p.items)(pickOrg(rng), rng);
      if (item === null) return null;
      return {
        prompt: { text: `State whether the statement is true or false, and give a reason.\n\n${item.statement}` },
        conventions: p.conventions ?? [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.working }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [err(!item.answer, item.mistake, item.why, true)],
      };
    },
    verify(q) {
      const verdict = p.judge(q.prompt.text);
      return verdict === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

// ---------------------------------------------------------------- long answers

export interface LongSpec {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  prompts: ((o: Org) => string)[];
  steps: string[];
  /** One pattern per step: verify checks each step says what its mark is for. */
  checks: RegExp[];
  hints: string[];
  working: string;
  explanation: string;
}

export function longTemplate(p: LongSpec): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length),
    generate(rng): Body<LongQuestion> {
      const o = pickOrg(rng);
      return {
        prompt: rich(rng.pick(p.prompts)(o)),
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Plan the answer', text: p.working }],
        explanation: p.explanation,
        steps: p.steps.map((text) => ({ text, marks: 1 })),
      };
    },
    verify(q) {
      return (
        q.steps.length === p.checks.length &&
        q.steps.every((s, i) => s.marks === 1 && (p.checks[i]?.test(s.text) ?? false)) &&
        sumOf(q.steps.map((s) => s.marks)) === q.marks
      );
    },
  };
}
