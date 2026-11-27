/**
 * Shared pieces for the A20 share-issue templates: companies and shareholders, the terms of an issue
 * (amounts payable per share on application, allotment and calls), dates in a 1 April to 31 March
 * financial year, convention sentences, ledger names, readers that pull figures back out of a prompt for
 * `verify`, and the bodies for numeric, entry, true/false and multiple-choice questions.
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
import { formatRupees, isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';

export const TOPIC = 'A20';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const FY_END = 'The financial year ends on 31 March.';
export const WHOLE = 'Amounts are in whole rupees.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const BY_BANK = 'All money is received and paid through the bank.';
export const ALL_SUBSCRIBED = 'The issue was fully subscribed and every share applied for was allotted.';
export const CALLS_MADE = 'Every call shown in the terms was made on its due date.';
export const NO_CIA = 'No Calls-in-Arrears Account is kept: an unpaid amount stays as a debit balance in its allotment or call account.';
export const CIA = 'A Calls-in-Arrears Account is used for any allotment or call money not paid.';
export const PREMIUM_ON_ALLOTMENT = 'The premium is payable with the allotment money.';
export const EXCESS_TO_ALLOTMENT =
  'Excess application money from applicants allotted shares pro rata is adjusted towards the allotment money due from them; any surplus beyond that is refunded.';
export const FORFEIT_CREDIT = 'On forfeiture, the amount already received towards share capital on the forfeited shares is credited to the Share Forfeiture Account.';
export const SIMPLE_MONTHS = 'Interest is simple interest worked by complete months.';
export const SCHEDULE_III = 'The balance sheet follows Schedule III, Division I, to the Companies Act, 2013.';

// ---------------------------------------------------------------- ledger names

export const AC = {
  bank: 'Bank A/c',
  app: 'Equity Share Application A/c',
  allot: 'Equity Share Allotment A/c',
  first: 'Equity Share First Call A/c',
  final: 'Equity Share Final Call A/c',
  firstFinal: 'Equity Share First and Final Call A/c',
  capital: 'Equity Share Capital A/c',
  premium: 'Securities Premium A/c',
  arrears: 'Calls in Arrears A/c',
  advance: 'Calls in Advance A/c',
  forfeit: 'Share Forfeiture A/c',
  capRes: 'Capital Reserve A/c',
  genRes: 'General Reserve A/c',
  pl: 'Profit and Loss A/c',
  intArrears: 'Interest on Calls in Arrears A/c',
  intAdvance: 'Interest on Calls in Advance A/c',
} as const;

/** Ledger account of call number i (0-based) out of n calls. */
export const callAccount = (i: number, n: number) => (n === 1 ? AC.firstFinal : i === 0 ? AC.first : AC.final);
/** 'first and final call', 'first call', 'final call'. */
export const callName = (i: number, n: number) => (n === 1 ? 'first and final call' : i === 0 ? 'first call' : 'final call');

// ---------------------------------------------------------------- companies, people and years

const COMPANIES = [
  'Nilgiri Textiles Ltd.',
  'Sahyadri Cements Ltd.',
  'Kaveri Polymers Ltd.',
  'Deccan Pharma Ltd.',
  'Ganga Agro Foods Ltd.',
  'Vindhya Steel Ltd.',
  'Konark Paper Mills Ltd.',
  'Malabar Spices Ltd.',
  'Thar Solar Power Ltd.',
  'Narmada Fertilisers Ltd.',
  'Brahmaputra Tea Estates Ltd.',
  'Aravali Motors Ltd.',
] as const;

/** Shareholder names: none is part of another, so each can be found in a prompt by plain search. */
const HOLDERS = [
  'Anil Mehta',
  'Farida Shaikh',
  'Gopal Rao',
  'Harpreet Kaur',
  'Jayesh Patel',
  'Kavitha Nair',
  'Manoj Tiwari',
  'Nandini Iyer',
  'Pradeep Das',
  'Rekha Joshi',
  'Suresh Pillai',
  'Tanvi Kulkarni',
] as const;

const VENDORS = ['Sangam Machine Tools', 'Poorna Engineering Works', 'Lakshmi Traders', 'Indus Builders', 'Saraswati Plastics', 'Amrit Dairy Farms'] as const;

