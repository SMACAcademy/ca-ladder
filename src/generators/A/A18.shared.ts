/**
 * Shared pieces for the A18 retirement and death templates: firms and partners, old ratios, A18's own
 * convention sentences, amount pickers that keep every share a whole rupee, a facts table that `verify`
 * reads back, and the bodies for numeric, entry, format, true/false and multiple-choice questions.
 * Dates and the conventions every partnership topic shares are in `partnership.shared.ts`; the ratio
 * arithmetic is in `src/engine/accounting/partnership.ts`.
 */
import type {
  CommonError,
  EntryLine,
  EntryQuestion,
  FormatQuestion,
  FormatRow,
  McqQuestion,
  NumericQuestion,
  QuestionKind,
  Table,
  TfQuestion,
} from '@/content/types';
import { Fraction } from '@/engine/math/fraction';
import { isWhole, roundTo } from '@/engine/math/money';
import { reduced } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { andList, near, ratioText, readAmount, rupees, sumOf } from './partnership.shared';

export const TOPIC = 'A18';

// ---------------------------------------------------------------- conventions

export const RATIO_ANSWER = 'Type the ratio in lowest terms, for example 3:2.';
export const KEEP_OLD_RATIO = 'Nothing is agreed about the new ratio, so the continuing partners share future profits in their old ratio to each other.';
export const NO_GOODWILL_AC = 'Goodwill is not to appear in the books; it is adjusted through the partners’ capital accounts.';
export const SIGNED_CASH = 'Enter an amount brought in as a positive figure and an amount withdrawn as a negative figure.';
export const BY_CHEQUE = 'Payments and receipts are made by cheque.';
export const NO_RATE_AGREED =
  'No rate of interest has been agreed, and the outgoing partner (or, on a death, the executor) chooses interest rather than a share of the profits earned with the unpaid amount.';
export const SIMPLE_INTEREST = 'Interest is simple interest on the balance outstanding, worked by months.';
export const PL_SUSPENSE = 'The deceased partner’s share of profit is credited through a Profit and Loss Suspense Account.';
export const PREMIUM_EXPENSE = 'The firm charges the policy premiums to the Profit and Loss Account as they are paid; the policies do not appear in the books.';

export const rateConvention = (rate: number) => `Interest at ${rate}% a year is agreed on the balance outstanding.`;

// ---------------------------------------------------------------- firms and partners

const FIRMS = [
  'Sagar Traders',
  'Kaveri Textiles',
  'Nilgiri Spices',
  'Deccan Hardware',
  'Malabar Exports',
  'Ganga Stores',
  'Vindhya Agencies',
  'Sahyadri Motors',
  'Konark Furnishings',
  'Narmada Pharma Distributors',
  'Thar Handicrafts',
  'Godavari Paper Mart',
] as const;

/** Partner names: none is part of another, so a name can be found in a prompt by plain search. */
const NAMES = [
  'Arjun', 'Bhavna', 'Chetan', 'Deepa', 'Farhan', 'Gauri', 'Harish', 'Ishita', 'Jatin', 'Kavya',
  'Lalit', 'Meenal', 'Nikhil', 'Pooja', 'Rohan', 'Sneha', 'Tarun', 'Varun', 'Yamini', 'Zubin',
] as const;

/** Old profit-sharing ratios of three partners. */
export const RATIOS: readonly [number, number, number][] = [
  [3, 2, 1], [2, 2, 1], [5, 3, 2], [4, 3, 2], [3, 3, 2], [2, 1, 1], [4, 3, 3], [5, 4, 3], [3, 2, 2], [1, 1, 1], [5, 3, 1], [7, 5, 3],
];

export interface Firm {
  name: string;
  partners: [string, string, string];
  ratio: [number, number, number];
  /** Index (0, 1 or 2) of the partner who retires or dies. */
  out: number;
  /** Calendar year in which the financial year of the question starts (1 April). */
  startYear: number;
}

