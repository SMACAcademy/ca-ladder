/**
 * Shared pieces for the A06 rectification of errors templates: firms and parties, conventions, rupee
 * formatting, error tidying and the bodies of numeric, entry, format, multiple-choice, true/false and
 * long questions.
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
  NumericQuestion,
  QuestionKind,
  TfQuestion,
} from '@/content/types';
import { formatRupees, isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';

export const TOPIC = 'A06';

type StaticKeys = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
export type Body<Q> = Omit<Q, StaticKeys>;

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const FY_END = 'The financial year ends on 31 March.';
export const WHOLE = 'Amounts are in whole rupees.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
/** Same year, a suspense account exists. */
export const AFTER_TB = 'The errors were found after the trial balance was prepared but before the final accounts were prepared; the difference in the trial balance was placed in a Suspense Account.';
/** Same year, two-sided errors only. */
export const BEFORE_FINAL = 'The errors were found before the final accounts were prepared.';
/** Next year. */
export const NEXT_YEAR = 'The errors were found in the next accounting year, after the final accounts had been prepared; the balance of the Suspense Account was carried forward.';
export const NO_DEPRECIATION = 'Ignore depreciation.';
export const STOCK_RIGHT = 'The closing stock figure is correct and is not affected by any error.';
export const CASH_BOOK_RIGHT = 'Unless an error says otherwise, the cash book and the subsidiary books are correct.';

// ---------------------------------------------------------------- firms and parties

export interface Firm {
  /** 'Arora Garments' */
  firm: string;
  /** 'Nitin Arora', the proprietor */
  owner: string;
}

const FIRMS: Firm[] = [
  { firm: 'Arora Garments', owner: 'Nitin Arora' },
  { firm: 'Shalini Electronics', owner: 'Shalini Pandey' },
  { firm: 'Venkat Rice Traders', owner: 'Venkat Reddy' },
  { firm: 'Zoya Leather Works', owner: 'Zoya Mirza' },
  { firm: 'Bose Hardware', owner: 'Abhijit Bose' },
  { firm: 'Kamala Handlooms', owner: 'Kamala Subramanian' },
  { firm: 'Manoj Medical Stores', owner: 'Manoj Tiwari' },
  { firm: 'Gita Stationery Mart', owner: 'Gita Chauhan' },
  { firm: 'Dhillon Tractors', owner: 'Harjit Dhillon' },
  { firm: 'Pereira Bakery Supplies', owner: 'Joseph Pereira' },
  { firm: 'Usha Cosmetics', owner: 'Usha Hegde' },
  { firm: 'Rajan Spices', owner: 'Rajan Pillai' },
  { firm: 'Nisha Optical House', owner: 'Nisha Saxena' },
  { firm: 'Bhavesh Ceramics', owner: 'Bhavesh Shah' },
  { firm: 'Ayesha Fabrics', owner: 'Ayesha Siddiqui' },
  { firm: 'Gopal Cycle Mart', owner: 'Gopal Yadav' },
];

export const pickFirm = (rng: Rng): Firm => rng.pick(FIRMS);

/** Customers (debtors), all distinct from the suppliers. */
export const CUSTOMERS = [
  'Kiran Joshi',
  'Anita Verma',
  'Ramesh Iyer',
  'Sunil Bajaj',
  'Farah Khan',
  'Deepa Nair',
  'Harish Gupta',
  'Meenakshi Rao',
  'Pooja Sinha',
  'Vinod Kulkarni',
  'Salim Ansari',
  'Neha Kapoor',
] as const;

/** Suppliers (creditors). */
export const SUPPLIERS = [
  'Bhatia Brothers',
  'Rekha Stores',
  'Sethi and Company',
  'Ganesh Traders',
  'Malhotra Agencies',
  'Patel Suppliers',
  'Krishna Enterprises',
  'Lotus Distributors',
  'Thomas and Sons',
  'Gill Wholesalers',
] as const;

/** A financial year starting 1 April, 2022 to 2025. */
export const pickYear = (rng: Rng) => rng.int(2022, 2025);
export const yearEnd = (y: number) => `31 March ${y + 1}`;

// ---------------------------------------------------------------- numbers

export const rupees = (n: number) => formatRupees(n);
export const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
export const sumOf = (xs: Iterable<number>) => [...xs].reduce((a, b) => a + b, 0);

/** Every amount written as '₹ 1,20,000' in a string, in order. */
export function rupeesIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

/** Read an amount back from a cell such as '₹ 1,20,000' (NaN when there is none). */
export function readAmount(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  const m = /₹ ([\d,]+)/.exec(cell);
  return m ? Number((m[1] ?? '').replace(/,/g, '')) : NaN;
}

/** '(a)', '(b)', ... */
export const partLabel = (i: number) => `(${String.fromCharCode(97 + i)})`;

// ---------------------------------------------------------------- errors

