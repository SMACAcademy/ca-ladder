/**
 * Shared pieces for the A14 accounts from incomplete records templates: traders, dates, conventions,
 * table readers, and the bodies of numeric, multiple-choice, true/false, long and format questions.
 * Generic helpers (error tidying, numeric and entry bodies, rupee formatting, row comparison) come from
 * the shared accounts module, which the A11 final accounts templates also use.
 */
import type { CommonError, Difficulty, FormatQuestion, FormatRow, LongQuestion, McqQuestion, NumericQuestion, QuestionKind, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { err, near, readAmount, rupees, sameRows, sidesAgree, sumOf, type Body } from '../shared/accountsBody';

export {
  entryBody,
  entryOk,
  err,
  line,
  near,
  numericBody,
  readAmount,
  roundToUnit,
  rupees,
  rupeesIn,
  sameLines,
  sameRows,
  sidesAgree,
  sumOf,
  type Body,
} from '../shared/accountsBody';

export const TOPIC = 'A14';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const FY_END = 'The financial year ends on 31 March.';
export const WHOLE = 'Amounts are in whole rupees.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const T_FORM = 'Prepare the accounts in the horizontal (T) form.';
export const CAPITAL_RULE = 'Capital is the excess of assets over outside liabilities.';
export const NO_OTHER = 'There were no transactions other than those given.';

// ---------------------------------------------------------------- traders and dates

export interface Trader {
  /** 'Ramesh General Stores' */
  firm: string;
  /** 'Ramesh Yadav', the proprietor */
  owner: string;
  city: string;
  goods: string;
}

const TRADERS: Trader[] = [
  { firm: 'Ramesh General Stores', owner: 'Ramesh Yadav', city: 'Kanpur', goods: 'groceries' },
  { firm: 'Shalini Fancy Stores', owner: 'Shalini Kapoor', city: 'Dehradun', goods: 'cosmetics and gift items' },
  { firm: 'Venkat Hardware', owner: 'Venkatesh Reddy', city: 'Warangal', goods: 'hardware' },
  { firm: 'Jyoti Cloth House', owner: 'Jyoti Saxena', city: 'Agra', goods: 'garments' },
  { firm: 'Harish Medicals', owner: 'Harish Pandey', city: 'Varanasi', goods: 'medicines' },
  { firm: 'Ayesha Bakery Supplies', owner: 'Ayesha Khan', city: 'Bhopal', goods: 'bakery ingredients' },
  { firm: 'Manoj Cycle Mart', owner: 'Manoj Thakur', city: 'Patna', goods: 'bicycles and spares' },
  { firm: 'Neha Stationery Point', owner: 'Neha Kulkarni', city: 'Nashik', goods: 'stationery' },
  { firm: 'Suresh Tea Traders', owner: 'Suresh Bora', city: 'Guwahati', goods: 'packaged tea' },
  { firm: 'Kiran Electronics', owner: 'Kiran Shetty', city: 'Mangaluru', goods: 'small electronics' },
  { firm: 'Baldev Grain Store', owner: 'Baldev Singh', city: 'Bathinda', goods: 'food grains' },
  { firm: 'Pooja Handicrafts', owner: 'Pooja Chauhan', city: 'Udaipur', goods: 'handicrafts' },
  { firm: 'Thomas Spices', owner: 'Thomas Varghese', city: 'Kottayam', goods: 'spices' },
  { firm: 'Farhan Shoe Centre', owner: 'Farhan Ansari', city: 'Aligarh', goods: 'footwear' },
  { firm: 'Gita Utensils', owner: 'Gita Mishra', city: 'Prayagraj', goods: 'utensils' },
  { firm: 'Arvind Paint House', owner: 'Arvind Patil', city: 'Kolhapur', goods: 'paints' },
];

export const pickTrader = (rng: Rng): Trader => rng.pick(TRADERS);
/** A financial year starting 1 April, 2022 to 2025. */
export const pickYear = (rng: Rng) => rng.int(2022, 2025);
export const yearEnd = (y: number) => `31 March ${y + 1}`;
export const yearStart = (y: number) => `1 April ${y}`;

// ---------------------------------------------------------------- tables

export type Rows = string[][];
/** The rows of table `t` of a question's prompt. */
export const rowsOf = (q: { prompt: { tables?: { rows: string[][] }[] } }, t = 0): Rows => q.prompt.tables?.[t]?.rows ?? [];
/** The amount in column `col` of the row whose first cell is `label`; NaN when absent or '—'. */
export const get = (rows: Rows, label: string, col = 1) => readAmount(rows.find((r) => r[0] === label)?.[col]);
/** Like `get`, but 0 when the row is missing. */
export const getOr0 = (rows: Rows, label: string, col = 1) => {
  const row = rows.find((r) => r[0] === label);
  return row === undefined ? 0 : readAmount(row[col]);
};
/** The first number after `before` in a text (commas allowed), NaN when absent. */
export function numberAfter(text: string, before: string): number {
  const at = text.indexOf(before);
  if (at < 0) return NaN;
  const m = /-?[\d,]+(\.\d+)?/.exec(text.slice(at + before.length));
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

/** The common numeric verify: answer equals `want`, a key mistake is listed, and no error equals the answer. */
export function answerIs(q: NumericQuestion, want: number): boolean {
  return Number.isFinite(want) && near(q.answer, want) && q.errors.some((e) => e.key === true) && q.errors.every((e) => !near(e.value, q.answer));
}

// ---------------------------------------------------------------- multiple choice

type McqBody = Body<McqQuestion>;

/** Options from the correct text and named slips; null when three distinct wrong options cannot be found. */
export function mcqBody(
  rng: Rng,
  p: Omit<McqBody, 'options' | 'answer' | 'errors'> & { correct: string; errors: CommonError<string>[] },
): McqBody | null {
  // The key mistake must survive the tidying of the slips (a slip that equals the answer or is not a positive amount is dropped).
  if (!p.errors.some((e) => e.key === true && e.value !== p.correct)) return null;
  try {
    const { options, answer, errors } = mcqFromErrors(rng, p.correct, p.errors);
    return { prompt: p.prompt, conventions: p.conventions, hints: p.hints, working: p.working, explanation: p.explanation, options, answer, errors };
  } catch {
    return null;
  }
}

/** Text of option `id`. */
export const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

/** Numeric MCQ errors: drop slips that are not positive whole rupees, then format them. */
export function rupeeSlips(answer: number, slips: CommonError<number>[]): CommonError<string>[] {
  return slips.filter((s) => s.value > 0 && isWhole(s.value) && !near(s.value, answer)).map((s) => ({ ...s, value: rupees(s.value) }));
}

// ---------------------------------------------------------------- true/false

export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  mistake: string;
  why: string;
  working: string;
}

/** A true/false template; `judge` decides the verdict from the prompt text with its own rules. */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  items: ((t: Trader, rng: Rng) => TfItem | null)[];
  hints: string[];
  conventions?: string[];
  judge: (prompt: string) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng): Body<TfQuestion> | null {
      const item = rng.pick(p.items)(pickTrader(rng), rng);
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
  prompts: ((t: Trader) => string)[];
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
      const t = pickTrader(rng);
      return {
        prompt: rich(rng.pick(p.prompts)(t)),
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

// ---------------------------------------------------------------- formats

export const DR_CR = ['Dr ₹', 'Cr ₹'];
export const LIAB_ASSET = ['Liabilities ₹', 'Assets ₹'];
export const AMOUNT_COL = ['₹'];

/** A row on the left (debit or liabilities) or the right (credit or assets) side. */
export const left = (label: string, n: number, given = false): FormatRow => (given ? { label, cells: [n, null], given } : { label, cells: [n, null] });
export const right = (label: string, n: number, given = false): FormatRow => (given ? { label, cells: [null, n], given } : { label, cells: [null, n] });
export const totalRow = (n: number): FormatRow => ({ label: 'Total', cells: [n, n], subtotal: true });
/** A row of a one-column statement. */
export const one = (label: string, n: number, given = false): FormatRow => (given ? { label, cells: [n], given } : { label, cells: [n] });

/** Accepted other spellings of the row labels the A14 formats use. */
export const SYNONYMS: Record<string, string[]> = {
  'To Balance b/d': ['To Opening Balance', 'To Balance brought down'],
  'By Balance c/d': ['By Closing Balance', 'By Balance carried down'],
  'By Balance b/d': ['By Opening Balance', 'By Balance brought down'],
  'To Balance c/d': ['To Closing Balance', 'To Balance carried down'],
  'To Credit Sales': ['To Sales (credit)', 'To Sales'],
  'By Credit Purchases': ['By Purchases (credit)', 'By Purchases'],
  'By Cash and Bank': ['By Cash', 'By Bank', 'By Cash received'],
  'To Cash and Bank': ['To Cash', 'To Bank', 'To Cash paid'],
  'To Received from Debtors': ['To Sundry Debtors', 'To Cash received from Debtors'],
  'By Paid to Creditors': ['By Sundry Creditors', 'By Cash paid to Creditors'],
  'To Gross Profit c/d': ['To Gross Profit'],
  'By Gross Profit b/d': ['By Gross Profit'],
  'To Net Profit transferred to Capital': ['To Net Profit', 'To Capital A/c (net profit)'],
  'To Purchases': ['To Purchases (cash and credit)', 'To Total Purchases'],
  'By Sales': ['By Sales (cash and credit)', 'By Total Sales'],
  'Capital (balancing figure)': ['Capital', 'Capital A/c'],
  'Furniture less Depreciation': ['Furniture'],
  'Sundry Debtors less Provision': ['Sundry Debtors', 'Debtors'],
  'Capital': ['Capital A/c', 'Proprietor’s Capital'],
  'Total': ['Totals'],
};

export function alternativesFor(rows: FormatRow[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const r of rows) {
    if (r.given === true) continue;
    const alts = SYNONYMS[r.label];
    if (alts) out[r.label] = alts;
  }
  return out;
}

const wholeRows = (rows: FormatRow[]) => rows.every((r) => r.cells.every((c) => c === null || (isWhole(c) && c > 0)));

/**
 * Assemble a format body. Two-column (T form) answers must have agreeing sides; one-column answers are
 * checked by the template. Null unless every cell is a positive whole rupee. The labels offered are every
 * scored label plus the distractors, shuffled.
 */
export function formatBody(
  rng: Rng,
  p: Omit<Body<FormatQuestion>, 'labels' | 'alternatives'> & { distractors: string[] },
): Body<FormatQuestion> | null {
  if (!wholeRows(p.answer)) return null;
  if (p.columns.length === 2 && !sidesAgree(p.answer)) return null;
  const { distractors, ...rest } = p;
  const needed = p.answer.filter((r) => r.given !== true).map((r) => r.label);
  const labels = rng.shuffle([...new Set([...needed, ...distractors.filter((d) => !p.answer.some((r) => r.label === d))])]);
  return { ...rest, labels, alternatives: alternativesFor(p.answer) };
}

/** A built format matches the expected rows, offers every scored label, and (T form) its sides agree. */
export function formatOk(q: Pick<FormatQuestion, 'answer' | 'labels' | 'columns' | 'errors'>, expected: FormatRow[]): boolean {
  return (
    wholeRows(expected) &&
    sameRows(q.answer, expected) &&
    (q.columns.length !== 2 || sidesAgree(q.answer)) &&
    q.answer.every((r) => r.cells.length === q.columns.length) &&
    q.answer.every((r) => r.given === true || q.labels.includes(r.label)) &&
    q.errors.some((e) => e.key === true)
  );
}

/** Left side total of a T-form account, bar the total row. */
export const leftTotal = (rows: FormatRow[]) => sumOf(rows.filter((r) => !r.subtotal).map((r) => r.cells[0] ?? 0));
