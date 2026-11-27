/**
 * Shared pieces for the L04 templates (capacity, free consent, legality and void agreements): the
 * people, places and amounts a fact situation is filled with, the reading of a printed fact situation
 * back into its variables, and template factories for multiple-choice, true/false and long answers.
 *
 * A fact situation is written once with placeholders ({A}, {B}, {C} for people, {X} and {Y} for
 * amounts, {T} for a town, {K} for a company). `verify` never trusts what `generate` drew: it reads the
 * printed prompt back against the bank, finds the single situation that fits and rebuilds the expected
 * answer from that situation and the names it reads out of the text.
 */
import type { CommonError, Difficulty, LongQuestion, McqQuestion, QuestionKind, TfQuestion } from '@/content/types';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { err, TF_ASK, type Body } from './law.shared';

export const TOPIC = 'L04';

export { err, TF_ASK, type Body };

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

export const MINOR_AGE = 'A minor is a person who has not completed 18 years of age.';
export const ACT = 'The Indian Contract Act, 1872 applies as currently in force.';

// ---------------------------------------------------------------- people, places, amounts

const PEOPLE = [
  'Aarav Malhotra',
  'Bhavana Rao',
  'Chetan Desai',
  'Divya Menon',
  'Eshan Kapur',
  'Farida Shaikh',
  'Gaurav Bansal',
  'Hema Krishnan',
  'Imran Qureshi',
  'Jaya Bhattacharya',
  'Karan Sethi',
  'Lalitha Iyengar',
  'Mohit Agarwal',
  'Nandini Ghosh',
  'Prakash Yadav',
  'Priya Natarajan',
  'Rahul Chopra',
  'Sneha Kulkarni',
  'Tarun Goel',
  'Vidya Shetty',
] as const;

const TOWNS = ['Indore', 'Nagpur', 'Coimbatore', 'Lucknow', 'Bhubaneswar', 'Surat', 'Mysuru', 'Patna', 'Kochi', 'Jaipur'] as const;

/** Hotel companies, for situations about a company acting beyond its objects. */
const COMPANIES = ['Sahyadri Hotels Ltd', 'Neelgiri Resorts Ltd', 'Coromandel Inns Ltd', 'Vindhya Hospitality Ltd', 'Kaveri Stays Ltd'] as const;

export type Vars = Record<string, string>;

/** `n` distinct people. */
export const pickPeople = (rng: Rng, n: number): string[] => rng.shuffle(PEOPLE).slice(0, n);

/** Four distinct people, two amounts, a town and a company. */
export function pickVars(rng: Rng): Vars {
  const [A, B, C, D] = rng.shuffle(PEOPLE);
  return {
    A: A ?? '',
    B: B ?? '',
    C: C ?? '',
    D: D ?? '',
    X: formatRupees(rng.step(40000, 900000, 5000)),
    Y: formatRupees(rng.step(10000, 90000, 1000)),
    T: rng.pick(TOWNS),
    K: rng.pick(COMPANIES),
  };
}

