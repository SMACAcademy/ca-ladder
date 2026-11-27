/**
 * Shared pieces for the E16 budget, public debt and fiscal policy templates: template metadata,
 * the crore option format, the budget item table and its readers, and three builders used across
 * the topic (a category matcher, a fixed-item MCQ and a true/false-with-reason template). The
 * option builders (`numericMcq`, `textMcq`) come from the shared objective-paper module, so Paper 4
 * options look the same as Paper 3 ones.
 */
import type { CommonError, Difficulty, McqQuestion, Table, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { count, err, readNumber, textMcq, withRetries, type McqBody, type OptionFormat } from '../shared/objective';

export {
  PERCENT,
  answerText,
  count,
  err,
  near,
  numericMcq,
  readNumber,
  roundSafe,
  shows,
  textMcq,
  withRetries,
  type McqBody,
  type OptionFormat,
} from '../shared/objective';

export const TOPIC = 'E16';

/** Static fields of a one-mark, four-option E16 MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- formats

/** '₹ 4,25,600 crore' */
export const crore = (n: number) => `₹ ${count(n)} crore`;

export const CRORE: OptionFormat = {
  dp: 0,
  text: crore,
  roundingNote: 'Amounts in the options are rounded to the nearest crore.',
};

// ---------------------------------------------------------------- conventions

export const CRORE_YEAR = 'All figures are budget figures of one financial year, in ₹ crore.';
export const SELECTED = 'The table lists selected items only; use the items you need.';
export const PART_OF_REV_EXP = 'Interest payments and grants shown are already included in revenue expenditure.';
export const ROUND_PCT = 'Round the percentage to two decimal places.';

/** Financial years used in scenarios. */
export const YEARS = ['2024-25', '2025-26', '2026-27', '2027-28'] as const;

/** A short scene-setter for a budget question. */
export function scene(rng: Rng): string {
  const year = rng.pick(YEARS);
  return rng.pick([
    `The budget of a government for ${year} shows the following items.`,
    `A government’s budget estimates for ${year} include these items.`,
    `The finance ministry of a country publishes these budget figures for ${year}.`,
    `For ${year}, the budget of a national government shows the items below.`,
    `A government presents its budget for ${year} with the following figures.`,
  ]);
}

// ---------------------------------------------------------------- labels

export const L = {
  tax: 'Tax revenue',
  grossTax: 'Gross tax revenue',
  statesShare: 'States’ share of central taxes',
  nonTax: 'Non-tax revenue',
  revReceipts: 'Revenue receipts',
  rec: 'Recovery of loans',
  dis: 'Disinvestment proceeds',
  mb: 'Market borrowings',
  revExp: 'Revenue expenditure',
  interest: 'Interest payments',
  interestRecv: 'Interest received on loans given',
  grants: 'Grants for creation of capital assets',
  capExp: 'Capital expenditure',
  totalExp: 'Total expenditure',
  fd: 'Fiscal deficit',
} as const;

// ---------------------------------------------------------------- item tables and readers

/** A two-column table of items and amounts in ₹ crore. */
export function items(rows: [string, number][]): Table {
  return table(['Item', '₹ crore'], rows.map(([label, value]) => [label, count(value)]));
}

/** The item table of a question read back as label → amount. */
export function itemsOf(q: { prompt: { tables?: Table[] } }, t = 0): Map<string, number> {
  const m = new Map<string, number>();
  for (const row of q.prompt.tables?.[t]?.rows ?? []) m.set(row[0] ?? '', readNumber(row[1]));
  return m;
}

/** Amount of an item, or NaN when the item is not printed. */
export const amount = (m: Map<string, number>, label: string) => m.get(label) ?? NaN;

/** Working line: '₹ 1,000 crore + ₹ 200 crore − ₹ 50 crore = ₹ 1,150 crore'. */
export function sumLine(parts: [sign: '+' | '−', value: number][], total: number): string {
  const body = parts.map(([s, v], i) => (i === 0 ? (s === '−' ? `−${crore(v)}` : crore(v)) : `${s} ${crore(v)}`)).join(' ');
  return `${body} = ${crore(total)}`;
}

/** Option text of the answer, for recognition verifies. */
export const correctText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

// ---------------------------------------------------------------- category matcher

export interface Category {
  name: string;
  meaning: string;
  /** The category most often mistaken for this one; it is the key wrong option. */
  confused: string;
  /** Situations that show this category and no other. */
  scenes: string[];
}

/**
 * A recognition MCQ: a scene that shows exactly one category, and the category names as options.
 * The category most often confused with the right one is the key wrong option. Verify looks the
 * scene up and checks the answer is its owner.
 */
export function categoryTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  categories: Category[];
  ask: string;
  hint: string;
  version?: number;
}): Template<McqQuestion> {
  return {
    ...mcqMeta(p.name, p.conceptId, p.difficulty, p.version),
    generate: withRetries((rng): McqBody | null => {
      const target = rng.pick(p.categories);
      const s = rng.pick(target.scenes);
      const others = p.categories.filter((c) => c.name !== target.name);
      return textMcq(rng, {
        prompt: rich(`${s}\n\n${p.ask}`),
        conventions: [],
        hints: [p.hint],
        working: [{ title: 'Match', text: `${target.name}: ${target.meaning}` }],
        explanation: `${target.name}. ${target.meaning}`,
        correct: target.name,
        errors: others.map((c) =>
          err(
            c.name,
            c.name === target.confused ? `Mixed up “${target.name}” with “${c.name}”.` : `Picked “${c.name}”, which describes a different thing.`,
            `${c.name}: ${c.meaning}`,
            c.name === target.confused ? true : undefined,
          ),
        ),
      });
    }),
    verify(q) {
      const s = q.prompt.text.split('\n\n')[0] ?? '';
      const owner = p.categories.filter((c) => c.scenes.includes(s));
      const names = new Set(p.categories.map((c) => c.name));
      return owner.length === 1 && owner[0]?.name === correctText(q) && q.options.every((o) => names.has(o.text));
    },
  };
}