export function err<V>(value: V, mistake: string, why: string, key?: true): CommonError<V> {
  return key ? { value, mistake, why, key } : { value, mistake, why };
}

/**
 * Tidy numeric errors: round each value to whole rupees, drop any that equal the answer or are not
 * positive, keep the first of equal values (a key mistake wins). Null when the key mistake is lost or
 * fewer than `min` remain, so the seed is rejected.
 */
export function tidyErrors(answer: number, errors: CommonError<number>[], min = 2): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e of errors) {
    const value = roundTo(e.value, 0);
    if (!Number.isFinite(value) || near(value, answer) || value <= 0) continue;
    const at = out.findIndex((x) => near(x.value, value));
    const tidy = { ...e, value };
    if (at === -1) out.push(tidy);
    else if (e.key === true && out[at]?.key !== true) out[at] = tidy;
  }
  if (!out.some((e) => e.key === true) || out.length < min) return null;
  return out;
}

/** Assemble a numeric body in whole rupees with a zero tolerance; null when the errors cannot be tidied. */
export function numericBody(p: {
  prompt: NumericQuestion['prompt'];
  conventions: string[];
  hints: string[];
  working: NumericQuestion['working'];
  explanation: string;
  answer: number;
  errors: CommonError<number>[];
  minErrors?: number;
}): Body<NumericQuestion> | null {
  if (!isWhole(p.answer) || p.answer <= 0) return null;
  const answer = Math.round(p.answer);
  const errors = tidyErrors(answer, p.errors, p.minErrors ?? 2);
  if (errors === null) return null;
  return {
    prompt: p.prompt,
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    unit: 'rupees',
    answer,
    tolerance: 0,
    display: rupees(answer),
    errors,
  };
}

// ---------------------------------------------------------------- entries

export const line = (account: string, side: 'dr' | 'cr', amount: number): EntryLine => ({ account, side, amount });
export const sideTotal = (lines: EntryLine[], side: 'dr' | 'cr') => sumOf(lines.filter((l) => l.side === side).map((l) => l.amount));
const lineKey = (l: EntryLine) => `${l.account}|${l.side}|${Math.round(l.amount)}`;
export const sameLines = (a: EntryLine[], b: EntryLine[]) =>
  a.length === b.length && a.map(lineKey).sort().join() === b.map(lineKey).sort().join();
export const reversed = (lines: EntryLine[]): EntryLine[] => lines.map((l) => ({ ...l, side: l.side === 'dr' ? 'cr' : 'dr' }));
/** 'Suspense A/c Dr ₹ 4,000; Sales A/c Cr ₹ 4,000' */
export const linesText = (lines: EntryLine[]) =>
  [...lines.filter((l) => l.side === 'dr'), ...lines.filter((l) => l.side === 'cr')].map((l) => `${l.account} ${l.side === 'dr' ? 'Dr' : 'Cr'} ${rupees(l.amount)}`).join('; ');

/** Drop errors that equal the answer or an earlier error, or carry an amount that is not a positive whole rupee. */
function entryErrors(answer: EntryLine[], errors: CommonError<EntryLine[]>[]): CommonError<EntryLine[]>[] | null {
  const out: CommonError<EntryLine[]>[] = [];
  for (const e of errors) {
    if (e.value.length === 0 || e.value.some((l) => !(l.amount > 0) || !isWhole(l.amount))) continue;
    if (sameLines(e.value, answer) || out.some((x) => sameLines(x.value, e.value))) continue;
    out.push(e);
  }
  return out.some((e) => e.key === true) ? out : null;
}

/** Assemble an entry body; the accounts offered are the answer's plus the distractors, shuffled. */
export function entryBody(
  rng: Rng,
  p: Omit<Body<EntryQuestion>, 'accounts' | 'errors'> & { distractors: string[]; errors: CommonError<EntryLine[]>[] },
): Body<EntryQuestion> | null {
  if (p.answer.length === 0 || p.answer.some((l) => !(l.amount > 0) || !isWhole(l.amount))) return null;
  if (!near(sideTotal(p.answer, 'dr'), sideTotal(p.answer, 'cr'))) return null;
  const errors = entryErrors(p.answer, p.errors);
  if (errors === null) return null;
  const { distractors, ...rest } = p;
  const accounts = rng.shuffle([...new Set([...p.answer.map((l) => l.account), ...distractors])]);
  return { ...rest, accounts, errors };
}

/** The entry equals `expected`, balances, offers its accounts and keeps a key mistake that differs from it. */
export function entryOk(q: Pick<EntryQuestion, 'answer' | 'accounts' | 'errors'>, expected: EntryLine[] | null): boolean {
  if (expected === null || expected.length === 0) return false;
  return (
    expected.every((l) => isWhole(l.amount) && l.amount > 0) &&
    sameLines(q.answer, expected) &&
    near(sideTotal(q.answer, 'dr'), sideTotal(q.answer, 'cr')) &&
    expected.every((l) => q.accounts.includes(l.account)) &&
    q.errors.some((e) => e.key === true) &&
    q.errors.every((e) => !sameLines(e.value, q.answer))
  );
}

