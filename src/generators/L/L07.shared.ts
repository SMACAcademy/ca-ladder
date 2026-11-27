/**
 * Shared pieces for the L07 contingent and quasi-contract templates: the convention, names, token
 * filling, and the bank-driven builders for multiple-choice, true/false, case sets and case answers.
 *
 * A bank entry is written with tokens such as `{a}` or `{x}`; each seed fills them. The answer or
 * verdict is kept in a separate key table, so `verify` reads the printed text back, finds the one
 * entry it matches and checks the shown answer against that key rather than against the generator.
 */
import type { CommonError, Difficulty, LongQuestion, QuestionKind, SetQuestion, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, TF_ASK, type Body, bankBuilders, fill } from './law.shared';

export const TOPIC = 'L07';

export { err, TF_ASK, type Body };
export { fill, mcqBody, optionText, mcqOk } from './law.shared';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

/** Every L07 question carries this convention. */
export const ACT = 'Answer under the Indian Contract Act, 1872.';
export const WHOLE = 'Amounts are in whole rupees.';

// ---------------------------------------------------------------- names and amounts

const PEOPLE = [
  'Aditi Mahajan',
  'Balraj Gill',
  'Charu Nambiar',
  'Dhruv Trivedi',
  'Esha Fernandes',
  'Faisal Ansari',
  'Geeta Hegde',
  'Hemant Solanki',
  'Indira Pillai',
  'Jayant Mukherjee',
  'Kamala Venkatesh',
  'Lalit Sharma',
  'Mohini Dutta',
  'Nikhil Parekh',
  'Padma Reddy',
  'Rizwan Mirza',
] as const;

const STEMS = ['Nilgiri', 'Kaveri', 'Sahyadri', 'Ganga', 'Deccan', 'Malabar', 'Konkan', 'Vindhya', 'Narmada', 'Godavari'] as const;

export const rupees = (n: number) => formatRupees(n);

/** Every amount written as '₹ 1,20,000' in a string, in order. */
export function rupeesIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

/**
 * Default token values: four people, a business name stem and two amounts. x is always more than
 * three times y, so y stays well below two-thirds of x in the finder cases.
 */
export function pickVars(rng: Rng): Record<string, string> {
  const [a, b, c, d] = rng.shuffle(PEOPLE) as unknown as [string, string, string, string];
  const y = rng.step(6000, 40000, 1000);
  const x = 3 * y + rng.step(10000, 100000, 5000);
  return { a, b, c, d, co: rng.pick(STEMS), x: rupees(x), y: rupees(y) };
}

// ---------------------------------------------------------------- filling and reading back

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Read a filled text back against its pattern: the token values when it matches, otherwise null.
 * A token repeated in the pattern must carry the same value each time. The amount tokens (x, y, p,
 * l, v, t, h) match a rupee figure only, so a name may stand right before one.
 */
export function readBack(pattern: string, text: string): Record<string, string> | null {
  const seen = new Set<string>();
  let source = '';
  let last = 0;
  for (const m of pattern.matchAll(/\{(\w+)\}/g)) {
    source += escape(pattern.slice(last, m.index));
    const name = m[1] ?? '';
    source += seen.has(name) ? `\\k<${name}>` : `(?<${name}>${name.length === 1 && 'xyplvth'.includes(name) ? '₹ [\\d,]+' : '.+?'})`;
    seen.add(name);
    last = (m.index ?? 0) + m[0].length;
  }
  source += escape(pattern.slice(last));
  const found = new RegExp(`^${source}$`).exec(text);
  return found === null ? null : { ...(found.groups ?? {}) };
}

// ---------------------------------------------------------------- multiple choice

/** A scenario of a bank-driven multiple-choice template. Wrong options are named slips. */
export interface McqScenario {
  id: string;
  /** The facts, with tokens. */
  text: string;
  /** The correct option, with tokens; must equal the key table entry for `id`. */
  answer: string;
  /** Exactly three wrong options, with tokens; exactly one is the key mistake. */
  wrong: CommonError<string>[];
  /** Why the answer is right: the explanation and the working. */
  rule: string;
}

