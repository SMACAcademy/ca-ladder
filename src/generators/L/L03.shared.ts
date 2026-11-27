/**
 * Shared pieces for the L03 Consideration templates: names and amounts, token filling, and the
 * bank-driven multiple-choice, true/false and law-case builders.
 *
 * A bank entry is written with tokens ({p}, {q}, {r} for people, {co} for a firm, {x} and {y} for
 * amounts). The answer or verdict is kept in a separate key table, so `verify` reads the printed
 * question back, finds the one entry it fits and checks the shown answer against that key rather than
 * against what `generate` drew.
 */
import type { CommonError, Difficulty, LongQuestion, McqQuestion, QuestionKind, TfQuestion } from '@/content/types';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { err, TF_ASK, type Body } from './law.shared';

export const TOPIC = 'L03';

export { err, TF_ASK, type Body };

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

/** Every L03 question carries this convention. */
export const ACT = 'Answer under the Indian Contract Act, 1872.';
/** For questions on who may sue, so that no unstated exception can change the answer. */
export const FACTS_COMPLETE = 'The facts mention every trust, family settlement, marriage contract, assignment, agency, acknowledgement or covenant on land that exists.';

// ---------------------------------------------------------------- names and amounts

const PEOPLE = [
  'Ananya Bhatt',
  'Bhuvan Hegde',
  'Charu Saxena',
  'Dinesh Pandey',
  'Esha Fernandes',
  'Faisal Ansari',
  'Geeta Mishra',
  'Himanshu Tiwari',
  'Indira Nambiar',
  'Jayant Mukherjee',
  'Kiran Lobo',
  'Leela Venkatesh',
  'Manish Rathore',
  'Neha Dutta',
  'Omkar Patil',
  'Pooja Thakur',
  'Raghav Soni',
  'Sadia Mirza',
  'Tejas Gowda',
  'Usha Chauhan',
] as const;

const FIRMS = ['Kaveri Enterprises', 'Sahyadri Services', 'Malwa Agencies', 'Tapti Contractors', 'Nilgiri Works', 'Konark Associates', 'Aravali Enterprises', 'Godavari Services'] as const;

export type Vars = Record<string, string>;

/** Four distinct people, a firm, a large amount and a smaller one. */
export function pickVars(rng: Rng): Vars {
  const [p, q, r, s] = rng.shuffle(PEOPLE);
  return {
    p: p ?? '',
    q: q ?? '',
    r: r ?? '',
    s: s ?? '',
    co: rng.pick(FIRMS),
    x: formatRupees(rng.step(200000, 900000, 10000)),
    y: formatRupees(rng.step(10000, 90000, 1000)),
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

/**
 * Read a filled text back against its pattern: the token values when it matches, otherwise null.
 * A token repeated in the pattern must carry the same value each time.
 */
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

/** The single entry of `bank` whose pattern fits `text`, with the values read from it; else null. */
export function findOne<T>(bank: readonly T[], patternOf: (t: T) => string, text: string): { item: T; vars: Vars } | null {
  const hits = bank.flatMap((item) => {
    const vars = readBack(patternOf(item), text);
    return vars === null ? [] : [{ item, vars }];
  });
  return hits.length === 1 ? (hits[0] ?? null) : null;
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

/** A scenario of a bank-driven multiple-choice template. Wrong options are named slips. */
export interface McqScenario {
  id: string;
  /** The facts, with tokens. */
  text: string;
  /** The correct option, with tokens; must equal the key table entry for `id`. */
  answer: string;
  /** Exactly three wrong options, with tokens; exactly one is the key mistake. */
  wrong: CommonError<string>[];
  /** Why the answer is right: the working and the explanation. */
  rule: string;
}

/**
 * A multiple-choice template over a bank of scenarios. The prompt is the filled facts, a blank line and
 * the fixed question `ask` (which may hold tokens). `key` maps each scenario id to its correct option,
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
  const pattern = (s: McqScenario) => `${s.text}\n\n${p.ask}`;
  return {
    ...meta(p.id, p.conceptId, 'mcq', p.difficulty, 1, p.version ?? 1),
    generate(rng): Body<McqQuestion> | null {
      const s = rng.pick(p.scenarios);
      const v = pickVars(rng);
      return mcqBody(rng, {
        prompt: { text: fill(pattern(s), v) },
        conventions: [ACT, ...(p.conventions ?? [])],
        hints: p.hints,
        working: [{ title: 'Apply the rule', text: fill(s.rule, v) }],
        explanation: fill(s.rule, v),
        correct: fill(s.answer, v),
        errors: s.wrong.map((e) => err(fill(e.value, v), fill(e.mistake, v), fill(e.why, v), e.key)),
      });
    },
    verify(q) {
      const hit = findOneMultiline(p.scenarios, pattern, q.prompt.text);
      const answer = hit === null ? undefined : p.key[hit.item.id];
      if (hit === null || answer === undefined || q.conventions[0] !== ACT) return false;
      return mcqOk(q, fill(answer, hit.vars));
    },
  };
}

/** `findOne` for a prompt of facts, a blank line and a question: both halves are read with one set of values. */
function findOneMultiline<T>(bank: readonly T[], patternOf: (t: T) => string, text: string): { item: T; vars: Vars } | null {
  const [head, ...rest] = text.split('\n\n');
  const tail = rest.join('\n\n');
  const hits = bank.flatMap((item) => {
    const [h, ...r] = patternOf(item).split('\n\n');
    const a = readBack(h ?? '', head ?? '');
    const b = readBack(r.join('\n\n'), tail);
    if (a === null || b === null) return [];
    const clash = Object.keys(a).some((k) => b[k] !== undefined && b[k] !== a[k]);
    return clash ? [] : [{ item, vars: { ...a, ...b } }];
  });
  return hits.length === 1 ? (hits[0] ?? null) : null;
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

/**
 * A true/false template over a bank of statements. Each seed first draws the verdict, so both verdicts
 * are about equally common, then a statement with that verdict. `key` gives each entry's verdict apart
 * from the bank; verify reads the statement back and checks the shown verdict against it.
 */
export function bankTf(p: { id: string; conceptId: string; difficulty: Difficulty; entries: TfEntry[]; key: Record<string, boolean>; hints: string[]; version?: number }): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng): Body<TfQuestion> | null {
      const truth = rng.bool();
      const pool = p.entries.filter((x) => x.answer === truth);
      if (pool.length === 0) return null;
      const e = rng.pick(pool);
      const v = pickVars(rng);
      const reason = fill(e.reason, v);
      return {
        prompt: { text: `${TF_ASK}\n\n${fill(e.text, v)}` },
        conventions: [ACT],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: reason }],
        explanation: `${e.answer ? 'True' : 'False'}. ${reason}`,
        answer: e.answer,
        reason,
        errors: [err(!e.answer, fill(e.mistake, v), fill(e.why, v), true)],
      };
    },
    verify(q) {
      const head = `${TF_ASK}\n\n`;
      if (!q.prompt.text.startsWith(head) || q.conventions[0] !== ACT) return false;
      const hit = findOne(p.entries, (e) => e.text, q.prompt.text.slice(head.length));
      const verdict = hit === null ? undefined : p.key[hit.item.id];
      return verdict === q.answer && q.errors.length === 1 && q.errors.every((e) => e.value !== q.answer && e.key === true);
    },
  };
}

