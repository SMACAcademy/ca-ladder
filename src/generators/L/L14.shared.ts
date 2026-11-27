/**
 * Shared pieces for the L14 templates (the unpaid seller, auction sales and tax changes under the
 * Sale of Goods Act, 1930): the cast of a scenario, token filling and reading back, and the
 * bank-driven multiple-choice and true/false builders.
 *
 * A bank entry is written with tokens such as `{S}` or `{P}`; each seed fills them. The correct option
 * of a multiple-choice scenario lives only in a key table apart from the bank, so `verify` reads the
 * printed facts back, finds the one scenario they match and checks the shown answer against the key.
 */
import type { CommonError, Difficulty, LongQuestion, McqQuestion, NumericQuestion, QuestionKind, TfQuestion } from '@/content/types';
import { formatRupees, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { err, sumOf, TF_ASK, type Body } from './law.shared';

export { err, sumOf, TF_ASK, type Body };

export const TOPIC = 'L14';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

export const rupees = (n: number) => formatRupees(n);
/** A whole quantity with Indian digit grouping: 6000 becomes '6,000'. */
export const qtyText = (n: number) => formatRupees(n).slice(2);
export const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/** Every rupee amount in a text, in order. */
export function rupeesIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

// ---------------------------------------------------------------- conventions

export const ACT = 'Answer under the Sale of Goods Act, 1930.';
export const WHOLE = 'Give the answer in whole rupees.';

// ---------------------------------------------------------------- the cast

/** Trading concerns: referred to by name only, never by a pronoun. */
export const FIRMS = [
  'Tulsi Spice Traders',
  'Bharat Garment Mills',
  'Kaveri Oil Depot',
  'Sagar Paper Agencies',
  'Ajanta Hardware Stores',
  'Chetak Tyre House',
  'Meghna Tea Company',
  'Indus Textile Corporation',
  'Nandi Fertiliser Agency',
  'Pushpak Electricals',
  'Sona Rice Mills',
  'Yamuna Provision Stores',
] as const;

export const PEOPLE = [
  'Abhay Kulkarni',
  'Bhavna Shah',
  'Chirag Mehta',
  'Divya Menon',
  'Faisal Sheikh',
  'Gauri Deshpande',
  'Hemant Rawat',
  'Jyoti Mishra',
  'Kiran Rao',
  'Lata Naidu',
  'Manpreet Sandhu',
  'Rehana Siddiqui',
] as const;

export const CARRIERS = ['Rajdhani Roadways', 'Sahyog Logistics', 'Western Freight Carriers', 'Trimurti Transport', 'Eastern Cargo Movers'] as const;

/** Goods with a quantity, as they read in a sentence. */
export const GOODS = [
  '120 bales of cotton yarn',
  '800 bags of cement',
  '300 quintals of sugar',
  '150 cartons of ceiling fans',
  '60 drums of lubricating oil',
  '500 bags of wheat',
  '90 rolls of printing paper',
] as const;

/** Things sold singly at an auction. */
export const LOTS = ['a used forklift', 'an antique teak almirah', 'a diesel generator', 'a second-hand printing press', 'a used delivery van'] as const;

export type Vars = Record<string, string>;

/**
 * Default token values: firms S (seller), B (buyer) and C (a third concern), a carrier T, people
 * X and Y, goods G, a lot L, a price P and a smaller amount D (a quarter or less of the price).
 */
export function pickVars(rng: Rng): Vars {
  const [S = '', B = '', C = ''] = rng.shuffle(FIRMS);
  const [X = '', Y = ''] = rng.shuffle(PEOPLE);
  const price = rng.step(200000, 900000, 10000);
  return {
    S,
    B,
    C,
    X,
    Y,
    T: rng.pick(CARRIERS),
    G: rng.pick(GOODS),
    L: rng.pick(LOTS),
    P: rupees(price),
    D: rupees(rng.step(10000, Math.floor(price / 4), 5000)),
  };
}

// ---------------------------------------------------------------- filling and reading back

/** Fill `{token}` placeholders. */
export function fill(text: string, vars: Vars): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = vars[k];
    if (v === undefined) throw new Error(`no value for token ${k}`);
    return v;
  });
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Read a filled text back against its pattern: the token values when it matches, otherwise null. */
export function readBack(pattern: string, text: string): Vars | null {
  const seen = new Set<string>();
  let source = '';
  let last = 0;
  for (const m of pattern.matchAll(/\{(\w+)\}/g)) {
    source += escape(pattern.slice(last, m.index));
    const name = m[1] ?? '';
    source += seen.has(name) ? `\\k<${name}>` : `(?<${name}>.+?)`;
    seen.add(name);
    last = (m.index ?? 0) + m[0].length;
  }
  source += escape(pattern.slice(last));
  const found = new RegExp(`^${source}$`).exec(text);
  return found === null ? null : { ...(found.groups ?? {}) };
}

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

