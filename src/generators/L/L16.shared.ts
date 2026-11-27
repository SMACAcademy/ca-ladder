/**
 * Shared pieces for the L16 Relations of partners templates (Indian Partnership Act, 1932): the
 * convention, the cast of a scenario, and bank-driven builders for multiple-choice, true/false, set
 * and long questions.
 *
 * A bank entry is written with tokens such as `{a}` or `{firm}`; each seed fills them. The answer is
 * kept in a separate key table, so `verify` reads the printed text back, finds the one entry it
 * matches and checks the shown answer against that key rather than against the generator.
 */
import type { CommonError, Difficulty, LongQuestion, McqQuestion, QuestionKind, SetQuestion, TfQuestion } from '@/content/types';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { err, TF_ASK, type Body, bankBuilders, type TfEntry, fill, mcqBody, mcqOk, readBack } from './law.shared';

export const TOPIC = 'L16';

export { err, fill, mcqBody, mcqOk, TF_ASK, type Body };
export { type McqScenario, type TfEntry } from './law.shared';

export const ACT = 'Answer under the Indian Partnership Act, 1932.';
/** Stated where the rule applies only subject to the contract between the partners. */
export const SILENT = 'The partnership agreement says nothing on the point beyond what the facts state.';
/** Stated where the answer turns on the implied authority of a partner. */
export const NO_USAGE = 'No usage or custom of trade says otherwise, and no partner has been given express authority unless the facts say so.';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

export const rupees = (n: number) => formatRupees(n);

// ---------------------------------------------------------------- the cast of a scenario

const PEOPLE = [
  'Arjun', 'Meera', 'Kabir', 'Farah', 'Rohit', 'Nandini', 'Vikram', 'Lakshmi', 'Imran', 'Gurpreet',
  'Anjali', 'Joseph', 'Tenzin', 'Priya', 'Suresh', 'Kavya', 'Harish', 'Zoya', 'Devika', 'Manoj',
] as const;

const FIRMS = [
  'Kaveri Traders', 'Sahyadri Agencies', 'Narmada Distributors', 'Lotus Enterprises', 'Deccan Supplies',
  'Malabar Stores', 'Konark Sales', 'Vindhya Marketing', 'Aravalli Agencies', 'Godavari Traders',
] as const;

const GOODS = ['cotton yarn', 'spices', 'hardware', 'electrical fittings', 'paper', 'floor tiles', 'edible oil', 'school uniforms'] as const;

/**
 * Tokens: partners `a`, `b`, `c`; a minor `m`; a third party `x`; an outsider `y`; `firm`, its `goods`,
 * a large amount `amt` and a smaller amount `small`.
 */
export function pickVars(rng: Rng): Record<string, string> {
  const [a, b, c, m, x, y] = rng.shuffle(PEOPLE) as [string, string, string, string, string, string];
  return {
    a,
    b,
    c,
    m,
    x,
    y,
    firm: rng.pick(FIRMS),
    goods: rng.pick(GOODS),
    amt: rupees(rng.step(200000, 900000, 10000)),
    small: rupees(rng.step(20000, 90000, 5000)),
  };
}

// ---------------------------------------------------------------- multiple choice

const fillErrors = (wrong: CommonError<string>[], v: Record<string, string>) =>
  wrong.map((e) => ({ ...e, value: fill(e.value, v), mistake: fill(e.mistake, v), why: fill(e.why, v) }));

/** The one entry of a bank whose text the printed text reads back to, with its tokens. */
function matchOne<T extends { id: string; text: string }>(bank: T[], printed: string) {
  const hits = bank.flatMap((s) => {
    const v = readBack(s.text, printed);
    return v === null ? [] : [{ s, v }];
  });
  return hits.length === 1 ? hits[0] : undefined;
}

/** Bank-driven templates from law.shared's `bankBuilders`, with this topic's frame and names. */
export const { bankMcq, bankTf } = bankBuilders({ topic: TOPIC, frame: ACT, pickVars, ruleOnly: true });

// ---------------------------------------------------------------- long answers

export const PROVISION = 'Provision:';
export const FACTS = 'Facts applied:';
export const CONCLUSION = 'Conclusion:';
export const VARIATION = 'Variation:';
export const VARIATION_CONCLUSION = 'Variation conclusion:';

export interface LongCase {
  id: string;
  /** The facts and the question, with tokens. */
  text: string;
  provision: string;
  facts: string;
  conclusion: string;
  variation: string;
  variationConclusion: string;
}

