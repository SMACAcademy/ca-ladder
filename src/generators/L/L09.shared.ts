/**
 * Shared pieces for the L09 bailment and pledge templates: conventions, names, token filling, the
 * bank-driven multiple-choice and true/false builders, and the law-case long answer.
 *
 * A bank entry is written with tokens such as `{p}` or `{co}`; each seed fills them with names. The
 * answer or verdict is kept in a separate key table, so `verify` reads the statement back, finds the
 * one entry it matches and checks the shown answer against that key rather than against the generator.
 */
import type { CommonError, Difficulty, LongQuestion, QuestionKind } from '@/content/types';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, TF_ASK, type Body, bankBuilders, fill, readBack } from './law.shared';

export const TOPIC = 'L09';

export { err, TF_ASK, type Body };
export { fill, readBack, mcqBody, optionText, mcqOk, type TfEntry } from './law.shared';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

/** Every L09 question carries this convention. */
export const ACT = 'Answer under the Indian Contract Act, 1872.';
export const WHOLE = 'Amounts are in whole rupees.';

// ---------------------------------------------------------------- names

export const PEOPLE = [
  'Rekha Nambiar',
  'Sohan Lal',
  'Amrita Gill',
  'Basil Thomas',
  'Charu Mathur',
  'Dinesh Hegde',
  'Esha Bhandari',
  'Firoz Ansari',
  'Geeta Pandey',
  'Hemant Solanki',
  'Indu Varghese',
  'Jayesh Parmar',
  'Komal Tiwari',
  'Mohan Das',
  'Nisha Fernandes',
  'Pranav Joshi',
] as const;

/** Stems for business names: `{co} Traders`, `{co} Bank`. */
export const STEMS = ['Nilgiri', 'Kaveri', 'Sahyadri', 'Ganga', 'Deccan', 'Malabar', 'Konkan', 'Vindhya', 'Narmada', 'Godavari', 'Shivalik', 'Tapti'] as const;

/** Token values: a business stem (`co`) and three different people (`p`, `q`, `r`). */
export function pickVars(rng: Rng): Record<string, string> {
  const [p, q, r] = rng.shuffle(PEOPLE) as unknown as [string, string, string];
  return { co: rng.pick(STEMS), p, q, r };
}

// ---------------------------------------------------------------- numbers

export const rupees = (n: number) => formatRupees(n);

/** Every amount written as '₹ 1,20,000' in a string, in order. */
export function rupeesIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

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
export const { bankMcq, bankTf } = bankBuilders({ topic: TOPIC, frame: ACT, pickVars, mcqTitle: 'Apply the provision', tfTitle: 'Check the statement' });

// ---------------------------------------------------------------- law-case long answers

/** Step labels of a law-case model answer, with their marks out of 7. */
export const CASE_STEPS = [
  ['Provision', 2],
  ['Facts applied', 2],
  ['Conclusion', 1],
  ['Variation', 1],
  ['Variation conclusion', 1],
] as const;

/** A 7-mark case, every field written with tokens. */
export interface LawCase {
  facts: string;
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
 * A 7-mark law case: provision, facts applied, conclusion, then the variation and its conclusion
 * (2/2/1/1/1). Verify reads the facts back, and checks the step labels, marks and text against the case.
 */
export function lawCaseTemplate(p: { id: string; conceptId: string; difficulty: Difficulty; cases: LawCase[]; version?: number }): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, 7, p.version ?? 1),
    generate(rng): Body<LongQuestion> {
      const c = rng.pick(p.cases);
      const v = pickVars(rng);
      const texts = [c.provision, c.applied, c.conclusion, c.variation, c.variationConclusion].map((t) => fill(t, v));
      return {
        prompt: { text: `${fill(c.facts, v)}\n\n${fill(c.ask, v)}` },
        conventions: [ACT],
        hints: c.hints,
        working: [{ title: 'Plan the answer', text: 'State the provision with its section, apply it to each fact, conclude, then repeat for the changed facts.' }],
        explanation: `${fill(c.conclusion, v)} On the changed facts: ${fill(c.variationConclusion, v)}`,
        steps: CASE_STEPS.map(([label, marks], i) => ({ text: `${label}: ${texts[i] ?? ''}`, marks })),
      };
    },
    verify(q) {
      const hits = p.cases.flatMap((c) => {
        const v = readBack(`${c.facts}\n\n${c.ask}`, q.prompt.text);
        return v === null ? [] : [{ c, v }];
      });
      const hit = hits[0];
      if (hits.length !== 1 || hit === undefined) return false;
      const { c, v } = hit;
      const texts = [c.provision, c.applied, c.conclusion, c.variation, c.variationConclusion];
      return (
        q.steps.length === CASE_STEPS.length &&
        q.steps.every((s, k) => s.marks === CASE_STEPS[k]?.[1] && s.text === `${CASE_STEPS[k]?.[0]}: ${fill(texts[k] ?? '', v)}`) &&
        /Section \d+/.test(q.steps[0]?.text ?? '') &&
        q.steps.reduce((sum, s) => sum + s.marks, 0) === q.marks &&
        q.explanation.includes(' On the changed facts: ') &&
        q.conventions.includes(ACT)
      );
    },
  };
}