export const optionText = (q: Pick<McqQuestion, 'options'>, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

/** The answer text is `expected`, the four options are distinct, one key mistake is shown and no error points at the answer. */
export function mcqOk(q: Pick<McqQuestion, 'options' | 'answer' | 'errors'>, expected: string): boolean {
  const ids = new Set(q.options.map((o) => o.id));
  return (
    optionText(q, q.answer) === expected &&
    q.options.length === 4 &&
    new Set(q.options.map((o) => o.text)).size === 4 &&
    q.errors.length === 3 &&
    q.errors.filter((e) => e.key === true).length === 1 &&
    q.errors.every((e) => e.value !== q.answer && ids.has(e.value)) &&
    new Set(q.errors.map((e) => e.value)).size === 3
  );
}

/** A scenario of a bank-driven multiple-choice template. Its correct option is in the key table. */
export interface McqScenario {
  id: string;
  /** The facts, with tokens. */
  text: string;
  /** Three wrong options, with tokens; exactly one is the key mistake. */
  wrong: CommonError<string>[];
  /** Why the answer is right: the explanation and the working. */
  rule: string;
}

/** The facts of a bank question, or undefined when `text` does not end with the fixed question. */
export function factsOf(text: string, ask: string): string | undefined {
  const suffix = `\n\n${ask}`;
  return text.endsWith(suffix) ? text.slice(0, -suffix.length) : undefined;
}

/** The one scenario whose pattern the printed facts fill, with the token values read back. */
export function findScenario(scenarios: readonly McqScenario[], facts: string): { s: McqScenario; v: Vars } | undefined {
  const hits = scenarios.flatMap((s) => {
    const v = readBack(s.text, facts);
    return v === null ? [] : [{ s, v }];
  });
  return hits.length === 1 ? hits[0] : undefined;
}

export function bankMcq(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  ask: string;
  scenarios: McqScenario[];
  key: Record<string, string>;
  hints: string[];
  conventions?: string[];
  vars?: (rng: Rng) => Vars;
  version?: number;
}): Template<McqQuestion> {
  const vars = p.vars ?? pickVars;
  return {
    ...meta(p.id, p.conceptId, 'mcq', p.difficulty, 1, p.version ?? 1),
    generate(rng): Body<McqQuestion> | null {
      const s = rng.pick(p.scenarios);
      const answer = p.key[s.id];
      if (answer === undefined) return null;
      const v = vars(rng);
      return mcqBody(rng, {
        prompt: { text: `${fill(s.text, v)}\n\n${p.ask}` },
        conventions: [ACT, ...(p.conventions ?? [])],
        hints: p.hints,
        working: [{ title: 'Apply the rule', text: fill(s.rule, v) }],
        explanation: `${fill(answer, v)}. ${fill(s.rule, v)}`,
        correct: fill(answer, v),
        errors: s.wrong.map((e) => ({ ...e, value: fill(e.value, v), mistake: fill(e.mistake, v), why: fill(e.why, v) })),
      });
    },
    verify(q) {
      const facts = factsOf(q.prompt.text, p.ask);
      if (facts === undefined || q.conventions[0] !== ACT) return false;
      const hit = findScenario(p.scenarios, facts);
      const answer = hit === undefined ? undefined : p.key[hit.s.id];
      if (hit === undefined || answer === undefined) return false;
      return mcqOk(q, fill(answer, hit.v));
    },
  };
}

