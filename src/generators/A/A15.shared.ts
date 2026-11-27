/**
 * Shared pieces for the A15 partnership templates: firms and partners, profit-sharing ratios, A15's own
 * convention sentences, amount pickers that keep every interest figure in whole rupees, error tidying,
 * and readers that pull figures back out of a prompt for `verify`. Dates, month counting and the
 * conventions every partnership topic shares are in `partnership.shared.ts`; the arithmetic (interest
 * by months, splitting in a ratio) is in `src/engine/accounting/partnership.ts`.
 */
import type {
  CommonError,
  Difficulty,
  EntryLine,
  EntryQuestion,
  FormatQuestion,
  FormatRow,
  NumericQuestion,
  NumericUnit,
  QuestionKind,
  TfQuestion,
} from '@/content/types';
import { isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { near, rupees, sumOf } from './partnership.shared';

export const TOPIC = 'A15';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const iocRate = (r: number) => `Interest on capital is allowed at ${r}% a year.`;
export const iodRate = (r: number) => `Interest on drawings is charged at ${r}% a year.`;
export const IOC_ON_OPENING = 'Interest on capital is calculated on the capital at the start of the year.';
export const IOC_ON_CHANGES =
  'Interest on capital is calculated for the months each amount of capital stayed in the business: on the opening capital, on capital introduced from the date it came in, and on capital withdrawn only up to the date it was taken out.';
export const IOD_TO_YEAR_END = 'Interest on drawings is charged for complete months from the date of each drawing to 31 March.';
export const IOD_NO_DATES = 'The dates of the drawings are not known, so interest is charged on the total for an average period of six months.';
export const IOC_OUT_OF_PROFITS =
  'Interest on capital is an appropriation of profit and is allowed only out of the profit available; if the profit is not enough, the profit is shared in the ratio of the interest due to each partner.';
export const LOAN_TO_LOAN_ACCOUNT = 'Interest on a partner’s loan is credited to that partner’s loan account.';
export const FIXED =
  'The partners’ capitals are fixed: interest, salary, commission, shares of profit, drawings and interest on drawings are recorded in the partners’ current accounts.';
export const FLUCTUATING = 'The partners’ capitals are fluctuating: every adjustment is recorded in the partners’ capital accounts.';
export const SIGNED_CREDIT = 'Enter a credit (an amount due to the partner) as a positive number and a debit as a negative number.';

// ---------------------------------------------------------------- firms and partners

const NAMES = [
  'Asha', 'Bimal', 'Chitra', 'Deepak', 'Farhan', 'Gauri', 'Harish', 'Ishita', 'Jatin', 'Kavya',
  'Lokesh', 'Meera', 'Naveen', 'Pooja', 'Rohan', 'Sana', 'Tarun', 'Uma', 'Varun', 'Zoya',
  'Anil', 'Rekha', 'Suresh', 'Nandini', 'Arjun', 'Priya', 'Kiran', 'Manoj', 'Divya', 'Ravi',
] as const;

const FIRMS = [
  'Kaveri Traders', 'Sahyadri Stores', 'Nilgiri Agencies', 'Deccan Distributors', 'Malabar Exports',
  'Vindhya Hardware', 'Narmada Textiles', 'Konark Electricals', 'Ganga Medical Agencies', 'Thar Handicrafts',
  'Lotus Stationers', 'Brahmaputra Tea Traders', 'Godavari Motors', 'Aravalli Building Supplies', 'Chilika Seafoods',
] as const;

const RATIOS_2 = [[1, 1], [3, 2], [2, 1], [5, 3], [3, 1], [4, 3], [5, 4], [7, 3]] as const;
const RATIOS_3 = [[3, 2, 1], [2, 2, 1], [5, 3, 2], [4, 3, 2], [1, 1, 1], [3, 3, 2], [2, 1, 1], [5, 4, 1], [3, 2, 2]] as const;

export interface Firm {
  name: string;
  partners: string[];
  /** Profit-sharing ratio, in lowest terms. */
  ratio: number[];
  /** Calendar year in which the financial year of the question starts (1 April). */
  startYear: number;
}

export function firmScenario(rng: Rng, n: 2 | 3, opts: { unequal?: boolean } = {}): Firm {
  const pool = (n === 2 ? RATIOS_2 : RATIOS_3).filter((r) => !opts.unequal || new Set(r).size > 1);
  return {
    name: rng.pick(FIRMS),
    partners: rng.shuffle(NAMES).slice(0, n),
    ratio: [...rng.pick(pool)],
    startYear: rng.int(2021, 2025),
  };
}

export const ALL_NAMES: readonly string[] = NAMES;
export const ALL_FIRMS: readonly string[] = FIRMS;

/** Partner names in the order they appear in the prompt text (first occurrence). */
export function namesIn(text: string): string[] {
  return NAMES.filter((n) => new RegExp(`\\b${n}\\b`).test(text)).sort((a, b) => text.search(new RegExp(`\\b${a}\\b`)) - text.search(new RegExp(`\\b${b}\\b`)));
}
/** The ratio written as 'in the ratio 3:2' (or 3:2:1) in a text. */
export function ratioIn(text: string): number[] | null {
  const m = /ratio (?:of )?(\d+(?::\d+)+)/.exec(text);
  return m?.[1] ? m[1].split(':').map(Number) : null;
}
/** The rate in a convention such as 'Interest on capital is allowed at 8% a year.' */
export function rateIn(conventions: string[], what: 'capital' | 'drawings' | 'loan'): number {
  const re = what === 'capital' ? /^Interest on capital is allowed at (\d+(?:\.\d+)?)% a year/ : what === 'drawings' ? /^Interest on drawings is charged at (\d+(?:\.\d+)?)% a year/ : /loan[^.]*?(\d+(?:\.\d+)?)% a year/;
  for (const c of conventions) {
    const m = re.exec(c);
    if (m?.[1]) return Number(m[1]);
  }
  return NaN;
}

// ---------------------------------------------------------------- numbers

/**
 * An amount from `min` to `max` in multiples of `unit`, such that amount x f is whole for every factor f.
 * The smallest workable multiple is found first, so the choice is uniform over the workable amounts.
 */
export function amountFor(rng: Rng, factors: number[], min: number, max: number, unit = 1000): number | null {
  let g = unit;
  while (g <= max && !factors.every((f) => isWhole(g * f))) g += unit;
  if (g > max) return null;
  const lo = Math.ceil(min / g);
  const hi = Math.floor(max / g);
  return lo > hi ? null : g * rng.int(lo, hi);
}

/** Whole numbers from `from` to `to` in steps of `step`. */
export function range(from: number, to: number, step = 1): number[] {
  const out: number[] = [];
  for (let x = from; x <= to + 1e-9; x += step) out.push(x);
  return out;
}

// ---------------------------------------------------------------- errors and bodies

export function err<V>(value: V, mistake: string, why: string, key?: true): CommonError<V> {
  return key ? { value, mistake, why, key } : { value, mistake, why };
}

/**
 * Tidy numeric errors: round each value as a learner would type it, drop any that equal the answer,
 * keep the first of equal values (a key mistake wins). Null when the key mistake is lost or fewer than
 * three remain, so the seed is rejected.
 */
export function tidyErrors(answer: number, errors: CommonError<number>[], dp = 0): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e of errors) {
    const value = roundTo(e.value, dp);
    if (!Number.isFinite(value) || Math.abs(value - answer) < 1e-9) continue;
    const at = out.findIndex((x) => Math.abs(x.value - value) < 1e-9);
    const tidy = { ...e, value };
    if (at === -1) out.push(tidy);
    else if (e.key === true && out[at]?.key !== true) out[at] = tidy;
  }
  if (!out.some((e) => e.key === true) || out.length < 3) return null;
  return out;
}