export const pickCompany = (rng: Rng): string => rng.pick(COMPANIES);
/** Two different shareholders. */
export const pickHolders = (rng: Rng): [string, string] => rng.shuffle(HOLDERS).slice(0, 2) as [string, string];
export const pickVendor = (rng: Rng): string => rng.pick(VENDORS);
/** Calendar year in which the financial year of the question starts (1 April). */
export const pickYear = (rng: Rng): number => rng.int(2023, 2026);

export const MONTHS = [
  'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December', 'January', 'February', 'March',
] as const;

/** '1 October 2025': the first day of month `i` (0 = April, may run past 11 into the next year) of the financial year starting `y`. */
export function firstOf(y: number, i: number): string {
  const yy = y + Math.floor(i / 12);
  const m = ((i % 12) + 12) % 12;
  return `1 ${MONTHS[m]} ${m < 9 ? yy : yy + 1}`;
}
/** Months from origin for a date such as '1 October 2025' (1 April of year y is y x 12). */
export function monthNo(date: string): number {
  const m = MONTHS.findIndex((x) => date.includes(` ${x} `));
  const cy = Number(/(\d{4})\s*$/.exec(date)?.[1]);
  if (m < 0 || !Number.isFinite(cy)) return NaN;
  return (m >= 9 ? cy - 1 : cy) * 12 + m;
}
export const yearEnd = (y: number) => `31 March ${y + 1}`;

// ---------------------------------------------------------------- numbers and text

export const rupees = (n: number) => formatRupees(n);
/** A count with Indian grouping: 1,20,000. */
export const grouped = (n: number) => formatRupees(n).replace('₹ ', '');
export const shares = (n: number) => `${grouped(n)} ${n === 1 ? 'share' : 'shares'}`;
export const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
export const sumOf = (xs: Iterable<number>) => [...xs].reduce((a, b) => a + b, 0);

/** Read an amount or count back from a cell: '₹ 1,20,000', '1,200 shares', 'Nil'. */
export function readAmount(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  if (cell.trim() === 'Nil') return 0;
  const m = /-?[\d,]+(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

/** Every amount written as '₹ 1,20,000' in a string, in order. */
export function rupeesIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

export function err<V>(value: V, mistake: string, why: string, key?: true): CommonError<V> {
  return key ? { value, mistake, why, key } : { value, mistake, why };
}

// ---------------------------------------------------------------- terms of an issue

export interface Terms {
  face: number;
  premium: number;
  /** Per share, payable on application. */
  app: number;
  /** Per share, payable on allotment, including the premium. */
  allot: number;
  /** Per share, payable on each call in order. */
  calls: number[];
}

const SCHEDULES_10: [number, number, number[]][] = [
  [3, 3, [4]], [2, 3, [3, 2]], [3, 4, [3]], [4, 3, [3]], [2, 4, [2, 2]], [3, 2, [3, 2]], [2, 5, [3]], [3, 3, [2, 2]],
];
const SCHEDULES_100: [number, number, number[]][] = [
  [25, 30, [45]], [25, 35, [20, 20]], [30, 30, [40]], [20, 30, [30, 20]], [25, 25, [25, 25]], [30, 40, [30]],
];

/**
 * Draw terms. `premium`: 'none' for an issue at par, 'some' for an issue at a premium, 'any' for either.
 * `calls`: force one or two calls, or leave it to the draw.
 */
export function pickTerms(rng: Rng, opts: { premium?: 'none' | 'some' | 'any'; calls?: 1 | 2; face?: 10 | 100 } = {}): Terms {
  const face = opts.face ?? (rng.bool(0.7) ? 10 : 100);
  const pool = (face === 10 ? SCHEDULES_10 : SCHEDULES_100).filter(([, , c]) => opts.calls === undefined || c.length === opts.calls);
  const [app, allotCap, calls] = rng.pick(pool);
  const mode = opts.premium ?? 'any';
  const premiums = face === 10 ? [2, 3, 5] : [10, 20, 25, 30];
  const premium = mode === 'none' ? 0 : mode === 'some' ? rng.pick(premiums) : rng.bool() ? 0 : rng.pick(premiums);
  return { face, premium, app, allot: allotCap + premium, calls: [...calls] };
}

/** Amount per share payable towards share capital on allotment. */
export const allotCapital = (t: Terms) => t.allot - t.premium;
/** Issue price per share. */
export const issuePrice = (t: Terms) => t.face + t.premium;

/** 'equity shares of ₹ 10 each at a premium of ₹ 2 per share' / '... at par'. */
export const issueWords = (t: Terms) =>
  `equity shares of ${rupees(t.face)} each ${t.premium > 0 ? `at a premium of ${rupees(t.premium)} per share` : 'at par'}`;

/** The terms as a prompt table: one row per instalment, amounts per share. */
export function termsTable(t: Terms): Table {
  return table(
    ['Payable', 'Per share'],
    [
      ['On application', rupees(t.app)],
      [t.premium > 0 ? `On allotment (including the premium of ${rupees(t.premium)})` : 'On allotment', rupees(t.allot)],
      ...t.calls.map((c, i) => [`On ${callName(i, t.calls.length)}`, rupees(c)]),
    ],
    'Terms of the issue',
  );
}

/** Read terms back from a terms table; the face value is what the instalments add to, less the premium. */
export function readTerms(tb: Table | undefined): Terms | null {
  if (tb === undefined) return null;
  const rows = tb.rows;
  const app = readAmount(rows.find((r) => r[0] === 'On application')?.[1]);
  const allotRow = rows.find((r) => (r[0] ?? '').startsWith('On allotment'));
  const allot = readAmount(allotRow?.[1]);
  const pm = /premium of (₹ [\d,]+)/.exec(allotRow?.[0] ?? '');
  const premium = pm ? readAmount(pm[1]) : 0;
  const calls = rows.filter((r) => / call$/.test(r[0] ?? '')).map((r) => readAmount(r[1]));
  if (![app, allot, premium, ...calls].every(Number.isFinite) || calls.length === 0) return null;
  return { face: app + allot - premium + sumOf(calls), premium, app, allot, calls };
}

/** A facts table of label and value rows. */
export const factsTable = (rows: [string, string][]) => table(['Detail', 'Figure'], rows, 'Details');

/** The value cell of the first row whose label starts with `label`, read as a number. */
export function factOf(tb: Table | undefined, label: string): number {
  return readAmount(tb?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1]);
}
/** The value cell of the first row whose label starts with `label`, as text. */
export function factText(tb: Table | undefined, label: string): string | undefined {
  return tb?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1];
}

