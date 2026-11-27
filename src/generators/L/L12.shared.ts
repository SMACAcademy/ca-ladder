/**
 * Shared pieces for the L12 templates (conditions and warranties under the Sale of Goods Act, 1930):
 * the cast of a scenario, the goods a dealer sells, and template builders for law-style
 * multiple-choice, true/false, set and long questions. Every builder takes an independent `judge`
 * that decides the answer from the printed prompt alone, so `verify` never trusts what `generate`
 * chose.
 */
import type { CommonError, LongQuestion, McqQuestion, Question, TfQuestion } from '@/content/types';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { err, TF_ASK } from './law.shared';

export const TOPIC = 'L12';

export { err, TF_ASK };

// ---------------------------------------------------------------- conventions and fixed wording

export const ACT = 'Answer under the Sale of Goods Act, 1930.';
/** Stated where the answer depends on the contract being silent about the point. */
export const SILENT = 'The contract says nothing on the point beyond what the facts state.';

// ---------------------------------------------------------------- the cast of a scenario

const PEOPLE = [
  'Arjun', 'Meera', 'Kabir', 'Farah', 'Rohit', 'Nandini', 'Vikram', 'Lakshmi', 'Imran', 'Gurpreet',
  'Anjali', 'Joseph', 'Tenzin', 'Priya', 'Suresh', 'Kavya', 'Harish', 'Zoya', 'Devika', 'Manoj',
] as const;

const FIRMS = [
  'Kaveri Traders', 'Sahyadri Agencies', 'Narmada Distributors', 'Lotus Enterprises', 'Deccan Supplies',
  'Malabar Stores', 'Konark Sales', 'Vindhya Marketing', 'Aravalli Agencies', 'Godavari Traders',
] as const;

export interface Cast {
  /** The buyer. */
  b: string;
  /** The seller, a person. */
  s: string;
  /** A third person (a true owner, a lender). */
  c: string;
  /** The seller's firm. */
  firm: string;
}

export function pickCast(rng: Rng): Cast {
  const [b, s, c] = rng.shuffle(PEOPLE) as [string, string, string];
  return { b, s, c, firm: rng.pick(FIRMS) };
}

export const rupees = (n: number) => formatRupees(n);

/** Goods a dealer sells, with a price range and a use the buyer may name. */
export interface Goods {
  /** With its article or quantity: 'a water pump'. */
  a: string;
  /** For 'the ...': 'water pump'. */
  the: string;
  /** What the firm deals in: 'pumps and motors'. */
  trade: string;
  /** A particular purpose the buyer may make known: 'to lift water to a tank on the roof of a four-storey building'. */
  purpose: string;
  /** How the goods failed that purpose: 'could not lift water beyond the second floor'. */
  failsPurpose: string;
  /** A hidden defect that makes the goods unmerchantable: 'its motor burnt out within a week because of a faulty winding'. */
  latent: string;
  min: number;
  max: number;
  step: number;
}

const g = (a: string, trade: string, purpose: string, failsPurpose: string, latent: string, min: number, max: number, step: number): Goods => ({
  a,
  the: a.replace(/^(a|an) /, ''),
  trade,
  purpose,
  failsPurpose,
  latent,
  min,
  max,
  step,
});

export const GOODS: Goods[] = [
  g('a water pump', 'pumps and motors', 'to lift water to a tank on the roof of a four-storey building', 'could not lift water beyond the second floor', 'its motor burnt out within a week because of a faulty winding', 12000, 45000, 500),
  g('a diesel generator', 'generators', 'to run a cold-storage unit of 40 kilowatts', 'could carry a load of only 25 kilowatts', 'its fuel pump seized within ten days because of a casting flaw', 90000, 250000, 5000),
  g('a commercial oven', 'kitchen equipment', 'to bake 500 loaves an hour in a bakery', 'could bake only 200 loaves an hour', 'its thermostat failed within a week because of a wiring fault inside the casing', 60000, 180000, 2000),
  g('a paint sprayer', 'painting equipment', 'to spray a thick waterproof coating on factory roofs', 'clogged every few minutes with the thick coating', 'its compressor cracked within three days because of a hidden flaw in its housing', 15000, 60000, 500),
  g('a printing machine', 'printing machinery', 'to print on thick cardboard cartons', 'jammed on any sheet thicker than ordinary paper', 'its main roller warped within a fortnight because of a hidden flaw in the metal', 150000, 450000, 5000),
  g('an air compressor', 'workshop tools', 'to run four pneumatic spanners at once in a tyre shop', 'could run only one spanner at a time', 'its pressure valve failed within a week because of a defect in the valve seat', 25000, 90000, 1000),
];

export const pickGoods = (rng: Rng): Goods => rng.pick(GOODS);
export const priceOf = (rng: Rng, goods: Goods) => rng.step(goods.min, goods.max, goods.step);

/** Food sold by a dealer, for the conditions of description, sample and wholesomeness. */
export interface Food {
  /** 'basmati rice' */
  name: string;
  /** A different variety of the same kind: 'parmal rice'. */
  other: string;
  /** Quantity in the units shown: 50 to 400. */
  unit: string;
  /** Price per unit range. */
  min: number;
  max: number;
}