// ---------------------------------------------------------------- true/false

export interface TfEntry {
  id: string;
  /** The statement, with tokens. */
  text: string;
  answer: boolean;
  /** One precise sentence a learner can compare a reason against. */
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
}

export function bankTf(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  entries: TfEntry[];
  hints: string[];
  conventions?: string[];
  vars?: (rng: Rng) => Vars;
  version?: number;
}): Template<TfQuestion> {
  const vars = p.vars ?? pickVars;
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng): Body<TfQuestion> | null {
      const truth = rng.bool();
      const e = rng.pick(p.entries.filter((x) => x.answer === truth));
      const v = vars(rng);
      const reason = fill(e.reason, v);
      return {
        prompt: { text: `${TF_ASK}\n\n${fill(e.text, v)}` },
        conventions: [ACT, ...(p.conventions ?? [])],
        hints: p.hints,
        working: [{ title: 'The rule', text: reason }],
        explanation: `${e.answer ? 'True' : 'False'}. ${reason}`,
        answer: e.answer,
        reason,
        errors: [err(!e.answer, fill(e.mistake, v), fill(e.why, v), true)],
      };
    },
    verify(q) {
      const head = `${TF_ASK}\n\n`;
      if (!q.prompt.text.startsWith(head) || q.conventions[0] !== ACT) return false;
      const statement = q.prompt.text.slice(head.length);
      const hits = p.entries.filter((e) => readBack(e.text, statement) !== null);
      return hits.length === 1 && hits[0]?.answer === q.answer && q.errors.length === 1 && q.errors.every((e) => e.value !== q.answer && e.key === true);
    },
  };
}

// ---------------------------------------------------------------- numeric

/** Drop errors equal to the answer or not positive, keep the first of equal values; null when the key mistake is lost. */
export function tidyErrors(answer: number, errors: CommonError<number>[], min = 2): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e of errors) {
    const value = roundTo(e.value, 0);
    if (!Number.isFinite(value) || near(value, answer) || value <= 0 || out.some((x) => near(x.value, value))) continue;
    out.push({ ...e, value });
  }
  return out.some((e) => e.key === true) && out.length >= min ? out : null;
}

/** A numeric body in whole rupees with zero tolerance; null when the errors cannot be tidied. */
export function numericBody(p: Omit<Body<NumericQuestion>, 'unit' | 'tolerance' | 'display' | 'errors'> & { errors: CommonError<number>[] }): Body<NumericQuestion> | null {
  const errors = tidyErrors(p.answer, p.errors);
  if (errors === null || p.answer <= 0) return null;
  return { prompt: p.prompt, conventions: p.conventions, hints: p.hints, working: p.working, explanation: p.explanation, unit: 'rupees', answer: p.answer, tolerance: 0, display: rupees(p.answer), errors };
}

// ---------------------------------------------------------------- long answers

export const stepMarks = (q: LongQuestion) => sumOf(q.steps.map((s) => s.marks));

/** The house pattern for a seven-mark law case: the step heads in order and their marks. */
export function housePattern(q: LongQuestion): boolean {
  const heads = q.steps.map((s) => /^(Provision|Facts applied|Conclusion|Variation conclusion|Variation):/.exec(s.text)?.[1]);
  return (
    heads.join('/') === 'Provision/Facts applied/Conclusion/Variation/Variation conclusion' &&
    q.steps.map((s) => s.marks).join('/') === '2/2/1/1/1' &&
    stepMarks(q) === q.marks
  );
}
