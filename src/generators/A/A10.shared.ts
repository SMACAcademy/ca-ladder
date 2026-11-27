/**
 * Shared pieces for the A10 bills of exchange templates: parties, conventions, two independent date
 * routes (generate uses JavaScript UTC dates; verify counts days by hand from 1 January 1900), rupee
 * formatting, detail tables, error tidying and the bodies of numeric, entry, multiple-choice and
 * true/false questions.
 */
import type {
  CommonError,
  Difficulty,
  EntryLine,
  EntryQuestion,
  McqQuestion,
  NumericQuestion,
  NumericUnit,
  QuestionKind,
  Table,
  TfQuestion,
} from '@/content/types';
import { table } from '@/content/rich';
import { formatPercent, formatRupees, isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';

export const TOPIC = 'A10';

type StaticKeys = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
export type Body<Q> = Omit<Q, StaticKeys>;

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const GRACE =
  'Three days of grace are added to a bill payable after date or after sight; none are added to a bill payable on demand or at sight.';
export const SUNDAYS = 'Sundays are public holidays. Every other day is a business day unless the question says otherwise.';
export const NO_HOLIDAY = 'No public holiday or emergency holiday affects the due date in this question.';
export const DAY_COUNT = 'When a term is stated in days, the day on which the term starts is excluded and the last day is included.';
export const MONTH_END =
  'When a term is stated in months, it ends on the same date of the final month; if that month has no such date, it ends on the last day of that month.';
export const DISCOUNT_MONTHS = 'Discount is charged on the amount of the bill for the months the bill still has to run, ignoring days of grace.';
export const WHOLE = 'Amounts are in whole rupees.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const BY_CHEQUE = 'All payments and receipts are made by cheque unless stated otherwise.';
export const NOTING_PAID = (who: string) => `The noting charges were paid by ${who}.`;
export const renewalInterest = (rate: number) =>
  `Interest is charged at ${rate}% a year for the term of the new bill, on the amount renewed (the amount due less any cash paid), ignoring days of grace.`;
export const rebateMonths = (rate: number) =>
  `Rebate is allowed at ${rate}% a year on the amount of the bill for the months by which it is paid early.`;

// ---------------------------------------------------------------- parties

const NAMES = [
  'Ravi Kumar', 'Meena Iyer', 'Arjun Malhotra', 'Sneha Patil', 'Farhan Ali', 'Kavita Joshi', 'Suresh Reddy', 'Pooja Nair',
  'Harpreet Gill', 'Anand Rao', 'Nisha Bansal', 'Vikas Chauhan', 'Lata Deshmukh', 'Rahul Sen', 'Divya Pillai', 'Imran Shaikh',
  'Ganesh Traders', 'Mehta and Sons', 'Kaveri Textiles', 'Jain Hardware Mart', 'Lotus Electricals', 'Balaji Stores',
  'Malabar Spice House', 'Patel Brothers', 'Indus Paper Mart', 'Nilgiri Tea House', 'Konark Furnishings', 'Deccan Agencies',
] as const;

export const NAME_COUNT = NAMES.length;
export const ALL_NAMES: readonly string[] = NAMES;

/** `n` different party names. */
export function parties(rng: Rng, n: number): string[] {
  return rng.shuffle(NAMES).slice(0, n);
}

/** Possessive of a name: 'Ravi Kumar’s', 'Patel Brothers’'. */
export const poss = (name: string | undefined = '') => (name.endsWith('s') ? `${name}’` : `${name}’s`);

/** The personal account of a party: 'Ravi Kumar A/c'. */
export const acc = (name: string) => `${name} A/c`;

// ---------------------------------------------------------------- ledger accounts

export const BR = 'Bills Receivable A/c';
export const BP = 'Bills Payable A/c';
export const BANK = 'Bank A/c';
export const CASH = 'Cash A/c';
export const DISC = 'Discount on Bills A/c';
export const REBATE = 'Rebate on Bills A/c';
export const INTEREST = 'Interest A/c';
export const NOTING = 'Noting Charges A/c';
export const BSC = 'Bills Sent for Collection A/c';
export const BAD = 'Bad Debts A/c';
export const DEFICIENCY = 'Deficiency A/c';
export const CHARGES = 'Bank Charges A/c';
export const SALES = 'Sales A/c';
export const PURCHASES = 'Purchases A/c';

// ---------------------------------------------------------------- dates, route A (generate): JavaScript UTC dates

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December',
] as const;
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

/** A calendar date; `m` runs from 1 (January) to 12. */
export interface Ymd {
  y: number;
  m: number;
  d: number;
}

const toUtc = (x: Ymd) => new Date(Date.UTC(x.y, x.m - 1, x.d));
const fromUtc = (t: Date): Ymd => ({ y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() });

export function addDays(x: Ymd, n: number): Ymd {
  const t = toUtc(x);
  t.setUTCDate(t.getUTCDate() + n);
  return fromUtc(t);
}

/** Days in a month, from the day before the 1st of the next month. */
export const monthLength = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** `n` months after `x`; a date the final month lacks becomes its last day (Section 23 of the Act). */
export function addMonths(x: Ymd, n: number): Ymd {
  const index = x.y * 12 + (x.m - 1) + n;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  return { y, m, d: Math.min(x.d, monthLength(y, m)) };
}