/** Bank-driven templates from law.shared's `bankBuilders`, with this topic's frame and names. */
export const { bankMcq } = bankBuilders({ topic: TOPIC, frame: ACT, pickVars, readBack, mcqTitle: 'Apply the provision' });

// ---------------------------------------------------------------- true/false

export interface TfEntry {
  id: string;
  /** The statement. */
  text: string;
  answer: boolean;
  /** One precise sentence a learner can compare a reason against. */
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
}

/**
 * A true/false template drawn from a bank of statements. Each seed first draws the verdict, so both
 * verdicts are about equally common, then a statement with that verdict. `key` gives each entry's
 * verdict apart from the bank.
 */
export function bankTf(p: { id: string; conceptId: string; difficulty: Difficulty; entries: TfEntry[]; key: Record<string, boolean>; hints: string[]; version?: number }): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng): Body<TfQuestion> | null {
      const truth = rng.bool();
      const e = rng.pick(p.entries.filter((x) => x.answer === truth));
      return {
        prompt: { text: `${TF_ASK}\n\n${e.text}` },
        conventions: [ACT],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: e.reason }],
        explanation: `${e.answer ? 'True' : 'False'}. ${e.reason}`,
        answer: e.answer,
        reason: e.reason,
        errors: [err(!e.answer, e.mistake, e.why, true)],
      };
    },
    verify(q) {
      const head = `${TF_ASK}\n\n`;
      if (!q.prompt.text.startsWith(head) || q.conventions[0] !== ACT) return false;
      const hits = p.entries.filter((e) => e.text === q.prompt.text.slice(head.length));
      const hit = hits[0];
      return hits.length === 1 && hit !== undefined && p.key[hit.id] === q.answer && q.reason === hit.reason && q.errors.length === 1 && q.errors.every((e) => e.value !== q.answer && e.key === true);
    },
  };
}

// ---------------------------------------------------------------- case sets

/** One event of a case set: the claim made about it is true or false. */
export interface SetEvent {
  id: string;
  /** The event, with tokens. */
  text: string;
  answer: boolean;
  reason: string;
  mistake: string;
  why: string;
}

const LETTERS = ['a', 'b', 'c'] as const;

/**
 * A 6-mark case set: three events, each judged true or false for 2 marks against one claim. The
 * seed is rejected unless both verdicts appear. Verify reads each line back and takes the verdict
 * from `key`.
 */
export function eventSet(p: {
  id: string;
  conceptId: string;
  intro: string;
  claim: (letter: string) => string;
  events: SetEvent[];
  key: Record<string, boolean>;
  hints: string[];
  summary: string;
  version?: number;
}): Template<SetQuestion> {
  const version = p.version ?? 1;
  return {
    ...meta(p.id, p.conceptId, 'set', 'complex', 6, version),
    generate(rng, ctx): Body<SetQuestion> | null {
      const picked = rng.shuffle(p.events).slice(0, 3);
      if (picked.every((e) => e.answer) || picked.every((e) => !e.answer)) return null;
      const v = pickVars(rng);
      const items: TfQuestion[] = picked.map((e, n) => ({
        id: `gen:${p.id}:${version}:${ctx.seed}#${n + 1}`,
        templateId: p.id,
        topicId: TOPIC,
        conceptId: p.conceptId,
        kind: 'tf',
        difficulty: 'complex',
        marks: 2,
        prompt: { text: `${TF_ASK}\n\n${p.claim(LETTERS[n] ?? 'a')}` },
        conventions: [ACT],
        hints: [],
        working: [],
        explanation: `${e.answer ? 'True' : 'False'}. ${e.reason}`,
        answer: e.answer,
        reason: e.reason,
        errors: [err(!e.answer, e.mistake, e.why, true)],
      }));
      const list = picked.map((e, n) => `(${LETTERS[n]}) ${fill(e.text, v)}`).join('\n');
      return {
        prompt: rich(`${p.intro}\n\n${list}`),
        conventions: [ACT],
        hints: p.hints,
        working: picked.map((e, n) => ({ title: `Event (${LETTERS[n]})`, text: `${e.answer ? 'True' : 'False'}. ${e.reason}` })),
        explanation: p.summary,
        items,
      };
    },
    verify(q) {
      const [, list] = q.prompt.text.split('\n\n');
      const lines = (list ?? '').split('\n');
      if (lines.length !== 3 || q.items.length !== 3) return false;
      return (
        lines.every((line, n) => {
          const text = line.replace(/^\([abc]\) /, '');
          const hits = p.events.filter((e) => readBack(e.text, text) !== null);
          const item = q.items[n];
          return hits.length === 1 && hits[0] !== undefined && item?.kind === 'tf' && item.answer === p.key[hits[0].id] && item.prompt.text.endsWith(p.claim(LETTERS[n] ?? 'a'));
        }) && q.items.reduce((s, i) => s + i.marks, 0) === q.marks
      );
    },
  };
}