export function firm(rng: Rng, ok: (ratio: [number, number, number], out: number) => boolean = () => true): Firm | null {
  const options = RATIOS.flatMap((ratio) => [0, 1, 2].map((out) => ({ ratio, out }))).filter((o) => ok(o.ratio, o.out));
  if (options.length === 0) return null;
  const { ratio, out } = rng.pick(options);
  const partners = rng.shuffle(NAMES).slice(0, 3) as [string, string, string];
  return { name: rng.pick(FIRMS), partners, ratio: [...ratio] as [number, number, number], out, startYear: rng.int(2021, 2025) };
}

/** The two continuing partners, in their order in the firm. */
export const stayers = (f: Firm) => [0, 1, 2].filter((i) => i !== f.out) as [number, number];
export const leaver = (f: Firm) => f.partners[f.out] as string;
export const ratioSum = (f: Firm) => sumOf(f.ratio);
/** Old share of partner i as a fraction. */
export const share = (f: Firm, i: number) => new Fraction(f.ratio[i] as number, ratioSum(f));

/** 'Arjun : Bhavna : Chetan' */
export const namesRatioHead = (names: readonly string[]) => names.join(' : ');

/** Opening sentence that names the firm, its partners and their old ratio. */
export const firmSentence = (f: Firm) =>
  `${andList(f.partners)} are partners in ${f.name}, sharing profits in the ratio ${ratioText(f.ratio)}.`;

// ---------------------------------------------------------------- ratios

/** Every ratio a:b written in the string, as pairs or longer lists of whole numbers. */
export function ratiosIn(s: string): number[][] {
  return [...s.matchAll(/\b\d+(?::\d+)+\b/g)].map((m) => m[0].split(':').map(Number));
}

// ---------------------------------------------------------------- text

export const yearsText = (n: number) => `${n} ${n === 1 ? 'year' : 'years'}`;

// ---------------------------------------------------------------- numbers

export const signedRupees = (n: number) => (n < 0 ? `-${rupees(-n)}` : rupees(n));
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A multiple of `grain` from `min` to `max`, or null when none fits. */
export function amount(rng: Rng, min: number, max: number, grain: number): number | null {
  const lo = Math.ceil(min / grain);
  const hi = Math.floor(max / grain);
  return lo > hi ? null : grain * rng.int(lo, hi);
}

// ---------------------------------------------------------------- the facts table

/** A two-column table of labelled facts, read back by `fact` in `verify`. */
export const factsTable = (rows: [string, string][], caption?: string): Table =>
  caption === undefined ? { head: ['Item', 'Detail'], rows } : { caption, head: ['Item', 'Detail'], rows };

type WithPrompt = { prompt: { text: string; tables?: Table[] } };

/** The detail cell of the first fact row whose label starts with `label` (any table). */
export function fact(q: WithPrompt, label: string): string | undefined {
  for (const t of q.prompt.tables ?? []) {
    const row = t.rows.find((r) => (r[0] ?? '').startsWith(label));
    if (row) return row[1];
  }
  return undefined;
}

export const factAmount = (q: WithPrompt, label: string) => readAmount(fact(q, label));

/** The old ratio and partner names from the opening sentence of a prompt. */
export function firmFrom(text: string): { partners: string[]; ratio: number[] } | null {
  const m = /^(.+?) are partners in .+?, sharing profits in the ratio (\d+(?::\d+)+)\./m.exec(text);
  if (!m) return null;
  const partners = (m[1] ?? '').split(/, | and /);
  const ratio = (m[2] ?? '').split(':').map(Number);
  return partners.length === ratio.length ? { partners, ratio } : null;
}

/** Partners, old ratio and the outgoing partner named in "<name> retires" or "<name> dies". */
export function outgoingFrom(text: string): { partners: string[]; ratio: number[]; out: number } | null {
  const f = firmFrom(text);
  if (f === null) return null;
  for (const m of text.matchAll(/\b(\p{L}+)(?:’s)? (?:retires|retired|retirement|dies|died|death)\b/gu)) {
    const out = f.partners.indexOf(m[1] ?? '');
    if (out !== -1) return { ...f, out };
  }
  return null;
}