type Body<Q> = Omit<Q, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;
export type NumericBody = Body<NumericQuestion>;
export type EntryBody = Body<EntryQuestion>;
export type FormatBody = Body<FormatQuestion>;
export type TfBody = Body<TfQuestion>;

/** Assemble a numeric body in whole rupees with a zero tolerance; null when the answer is not whole or the errors cannot be tidied. */
export function numericBody(p: {
  prompt: NumericBody['prompt'];
  conventions: string[];
  hints: string[];
  working: NumericBody['working'];
  explanation: string;
  answer: number;
  errors: CommonError<number>[];
  unit?: NumericUnit;
  display?: string;
}): NumericBody | null {
  const unit = p.unit ?? 'rupees';
  if (!isWhole(p.answer)) return null;
  const answer = Math.round(p.answer);
  const errors = tidyErrors(answer, p.errors);
  if (errors === null) return null;
  return {
    prompt: p.prompt,
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    unit,
    answer,
    tolerance: 0,
    display: p.display ?? rupees(answer),
    errors,
  };
}

/** A signed amount for an adjustment: 'Credit of ₹ 4,000' / 'Debit of ₹ 4,000'. */
export const creditOrDebit = (n: number) => `${n >= 0 ? 'Credit' : 'Debit'} of ${rupees(Math.abs(n))}`;

