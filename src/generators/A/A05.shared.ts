/**
 * Shared pieces for the A05 templates (subsidiary books, cash book, petty cash and card sales): firms
 * and what they deal in, parties, dates within one month, account names, conventions, and the bodies
 * of multiple-choice, true/false, long and book-style format questions. Whole-rupee numeric and entry
 * bodies come from the shared Accounts module.
 */
import type {
  CommonError,
  Difficulty,
  EntryLine,
  EntryQuestion,
  FormatQuestion,
  FormatRow,
  LongQuestion,
  McqQuestion,
  QuestionKind,
  TfQuestion,
} from '@/content/types';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { entryBody, near, sameRows, sumOf, type Body } from '../shared/accountsBody';

export {
  entryOk,
  err,
  line,
  near,
  numericBody,
  readAmount,
  rupees,
  rupeesIn,
  sameLines,
  sameRows,
  sideTotal,
  sumOf,
  type Body,
} from '../shared/accountsBody';

export const TOPIC = 'A05';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const WHOLE = 'Amounts are in whole rupees.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const ALL_BOOKS = 'The business keeps a Cash Book, the purchases, sales and two returns books, both bills books and the Journal proper.';
export const SEPARATE_RETURNS = 'Returns are posted to a separate Sales Returns A/c and Purchases Returns A/c.';
export const SEPARATE_DISCOUNTS = 'Discounts are posted to a separate Discount Allowed A/c and Discount Received A/c.';
export const GST_NET = 'Purchases and sales are recorded without GST; GST goes to its own input or output accounts.';
export const GST_RATE = 'The GST rates used are those stated in the question.';
export const NO_GST = 'Ignore GST.';
export const FREIGHT_TAXED = 'Trade discount comes off first; freight charged on the invoice is added next, and GST is worked out on that total.';
export const CHEQUES_BANKED = 'A cheque received is banked on the same day and entered straight in the bank column.';
export const DATE_ORDER = 'Enter the rows of each side in date order.';
export const SIDE_BY_LABEL = 'A row starting To belongs to the debit side and a row starting By to the credit side.';

// ---------------------------------------------------------------- firms, goods and parties

export interface Goods {
  /** Plural, as sold: 'pressure cookers'. */
  name: string;
  /** Unit price in rupees, a multiple of ₹ 100. */
  price: number;
}

export interface Firm {
  firm: string;
  /** 'kitchenware' in 'deals in kitchenware'. */
  trade: string;
  goods: [Goods, Goods];
}

const FIRMS: Firm[] = [
  { firm: 'Prabha Kitchenware', trade: 'kitchenware', goods: [{ name: 'pressure cookers', price: 1800 }, { name: 'steel tiffin boxes', price: 600 }] },
  { firm: 'Vikas Paint House', trade: 'paints', goods: [{ name: 'drums of wall paint', price: 3200 }, { name: 'cans of primer', price: 1400 }] },
  { firm: 'Sagar Tile Centre', trade: 'tiles', goods: [{ name: 'boxes of floor tiles', price: 900 }, { name: 'boxes of wall tiles', price: 700 }] },
  { firm: 'Toyland Traders', trade: 'toys', goods: [{ name: 'board games', price: 500 }, { name: 'toy trains', price: 800 }] },
  { firm: 'Roshan Cycle Mart', trade: 'bicycles and spares', goods: [{ name: 'bicycles', price: 6500 }, { name: 'cycle tyres', price: 400 }] },
  { firm: 'Meher Spice House', trade: 'spices', goods: [{ name: 'bags of turmeric', price: 2400 }, { name: 'bags of chilli powder', price: 3000 }] },
  { firm: 'Janak Hardware Stores', trade: 'hardware', goods: [{ name: 'door locks', price: 500 }, { name: 'tool kits', price: 1500 }] },
  { firm: 'Nupur Lamp Gallery', trade: 'lamps', goods: [{ name: 'table lamps', price: 1200 }, { name: 'ceiling lamps', price: 2100 }] },
  { firm: 'Ishaan Luggage Point', trade: 'luggage', goods: [{ name: 'travel bags', price: 1700 }, { name: 'school bags', price: 900 }] },
  { firm: 'Bharat Pipe Traders', trade: 'plumbing supplies', goods: [{ name: 'lengths of water pipe', price: 700 }, { name: 'water tanks', price: 5400 }] },
];