/** Check that every category's confused partner exists and every scene belongs to one category. */
export function categoriesSound(list: Category[]): boolean {
  const names = new Set(list.map((c) => c.name));
  const scenes = list.flatMap((c) => c.scenes);
  return list.every((c) => names.has(c.confused) && c.confused !== c.name) && new Set(scenes).size === scenes.length;
}

// ---------------------------------------------------------------- term and definition

export interface Term {
  term: string;
  definition: string;
  confused: string;
}

/**
 * A two-way term MCQ: either the definition is printed and the options are terms, or the term is
 * printed and the options are definitions. The term most often confused with the right one is the
 * key wrong option.
 */
export function termTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  terms: Term[];
  noun: string;
  hint: string;
  version?: number;
}): Template<McqQuestion> {
  return {
    ...mcqMeta(p.name, p.conceptId, p.difficulty, p.version),
    generate: withRetries((rng): McqBody | null => {
      const target = rng.pick(p.terms);
      const askTerm = rng.bool();
      const others = p.terms.filter((t) => t.term !== target.term);
      const errors = others.map((t) =>
        err(
          askTerm ? t.term : t.definition,
          t.term === target.confused ? `Mixed up “${target.term}” with “${t.term}”.` : `Matched the description to “${t.term}”.`,
          `${t.term}: ${t.definition}`,
          t.term === target.confused ? true : undefined,
        ),
      );
      return textMcq(rng, {
        prompt: rich(askTerm ? `“${target.definition}”\n\nWhich ${p.noun} does this describe?` : `Which of these describes the ${p.noun} “${target.term}”?`),
        conventions: [],
        hints: [p.hint],
        working: [{ title: 'Definition', text: `${target.term}: ${target.definition}` }],
        explanation: `${target.term}: ${target.definition}`,
        correct: askTerm ? target.term : target.definition,
        errors,
      });
    }),
    verify(q) {
      const t = q.prompt.text;
      const answer = correctText(q);
      const byDefinition = p.terms.filter((x) => t.startsWith(`“${x.definition}”`));
      const byTerm = p.terms.filter((x) => t.endsWith(`“${x.term}”?`));
      if (byDefinition.length === 1) return byDefinition[0]?.term === answer && byTerm.length === 0;
      if (byTerm.length === 1) return byTerm[0]?.definition === answer;
      return false;
    },
  };
}