/** `n` months after `x` with the extra days carried into the next month, as a plain date overflow does. */
export function addMonthsOverflow(x: Ymd, n: number): Ymd {
  return fromUtc(new Date(Date.UTC(x.y, x.m - 1 + n, x.d)));
}

/** 0 = Sunday. */
export const weekday = (x: Ymd) => toUtc(x).getUTCDay();
export const daysBetween = (from: Ymd, to: Ymd) => Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86400000);
export const sameDate = (a: Ymd, b: Ymd) => a.y === b.y && a.m === b.m && a.d === b.d;

/** '15 January 2026' */
export const fmt = (x: Ymd) => `${x.d} ${MONTH_NAMES[x.m - 1]} ${x.y}`;

/** A date from 2024 to 2026 with a day from 1 to 28. */
export function randomDate(rng: Rng, minYear = 2024, maxYear = 2026): Ymd {
  return { y: rng.int(minYear, maxYear), m: rng.int(1, 12), d: rng.int(1, 28) };
}

// ---------------------------------------------------------------- dates, route B (verify): day counting by hand

const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const lengthB = (y: number, m: number) => (m === 2 && isLeap(y) ? 29 : (LENGTHS[m - 1] ?? NaN));

/** Day number counted from 1 January 1900 (day 0), by adding whole years, then whole months, then days. */
export function ordinal(x: Ymd): number {
  let n = 0;
  for (let y = 1900; y < x.y; y++) n += isLeap(y) ? 366 : 365;
  for (let m = 1; m < x.m; m++) n += lengthB(x.y, m);
  return n + x.d - 1;
}

export function fromOrdinal(n: number): Ymd {
  let y = 1900;
  let rest = n;
  while (rest >= (isLeap(y) ? 366 : 365)) {
    rest -= isLeap(y) ? 366 : 365;
    y += 1;
  }
  let m = 1;
  while (rest >= lengthB(y, m)) {
    rest -= lengthB(y, m);
    m += 1;
  }
  return { y, m, d: rest + 1 };
}

/** 1 January 1900 was a Monday; 0 = Sunday. */
export const weekdayB = (x: Ymd) => (ordinal(x) + 1) % 7;

/** End of a term of `n` months, worked from the first day of the final month. */
export function monthsLaterB(x: Ymd, n: number): Ymd {
  const months = x.m - 1 + n;
  const y = x.y + Math.floor(months / 12);
  const m = (months % 12) + 1;
  return fromOrdinal(ordinal({ y, m, d: 1 }) + Math.min(x.d, lengthB(y, m)) - 1);
}

/** Every date written as '15 January 2026' in a string, in order. */
export function datesIn(s: string): Ymd[] {
  const out: Ymd[] = [];
  for (const mt of s.matchAll(/(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})/g)) {
    out.push({ d: Number(mt[1]), m: MONTH_NAMES.indexOf(mt[2] as (typeof MONTH_NAMES)[number]) + 1, y: Number(mt[3]) });
  }
  return out;
}

export const parseDate = (s: string | undefined): Ymd | undefined => datesIn(s ?? '')[0];

// ---------------------------------------------------------------- numbers and tables

export const rupees = (n: number) => formatRupees(n);
export const pct = (n: number) => formatPercent(n);
export const months = (n: number) => `${n} ${n === 1 ? 'month' : 'months'}`;
export const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
export const sumOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Read an amount back from a cell: '₹ 1,20,000', '12%', '3 months'. */
export function readAmount(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  const m = /-?[\d,]+(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

/** A two-column table of the facts of a question. */
export const details = (rows: [string, string][], caption?: string): Table => table(['Item', 'Detail'], rows, caption);

/** The detail printed against `label` in the first table of a prompt. */
export function detail(q: { prompt: { tables?: Table[] } }, label: string): string | undefined {
  return q.prompt.tables?.[0]?.rows.find((r) => r[0] === label)?.[1];
}

export const detailAmount = (q: { prompt: { tables?: Table[] } }, label: string) => readAmount(detail(q, label));

// ---------------------------------------------------------------- errors and bodies

export function err<V>(value: V, mistake: string, why: string, key?: true): CommonError<V> {
  return key ? { value, mistake, why, key } : { value, mistake, why };
}

/**
 * Tidy numeric errors: whole rupees, drop those equal to the answer or not positive, keep the first of
 * equal values (a key mistake wins). Null when the key mistake is lost or fewer than three remain.
 */
export function tidyErrors(answer: number, errors: CommonError<number>[]): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e of errors) {
    const value = Math.round(e.value);
    if (!Number.isFinite(value) || value <= 0 || value === answer) continue;
    const at = out.findIndex((x) => x.value === value);
    const tidy = { ...e, value };
    if (at === -1) out.push(tidy);
    else if (e.key === true && out[at]?.key !== true) out[at] = tidy;
  }
  if (!out.some((e) => e.key === true) || out.length < 3) return null;
  return out;
}