// ---------------------------------------------------------------- law cases

/** Step labels of a law-case model answer, with their marks out of 7. */
export const CASE_STEPS = [
  ['Provision', 2],
  ['Facts applied', 2],
  ['Conclusion', 1],
  ['Variation', 1],
  ['Variation conclusion', 1],
] as const;

export interface LawCase {
  id: string;
  /** The facts, with tokens. */
  facts: string;
  /** The question, ending in the variation limb "What would be your answer if ...?". */
  ask: string;
  provision: string;
  applied: string;
  conclusion: string;
  variation: string;
  variationConclusion: string;
  hints: string[];
}

const caseAsk = (c: LawCase) => `${c.ask} ${ACT}`;

/**
 * A 7-mark law case: provision, facts applied, conclusion, then the variation and its conclusion
 * (2/2/1/1/1). `verdicts` holds, apart from the bank, a pattern each of the two conclusions must fit.
 */
export function lawCaseTemplate(p: { id: string; conceptId: string; difficulty: Difficulty; cases: LawCase[]; verdicts: Record<string, [RegExp, RegExp]>; version?: number }): Template<LongQuestion> {
  const pattern = (c: LawCase) => `${c.facts}\n\n${caseAsk(c)}`;
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, 7, p.version ?? 1),
    generate(rng): Body<LongQuestion> {
      const c = rng.pick(p.cases);
      const v = pickVars(rng);
      const texts = [c.provision, c.applied, c.conclusion, c.variation, c.variationConclusion].map((t) => fill(t, v));
      return {
        prompt: { text: fill(pattern(c), v) },
        conventions: [ACT],
        hints: c.hints,
        working: [{ title: 'Plan the answer', text: 'State the provision with its section, apply it to each fact, conclude, then repeat for the changed facts.' }],
        explanation: `${texts[2] ?? ''} On the changed facts: ${texts[4] ?? ''}`,
        steps: CASE_STEPS.map(([label, marks], i) => ({ text: `${label}: ${texts[i] ?? ''}`, marks })),
      };
    },
    verify(q) {
      const hit = findOneMultiline(p.cases, pattern, q.prompt.text);
      const verdict = hit === null ? undefined : p.verdicts[hit.item.id];
      if (hit === null || verdict === undefined) return false;
      const c = hit.item;
      return (
        q.steps.length === CASE_STEPS.length &&
        q.steps.every((s, k) => s.text.startsWith(`${CASE_STEPS[k]?.[0]}: `) && s.marks === CASE_STEPS[k]?.[1]) &&
        q.steps[0]?.text === `Provision: ${fill(c.provision, hit.vars)}` &&
        /Section \d+/.test(q.steps[0].text) &&
        verdict[0].test(q.steps[2]?.text ?? '') &&
        verdict[1].test(q.steps[4]?.text ?? '') &&
        q.steps.reduce((sum, s) => sum + s.marks, 0) === q.marks &&
        q.explanation.includes(' On the changed facts: ') &&
        q.conventions[0] === ACT
      );
    },
  };
}