/** Index pair of the two continuing partners. */
export const others = (out: number) => [0, 1, 2].filter((i) => i !== out) as [number, number];

// ---------------------------------------------------------------- errors

export function err<V>(value: V, mistake: string, why: string, key?: true): CommonError<V> {
  return key ? { value, mistake, why, key } : { value, mistake, why };
}

type Body<Q> = Omit<Q, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;
export type NumericBody = Body<NumericQuestion>;
export type EntryBody = Body<EntryQuestion>;
export type FormatBody = Body<FormatQuestion>;
export type TfBody = Body<TfQuestion>;
export type McqBody = Body<McqQuestion>;

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Template['difficulty'], marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

/**
 * Tidy numeric errors: rupee values rounded to the rupee (ratios kept exact), drop any equal to the
 * answer, keep the first of equal values (a key mistake wins). Null when the key mistake is lost or
 * fewer than three remain.
 */
function tidyErrors(answer: number, errors: CommonError<number>[], ratio: boolean): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e of errors) {
    const value = ratio ? e.value : roundTo(e.value, 0);
    if (!Number.isFinite(value) || (ratio && !(value > 0)) || Math.abs(value - answer) < 1e-9) continue;
    const at = out.findIndex((x) => Math.abs(x.value - value) < 1e-9);
    const tidy = { ...e, value };
    if (at === -1) out.push(tidy);
    else if (e.key === true && out[at]?.key !== true) out[at] = tidy;
  }
  if (!out.some((e) => e.key === true) || out.length < 3) return null;
  return out;
}

/**
 * A numeric body with zero tolerance. A rupee answer must be whole; a ratio answer is given as its two
 * whole terms. Null when the errors cannot be tidied, so the seed is rejected.
 */
export function numericBody(p: Omit<NumericBody, 'unit' | 'answer' | 'tolerance' | 'display' | 'errors'> & {
  answer: number | [number, number];
  errors: CommonError<number>[];
}): NumericBody | null {
  const ratio = Array.isArray(p.answer);
  let answer: number;
  let display: string;
  if (Array.isArray(p.answer)) {
    const [a, b] = reduced(p.answer[0], p.answer[1]);
    answer = a / b;
    display = `${a}:${b}`;
  } else {
    if (!isWhole(p.answer)) return null;
    answer = Math.round(p.answer) + 0;
    display = signedRupees(answer);
  }
  const errors = tidyErrors(answer, p.errors, ratio);
  if (errors === null) return null;
  const { prompt, conventions, hints, working, explanation } = p;
  return { prompt, conventions, hints, working, explanation, unit: ratio ? 'ratio' : 'rupees', answer, tolerance: 0, display, errors };
}

/**
 * Mark as key the first error, in priority order, whose value differs from the answer (for questions
 * where the main slip can happen to give the right figure). Any other key flag is dropped.
 */
export function keyFirst(answer: number, errors: CommonError<number>[]): CommonError<number>[] {
  const at = errors.findIndex((e) => Number.isFinite(e.value) && Math.abs(e.value - answer) > 1e-9);
  return errors.map((e, i) => (i === at ? { value: e.value, mistake: e.mistake, why: e.why, key: true } : { value: e.value, mistake: e.mistake, why: e.why }));
}

/** A ratio given as two whole terms, as an error value. */
export const ratioValue = (a: number, b: number) => a / b;

// ---------------------------------------------------------------- journal entries

export const line = (account: string, side: 'dr' | 'cr', amt: number): EntryLine => ({ account, side, amount: amt });
export const sideTotal = (lines: EntryLine[], side: 'dr' | 'cr') => sumOf(lines.filter((l) => l.side === side).map((l) => l.amount));
const lineKey = (l: EntryLine) => `${l.account}|${l.side}|${Math.round(l.amount)}`;
export const sameLines = (a: EntryLine[], b: EntryLine[]) =>
  a.length === b.length && a.map(lineKey).sort().join() === b.map(lineKey).sort().join();