export const pickFirm = (rng: Rng): Firm => rng.pick(FIRMS);

export const CUSTOMERS = ['Asha Menon', 'Bipin Shah', 'Charu Nanda', 'Dinesh Rawat', 'Esther Paul', 'Faizal Rahman', 'Girija Das', 'Hemant Joshi', 'Indira Kaul', 'Jatin Bedi'] as const;

export const SUPPLIERS = ['Kalyan Agencies', 'Lata Distributors', 'Mohan Wholesalers', 'Naik Brothers', 'Orient Suppliers', 'Pawar and Sons', 'Quality Traders', 'Rathi and Company'] as const;

/** `n` distinct names from a list. */
export const pickNames = <T>(rng: Rng, xs: readonly T[], n: number): T[] => rng.shuffle(xs).slice(0, n);

/** 'Asha Menon' becomes 'Asha Menon A/c'. */
export const acc = (name: string) => `${name} A/c`;

// ---------------------------------------------------------------- accounts

export const AC = {
  cash: 'Cash A/c',
  bank: 'Bank A/c',
  capital: 'Capital A/c',
  drawings: 'Drawings A/c',
  purchases: 'Purchases A/c',
  sales: 'Sales A/c',
  salesReturns: 'Sales Returns A/c',
  purchasesReturns: 'Purchases Returns A/c',
  discountAllowed: 'Discount Allowed A/c',
  discountReceived: 'Discount Received A/c',
  pettyCash: 'Petty Cash A/c',
  commission: 'Commission A/c',
  debtors: 'Sundry Debtors A/c',
  inputCgst: 'Input CGST A/c',
  inputSgst: 'Input SGST A/c',
  inputIgst: 'Input IGST A/c',
  outputCgst: 'Output CGST A/c',
  outputSgst: 'Output SGST A/c',
  outputIgst: 'Output IGST A/c',
} as const;

// ---------------------------------------------------------------- dates inside one month

export interface Month {
  name: string;
  year: number;
}

const MONTH_NAMES = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

export const pickMonth = (rng: Rng): Month => ({ name: rng.pick(MONTH_NAMES), year: rng.int(2024, 2025) });
export const dateIn = (m: Month, day: number) => `${day} ${m.name} ${m.year}`;

/** `n` distinct days of a month, in order, from the 2nd to the 28th. */
export function daysIn(rng: Rng, n: number): number[] {
  const all = Array.from({ length: 27 }, (_, i) => i + 2);
  return rng.shuffle(all).slice(0, n).sort((a, b) => a - b);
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

export const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

/** The answer text is `expected`, the four options are distinct, and a key mistake is shown. */
export function mcqOk(q: McqQuestion, expected: string | undefined): boolean {
  return (
    expected !== undefined &&
    answerText(q) === expected &&
    new Set(q.options.map((o) => o.text)).size === 4 &&
    q.errors.length === 3 &&
    q.errors.some((e) => e.key === true) &&
    q.errors.every((e) => e.value !== q.answer)
  );
}

// ---------------------------------------------------------------- entries

/** An entry body that offers every account named in the answer and in any slip. */
export function entryWithSlips(
  rng: Rng,
  p: Omit<Body<EntryQuestion>, 'accounts' | 'errors'> & { distractors: string[]; errors: CommonError<EntryLine[]>[] },
): Body<EntryQuestion> | null {
  const inSlips = p.errors.flatMap((e) => e.value.map((l) => l.account));
  return entryBody(rng, { ...p, distractors: [...p.distractors, ...inSlips] });
}

// ---------------------------------------------------------------- true/false

export const TF_ASK = 'State whether the statement is true or false, and give a reason.';

export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  mistake: string;
  why: string;
}