// ---------------------------------------------------------------- journal entries

export const line = (account: string, side: 'dr' | 'cr', amount: number): EntryLine => ({ account, side, amount });
export const sideTotal = (lines: EntryLine[], side: 'dr' | 'cr') => sumOf(lines.filter((l) => l.side === side).map((l) => l.amount));
const lineKey = (l: EntryLine) => `${l.account}|${l.side}|${Math.round(l.amount)}`;
export const sameLines = (a: EntryLine[], b: EntryLine[]) =>
  a.length === b.length && a.map(lineKey).sort().join() === b.map(lineKey).sort().join();
const wholeLines = (ls: EntryLine[]) => ls.every((l) => l.amount > 0 && isWhole(l.amount));
const roundLines = (ls: EntryLine[]) => ls.map((l) => ({ ...l, amount: Math.round(l.amount) }));

/** Drop errors that equal the answer or an earlier error, or carry an amount that is not a positive whole rupee. */
function entryErrors(answer: EntryLine[], errors: CommonError<EntryLine[]>[]): CommonError<EntryLine[]>[] | null {
  const out: CommonError<EntryLine[]>[] = [];
  for (const e of errors) {
    if (!wholeLines(e.value)) continue;
    if (sameLines(e.value, answer) || out.some((x) => sameLines(x.value, e.value))) continue;
    out.push(e);
  }
  return out.some((e) => e.key === true) ? out : null;
}

/** Assemble an entry body; the accounts offered are the answer's plus the distractors, shuffled. */
export function entryBody(
  rng: Rng,
  p: Omit<EntryBody, 'accounts' | 'errors'> & { distractors: string[]; errors: CommonError<EntryLine[]>[] },
): EntryBody | null {
  if (!wholeLines(p.answer)) return null;
  const answer = roundLines(p.answer);
  if (!near(sideTotal(answer, 'dr'), sideTotal(answer, 'cr'))) return null;
  const errors = entryErrors(answer, p.errors);
  if (errors === null) return null;
  const { distractors, ...rest } = p;
  const accounts = rng.shuffle([...new Set([...answer.map((l) => l.account), ...distractors])]);
  return { ...rest, answer, accounts, errors };
}

/** The entry equals `expected`, balances, offers its accounts and keeps a key mistake that differs from it. */
export function entryOk(q: EntryQuestion, expected: EntryLine[]): boolean {
  return (
    wholeLines(expected) &&
    sameLines(q.answer, expected) &&
    near(sideTotal(q.answer, 'dr'), sideTotal(q.answer, 'cr')) &&
    expected.every((l) => q.accounts.includes(l.account)) &&
    q.errors.some((e) => e.key === true) &&
    q.errors.every((e) => !sameLines(e.value, q.answer))
  );
}

/** Partner account names. */
export const capitalAc = (name: string) => `${name}’s Capital A/c`;
export const currentAc = (name: string) => `${name}’s Current A/c`;
export const loanAc = (name: string) => `${name}’s Loan A/c`;
export const APPROPRIATION = 'Profit and Loss Appropriation A/c';
export const PL = 'Profit and Loss A/c';

// ---------------------------------------------------------------- ledger formats

export const drRow = (label: string, n: number): FormatRow => ({ label, cells: [n, null] });
export const crRow = (label: string, n: number): FormatRow => ({ label, cells: [null, n] });
export const totalRow = (cells: (number | null)[]): FormatRow => ({ label: 'Total', cells, subtotal: true });
export const givenRow = (row: FormatRow): FormatRow => ({ ...row, given: true });