/** Lines with a zero amount dropped (a partner with no share of an item gets no line). */
export const nonZero = (lines: EntryLine[]) => lines.filter((l) => Math.abs(l.amount) > 1e-9);

/** Drop errors that equal the answer or an earlier error, or carry an amount that is not a positive whole rupee. */
function entryErrors(answer: EntryLine[], errors: CommonError<EntryLine[]>[]): CommonError<EntryLine[]>[] | null {
  const out: CommonError<EntryLine[]>[] = [];
  for (const e0 of errors) {
    const e = { ...e0, value: nonZero(e0.value) };
    if (e.value.length === 0 || e.value.some((l) => !(l.amount > 0) || !isWhole(l.amount))) continue;
    if (sameLines(e.value, answer) || out.some((x) => sameLines(x.value, e.value))) continue;
    out.push(e);
  }
  return out.some((e) => e.key === true) ? out : null;
}

/** An entry body; the accounts offered are the answer's plus the distractors, shuffled. */
export function entryBody(
  rng: Rng,
  p: Omit<EntryBody, 'accounts' | 'errors' | 'answer'> & { answer: EntryLine[]; distractors: string[]; errors: CommonError<EntryLine[]>[] },
): EntryBody | null {
  const answer = nonZero(p.answer);
  if (answer.some((l) => !(l.amount > 0) || !isWhole(l.amount))) return null;
  if (!near(sideTotal(answer, 'dr'), sideTotal(answer, 'cr'))) return null;
  const errors = entryErrors(answer, p.errors);
  if (errors === null) return null;
  const { distractors, ...rest } = p;
  const accounts = rng.shuffle([...new Set([...answer.map((l) => l.account), ...distractors])]);
  return { ...rest, answer, accounts, errors };
}

/** The entry equals `expected`, balances, offers its accounts and keeps a key mistake that differs from it. */
export function entryOk(q: EntryQuestion, expected0: EntryLine[]): boolean {
  const expected = nonZero(expected0);
  return (
    expected.every((l) => isWhole(l.amount) && l.amount > 0) &&
    sameLines(q.answer, expected) &&
    near(sideTotal(q.answer, 'dr'), sideTotal(q.answer, 'cr')) &&
    expected.every((l) => q.accounts.includes(l.account)) &&
    q.errors.some((e) => e.key === true) &&
    q.errors.every((e) => !sameLines(e.value, q.answer))
  );
}

/** Account names for a partner. */
export const capAc = (name: string) => `${name}’s Capital A/c`;
export const loanAc = (name: string) => `${name}’s Loan A/c`;
export const executorAc = (name: string) => `${name}’s Executor’s A/c`;

// ---------------------------------------------------------------- formats

export const drRow = (label: string, n: number): FormatRow => ({ label, cells: [n, null] });
export const crRow = (label: string, n: number): FormatRow => ({ label, cells: [null, n] });
export const totalRow = (cells: (number | null)[]): FormatRow => ({ label: 'Total', cells, subtotal: true });
export const given = (row: FormatRow): FormatRow => ({ ...row, given: true });
export const DR_CR = ['Dr ₹', 'Cr ₹'];

/**
 * A two-column ledger (debit, credit) or balance sheet (liabilities, assets) balances: the rows
 * before each total row add up, on each side, to the figures in that total row, both sides of
 * every total are equal, and the last row is a total.
 */
export function twoSidedBalances(rows: FormatRow[]): boolean {
  let [left, right, segments] = [0, 0, 0];
  for (const row of rows) {
    if (row.cells.length !== 2) return false;
    if (row.subtotal) {
      const [a, b] = row.cells;
      if (a === null || b === null || a === undefined || b === undefined || !near(a, left) || !near(b, right) || !near(a, b)) return false;
      [left, right, segments] = [0, 0, segments + 1];
      continue;
    }
    left += row.cells[0] ?? 0;
    right += row.cells[1] ?? 0;
  }
  return segments > 0 && rows.at(-1)?.subtotal === true;
}

