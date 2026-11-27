/**
 * Shared pieces for the A02 templates (capital and revenue, contingencies, policies, measurement,
 * estimates and standards): business names, financial-year dates, amount readers, a true/false
 * template builder with an independent judge, a one-right-three-wrong MCQ picker and a numeric body
 * builder that tidies the named slips.
 */
import type { CommonError, McqQuestion, NumericQuestion, TfQuestion } from '@/content/types';
import { formatRupees, isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';

export const TOPIC = 'A02';

type Static = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
export type McqBody = Omit<McqQuestion, Static>;
export type TfBody = Omit<TfQuestion, Static>;
export type NumericBody = Omit<NumericQuestion, Static>;

/** The fixed fields of a template, keeping its kind literal. */
export const meta = <K extends Template['kind']>(id: string, conceptId: string, difficulty: Template['difficulty'], kind: K, marks: number, version = 1) => ({
  id,
  topicId: TOPIC,
  conceptId,
  kind,
  difficulty,
  version,
  marks,
});

// ---------------------------------------------------------------- conventions

export const FY_END = 'The financial year ends on 31 March.';
export const WHOLE_RUPEES = 'Give the answer in whole rupees.';
export const AS29 = 'Apply AS 29 (Provisions, Contingent Liabilities and Contingent Assets).';
export const MONTHS_IN_USE = 'Depreciation is charged for the months the asset is in use.';
export const TF_ASK = 'State whether the statement is true or false, and give a reason.';

// ---------------------------------------------------------------- names

export const FIRMS = [
  'Kaveri Traders',
  'Sahyadri Engineering Works',
  'Nilgiri Bakers',
  'Patil Printing Press',
  'Lotus Garments',
  'Narmada Flour Mills',
  'Konark Furniture Mart',
  'Malabar Spice Exporters',
  'Thar Cold Storage',
  'Vindhya Tiles',
  'Ganga Roadways',
  'Deccan Diagnostics',
] as const;

export const firm = (rng: Rng) => rng.pick(FIRMS);

// ---------------------------------------------------------------- dates (financial year from 1 April)

export const MONTHS = [
  'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December', 'January', 'February', 'March',
] as const;

/** '1 October 2025': the first day of month `i` (0 = April) of the financial year starting 1 April `y`. */
export const firstOf = (y: number, i: number) => `1 ${MONTHS[i]} ${i < 9 ? y : y + 1}`;
/** '31 March 2026' for the financial year starting 1 April 2025. */
export const yearEnd = (y: number) => `31 March ${y + 1}`;
/** Months from the first of month `i` to 31 March, both ends included. */
export const monthsLeft = (i: number) => 12 - i;
/** Month index (0 = April) named in a string; -1 if none. */
export const monthIndexIn = (s: string) => MONTHS.findIndex((m) => new RegExp(`\\b1 ${m}\\b`).test(s));

// ---------------------------------------------------------------- numbers

export const rupees = (n: number) => formatRupees(n);
export const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol;

/** Every amount written as '₹ 1,20,000' in a string, in order. */
export function rupeesIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

/** Read an amount back from a cell such as '₹ 1,20,000' or '10%'. */
export function readAmount(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  const m = /-?[\d,]+(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

export function err<V>(value: V, mistake: string, why: string, key?: true): CommonError<V> {
  return key ? { value, mistake, why, key } : { value, mistake, why };
}

// ---------------------------------------------------------------- multiple choice

/** A wrong option: its text and the named mistake that leads to it. */
export interface Wrong {
  text: string;
  mistake: string;
  why: string;
  /** May serve as the key mistake. */
  key?: true;
}

/**
 * Four options: the correct text and three wrong ones from the pool. When the pool has key
 * candidates, exactly one of them is shown and marked as the key mistake; the other two are drawn
 * from the rest. Without key candidates the first wrong option drawn becomes the key.
 */
export function pickMcq(rng: Rng, correct: string, pool: Wrong[]): Pick<McqBody, 'options' | 'answer' | 'errors'> {
  const usable = pool.filter((w) => w.text !== correct);
  const keys = usable.filter((w) => w.key === true);
  const key = keys.length > 0 ? rng.pick(keys) : rng.pick(usable);
  const rest = rng.shuffle(usable.filter((w) => w !== key && w.text !== key.text));
  const others: Wrong[] = [];
  for (const w of rest) {
    if (others.length === 2) break;
    if (!others.some((o) => o.text === w.text)) others.push(w);
  }
  const errors = [
    err(key.text, key.mistake, key.why, true),
    ...others.map((w) => err(w.text, w.mistake, w.why)),
  ];
  return mcqFromErrors(rng, correct, errors);
}

/** Text of the option marked correct. */
export const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

// ---------------------------------------------------------------- numeric

/**
 * Tidy numeric slips to whole rupees, drop any equal to the answer or to an earlier slip (a key
 * mistake wins), and return null when the key is lost or fewer than three remain.
 */
export function tidyErrors(answer: number, errors: CommonError<number>[]): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e of errors) {
    const value = roundTo(e.value, 0);
    if (!Number.isFinite(value) || value === answer) continue;
    const at = out.findIndex((x) => x.value === value);
    const tidy = { ...e, value };
    if (at === -1) out.push(tidy);
    else if (e.key === true && out[at]?.key !== true) out[at] = tidy;
  }
  if (!out.some((e) => e.key === true) || out.length < 3) return null;
  return out;
}

/** A numeric body in whole rupees with zero tolerance; null when the answer is not whole or the slips cannot be tidied. */
export function numericBody(p: Omit<NumericBody, 'unit' | 'tolerance' | 'display'> & { display?: string }): NumericBody | null {
  if (!isWhole(p.answer)) return null;
  const errors = tidyErrors(p.answer, p.errors);
  if (errors === null) return null;
  return {
    prompt: p.prompt,
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    unit: 'rupees',
    answer: p.answer,
    tolerance: 0,
    display: p.display ?? rupees(p.answer),
    errors,
  };
}

// ---------------------------------------------------------------- true/false

/** One true/false statement: its fixed verdict and a builder that names the business. */
export interface TfItem {
  answer: boolean;
  statement: (name: string) => string;
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
}

export const tf = (answer: boolean, statement: (name: string) => string, reason: string, mistake: string, why: string): TfItem => ({
  answer,
  statement,
  reason,
  mistake,
  why,
});

/**
 * A true/false template: the verdict is drawn first (so each is about half the seeds), then a
 * statement with that verdict. `judge` is an independent rule list over the prompt text; verify
 * fails when it disagrees with the stored verdict or cannot decide.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Template['difficulty'];
  items: TfItem[];
  hints: string[];
  conventions?: string[];
  judge: (prompt: string) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  const byVerdict = (v: boolean) => p.items.filter((i) => i.answer === v);
  if (byVerdict(true).length === 0 || byVerdict(false).length === 0) {
    throw new Error(`${p.id}: needs both true and false statements`);
  }
  return {
    id: p.id,
    topicId: TOPIC,
    conceptId: p.conceptId,
    kind: 'tf',
    difficulty: p.difficulty,
    version: p.version ?? 1,
    marks: 2,
    generate(rng): TfBody {
      const item = rng.pick(byVerdict(rng.bool()));
      return {
        prompt: { text: `${TF_ASK}\n\n${item.statement(firm(rng))}` },
        conventions: p.conventions ?? [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.reason }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [err(!item.answer, item.mistake, item.why, true)],
      };
    },
    verify(q) {
      return p.judge(q.prompt.text) === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

/** First rule that matches decides; undefined when none matches. */
export function byRules<T>(rules: [RegExp, T][]) {
  return (text: string): T | undefined => {
    for (const [re, verdict] of rules) if (re.test(text)) return verdict;
    return undefined;
  };
}
