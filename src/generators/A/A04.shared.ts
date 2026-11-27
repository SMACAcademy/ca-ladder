/**
 * Shared pieces for the A04 ledger and trial balance templates: the cast, conventions, a small journal
 * that posts itself to an account, the trial balance lines with the rule that decides each line's
 * column, and the builders of multiple-choice, true/false, format and long questions. Whole-rupee
 * bodies and checks come from the shared Accounts module.
 */
import type {
  CommonError,
  Difficulty,
  FormatQuestion,
  FormatRow,
  LongQuestion,
  McqQuestion,
  QuestionKind,
  Table,
  TfQuestion,
} from '@/content/types';
import { rich, table } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { SYNONYMS, err, formatBody, near, readAmount, rupees, sameRows, sumOf, type Body } from '../shared/accountsBody';

export * from '../shared/accountsBody';

export const TOPIC = 'A04';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const WHOLE = 'Amounts are in whole rupees.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const FY_END = 'The financial year ends on 31 March.';
export const JOURNAL_RIGHT = 'The journal entries shown are correct.';
export const CARRY = 'Balance the account at the end of the period and bring the balance down.';
export const TB_BY_BALANCE = 'The trial balance is prepared by the balance method.';
export const BEFORE_CLOSING = 'The balances are taken before the final accounts are prepared.';
export const NO_CLOSING_STOCK = 'Closing stock has not yet been entered in the books, so it is not a ledger balance; opening stock is.';
export const GST_GROSS = 'GST balances are shown as they stand in the ledger, before any set-off.';
export const ONLY_THESE = 'These are all the ledger balances.';
export const ALL_OTHERS = 'These are all the other ledger balances.';
export const TF_ASK = 'State whether the statement is true or false, and give a reason.';

// ---------------------------------------------------------------- the cast

const FIRMS = [
  'Sahana Traders',
  'Devika Stores',
  'Rohan Electricals',
  'Nazia Fabrics',
  'Tashi Crafts',
  'Prakash Hardware',
  'Ambika Stationers',
  'Jaspreet Auto Parts',
  'Mathew Provisions',
  'Lata Footwear',
  'Yusuf Crockery',
  'Revathi Silks',
] as const;
const CUSTOMERS = ['Kiran Joshi', 'Anita Verma', 'Ramesh Iyer', 'Sunil Bajaj', 'Deepa Nair', 'Harish Gupta', 'Meenakshi Rao', 'Vinod Kulkarni'] as const;
const SUPPLIERS = ['Bhatia Brothers', 'Rekha Stores', 'Ganesh Traders', 'Malhotra Agencies', 'Patel Suppliers', 'Krishna Enterprises', 'Gill Wholesalers'] as const;

export const pickFirm = (rng: Rng): string => rng.pick(FIRMS);
export const pickCustomer = (rng: Rng): string => rng.pick(CUSTOMERS);
export const pickSupplier = (rng: Rng): string => rng.pick(SUPPLIERS);
/** The calendar year of a March year end. */
export const pickYearEnd = (rng: Rng): number => rng.int(2024, 2026);

// ---------------------------------------------------------------- the journal and posting

export interface JournalLine {
  date: string;
  debit: string;
  credit: string;
  amount: number;
}

export const J = (date: string, debit: string, credit: string, amount: number): JournalLine => ({ date, debit, credit, amount });

export const journalTable = (rows: JournalLine[]): Table =>
  table(['Date', 'Account debited', 'Account credited', 'Amount ₹'], rows.map((r) => [r.date, r.debit, r.credit, rupees(r.amount)]), 'Journal entries');

export const readJournal = (tb: Table | undefined): JournalLine[] =>
  (tb?.rows ?? []).map((r) => ({ date: r[0] ?? '', debit: r[1] ?? '', credit: r[2] ?? '', amount: readAmount(r[3]) }));

export interface Opening {
  side: 'dr' | 'cr';
  amount: number;
}

export const openingText = (o: Opening) => `opening ${o.side === 'dr' ? 'debit' : 'credit'} balance of ${rupees(o.amount)}`;
export function readOpening(text: string): Opening | null {
  const m = /opening (debit|credit) balance of ₹ ([\d,]+)/.exec(text);
  return m ? { side: m[1] === 'debit' ? 'dr' : 'cr', amount: Number((m[2] ?? '').replace(/,/g, '')) } : null;
}

export const LEDGER_COLUMNS = ['Dr ₹', 'Cr ₹'];
export const L = {
  cdBy: 'By Balance c/d',
  cdTo: 'To Balance c/d',
  bdTo: 'To Balance b/d',
  bdBy: 'By Balance b/d',
  plBy: 'By Profit and Loss A/c',
  plTo: 'To Profit and Loss A/c',
  total: 'Total',
} as const;

