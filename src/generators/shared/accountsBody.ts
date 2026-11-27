/**
 * Generic bodies for Accounts questions in whole rupees: rupee formatting and reading, error tidying,
 * and the builders and checks of numeric, journal entry and format (statement) questions. The A11
 * final accounts topic and the topics that follow it (A13, A14) build on this module, so they mark
 * alike.
 */
import type { CommonError, EntryLine, EntryQuestion, FormatQuestion, FormatRow, NumericQuestion } from '@/content/types';
import { formatRupees, isWhole, roundTo } from '@/engine/math/money';
import type { Rng } from '../rng';

type StaticKeys = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
export type Body<Q> = Omit<Q, StaticKeys>;

// ---------------------------------------------------------------- numbers

export const rupees = (n: number) => formatRupees(n);
export const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
export const sumOf = (xs: Iterable<number>) => [...xs].reduce((a, b) => a + b, 0);
/** Round to the nearest multiple of `unit`. */
export const roundToUnit = (n: number, unit: number) => Math.round(n / unit) * unit;
/** Read an amount back from a cell such as '₹ 1,20,000', '12%' or '—' (NaN). */
export function readAmount(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  const m = /-?[\d,]+(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

/** Every amount written as '₹ 1,20,000' in a string, in order. */
export function rupeesIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

// ---------------------------------------------------------------- errors

export function err<V>(value: V, mistake: string, why: string, key?: true): CommonError<V> {
  return key ? { value, mistake, why, key } : { value, mistake, why };
}

/**
 * Tidy numeric errors: round each value to whole rupees, drop any that equal the answer or are not
 * positive (unless `signed`), keep the first of equal values (a key mistake wins). Null when the key
 * mistake is lost or fewer than three remain, so the seed is rejected.
 */
export function tidyErrors(answer: number, errors: CommonError<number>[], signed = false): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e of errors) {
    const value = roundTo(e.value, 0);
    if (!Number.isFinite(value) || near(value, answer) || (!signed && value <= 0)) continue;
    const at = out.findIndex((x) => near(x.value, value));
    const tidy = { ...e, value };
    if (at === -1) out.push(tidy);
    else if (e.key === true && out[at]?.key !== true) out[at] = tidy;
  }
  if (!out.some((e) => e.key === true) || out.length < 3) return null;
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
  display?: string;
  signed?: boolean;
}): Body<NumericQuestion> | null {
  if (!isWhole(p.answer) || (!p.signed && p.answer <= 0)) return null;
  const answer = Math.round(p.answer);
  const errors = tidyErrors(answer, p.errors, p.signed);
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
    display: p.display ?? rupees(answer),
    errors,
  };
}

// ---------------------------------------------------------------- entries

export const line = (account: string, side: 'dr' | 'cr', amount: number): EntryLine => ({ account, side, amount });
export const sideTotal = (lines: EntryLine[], side: 'dr' | 'cr') => sumOf(lines.filter((l) => l.side === side).map((l) => l.amount));
const lineKey = (l: EntryLine) => `${l.account}|${l.side}|${Math.round(l.amount)}`;
export const sameLines = (a: EntryLine[], b: EntryLine[]) =>
  a.length === b.length && a.map(lineKey).sort().join() === b.map(lineKey).sort().join();