export const FOODS: Food[] = [
  { name: 'basmati rice', other: 'parmal rice', unit: 'quintals', min: 6000, max: 9000 },
  { name: 'Alphonso mangoes', other: 'Totapuri mangoes', unit: 'crates', min: 1500, max: 3000 },
  { name: 'Sharbati wheat', other: 'ordinary lokwan wheat', unit: 'quintals', min: 3000, max: 4500 },
  { name: 'Darjeeling tea', other: 'Assam tea', unit: 'chests', min: 8000, max: 15000 },
  { name: 'Byadgi chillies', other: 'Guntur chillies', unit: 'bags', min: 4000, max: 7000 },
  { name: 'Malabar black pepper', other: 'white pepper', unit: 'bags', min: 9000, max: 16000 },
];

export const pickFood = (rng: Rng): Food => rng.pick(FOODS);

/** A quantity of food and its total price, both believable whole figures. */
export function foodLot(rng: Rng, food: Food): { qty: number; price: number } {
  const qty = rng.step(50, 400, 10);
  const rate = rng.step(food.min, food.max, 100);
  return { qty, price: qty * rate };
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
    q.errors.every((e) => e.value !== q.answer) &&
    new Set(q.options.map((o) => o.text)).size === q.options.length
  );
}

/** First rule whose pattern matches decides; undefined when none matches. */
export function byRules<T>(rules: [RegExp, T][]) {
  return (text: string): T | undefined => {
    for (const [re, out] of rules) if (re.test(text)) return out;
    return undefined;
  };
}

/** `mcqFromErrors`, or null when the pool cannot supply three distinct wrong options. */
export function mcqFromErrorsSafe(rng: Rng, correct: string, errors: CommonError<string>[]) {
  try {
    return mcqFromErrors(rng, correct, errors);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- multiple choice from a bank of cases

/** One multiple-choice case: the scenario and question, the right option and the named slips. */
export interface McqCase {
  text: string;
  correct: string;
  errors: CommonError<string>[];
  working: string;
  explanation: string;
}

export function caseMcqTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Question['difficulty'];
  cases: ((c: Cast, rng: Rng) => McqCase)[];
  hints: string[];
  conventions?: string[];
  /** Independent rule: the pattern only the right option matches, decided from the prompt. */
  judge: (prompt: string) => RegExp | undefined;
  version?: number;
}): Template<McqQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'mcq', p.difficulty, 1, p.version),
    kind: 'mcq',
    generate(rng): Body<McqQuestion> {
      const k = rng.pick(p.cases)(pickCast(rng), rng);
      const { options, answer, errors } = mcqFromErrors(rng, k.correct, k.errors);
      return {
        prompt: { text: k.text },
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
      return mcqOk(q, p.judge(q.prompt.text));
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

/**
 * A true/false template. Each seed first draws the verdict, so both verdicts are about equally common,
 * then a statement of that verdict from the bank.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Question['difficulty'];
  truths: ((c: Cast, rng: Rng) => TfItem)[];
  falsehoods: ((c: Cast, rng: Rng) => TfItem)[];
  hints: string[];
  conventions?: string[];
  judge: (prompt: string) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version),
    kind: 'tf',
    generate(rng): Body<TfQuestion> | null {
      const truth = rng.bool();
      const item = rng.pick(truth ? p.truths : p.falsehoods)(pickCast(rng), rng);
      if (item.answer !== truth) return null;
      return {
        prompt: { text: `${TF_ASK}\n\n${item.statement}` },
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
      return p.judge(q.prompt.text) === q.answer && q.errors.length === 1 && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

// ---------------------------------------------------------------- long answers

export interface LongBody {
  prompt: string;
  steps: { text: string; marks: number }[];
  hints: string[];
  working: string;
  explanation: string;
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
  build: (c: Cast, rng: Rng) => LongBody;
  check: (prompt: string) => RegExp[] | undefined;
  version?: number;
}): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.marks, p.version),
    kind: 'long',
    generate(rng): Body<LongQuestion> {
      const b = p.build(pickCast(rng), rng);
      return {
        prompt: { text: b.prompt },
        conventions: [ACT],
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

/** Law-style step labels used by every case answer. */
export const PROVISION = 'Provision:';
export const FACTS = 'Facts applied:';
export const CONCLUSION = 'Conclusion:';
export const VARIATION = 'Variation:';
export const VARIATION_CONCLUSION = 'Variation conclusion:';

/** The five steps of a 7-mark case answer: provision 2, facts 2, conclusion 1, variation 1, variation conclusion 1. */
export function caseSteps(a: { provision: string; facts: string; conclusion: string; variation: string; variationConclusion: string }) {
  return [
    { text: `${PROVISION} ${a.provision}`, marks: 2 },
    { text: `${FACTS} ${a.facts}`, marks: 2 },
    { text: `${CONCLUSION} ${a.conclusion}`, marks: 1 },
    { text: `${VARIATION} ${a.variation}`, marks: 1 },
    { text: `${VARIATION_CONCLUSION} ${a.variationConclusion}`, marks: 1 },
  ];
}

// ---------------------------------------------------------------- set items

export function setMeta(id: string, conceptId: string, difficulty: Question['difficulty'], marks: number, version = 1) {
  return meta(id, conceptId, 'set', difficulty, marks, version);
}

export interface ItemSpec {
  setId: string;
  version: number;
  seed: number;
  n: number;
  conceptId: string;
  difficulty: Question['difficulty'];
}

/** A multiple-choice item inside a set, with the item id `gen:<set>:<version>:<seed>#n`. */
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

/** A true/false item inside a set (2 marks). */
export function tfItem(s: ItemSpec, item: TfItem): TfQuestion {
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