export const row = (label: string, cells: (number | null)[], extra: Pick<FormatRow, 'given' | 'subtotal'> = {}): FormatRow => ({ label, cells, ...extra });

/**
 * The account as it stands after posting: the opening balance (a given row), every journal line that
 * names the account, then either the balance carried down, the totals and the balance brought down, or
 * the transfer to the Profit and Loss Account and the totals.
 */
export function accountRows(rows: JournalLine[], account: string, opening: Opening | null, close: 'carry' | 'pl'): FormatRow[] {
  const out: FormatRow[] = [];
  if (opening) out.push(opening.side === 'dr' ? row(L.bdTo, [opening.amount, null], { given: true }) : row(L.bdBy, [null, opening.amount], { given: true }));
  for (const r of rows) {
    if (r.debit === account) out.push(row(`To ${r.credit}`, [r.amount, null]));
    if (r.credit === account) out.push(row(`By ${r.debit}`, [null, r.amount]));
  }
  const d = sumOf(out.map((r) => r.cells[0] ?? 0));
  const c = sumOf(out.map((r) => r.cells[1] ?? 0));
  const gap = Math.abs(d - c);
  const top = Math.max(d, c);
  if (close === 'pl') {
    out.push(d > c ? row(L.plBy, [null, gap]) : row(L.plTo, [gap, null]));
    out.push(row(L.total, [top, top], { subtotal: true }));
    return out;
  }
  out.push(d > c ? row(L.cdBy, [null, gap]) : row(L.cdTo, [gap, null]));
  out.push(row(L.total, [top, top], { subtotal: true }));
  out.push(d > c ? row(L.bdTo, [gap, null]) : row(L.bdBy, [null, gap]));
  return out;
}

/** Each account's total of debits and of credits, in order of first appearance. */
export function accountTotals(rows: JournalLine[]): { account: string; dr: number; cr: number }[] {
  const names = [...new Set(rows.flatMap((r) => [r.debit, r.credit]))];
  return names.map((account) => ({
    account,
    dr: sumOf(rows.filter((r) => r.debit === account).map((r) => r.amount)),
    cr: sumOf(rows.filter((r) => r.credit === account).map((r) => r.amount)),
  }));
}

/** A small business's first month, in seven entries, with every account open at the end. */
export function firstMonth(rng: Rng): { rows: JournalLine[]; customer: string; supplier: string } {
  const customer = `${pickCustomer(rng)} A/c`;
  const supplier = `${pickSupplier(rng)} A/c`;
  const capital = rng.step(200000, 500000, 10000);
  const bought = rng.step(60000, 150000, 5000);
  const sold = bought + rng.step(10000, 50000, 5000);
  const received = rng.step(30000, sold - 10000, 5000);
  const paid = rng.step(30000, bought - 10000, 5000);
  const rent = rng.step(6000, 18000, 1000);
  const drawn = rng.step(4000, 15000, 1000);
  return {
    customer,
    supplier,
    rows: [
      J('1 April', 'Bank A/c', 'Capital A/c', capital),
      J('4 April', 'Purchases A/c', supplier, bought),
      J('9 April', customer, 'Sales A/c', sold),
      J('15 April', 'Bank A/c', customer, received),
      J('20 April', supplier, 'Bank A/c', paid),
      J('25 April', 'Rent A/c', 'Bank A/c', rent),
      J('28 April', 'Drawings A/c', 'Bank A/c', drawn),
    ],
  };
}

// ---------------------------------------------------------------- trial balance lines

export type Side = 'dr' | 'cr';

export interface Bal {
  name: string;
  side: Side;
  amount: number;
}

type Spec = readonly [Side, number, number, number];

/** Believable ranges for a small trader: [side, lowest, highest, step]. */
export const SPEC = {
  Purchases: ['dr', 150000, 450000, 5000],
  'Opening Stock': ['dr', 30000, 90000, 1000],
  'Sundry Debtors': ['dr', 40000, 120000, 1000],
  'Cash in Hand': ['dr', 5000, 25000, 500],
  'Cash at Bank': ['dr', 20000, 90000, 1000],
  Furniture: ['dr', 30000, 120000, 1000],
  Machinery: ['dr', 100000, 300000, 5000],
  Buildings: ['dr', 200000, 500000, 10000],
  Salaries: ['dr', 30000, 100000, 1000],
  Rent: ['dr', 12000, 60000, 1000],
  Wages: ['dr', 20000, 80000, 1000],
  'Carriage Inwards': ['dr', 2000, 12000, 500],
  Drawings: ['dr', 10000, 60000, 1000],
  'Sales Returns': ['dr', 2000, 15000, 500],
  'Discount Allowed': ['dr', 1000, 8000, 500],
  'Bad Debts': ['dr', 1000, 8000, 500],
  Insurance: ['dr', 2000, 12000, 500],
  Advertisement: ['dr', 3000, 20000, 500],
  'Sundry Creditors': ['cr', 30000, 110000, 1000],
  'Bank Loan': ['cr', 50000, 200000, 5000],
  'Bank Overdraft': ['cr', 10000, 60000, 1000],
  'Bills Payable': ['cr', 10000, 40000, 1000],
  'Purchases Returns': ['cr', 2000, 15000, 500],
  'Discount Received': ['cr', 1000, 8000, 500],
  'Interest Received': ['cr', 1000, 12000, 500],
  'Commission Received': ['cr', 2000, 20000, 500],
} as const satisfies Record<string, Spec>;