/** Numeric body in whole rupees with a zero tolerance; null when the answer is not whole or the errors cannot be tidied. */
export function numericBody(p: Omit<Body<NumericQuestion>, 'unit' | 'tolerance' | 'display'> & { unit?: NumericUnit }): Body<NumericQuestion> | null {
  if (!isWhole(p.answer) || p.answer <= 0) return null;
  const answer = Math.round(p.answer);
  const errors = tidyErrors(answer, p.errors);
  if (errors === null) return null;
  return { ...p, unit: p.unit ?? 'rupees', answer, tolerance: 0, display: rupees(answer), errors };
}

/** The numeric answer equals `expected` (to the rupee) and no error repeats it. */
export function numericOk(q: NumericQuestion, expected: number): boolean {
  return Number.isFinite(expected) && near(q.answer, roundTo(expected, 0)) && q.errors.every((e) => e.value !== q.answer) && q.errors.some((e) => e.key === true);
}

// ---------------------------------------------------------------- entries

export const line = (account: string, side: 'dr' | 'cr', amount: number): EntryLine => ({ account, side, amount });
const sideTotal = (lines: EntryLine[], side: 'dr' | 'cr') => sumOf(lines.filter((l) => l.side === side).map((l) => l.amount));
const lineKey = (l: EntryLine) => `${l.account}|${l.side}|${Math.round(l.amount)}`;
export const sameLines = (a: EntryLine[], b: EntryLine[]) => a.length === b.length && a.map(lineKey).sort().join() === b.map(lineKey).sort().join();

function entryErrors(answer: EntryLine[], errors: CommonError<EntryLine[]>[]): CommonError<EntryLine[]>[] | null {
  const out: CommonError<EntryLine[]>[] = [];
  for (const e of errors) {
    if (e.value.some((l) => !(l.amount > 0) || !isWhole(l.amount))) continue;
    if (sameLines(e.value, answer) || out.some((x) => sameLines(x.value, e.value))) continue;
    out.push(e);
  }
  return out.some((e) => e.key === true) ? out : null;
}

/** Entry body; the accounts offered are the answer's plus the distractors, shuffled. */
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
export function entryOk(q: EntryQuestion, expected: EntryLine[]): boolean {
  return (
    expected.every((l) => isWhole(l.amount) && l.amount > 0) &&
    sameLines(q.answer, expected) &&
    near(sideTotal(q.answer, 'dr'), sideTotal(q.answer, 'cr')) &&
    expected.every((l) => q.accounts.includes(l.account)) &&
    q.errors.some((e) => e.key === true) &&
    q.errors.every((e) => !sameLines(e.value, q.answer))
  );
}

// ---------------------------------------------------------------- multiple choice

/** Options built from named mistakes; null when three distinct wrong options cannot be found. */
export function mcqParts(rng: Rng, correct: string, errors: CommonError<string>[]) {
  try {
    return mcqFromErrors(rng, correct, errors);
  } catch {
    return null;
  }
}

/** The text of the option marked as the answer. */
export const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text;

/** The answer's text is `expected`, every other option carries a mistake, and the key mistake is shown. */
export function mcqOk(q: McqQuestion, expected: string | undefined): boolean {
  const wrong = q.options.filter((o) => o.id !== q.answer).map((o) => o.id).sort();
  return (
    expected !== undefined &&
    answerText(q) === expected &&
    q.errors.map((e) => e.value).sort().join() === wrong.join() &&
    q.errors.some((e) => e.key === true)
  );
}

// ---------------------------------------------------------------- true/false

/** One true/false item built for a scene. */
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
 * A true/false template drawing one statement builder per seed. `judge` is an independent rule list
 * that decides the verdict from the statement alone; verify fails when it disagrees or cannot decide.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  items: ((rng: Rng, names: string[]) => TfItem | null)[];
  hints: string[];
  conventions?: string[];
  judge: (statement: string) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  const ASK = 'State whether the statement is true or false, and give a reason.\n\n';
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng): Body<TfQuestion> | null {
      const item = rng.pick(p.items)(rng, parties(rng, 3));
      if (item === null) return null;
      return {
        prompt: { text: `${ASK}${item.statement}` },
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
      if (!q.prompt.text.startsWith(ASK)) return false;
      const verdict = p.judge(q.prompt.text.slice(ASK.length));
      return verdict === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

/** First rule that matches decides; undefined when none matches. */
export function byRules(rules: [RegExp, boolean | ((text: string) => boolean | undefined)][]) {
  return (text: string): boolean | undefined => {
    for (const [re, verdict] of rules) if (re.test(text)) return typeof verdict === 'function' ? verdict(text) : verdict;
    return undefined;
  };
}

/** A true/false item from a fact stated rightly or wrongly. */
export function pair(rng: Rng, p: { right: string; wrong: string; reason: string; mistakeIfTrue: string; mistakeIfFalse: string; why: string; working: string }): TfItem {
  const truth = rng.bool();
  return {
    statement: truth ? p.right : p.wrong,
    answer: truth,
    reason: p.reason,
    mistake: truth ? p.mistakeIfTrue : p.mistakeIfFalse,
    why: p.why,
    working: p.working,
  };
}