// ---------------------------------------------------------------- formats

export const DR_CR = ['Dr ₹', 'Cr ₹'];
export const toRow = (label: string, n: number): FormatRow => (label.startsWith('To ') ? { label, cells: [n, null] } : { label, cells: [null, n] });
export const totalRow = (n: number): FormatRow => ({ label: 'Total', cells: [n, n], subtotal: true });

/** Sides add up: the left cells (bar the total) equal the right cells, and the total row shows that sum. */
export function sidesAgree(rows: FormatRow[]): boolean {
  const body = rows.filter((r) => !r.subtotal);
  const total = rows.filter((r) => r.subtotal);
  const l = sumOf(body.map((r) => r.cells[0] ?? 0));
  const r = sumOf(body.map((x) => x.cells[1] ?? 0));
  return total.length === 1 && near(l, r) && near(total[0]?.cells[0] ?? NaN, l) && near(total[0]?.cells[1] ?? NaN, r);
}

/** Rows equal as multisets keyed by label: same cells, same given and subtotal flags. */
export function sameRows(a: FormatRow[], b: FormatRow[]): boolean {
  if (a.length !== b.length) return false;
  const key = (r: FormatRow) => `${r.label}|${r.cells.map((c) => (c === null ? '-' : String(Math.round(c)))).join(',')}|${r.given === true}|${r.subtotal === true}`;
  return a.map(key).sort().join('\n') === b.map(key).sort().join('\n');
}

/** Assemble a format body; null unless every cell is a positive whole rupee, labels are distinct and the sides agree. */
export function formatBody(
  rng: Rng,
  p: Omit<Body<FormatQuestion>, 'labels'> & { distractors: string[] },
): Body<FormatQuestion> | null {
  if (p.answer.some((r) => r.cells.some((c) => c !== null && (!isWhole(c) || !(c > 0))))) return null;
  if (new Set(p.answer.map((r) => r.label)).size !== p.answer.length) return null;
  if (!sidesAgree(p.answer)) return null;
  const { distractors, ...rest } = p;
  const needed = p.answer.filter((r) => r.given !== true).map((r) => r.label);
  const labels = rng.shuffle([...new Set([...needed, ...distractors.filter((d) => !p.answer.some((r) => r.label === d))])]);
  return { ...rest, labels };
}

/** A built format matches the expected rows, offers every scored label, and its sides agree. */
export function formatOk(q: Pick<FormatQuestion, 'answer' | 'labels' | 'columns'>, expected: FormatRow[]): boolean {
  return (
    sameRows(q.answer, expected) &&
    sidesAgree(q.answer) &&
    q.answer.every((r) => r.cells.length === q.columns.length) &&
    q.answer.every((r) => r.given === true || q.labels.includes(r.label))
  );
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

export const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

/** The answer text is `expected`, the four options are distinct, and a key mistake is shown. */
export function mcqOk(q: McqQuestion, expected: string): boolean {
  return (
    optionText(q, q.answer) === expected &&
    new Set(q.options.map((o) => o.text)).size === q.options.length &&
    q.errors.some((e) => e.key === true) &&
    q.errors.every((e) => e.value !== q.answer)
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

/**
 * A true/false template. Each seed first draws the verdict (so both verdicts are about equally
 * common), then a statement builder for that verdict. `judge` is an independent rule that decides the
 * verdict from the prompt text alone; verify fails when it disagrees or cannot decide.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  make: (rng: Rng, firm: Firm, truth: boolean) => TfItem | null;
  hints: string[];
  conventions?: string[];
  judge: (statement: string) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng): Body<TfQuestion> | null {
      const truth = rng.bool();
      const item = p.make(rng, pickFirm(rng), truth);
      if (item === null || item.answer !== truth) return null;
      return {
        prompt: { text: `${TF_ASK}\n\n${item.statement}` },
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
      const statement = q.prompt.text.startsWith(`${TF_ASK}\n\n`) ? q.prompt.text.slice(TF_ASK.length + 2) : '';
      const verdict = p.judge(statement);
      return verdict === q.answer && q.errors.length > 0 && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

export const TF_ASK = 'State whether the statement is true or false, and give a reason.';

// ---------------------------------------------------------------- long answers

export interface LongSpec {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  prompts: ((f: Firm) => string)[];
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
      return (
        q.steps.length === p.checks.length &&
        q.steps.every((s, i) => s.marks === 1 && (p.checks[i]?.test(s.text) ?? false)) &&
        sumOf(q.steps.map((s) => s.marks)) === q.marks
      );
    },
  };
}