export type Head = keyof typeof SPEC;

export function draw(rng: Rng, heads: Head[]): Bal[] {
  return heads.map((name) => {
    const [side, lo, hi, step] = SPEC[name];
    return { name, side, amount: rng.step(lo, hi, step) };
  });
}

export const sideSum = (lines: Bal[], side: Side) => sumOf(lines.filter((b) => b.side === side).map((b) => b.amount));

/** Sales above purchases by a believable margin, then capital as the balancing figure. Null when capital is too small. */
export function complete(rng: Rng, lines: Bal[]): Bal[] | null {
  const purchases = lines.find((b) => b.name === 'Purchases')?.amount ?? 200000;
  const sales: Bal = { name: 'Sales', side: 'cr', amount: purchases + rng.step(40000, 120000, 5000) };
  const all = [...lines, sales];
  const capital = sideSum(all, 'dr') - sideSum(all, 'cr');
  if (capital < 50000) return null;
  return [{ name: 'Capital', side: 'cr', amount: capital }, ...all];
}

const CREDIT_NAMES = /^(Capital|Sales$|Sundry Creditors|Bank Loan|Bank Overdraft|Bills Payable|Purchases Returns|Discount Received|Interest Received|Commission Received|Output )/;

/** The column a balance belongs in, by the rule taught: liabilities, income, gains and capital are credits. */
export const naturalSide = (name: string): Side => (CREDIT_NAMES.test(name) ? 'cr' : 'dr');

export const balancesTable = (lines: Bal[], caption = 'Ledger balances'): Table =>
  table(['Ledger account', 'Balance ₹'], lines.map((b) => [b.name, rupees(b.amount)]), caption);

export const readBalances = (tb: Table | undefined): Bal[] =>
  (tb?.rows ?? []).map((r) => ({ name: r[0] ?? '', side: naturalSide(r[0] ?? ''), amount: readAmount(r[1]) }));

/** A printed trial balance, each line in the column given, with its totals. */
export function printedTb(lines: Bal[], caption: string): Table {
  const rows = lines.map((b) => [b.name, b.side === 'dr' ? rupees(b.amount) : '—', b.side === 'cr' ? rupees(b.amount) : '—']);
  return table(['Particulars', 'Dr ₹', 'Cr ₹'], [...rows, ['Total', rupees(sideSum(lines, 'dr')), rupees(sideSum(lines, 'cr'))]], caption);
}

/** The lines of a printed trial balance, in the columns as printed. */
export const readPrinted = (tb: Table | undefined): Bal[] =>
  (tb?.rows ?? [])
    .filter((r) => r[0] !== 'Total')
    .map((r) => {
      const side: Side = r[1] !== '—' ? 'dr' : 'cr';
      return { name: r[0] ?? '', side, amount: readAmount(side === 'dr' ? r[1] : r[2]) };
    });

/** The rows of a trial balance by the balance method; `given` names the lines printed for the learner. */
export function tbRows(lines: Bal[], given: Set<string> = new Set()): FormatRow[] {
  const rows = lines.map((b) => row(b.name, b.side === 'dr' ? [b.amount, null] : [null, b.amount], given.has(b.name) ? { given: true } : {}));
  const t = sideSum(lines, 'dr');
  return [...rows, row(L.total, [t, t], { subtotal: true })];
}

/** Accept a name with or without ' A/c', plus the usual spellings. */
export function altsFor(rows: FormatRow[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const { label } of rows) {
    const other = label.endsWith(' A/c') ? label.slice(0, -4) : `${label} A/c`;
    out[label] = [...new Set([other, ...(SYNONYMS[label] ?? [])])];
  }
  const spellings: Record<string, string[]> = {
    [L.cdBy]: ['By Balance carried down'],
    [L.cdTo]: ['To Balance carried down'],
    [L.bdTo]: ['To Balance brought down'],
    [L.bdBy]: ['By Balance brought down'],
    [L.plBy]: ['By P&L A/c', 'By Profit and Loss Account'],
    [L.plTo]: ['To P&L A/c', 'To Profit and Loss Account'],
    [L.total]: ['Totals'],
  };
  for (const label of Object.keys(out)) {
    const s = spellings[label];
    if (s) out[label] = s;
  }
  return out;
}