/** Every cell a whole rupee (or blank). */
export const wholeRows = (rows: FormatRow[]) => rows.every((r) => r.cells.every((c) => c === null || isWhole(c)));
const roundRows = (rows: FormatRow[]) => rows.map((r) => ({ ...r, cells: r.cells.map((c) => (c === null ? null : Math.round(c))) }));

/** Assemble a format body; null unless every cell is a whole, non-negative rupee. */
export function formatBody(rng: Rng, p: Omit<FormatBody, 'labels'> & { needed: string[]; distractors: string[] }): FormatBody | null {
  if (!wholeRows(p.answer) || p.answer.some((r) => r.cells.some((c) => c !== null && c < 0))) return null;
  const { needed, distractors, ...rest } = p;
  return { ...rest, answer: roundRows(p.answer), labels: rng.shuffle([...new Set([...needed, ...distractors])]) };
}

/** The answer rows equal `expected` cell by cell, every scored label is offered, and no cell is negative. */
export function formatOk(q: FormatQuestion, expected: FormatRow[]): boolean {
  return (
    q.answer.length === expected.length &&
    q.answer.every((row, i) => {
      const want = expected[i];
      return (
        want !== undefined &&
        row.label === want.label &&
        row.given === want.given &&
        row.subtotal === want.subtotal &&
        row.cells.length === q.columns.length &&
        row.cells.length === want.cells.length &&
        row.cells.every((c, j) => (c === null ? want.cells[j] === null : c >= 0 && near(c, want.cells[j] ?? NaN)))
      );
    }) &&
    q.answer.every((r) => r.given === true || q.labels.includes(r.label))
  );
}

/**
 * Column totals of a two-sided account laid out as rows: rows whose label starts 'To ' are the debit side,
 * 'By ' the credit side. For a columnar account (one column per partner) the two sides must agree in
 * every column; that is the balance check `verify` applies.
 */
export function sidesAgree(rows: FormatRow[], columns: number): boolean {
  for (let j = 0; j < columns; j++) {
    const side = (prefix: string) => sumOf(rows.filter((r) => !r.subtotal && r.label.startsWith(prefix)).map((r) => r.cells[j] ?? 0));
    const total = rows.find((r) => r.subtotal)?.cells[j] ?? null;
    if (!near(side('To '), side('By '))) return false;
    if (total !== null && !near(total, side('To '))) return false;
  }
  return true;
}

/** A two-sided account in 'Dr ₹' and 'Cr ₹' columns: the two columns add to the same total, and the total row shows it. */
export function drCrAgree(rows: FormatRow[]): boolean {
  const body = rows.filter((r) => !r.subtotal);
  const dr = sumOf(body.map((r) => r.cells[0] ?? 0));
  const cr = sumOf(body.map((r) => r.cells[1] ?? 0));
  const total = rows.find((r) => r.subtotal);
  return near(dr, cr) && total !== undefined && near(total.cells[0] ?? NaN, dr) && near(total.cells[1] ?? NaN, cr);
}

// ---------------------------------------------------------------- true/false templates

/** One true/false item built for a firm. */
export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
  working: string;
}

export const TF_ASK = 'State whether the statement is true or false, and give a reason.';

/**
 * A true/false template drawing one statement builder per seed. `judge` is an independent rule list
 * that decides the verdict from the prompt text alone; verify fails when it disagrees or cannot decide.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  items: ((f: Firm, rng: Rng) => TfItem | null)[];
  hints: string[];
  conventions?: string[];
  judge: (statement: string) => boolean | undefined;
  partners?: 2 | 3;
  version?: number;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng): TfBody | null {
      const item = rng.pick(p.items)(firmScenario(rng, p.partners ?? 2), rng);
      if (item === null) return null;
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
      const statement = q.prompt.text.replace(`${TF_ASK}\n\n`, '');
      const verdict = p.judge(statement);
      return verdict === q.answer && q.errors.length === 1 && q.errors.every((e) => e.value !== q.answer && e.key === true);
    },
  };
}