// ---------------------------------------------------------------- numeric bodies

type Static = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
export type NumericBody = Omit<NumericQuestion, Static>;

/**
 * Tidy numeric errors: round each to the whole number a learner would type, drop any equal to the answer
 * or not above zero, keep the first of equal values (a key mistake wins). Null when the key mistake is
 * lost or fewer than three remain.
 */
export function tidyErrors(answer: number, errors: CommonError<number>[]): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e0 of errors) {
    const e = { ...e0, value: Math.round(e0.value) };
    if (!Number.isFinite(e.value) || e.value <= 0 || near(e.value, answer)) continue;
    const at = out.findIndex((x) => near(x.value, e.value));
    if (at === -1) out.push(e);
    else if (e.key === true && out[at]?.key !== true) out[at] = e;
  }
  if (!out.some((e) => e.key === true) || out.length < 3) return null;
  return out;
}

/** Assemble a numeric body with zero tolerance; null when the answer is not whole or the errors cannot be tidied. */
export function numericBody(p: Omit<NumericBody, 'tolerance' | 'display' | 'unit' | 'errors'> & { unit?: NumericUnit; errors: CommonError<number>[] }): NumericBody | null {
  const unit = p.unit ?? 'rupees';
  if (!isWhole(p.answer) || !(p.answer > 0)) return null;
  const answer = roundTo(p.answer, 0);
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
    display: unit === 'rupees' ? rupees(answer) : unit === 'count' ? shares(answer) : String(answer),
    errors,
  };
}

// ---------------------------------------------------------------- entry bodies

export type EntryBody = Omit<EntryQuestion, Static>;

export const line = (account: string, side: 'dr' | 'cr', amount: number): EntryLine => ({ account, side, amount });
export const sideTotal = (lines: EntryLine[], side: 'dr' | 'cr') => sumOf(lines.filter((l) => l.side === side).map((l) => l.amount));
const lineKey = (l: EntryLine) => `${l.account}|${l.side}|${Math.round(l.amount)}`;
export const sameLines = (a: EntryLine[], b: EntryLine[]) => a.length === b.length && a.map(lineKey).sort().join() === b.map(lineKey).sort().join();
/** Drop zero lines (an amount that does not arise in this seed). */
export const compact = (lines: EntryLine[]) => lines.filter((l) => l.amount !== 0);