/** Replace every {A}-style placeholder by its value. */
export function fill(text: string, v: Vars): string {
  return text.replace(/\{([A-Z])\}/g, (_, k: string) => v[k] ?? `{${k}}`);
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SLOT: Record<string, string> = { X: '₹ [\\d,]+', Y: '₹ [\\d,]+' };

const patterns = new Map<string, RegExp>();

/** A regular expression matching `text` with any values in its placeholders; a repeated placeholder must repeat its value. */
export function patternOf(text: string): RegExp {
  const cached = patterns.get(text);
  if (cached) return cached;
  const parts = text.split(/\{([A-Z])\}/);
  const seen = new Set<string>();
  let src = '';
  parts.forEach((part, i) => {
    if (i % 2 === 0) {
      src += escape(part);
      return;
    }
    if (seen.has(part)) src += `\\k<${part}>`;
    else {
      seen.add(part);
      src += `(?<${part}>${SLOT[part] ?? '.+?'})`;
    }
  });
  const re = new RegExp(`^${src}$`, 's');
  patterns.set(text, re);
  return re;
}

/** The variables of `text` when it is `template` filled in, else null. */
export function readVars(template: string, text: string): Vars | null {
  const m = patternOf(template).exec(text);
  if (m === null) return null;
  return { ...(m.groups ?? {}) };
}

/**
 * The single entry of `bank` whose text (taken by `textOf`) fits `text`, with the values read from it.
 * Null when none fits or more than one does.
 */
export function findOne<T>(bank: readonly T[], textOf: (t: T) => string, text: string): { item: T; vars: Vars } | null {
  let found: { item: T; vars: Vars } | null = null;
  for (const item of bank) {
    const vars = readVars(textOf(item), text);
    if (vars === null) continue;
    if (found !== null) return null;
    found = { item, vars };
  }
  return found;
}

/** True when no placeholder is left unfilled. */
export const filled = (s: string) => !/\{[A-Z]\}/.test(s);

// ---------------------------------------------------------------- multiple choice

export function mcqBody(
  rng: Rng,
  p: Omit<Body<McqQuestion>, 'options' | 'answer' | 'errors'> & { correct: string; errors: CommonError<string>[] },
): Body<McqQuestion> | null {
  try {
    const { options, answer, errors } = mcqFromErrors(rng, p.correct, p.errors);
    return { prompt: p.prompt, conventions: p.conventions, hints: p.hints, working: p.working, explanation: p.explanation, options, answer, errors };
  } catch {
    return null;
  }
}

export const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

/** The answer text is `expected`, the four options are distinct, and exactly one key mistake is shown. */
export function mcqOk(q: McqQuestion, expected: string): boolean {
  return (
    q.options.length === 4 &&
    optionText(q, q.answer) === expected &&
    new Set(q.options.map((o) => o.text)).size === q.options.length &&
    q.errors.filter((e) => e.key === true).length === 1 &&
    q.errors.every((e) => e.value !== q.answer) &&
    q.errors.length === 3
  );
}

export interface Wrong {
  text: string;
  mistake: string;
  why: string;
  key?: true;
}

export const wrong = (text: string, mistake: string, why: string, key?: true): Wrong => (key ? { text, mistake, why, key } : { text, mistake, why });

/** A fact situation with its correct answer and at least three wrong answers, one of them the key mistake. */
export interface McqCase {
  facts: string;
  correct: string;
  wrongs: Wrong[];
  /** Provision applied to the facts, one or two sentences; shown as the working and the explanation. */
  explain: string;
}

export const caseText = (ask: string) => (c: McqCase) => `${c.facts}\n\n${ask}`;

/**
 * A multiple-choice template over a bank of fact situations. The prompt is the facts and then `ask`.
 * verify reads the prompt back, finds the one situation that fits and checks the answer is its correct
 * text with the names read from the prompt.
 */
export function caseMcqTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  ask: string;
  cases: McqCase[];
  hints: string[];
  conventions?: string[];
  marks?: number;
  version?: number;
}): Template<McqQuestion> {
  const textOf = caseText(p.ask);
  return {
    ...meta(p.id, p.conceptId, 'mcq', p.difficulty, p.marks ?? 1, p.version ?? 1),
    generate(rng): Body<McqQuestion> | null {
      const c = rng.pick(p.cases);
      const v = pickVars(rng);
      const prompt = fill(textOf(c), v);
      if (!filled(prompt)) return null;
      return mcqBody(rng, {
        prompt: { text: prompt },
        conventions: p.conventions ?? [ACT],
        hints: p.hints,
        working: [{ title: 'Apply the provision', text: fill(c.explain, v) }],
        explanation: fill(c.explain, v),
        correct: fill(c.correct, v),
        errors: c.wrongs.map((w) => err(fill(w.text, v), fill(w.mistake, v), fill(w.why, v), w.key)),
      });
    },
    verify(q) {
      const hit = findOne(p.cases, textOf, q.prompt.text);
      if (hit === null) return false;
      const keyText = hit.item.wrongs.find((w) => w.key === true)?.text;
      const shownKey = q.errors.find((e) => e.key === true);
      return mcqOk(q, fill(hit.item.correct, hit.vars)) && keyText !== undefined && shownKey !== undefined && optionText(q, shownKey.value) === fill(keyText, hit.vars);
    },
  };
}

// ---------------------------------------------------------------- true/false

export interface TfItem {
  statement: string;
  answer: boolean;
  /** One precise sentence: the rule that decides the verdict. */
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
}