// ---------------------------------------------------------------- case answers

/** Step labels of a 6-mark case answer, with their marks. */
export const CASE_STEPS = [
  ['Provision', 2],
  ['Facts applied', 1],
  ['Conclusion', 1],
  ['Variation', 1],
  ['Variation conclusion', 1],
] as const;

export interface LawCase {
  text: string;
  /** The question set on the facts, ending in the variation limb. */
  ask: string;
  provision: string;
  applied: string;
  conclusion: string;
  variation: string;
  variationConclusion: string;
  hints: string[];
}

/**
 * A 6-mark law case in the five house steps, marked 2/1/1/1/1. Verify reads the facts and the
 * question back and checks every step against the case drawn.
 */
export function caseTemplate(p: { id: string; conceptId: string; difficulty: Difficulty; cases: LawCase[]; version?: number }): Template<LongQuestion> {
  const stepTexts = (c: LawCase, v: Record<string, string>) => [c.provision, c.applied, c.conclusion, c.variation, c.variationConclusion].map((t) => fill(t, v));
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, 6, p.version ?? 1),
    generate(rng): Body<LongQuestion> {
      const c = rng.pick(p.cases);
      const v = pickVars(rng);
      const texts = stepTexts(c, v);
      return {
        prompt: { text: `${fill(c.text, v)}\n\n${fill(c.ask, v)}` },
        conventions: [ACT],
        hints: c.hints,
        working: [{ title: 'Plan the answer', text: 'State the provision with its section, apply it to the facts, conclude, then repeat for the changed facts.' }],
        explanation: `${fill(c.conclusion, v)} On the changed facts: ${fill(c.variationConclusion, v)}`,
        steps: CASE_STEPS.map(([label, marks], i) => ({ text: `${label}: ${texts[i] ?? ''}`, marks })),
      };
    },
    verify(q) {
      const [facts, ask] = q.prompt.text.split('\n\n');
      const hits = p.cases.flatMap((c) => {
        const v = readBack(c.text, facts ?? '');
        const w = readBack(c.ask, ask ?? '');
        return v === null || w === null ? [] : [{ c, v: { ...w, ...v } }];
      });
      const hit = hits[0];
      if (hits.length !== 1 || hit === undefined) return false;
      const texts = stepTexts(hit.c, hit.v);
      return (
        q.steps.length === CASE_STEPS.length &&
        q.steps.every((s, k) => s.text === `${CASE_STEPS[k]?.[0]}: ${texts[k]}` && s.marks === CASE_STEPS[k]?.[1]) &&
        /Section \d+/.test(q.steps[0]?.text ?? '') &&
        q.steps.reduce((sum, s) => sum + s.marks, 0) === q.marks &&
        q.explanation.includes(' On the changed facts: ') &&
        q.conventions.includes(ACT)
      );
    },
  };
}