const positiveWhole = (rows: FormatRow[]) => rows.every((r) => r.cells.every((c) => c === null || (isWhole(c) && c > 0)));

/** A trial balance body: the shared checks (sides agree, positive whole rupees) plus the name spellings. */
export function tbBody(rng: Rng, p: Parameters<typeof formatBody>[1]): Body<FormatQuestion> | null {
  const body = formatBody(rng, p);
  return body === null ? null : { ...body, alternatives: altsFor(p.answer) };
}

/** A ledger account or wider statement body, whose rows need not add by the two-column rule. */
export function ledgerBody(rng: Rng, p: Omit<Body<FormatQuestion>, 'labels' | 'alternatives'> & { distractors: string[] }): Body<FormatQuestion> | null {
  if (!positiveWhole(p.answer)) return null;
  const { distractors, ...rest } = p;
  const needed = p.answer.filter((r) => r.given !== true).map((r) => r.label);
  return { ...rest, labels: rng.shuffle([...new Set([...needed, ...distractors])]), alternatives: altsFor(p.answer) };
}

/** The built rows equal the rows expected, every column adds up to the total, and every scored label is offered. */
export function ledgerOk(q: FormatQuestion, expected: FormatRow[]): boolean {
  const at = q.answer.findIndex((r) => r.subtotal === true);
  const body = q.answer.slice(0, at);
  const total = q.answer[at];
  return (
    at > 0 &&
    sameRows(q.answer, expected) &&
    q.columns.every((_, i) => near(sumOf(body.map((r) => r.cells[i] ?? 0)), total?.cells[i] ?? NaN)) &&
    q.answer.every((r) => r.given === true || q.labels.includes(r.label)) &&
    q.errors.every((e) => q.labels.includes(e.value))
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
export function mcqOk(q: McqQuestion, expected: string | undefined): boolean {
  return (
    expected !== undefined &&
    optionText(q, q.answer) === expected &&
    q.options.length === 4 &&
    new Set(q.options.map((o) => o.text)).size === 4 &&
    q.errors.length === 3 &&
    q.errors.some((e) => e.key === true) &&
    q.errors.every((e) => e.value !== q.answer)
  );
}

export interface McqItem {
  stem: string;
  correct: string;
  why: string;
  /** Wrong answer, mistake, reason; the first is the key mistake. */
  wrong: [string, string, string][];
}

/** A multiple-choice template drawing one item per seed; verify finds the item by its printed stem. */
export function mcqPool(p: { id: string; conceptId: string; difficulty: Difficulty; items: McqItem[]; hints: string[] }): Template<McqQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'mcq', p.difficulty, 1),
    generate(rng) {
      const item = rng.pick(p.items);
      return mcqBody(rng, {
        prompt: rich(item.stem),
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Why', text: item.why }],
        explanation: item.why,
        correct: item.correct,
        errors: item.wrong.map(([value, mistake, why], i) => err(value, mistake, why, i === 0 ? true : undefined)),
      });
    },
    verify(q) {
      return mcqOk(q, p.items.find((i) => i.stem === q.prompt.text)?.correct);
    },
  };
}

// ---------------------------------------------------------------- true/false

export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
}

/** A true/false template. Each seed draws the verdict first, then a statement with that verdict. */
export function tfPool(p: { id: string; conceptId: string; difficulty: Difficulty; items: TfItem[]; hints: string[] }): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2),
    generate(rng) {
      const truth = rng.bool();
      const item = rng.pick(p.items.filter((i) => i.answer === truth));
      return {
        prompt: { text: `${TF_ASK}\n\n${item.statement}` },
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.reason }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [err(!item.answer, item.mistake, item.why, true)],
      };
    },
    verify(q) {
      const item = p.items.find((i) => q.prompt.text === `${TF_ASK}\n\n${i.statement}`);
      return item !== undefined && item.answer === q.answer && item.reason === q.reason && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

// ---------------------------------------------------------------- long answers

export function longTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  prompts: ((firm: string) => string)[];
  steps: string[];
  checks: RegExp[];
  hints: string[];
  working: string;
  explanation: string;
}): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length),
    generate(rng) {
      return {
        prompt: rich(rng.pick(p.prompts)(pickFirm(rng))),
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Plan the answer', text: p.working }],
        explanation: p.explanation,
        steps: p.steps.map((text) => ({ text, marks: 1 })),
      };
    },
    verify(q) {
      return q.steps.length === p.checks.length && q.steps.every((s, i) => s.marks === 1 && (p.checks[i]?.test(s.text) ?? false)) && sumOf(q.steps.map((s) => s.marks)) === q.marks;
    },
  };
}