/**
 * A true/false template. Each seed first draws the verdict (so both are about equally common), then a
 * statement with that verdict. verify finds the printed statement in the bank and checks the verdict
 * and the reason.
 */
export function tfTemplate(p: { id: string; conceptId: string; difficulty: Difficulty; items: TfItem[]; hints: string[]; conventions?: string[]; version?: number }): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng): Body<TfQuestion> | null {
      const truth = rng.bool();
      const pool = p.items.filter((i) => i.answer === truth);
      if (pool.length === 0) return null;
      const item = rng.pick(pool);
      const v = pickVars(rng);
      const statement = fill(item.statement, v);
      const reason = fill(item.reason, v);
      return {
        prompt: { text: `${TF_ASK}\n\n${statement}` },
        conventions: p.conventions ?? [ACT],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: reason }],
        explanation: `${item.answer ? 'True' : 'False'}. ${reason}`,
        answer: item.answer,
        reason,
        errors: [err(!item.answer, fill(item.mistake, v), fill(item.why, v), true)],
      };
    },
    verify(q) {
      const hit = findOne(p.items, (i) => `${TF_ASK}\n\n${i.statement}`, q.prompt.text);
      return (
        hit !== null &&
        hit.item.answer === q.answer &&
        q.reason === fill(hit.item.reason, hit.vars) &&
        q.errors.length === 1 &&
        q.errors.every((e) => e.value !== q.answer && e.key === true)
      );
    },
  };
}

// ---------------------------------------------------------------- long answers

/**
 * A law answer in seven one-mark steps, the house pattern for a case with a variation limb: two for
 * the provision, two for applying it, one for the conclusion, then one for applying the provision to
 * the changed facts and one for the conclusion on them (2, 2, 1, 1, 1 marks).
 */
export interface LongCase {
  facts: string;
  ask: string;
  /** The variation question, a full sentence starting "What would be your answer if". */
  vary: string;
  provision: [string, string];
  application: [string, string];
  conclusion: string;
  /** The provision applied to the changed facts. */
  variation: string;
  variationConclusion: string;
}

export const LONG_MARKS = 7;
export const LONG_ACT = 'Answer under the Indian Contract Act, 1872.';
export const LONG_CONVENTION = 'Answer the main question in three parts (the provision, the facts applied to it and the conclusion), then answer the variation.';

export const longText = (c: LongCase) => `${c.facts}

${c.ask} ${c.vary}`;
export const longSteps = (c: LongCase) => [
  `Provision: ${c.provision[0]}`,
  `Provision: ${c.provision[1]}`,
  `Facts applied: ${c.application[0]}`,
  `Facts applied: ${c.application[1]}`,
  `Conclusion: ${c.conclusion}`,
  `Variation: ${c.variation}`,
  `Variation conclusion: ${c.variationConclusion}`,
];

export function longTemplate(p: { id: string; conceptId: string; difficulty: Difficulty; cases: LongCase[]; hints: string[]; version?: number }): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, LONG_MARKS, p.version ?? 1),
    generate(rng): Body<LongQuestion> | null {
      const c = rng.pick(p.cases);
      const v = pickVars(rng);
      const steps = longSteps(c).map((s) => fill(s, v));
      const prompt = fill(longText(c), v);
      if (!filled(prompt) || !steps.every(filled)) return null;
      return {
        prompt: { text: prompt },
        conventions: [LONG_ACT, LONG_CONVENTION],
        hints: p.hints,
        working: [{ title: 'Plan the answer', text: 'State the provision first, apply it to each fact that matters and conclude; then apply the same provision to the changed facts and conclude again.' }],
        explanation: fill(`${c.conclusion} On the changed facts: ${c.variationConclusion}`, v),
        steps: steps.map((text) => ({ text, marks: 1 })),
      };
    },
    verify(q) {
      const hit = findOne(p.cases, longText, q.prompt.text);
      if (hit === null) return false;
      const expected = longSteps(hit.item).map((s) => fill(s, hit.vars));
      return (
        q.steps.length === LONG_MARKS &&
        q.steps.every((s, i) => s.marks === 1 && s.text === expected[i]) &&
        q.steps.reduce((a, s) => a + s.marks, 0) === q.marks
      );
    },
  };
}