/** Keep errors whose amounts are positive whole rupees and that differ from the answer and from each other. */
function entryErrors(answer: EntryLine[], errors: CommonError<EntryLine[]>[]): CommonError<EntryLine[]>[] | null {
  const out: CommonError<EntryLine[]>[] = [];
  for (const e0 of errors) {
    const e = { ...e0, value: compact(e0.value) };
    if (e.value.length === 0 || e.value.some((l) => !(l.amount > 0) || !isWhole(l.amount))) continue;
    if (sameLines(e.value, answer) || out.some((x) => sameLines(x.value, e.value))) continue;
    out.push(e);
  }
  return out.some((e) => e.key === true) ? out : null;
}

/** Assemble an entry body; the accounts offered are the answer's plus the distractors, shuffled. */
export function entryBody(rng: Rng, p: Omit<EntryBody, 'accounts' | 'errors' | 'answer'> & { answer: EntryLine[]; distractors: string[]; errors: CommonError<EntryLine[]>[] }): EntryBody | null {
  const answer = compact(p.answer);
  if (answer.length < 2 || answer.some((l) => !(l.amount > 0) || !isWhole(l.amount))) return null;
  if (!near(sideTotal(answer, 'dr'), sideTotal(answer, 'cr'))) return null;
  const errors = entryErrors(answer, p.errors);
  if (errors === null) return null;
  const { distractors, ...rest } = p;
  const accounts = rng.shuffle([...new Set([...answer.map((l) => l.account), ...distractors])]);
  return { ...rest, answer, accounts, errors };
}

/** The entry equals `expected`, balances, offers its accounts and keeps a key mistake that differs from it. */
export function entryOk(q: Pick<EntryQuestion, 'answer' | 'accounts' | 'errors'>, expected: EntryLine[]): boolean {
  const want = compact(expected);
  return (
    want.every((l) => isWhole(l.amount) && l.amount > 0) &&
    sameLines(q.answer, want) &&
    near(sideTotal(q.answer, 'dr'), sideTotal(q.answer, 'cr')) &&
    want.every((l) => q.accounts.includes(l.account)) &&
    q.errors.some((e) => e.key === true) &&
    q.errors.every((e) => !sameLines(e.value, q.answer))
  );
}

// ---------------------------------------------------------------- multiple choice

export type McqBody = Omit<McqQuestion, Static>;

/** An mcq body from the correct text and a pool of named mistakes; null when fewer than three wrong texts remain. */
export function mcqBody(rng: Rng, p: Omit<McqBody, 'options' | 'answer' | 'errors'> & { correct: string; errors: CommonError<string>[] }): McqBody | null {
  const distinct = new Set(p.errors.map((e) => e.value).filter((v) => v !== p.correct));
  if (distinct.size < 3 || !p.errors.some((e) => e.key === true && e.value !== p.correct)) return null;
  const { correct, errors, ...rest } = p;
  return { ...rest, ...mcqFromErrors(rng, correct, errors) };
}

export const answerText = (q: Pick<McqQuestion, 'options' | 'answer'>) => q.options.find((o) => o.id === q.answer)?.text ?? '';

// ---------------------------------------------------------------- true/false

/** One true/false item for a scene. */
export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
  working: string;
}

export interface Scene {
  company: string;
  holder: string;
  other: string;
  terms: Terms;
  year: number;
}

export function pickScene(rng: Rng): Scene {
  const [holder, other] = pickHolders(rng);
  return { company: pickCompany(rng), holder, other, terms: pickTerms(rng), year: pickYear(rng) };
}

type TfBody = Omit<TfQuestion, Static>;

export const TF_ASK = 'State whether the statement is true or false, and give a reason.';

/**
 * A true/false template drawing one item builder per seed. `judge` is an independent rule list that
 * decides the verdict from the prompt text alone; verify fails when it disagrees or cannot decide.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  items: ((s: Scene, rng: Rng) => TfItem)[];
  hints: string[];
  conventions?: string[];
  judge: (prompt: string) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng): TfBody {
      const item = rng.pick(p.items)(pickScene(rng), rng);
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
      const verdict = p.judge(q.prompt.text);
      return verdict === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

/** A judge from [pattern, verdict] rules: the first pattern that matches decides. */
export function byRules(rules: [RegExp, boolean | ((t: string) => boolean)][]): (t: string) => boolean | undefined {
  return (t) => {
    for (const [re, v] of rules) if (re.test(t)) return typeof v === 'function' ? v(t) : v;
    return undefined;
  };
}