/** Drop errors that equal the answer or an earlier error, or carry an amount that is not a positive whole rupee. */
function entryErrors(answer: EntryLine[], errors: CommonError<EntryLine[]>[]): CommonError<EntryLine[]>[] | null {
  const out: CommonError<EntryLine[]>[] = [];
  for (const e of errors) {
    if (e.value.some((l) => !(l.amount > 0) || !isWhole(l.amount))) continue;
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
  if (p.answer.some((l) => !(l.amount > 0) || !isWhole(l.amount))) return null;
  if (!near(sideTotal(p.answer, 'dr'), sideTotal(p.answer, 'cr'))) return null;
  const errors = entryErrors(p.answer, p.errors);
  if (errors === null) return null;
  const { distractors, ...rest } = p;
  const accounts = rng.shuffle([...new Set([...p.answer.map((l) => l.account), ...distractors])]);
  return { ...rest, accounts, errors };
}

/** The entry equals `expected`, balances, offers its accounts and keeps a key mistake that differs from it. */
export function entryOk(q: Pick<EntryQuestion, 'answer' | 'accounts' | 'errors'>, expected: EntryLine[]): boolean {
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

/** Accepted other spellings of the final accounts row labels (the A11 formats use them). */
export const SYNONYMS: Record<string, string[]> = {
  'To Opening Stock': ['To Stock (opening)', 'To Stock on 1 April'],
  'To Purchases less Returns': ['To Purchases', 'To Net Purchases'],
  'By Sales less Returns': ['By Sales', 'By Net Sales'],
  'To Gross Profit c/d': ['To Gross Profit', 'To Gross Profit transferred to Profit and Loss A/c'],
  'By Gross Profit b/d': ['By Gross Profit', 'By Trading A/c (gross profit)'],
  'By Closing Stock': ['By Stock (closing)', 'By Stock on 31 March'],
  'By Goods Lost by Fire': ['By Loss by Fire', 'By Abnormal Loss'],
  'To Net Profit transferred to Capital': ['To Net Profit', 'To Capital A/c (net profit)'],
  'To Bad Debts and Provision': ['To Bad Debts', 'To Provision for Doubtful Debts'],
  'To Loss by Fire': ['To Abnormal Loss', 'To Loss of Goods by Fire'],
  'Sundry Debtors less Provision': ['Sundry Debtors', 'Debtors'],
  'Capital': ['Capital A/c', 'Proprietor’s Capital'],
  'Total': ['Totals'],
};

/** Synonyms for the labels the answer uses. */
export function alternativesFor(rows: FormatRow[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const label of new Set(rows.map((r) => r.label))) {
    const alts = SYNONYMS[label];
    if (alts) out[label] = alts;
  }
  return out;
}

const wholeRows = (rows: FormatRow[]) => rows.every((r) => r.cells.every((c) => c === null || isWhole(c)));
const roundRows = (rows: FormatRow[]) => rows.map((r) => ({ ...r, cells: r.cells.map((c) => (c === null ? null : Math.round(c))) }));

/** Sides add up: the left cells (bar the total) equal the right cells, and the total row shows that sum. */
export function sidesAgree(rows: FormatRow[]): boolean {
  const body = rows.filter((r) => !r.subtotal);
  const total = rows.filter((r) => r.subtotal);
  const l = sumOf(body.map((r) => r.cells[0] ?? 0));
  const r = sumOf(body.map((x) => x.cells[1] ?? 0));
  return total.length === 1 && near(l, r) && near(total[0]?.cells[0] ?? NaN, l) && near(total[0]?.cells[1] ?? NaN, r);
}

/**
 * Assemble a format body; null unless every cell is a positive whole rupee and the sides agree. The
 * labels offered are every scored label plus the distractors, shuffled.
 */
export function formatBody(
  rng: Rng,
  p: Omit<Body<FormatQuestion>, 'labels' | 'alternatives'> & { distractors: string[] },
): Body<FormatQuestion> | null {
  if (!wholeRows(p.answer)) return null;
  if (p.answer.some((r) => r.cells.some((c) => c !== null && !(c > 0)))) return null;
  const answer = roundRows(p.answer);
  if (!sidesAgree(answer)) return null;
  const needed = answer.filter((r) => r.given !== true).map((r) => r.label);
  const scored = new Set(needed);
  const labels = rng.shuffle([...new Set([...needed, ...p.distractors.filter((d) => !answer.some((r) => r.label === d))])]);
  return {
    prompt: p.prompt,
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    title: p.title,
    columns: p.columns,
    answer,
    labels,
    alternatives: alternativesFor(answer.filter((r) => scored.has(r.label))),
    errors: p.errors,
  };
}

/** Rows equal as multisets keyed by label: same cells, same given and subtotal flags. */
export function sameRows(a: FormatRow[], b: FormatRow[]): boolean {
  if (a.length !== b.length) return false;
  const key = (r: FormatRow) => `${r.label}|${r.cells.map((c) => (c === null ? '-' : String(Math.round(c)))).join(',')}|${r.given === true}|${r.subtotal === true}`;
  return a.map(key).sort().join('\n') === b.map(key).sort().join('\n');
}

/** A built format matches the expected rows, offers every scored label, and its sides agree. */
export function formatOk(q: Pick<FormatQuestion, 'answer' | 'labels' | 'columns'>, expected: FormatRow[]): boolean {
  return (
    wholeRows(expected) &&
    sameRows(q.answer, roundRows(expected)) &&
    sidesAgree(q.answer) &&
    q.answer.every((r) => r.cells.length === q.columns.length) &&
    q.answer.every((r) => r.given === true || q.labels.includes(r.label))
  );
}