/**
 * A true/false template. Each seed draws the verdict first, so both verdicts are about equally common,
 * then a statement of that verdict. `judge` decides the verdict again from the printed statement alone.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  items: ((f: Firm) => TfItem)[];
  hints: string[];
  conventions?: string[];
  judge: [RegExp, boolean][];
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2),
    generate(rng): Body<TfQuestion> | null {
      const truth = rng.bool();
      const f = pickFirm(rng);
      const item = rng.pick(p.items.map((make) => make(f)).filter((x) => x.answer === truth));
      return {
        prompt: { text: `${TF_ASK}\n\n${item.statement}` },
        conventions: p.conventions ?? [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.reason }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [{ value: !item.answer, mistake: item.mistake, why: item.why, key: true }],
      };
    },
    verify(q) {
      const statement = q.prompt.text.slice(TF_ASK.length + 2);
      const hits = p.judge.filter(([re]) => re.test(statement));
      return hits.length === 1 && hits[0]?.[1] === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

// ---------------------------------------------------------------- long answers

export function longTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  prompts: ((f: Firm) => string)[];
  steps: string[];
  checks: RegExp[];
  hints: string[];
  working: string;
  explanation: string;
}): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length),
    generate(rng): Body<LongQuestion> {
      const f = pickFirm(rng);
      return {
        prompt: { text: rng.pick(p.prompts)(f) },
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Plan the answer', text: p.working }],
        explanation: p.explanation,
        steps: p.steps.map((text) => ({ text, marks: 1 })),
      };
    },
    verify(q) {
      return q.steps.length === p.checks.length && q.steps.every((s, i) => s.marks === 1 && (p.checks[i]?.test(s.text) ?? false));
    },
  };
}

// ---------------------------------------------------------------- book-style formats

/** Whole, positive cells and offered labels; `balanced` is the check for this kind of book. */
export function bookBody(
  rng: Rng,
  p: Omit<Body<FormatQuestion>, 'labels' | 'alternatives'> & {
    distractors: string[];
    alternatives?: Record<string, string[]>;
    balanced: (rows: FormatRow[]) => boolean;
  },
): Body<FormatQuestion> | null {
  if (p.answer.some((r) => r.cells.some((c) => c !== null && (!isWhole(c) || !(c > 0))))) return null;
  const { distractors, balanced, alternatives, ...rest } = p;
  if (!balanced(p.answer)) return null;
  const needed = p.answer.filter((r) => r.given !== true).map((r) => r.label);
  const labels = rng.shuffle([...new Set([...needed, ...distractors.filter((d) => !p.answer.some((r) => r.label === d))])]);
  return { ...rest, labels, alternatives: alternatives ?? {} };
}

export function bookOk(q: FormatQuestion, expected: FormatRow[], balanced: (rows: FormatRow[]) => boolean): boolean {
  return (
    sameRows(q.answer, expected) &&
    balanced(q.answer) &&
    q.answer.every((r) => r.cells.length === q.columns.length) &&
    q.answer.every((r) => r.given === true || q.labels.includes(r.label))
  );
}

/**
 * A two-sided book, with amounts in `Dr` and `Cr` columns, is balanced when the rows above the first
 * total add up to that total on each side.
 */
export function drCrBalanced(rows: FormatRow[]): boolean {
  const at = rows.findIndex((r) => r.subtotal === true);
  const total = rows[at];
  if (total === undefined) return false;
  const body = rows.slice(0, at);
  return (
    near(sumOf(body.map((r) => r.cells[0] ?? 0)), total.cells[0] ?? NaN) &&
    near(sumOf(body.map((r) => r.cells[1] ?? 0)), total.cells[1] ?? NaN) &&
    near(total.cells[0] ?? NaN, total.cells[1] ?? NaN)
  );
}

/** Dr or Cr row of a two-column book. */
export const sideRow = (label: string, n: number): FormatRow => (label.startsWith('To ') ? { label, cells: [n, null] } : { label, cells: [null, n] });
export const totalRow = (n: number): FormatRow => ({ label: 'Total', cells: [n, n], subtotal: true });