/** A 7-mark case answer: provision 2, facts 2, conclusion 1, variation 1, variation conclusion 1. */
export function bankLongCase(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  cases: LongCase[];
  /** For each case: patterns for the provision, the conclusion and the variation conclusion. */
  key: Record<string, [RegExp, RegExp, RegExp]>;
  hints: string[];
  conventions?: string[];
  version?: number;
}): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, 7, p.version ?? 1),
    generate(rng): Body<LongQuestion> {
      const k = rng.pick(p.cases);
      const v = pickVars(rng);
      const conclusion = fill(k.conclusion, v);
      const variationConclusion = fill(k.variationConclusion, v);
      return {
        prompt: { text: fill(k.text, v) },
        conventions: [ACT, ...(p.conventions ?? [])],
        hints: p.hints,
        working: [{ title: 'Plan the answer', text: 'Provision, facts applied and conclusion for the main question; then the variation applied and its conclusion.' }],
        explanation: `${conclusion} On the changed facts: ${variationConclusion}`,
        steps: [
          { text: `${PROVISION} ${fill(k.provision, v)}`, marks: 2 },
          { text: `${FACTS} ${fill(k.facts, v)}`, marks: 2 },
          { text: `${CONCLUSION} ${conclusion}`, marks: 1 },
          { text: `${VARIATION} ${fill(k.variation, v)}`, marks: 1 },
          { text: `${VARIATION_CONCLUSION} ${variationConclusion}`, marks: 1 },
        ],
      };
    },
    verify(q) {
      const hit = matchOne(p.cases, q.prompt.text);
      const key = hit === undefined ? undefined : p.key[hit.s.id];
      if (key === undefined || q.steps.length !== 5 || q.conventions[0] !== ACT) return false;
      const [provision, conclusion, variation] = key;
      const labels = [PROVISION, FACTS, CONCLUSION, VARIATION, VARIATION_CONCLUSION];
      return (
        q.steps.every((s, i) => s.text.startsWith(`${labels[i] ?? ''} `)) &&
        provision.test(q.steps[0]?.text ?? '') &&
        conclusion.test(q.steps[2]?.text ?? '') &&
        variation.test(q.steps[4]?.text ?? '') &&
        q.steps.reduce((sum, s) => sum + s.marks, 0) === q.marks
      );
    },
  };
}

// ---------------------------------------------------------------- sets

export interface SetPart {
  ask: string;
  answer: string;
  wrong: CommonError<string>[];
  explain: string;
}

export interface SetCase {
  id: string;
  /** The facts, with tokens. */
  text: string;
  parts: [SetPart, SetPart];
  /** The two forms of the variation statement: one true, one false. */
  variation: [TfEntry, TfEntry];
}

/** A case set: two 2-mark multiple-choice parts and a 2-mark true/false variation, 6 marks in all. */
export function bankSet(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  cases: SetCase[];
  /** For each case: the right answers of parts (a) and (b). */
  key: Record<string, [string, string]>;
  /** For each variation entry id: its verdict. */
  variationKey: Record<string, boolean>;
  hints: string[];
  conventions?: string[];
  version?: number;
}): Template<SetQuestion> {
  const version = p.version ?? 1;
  return {
    ...meta(p.id, p.conceptId, 'set', p.difficulty, 6, version),
    generate(rng, ctx): Body<SetQuestion> | null {
      const k = rng.pick(p.cases);
      const v = pickVars(rng);
      const item = (n: number) => ({ id: `gen:${p.id}:${version}:${ctx.seed}#${n}`, templateId: p.id, topicId: TOPIC, conceptId: p.conceptId, difficulty: p.difficulty, conventions: [], hints: [], working: [] });
      const mcqPart = (n: number, label: string, part: SetPart): McqQuestion => {
        const { options, answer, errors } = mcqFromErrors(rng, fill(part.answer, v), fillErrors(part.wrong, v));
        return { ...item(n), kind: 'mcq', marks: 2, prompt: { text: `(${label}) ${fill(part.ask, v)}` }, explanation: fill(part.explain, v), options, answer, errors };
      };
      const [one, two] = k.parts;
      const e = rng.pick(k.variation);
      const reason = fill(e.reason, v);
      const third: TfQuestion = {
        ...item(3),
        kind: 'tf',
        marks: 2,
        prompt: { text: `${TF_ASK}\n\n(c) ${fill(e.text, v)}` },
        explanation: `${e.answer ? 'True' : 'False'}. ${reason}`,
        answer: e.answer,
        reason,
        errors: [err(!e.answer, fill(e.mistake, v), fill(e.why, v), true)],
      };
      return {
        prompt: { text: `Read the facts and answer all three parts.\n\n${fill(k.text, v)}` },
        conventions: [ACT, ...(p.conventions ?? [])],
        hints: p.hints,
        working: [
          { title: 'Part (a)', text: fill(one.explain, v) },
          { title: 'Part (b)', text: fill(two.explain, v) },
          { title: 'Part (c)', text: reason },
        ],
        explanation: `${fill(one.explain, v)} ${fill(two.explain, v)}`,
        items: [mcqPart(1, 'a', one), mcqPart(2, 'b', two), third],
      };
    },
    verify(q) {
      const head = 'Read the facts and answer all three parts.\n\n';
      if (!q.prompt.text.startsWith(head) || q.items.length !== 3) return false;
      const hit = matchOne(p.cases, q.prompt.text.slice(head.length));
      const key = hit === undefined ? undefined : p.key[hit.s.id];
      if (hit === undefined || key === undefined) return false;
      const [a, b, c] = q.items;
      if (a?.kind !== 'mcq' || b?.kind !== 'mcq' || c?.kind !== 'tf') return false;
      const statement = (c.prompt.text.split('\n\n').at(-1) ?? '').replace(/^\(c\) /, '');
      const entry = matchOne(hit.s.variation, statement);
      const verdict = entry === undefined ? undefined : p.variationKey[entry.s.id];
      return (
        mcqOk(a, fill(key[0], hit.v)) &&
        mcqOk(b, fill(key[1], hit.v)) &&
        verdict === c.answer &&
        c.errors.every((e) => e.value !== c.answer) &&
        q.items.reduce((sum, i) => sum + i.marks, 0) === q.marks
      );
    },
  };
}