// ---------------------------------------------------------------- fixed-item MCQ

export interface FixedMcq {
  prompt: string;
  correct: string;
  /** At least three wrong options; exactly one is marked `key`. */
  wrong: CommonError<string>[];
  working: string;
  explanation: string;
}

/**
 * A recognition MCQ drawn from hand-made items: each item has its own right answer and at least
 * three wrong options that are named misconceptions. The key wrong option is always shown.
 */
export function fixedMcqTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  items: FixedMcq[];
  hint: string;
  version?: number;
}): Template<McqQuestion> {
  return {
    ...mcqMeta(p.name, p.conceptId, p.difficulty, p.version),
    generate: withRetries((rng): McqBody | null => {
      const item = rng.pick(p.items);
      return textMcq(rng, {
        prompt: rich(item.prompt),
        conventions: [],
        hints: [p.hint],
        working: [{ title: 'Reasoning', text: item.working }],
        explanation: item.explanation,
        correct: item.correct,
        errors: item.wrong,
      });
    }),
    verify(q) {
      const owner = p.items.filter((i) => i.prompt === q.prompt.text);
      const item = owner[0];
      if (owner.length !== 1 || item === undefined) return false;
      const allowed = new Set([item.correct, ...item.wrong.map((w) => w.value)]);
      return correctText(q) === item.correct && q.options.every((o) => allowed.has(o.text));
    },
  };
}

/** Each fixed item has a unique prompt, at least three distinct wrong options and exactly one key. */
export function fixedItemsSound(list: FixedMcq[]): boolean {
  const prompts = list.map((i) => i.prompt);
  return (
    new Set(prompts).size === prompts.length &&
    list.every((i) => {
      const wrong = new Set(i.wrong.map((w) => w.value));
      return wrong.size === i.wrong.length && wrong.size >= 3 && !wrong.has(i.correct) && i.wrong.filter((w) => w.key === true).length === 1;
    })
  );
}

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

type TfBody = Omit<TfQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

/** The statement printed in a true/false question. */
export const statementOf = (q: TfQuestion) => q.prompt.text.split('\n\n').slice(1).join('\n\n');

/**
 * A two-mark true/false-with-reason template drawing one statement builder per seed. `judge`
 * decides the verdict from the printed question alone; verify fails when it disagrees or cannot decide.
 */
export function tfTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  items: ((rng: Rng) => TfItem | null)[];
  hints: string[];
  judge: (q: TfQuestion) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    id: `${TOPIC}.${p.name}`,
    topicId: TOPIC,
    conceptId: p.conceptId,
    kind: 'tf',
    difficulty: p.difficulty,
    version: p.version ?? 1,
    marks: 2,
    generate(rng): TfBody | null {
      const item = rng.pick(p.items)(rng);
      if (item === null) return null;
      return {
        prompt: { text: `State whether the statement is true or false, and give a reason.\n\n${item.statement}` },
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.working }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [err(!item.answer, item.mistake, item.why, true)],
      };
    },
    verify(q) {
      const verdict = p.judge(q);
      return verdict === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

/** A fixed conceptual true/false statement. */
export interface FixedTf {
  statement: string;
  answer: boolean;
  reason: string;
  mistake: string;
  why: string;
}

/** Turn fixed statements into item builders. */
export const fixedItems = (list: FixedTf[]) => list.map((s) => () => ({ ...s, working: s.reason }) as TfItem);

/** Verdict of a fixed statement printed in the question, or undefined when none matches. */
export function fixedVerdict(list: FixedTf[], q: TfQuestion): boolean | undefined {
  const s = statementOf(q);
  const found = list.filter((f) => f.statement === s);
  return found.length === 1 ? found[0]?.answer : undefined;
}

/** A true/false template built only from fixed statements. */
export function fixedTfTemplate(p: { name: string; conceptId: string; difficulty: Difficulty; list: FixedTf[]; hint: string; version?: number }) {
  return tfTemplate({
    name: p.name,
    conceptId: p.conceptId,
    difficulty: p.difficulty,
    items: fixedItems(p.list),
    hints: [p.hint],
    judge: (q) => fixedVerdict(p.list, q),
    ...(p.version === undefined ? {} : { version: p.version }),
  });
}