/**
 * Columnar capital accounts balance: in every partner's column the 'To' rows and the 'By' rows each add
 * up to the figure in the total row.
 */
export function columnarBalances(rows: FormatRow[], columns: number): boolean {
  const total = rows.find((r) => r.subtotal);
  if (!total || total.cells.length !== columns) return false;
  for (let c = 0; c < columns; c++) {
    let [dr, cr] = [0, 0];
    for (const row of rows) {
      if (row.subtotal) continue;
      if (row.label.startsWith('To ')) dr += row.cells[c] ?? 0;
      else if (row.label.startsWith('By ')) cr += row.cells[c] ?? 0;
      else return false;
    }
    if (!near(dr, total.cells[c] ?? NaN) || !near(cr, total.cells[c] ?? NaN)) return false;
  }
  return true;
}

const wholeRows = (rows: FormatRow[]) => rows.every((r) => r.cells.every((c) => c === null || isWhole(c)));
const roundRows = (rows: FormatRow[]) => rows.map((r) => ({ ...r, cells: r.cells.map((c) => (c === null ? null : Math.round(c) + 0)) }));

/** A format body; null unless every cell is a whole rupee and the account balances. */
export function formatBody(
  rng: Rng,
  p: Omit<FormatBody, 'labels'> & { needed: string[]; distractors: string[]; balances: (rows: FormatRow[]) => boolean },
): FormatBody | null {
  if (!wholeRows(p.answer)) return null;
  const answer = roundRows(p.answer);
  if (!p.balances(answer)) return null;
  if (answer.some((r) => r.cells.some((c) => c !== null && c < 0))) return null;
  const { prompt, conventions, hints, working, explanation, title, columns, alternatives, errors, needed, distractors } = p;
  const labels = rng.shuffle([...new Set([...needed, ...distractors.filter((d) => !needed.includes(d))])]);
  return { prompt, conventions, hints, working, explanation, title, columns, answer, labels, alternatives, errors };
}

/** The answer equals the rows rebuilt from the prompt and every scored label is offered. */
export function formatOk(q: FormatQuestion, expected: FormatRow[], balances: (rows: FormatRow[]) => boolean): boolean {
  const same =
    q.answer.length === expected.length &&
    q.answer.every((row, i) => {
      const want = expected[i];
      return (
        want !== undefined &&
        row.label === want.label &&
        row.given === want.given &&
        row.subtotal === want.subtotal &&
        row.cells.length === want.cells.length &&
        row.cells.every((c, j) => (c === null ? want.cells[j] === null || want.cells[j] === undefined : near(c, want.cells[j] ?? NaN)))
      );
    });
  return same && balances(q.answer) && q.answer.every((r) => r.given === true || q.labels.includes(r.label));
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

export const tfItem = (statement: string, answer: boolean, reason: string, mistake: string, why: string, working = reason): TfItem => ({
  statement,
  answer,
  reason,
  mistake,
  why,
  working,
});

/**
 * A true/false template drawing one statement builder per seed. `judge` decides the verdict from the
 * prompt text alone; verify fails when it disagrees or cannot decide.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Template['difficulty'];
  items: ((f: Firm, rng: Rng) => TfItem | null)[];
  hints: string[];
  conventions?: string[];
  judge: (prompt: string) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng): TfBody | null {
      const f = firm(rng);
      if (f === null) return null;
      const item = rng.pick(p.items)(f, rng);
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

/** First rule that matches decides; undefined when no rule matches. */
export function byRules(rules: [RegExp, boolean | ((text: string) => boolean | undefined)][]) {
  return (text: string): boolean | undefined => {
    for (const [re, verdict] of rules) if (re.test(text)) return typeof verdict === 'function' ? verdict(text) : verdict;
    return undefined;
  };
}
