/**
 * Examiner probe for A07. Every answer is recomputed from the printed question alone (prompt text, the
 * items table and the options), with plain arithmetic written here and no call into the A07 case model
 * or its checking route, for seeds 50 to 349 of every template. Each wrong answer is recomputed from its
 * named mistake. Each test also records which branch every seed took (book, kind of balance, item kinds
 * and wordings, statement variant, verdict) and fails if a branch the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type { CommonError, EntryLine, EntryQuestion, FormatQuestion, FormatRow, LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/A/A07';

const SEEDS = Array.from({ length: 300 }, (_, i) => 50 + i);

/** Every template the probe has built, so the last test can check none was left out. */
const probed = new Set<string>();
/** Every item wording the probe has read, across all templates. */
const wordings = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

function seen(branches: Set<string>, expected: string[], id: string) {
  for (const b of expected) expect(branches.has(b), `${id}: branch ${b} never seen`).toBe(true);
}

const rupeesIn = (s: string): number[] => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const fmt = (n: number) => {
  const s = String(Math.round(n));
  if (s.length <= 3) return s;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
};
const rs = (n: number) => `₹ ${fmt(n)}`;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------- reading a printed item

type Cat = 'timing' | 'bank' | 'cbError' | 'bankError';
type Type =
  | 'issued'
  | 'issuedPart'
  | 'deposited'
  | 'depositedPart'
  | 'charges'
  | 'interest'
  | 'odInterest'
  | 'direct'
  | 'dividend'
  | 'dishonoured'
  | 'standing'
  | 'cashColumn'
  | 'paymentWrong'
  | 'receiptWrong'
  | 'receiptsCasting'
  | 'paymentsCasting'
  | 'bankDebit'
  | 'bankCredit';

interface It {
  type: Type;
  cat: Cat;
  /** Signed money in the bank column of the cash book, by the bank, and what the cash book should carry. */
  cb: number;
  bank: number;
  truth: number;
  /** The amount of the difference (positive). */
  amount: number;
  unknown: boolean;
  text: string;
}

/** The statement label of each kind of item. */
const LABEL: Record<Type, string> = {
  issued: 'Cheques issued but not presented',
  issuedPart: 'Cheques issued but not presented',
  deposited: 'Cheques deposited but not credited',
  depositedPart: 'Cheques deposited but not credited',
  charges: 'Bank charges not in the cash book',
  interest: 'Interest credited by the bank',
  odInterest: 'Interest on overdraft debited by the bank',
  direct: 'Direct deposit by a customer',
  dividend: 'Dividend collected by the bank',
  dishonoured: 'Cheque dishonoured',
  standing: 'Payment under standing instruction',
  cashColumn: 'Cheque entered in the cash column',
  paymentWrong: 'Cheque issued recorded at a wrong amount',
  receiptWrong: 'Cheque deposited recorded at a wrong amount',
  receiptsCasting: 'Casting error on the receipts side',
  paymentsCasting: 'Casting error on the payments side',
  bankDebit: 'Wrong debit by the bank',
  bankCredit: 'Wrong credit by the bank',
};

/** Read a printed item by hand: what each book entered and what the cash book should carry. */
function readIt(text: string): It {
  const n = rupeesIn(text);
  const [x = NaN, y = NaN] = n;
  const mk = (type: Type, cat: Cat, cb: number, bank: number, truth: number, wording: string, unknown = false): It => {
    wordings.add(`${type}:${wording}`);
    return { type, cat, cb, bank, truth, amount: Math.abs(bank - cb) || Math.abs(truth - cb), unknown, text };
  };
  let m: RegExpExecArray | null;
  if (/^Some cheques issued in March had not been presented/.test(text)) return mk('issued', 'timing', 0, 0, 0, 'unknown', true);
  if (/^Some cheques paid into the bank in March had not been credited/.test(text)) return mk('deposited', 'timing', 0, 0, 0, 'unknown', true);
  if (/^A cheque of ₹ [\d,]+ from .+, deposited and entered in the cash book, was dishonoured; only the pass book records the dishonour\.$/.test(text)) return mk('dishonoured', 'bank', 0, -x, -x, 'one');
  if (/^The bank wrongly debited the firm’s account with a cheque of ₹ [\d,]+ drawn by another customer\.$/.test(text)) return mk('bankDebit', 'bankError', 0, -x, 0, 'one');
  if (/^The bank wrongly credited the firm’s account with ₹ [\d,]+ belonging to another customer\.$/.test(text)) return mk('bankCredit', 'bankError', 0, x, 0, 'one');
  if ((m = /^The (receipts \(debit\)|payments \(credit\)) side of the bank column of the cash book was (overcast|undercast) by ₹ [\d,]+\.$/.exec(text))) {
    const receipts = m[1]?.startsWith('receipts') === true;
    const over = m[2] === 'overcast';
    // A receipts overcast or a payments undercast leaves the cash book balance too high.
    const tooHigh = receipts === over;
    return mk(receipts ? 'receiptsCasting' : 'paymentsCasting', 'cbError', tooHigh ? x : -x, 0, 0, `${over ? 'over' : 'under'}`);
  }
  if ((m = /^A cheque of ₹ [\d,]+ issued to .+ was entered in the cash book as ₹ [\d,]+; the bank paid ₹ ([\d,]+)\.$/.exec(text))) {
    expect(rupeesIn(m[0])[2], text).toBe(x);
    return mk('paymentWrong', 'cbError', -y, -x, -x, y > x ? 'higher' : 'lower');
  }
  if ((m = /^A cheque of ₹ [\d,]+ from .+ was entered in the cash book as ₹ [\d,]+; the bank collected ₹ ([\d,]+)\.$/.exec(text))) {
    expect(rupeesIn(m[0])[2], text).toBe(x);
    return mk('receiptWrong', 'cbError', y, x, x, y > x ? 'higher' : 'lower');
  }
  if (/^A cheque of ₹ [\d,]+ received from .+ was deposited in the bank but entered in the cash column of the cash book\.$/.test(text)) return mk('cashColumn', 'cbError', 0, x, x, 'one');
  if (/^Cheques of ₹ [\d,]+ were issued in March, of which cheques of ₹ [\d,]+ were presented for payment by 31 March\.$/.test(text)) {
    expect(y, text).toBeLessThan(x);
    return mk('issuedPart', 'timing', -x, -y, -x, 'one');
  }
  if (/^Cheques of ₹ [\d,]+ were deposited in March, of which cheques of ₹ [\d,]+ were collected and credited by the bank by 31 March\.$/.test(text)) {
    expect(y, text).toBeLessThan(x);
    return mk('depositedPart', 'timing', x, y, x, 'one');
  }
  if (/^The bank debited interest of ₹ [\d,]+ on the overdraft; it is not entered in the cash book\.$/.test(text)) return mk('odInterest', 'bank', 0, -x, -x, 'one');
  if ((m = /^Under a standing instruction the bank paid (an insurance premium|a telephone bill|an electricity bill) of ₹ [\d,]+; it is not entered in the cash book\.$/.exec(text))) return mk('standing', 'bank', 0, -x, -x, m[1] ?? '');
  if (/^The bank collected a dividend of ₹ [\d,]+ on the firm’s investments and credited it; no entry was made in the cash book\.$/.test(text)) return mk('dividend', 'bank', 0, x, x, 'one');
  if (/^.+ paid ₹ [\d,]+ directly into the firm’s bank account; the cash book does not show it\.$/.test(text)) return mk('direct', 'bank', 0, x, x, 'directly');
  if (/^An amount of ₹ [\d,]+ received from .+ by bank transfer appears only in the pass book\.$/.test(text)) return mk('direct', 'bank', 0, x, x, 'transfer');
  if (/^Interest of ₹ [\d,]+ on the bank balance was credited in the pass book but not entered in the cash book\.$/.test(text)) return mk('interest', 'bank', 0, x, x, 'credited');
  if (/^The bank allowed interest of ₹ [\d,]+ on the balance, which appears only in the pass book\.$/.test(text)) return mk('interest', 'bank', 0, x, x, 'allowed');
  if (/^The pass book shows bank charges of ₹ [\d,]+ not yet entered in the cash book\.$/.test(text)) return mk('charges', 'bank', 0, -x, -x, 'shows');
  if (/^The bank debited ₹ [\d,]+ as charges for the quarter; the firm learnt of it only from the pass book\.$/.test(text)) return mk('charges', 'bank', 0, -x, -x, 'quarter');
  if (/^A cheque of ₹ [\d,]+ issued to .+ on \d+ March was presented for payment only on \d April\.$/.test(text)) return mk('issued', 'timing', -x, 0, -x, 'dated');
  if (/^Cheques of ₹ [\d,]+ issued to suppliers in the last week of March had not been presented for payment by 31 March\.$/.test(text)) return mk('issued', 'timing', -x, 0, -x, 'week');
  if (/^A cheque of ₹ [\d,]+ received from .+ and deposited on \d+ March was credited by the bank only on \d April\.$/.test(text)) return mk('deposited', 'timing', x, 0, x, 'dated');
  if (/^Cheques of ₹ [\d,]+ paid into the bank on 31 March had not yet been collected and credited by the bank\.$/.test(text)) return mk('deposited', 'timing', x, 0, x, 'last-day');
  throw new Error(`probe cannot read: ${text}`);
}

const items = (q: Question): It[] => (q.prompt.tables?.[0]?.rows ?? []).map((r) => readIt(r[1] ?? ''));
/** How much the item makes the pass book exceed the cash book. */
const g = (i: It) => i.bank - i.cb;
/** How much the item changes the cash book when the cash book is corrected. */
const fix = (i: It) => i.truth - i.cb;
const gOf = (its: It[], cats?: Cat[]) => sum(its.filter((i) => !cats || cats.includes(i.cat)).map(g));

type Book = 'cash' | 'pass';
/** The starting balance read by hand: cash book debit or pass book credit is favourable. */
function readStart(text: string): { book: Book; bal: number } {
  const m = /On \d+ March \d{4} the (bank column of the cash book|pass book) of .+? showed a (debit|credit) balance( \(overdraft\))? of ₹ ([\d,]+)\./.exec(text);
  if (!m) throw new Error(`no start in ${text}`);
  const book: Book = m[1] === 'pass book' ? 'pass' : 'cash';
  const n = Number((m[4] ?? '').replace(/,/g, ''));
  const favourable = (book === 'cash') === (m[2] === 'debit');
  // '(overdraft)' is printed exactly when the balance is an overdraft.
  expect(m[3] === undefined, text).toBe(favourable);
  return { book, bal: favourable ? n : -n };
}
/** The other book's balance: pass book = cash book + gaps. */
const otherOf = (book: Book, bal: number, its: It[]) => (book === 'cash' ? bal + gOf(its) : bal - gOf(its));

/** The convention naming the starting figure says which book, which side and which kind of balance. */
function checkStartConvention(q: Question, book: Book, bal: number, before = false) {
  const side = (book === 'cash') === bal >= 0 ? 'debit' : 'credit';
  const what = book === 'cash' ? 'cash book (bank column)' : 'pass book';
  const nature = bal >= 0 ? 'a favourable balance' : 'an overdraft';
  const want = before ? `The balance given is the ${what} balance before any adjustment: a ${side} balance, which is ${nature}.` : `The starting figure is the ${what} balance: a ${side} balance, which is ${nature}.`;
  expect(q.conventions, q.id).toContain(want);
}

/** Every wrong answer is matched by one named slip and has that slip's value; the key mistake is shown. */
function checkSlips<V>(errors: CommonError<V>[], slips: [RegExp, V][], label: string, eq: (a: V, b: V) => boolean = (a, b) => a === b) {
  expect(errors.some((e) => e.key === true), `${label}: key`).toBe(true);
  for (const e of errors) {
    const s = slips.find(([re]) => re.test(e.mistake));
    expect(s, `${label}: unexpected mistake '${e.mistake}'`).toBeDefined();
    expect(eq(e.value, s?.[1] as V), `${label}: '${e.mistake}' gave ${String(e.value)}, expected ${String(s?.[1])}`).toBe(true);
  }
}

/** Numeric slips are tidied to positive whole rupees distinct from the answer. */
function checkNumericSlips(q: NumericQuestion, slips: [RegExp, number][], label: string) {
  expect(q.unit, label).toBe('rupees');
  expect(q.tolerance, label).toBe(0);
  expect(q.display, label).toBe(rs(q.answer));
  for (const e of q.errors) {
    expect(e.value, label).toBeGreaterThan(0);
    expect(e.value, label).not.toBe(q.answer);
  }
  checkSlips(q.errors, slips.map(([re, v]) => [re, Math.round(v)] as [RegExp, number]), label);
}

/** The text of an option and the mistake attached to each wrong option. */
function mcqParts(q: McqQuestion) {
  const text = (id: string) => q.options.find((o) => o.id === id)?.text ?? '';
  return {
    answer: text(q.answer),
    wrong: q.errors.map((e) => ({ text: text(e.value), mistake: e.mistake, why: e.why, key: e.key === true })),
  };
}
function checkMcqSlips(q: McqQuestion, want: string, slips: [RegExp, string][], label: string) {
  const p = mcqParts(q);
  expect(p.answer, label).toBe(want);
  expect(new Set(q.options.map((o) => o.text)).size, label).toBe(4);
  expect(q.errors.length, label).toBe(3);
  checkSlips(
    p.wrong.map((w) => ({ value: w.text, mistake: w.mistake, why: w.why, ...(w.key ? { key: true as const } : {}) })),
    slips,
    label,
  );
}

// ---------------------------------------------------------------- statements and adjusted cash books by hand

const resultLabel = (book: Book, favourable: boolean) => `${favourable ? 'Balance' : 'Overdraft'} as per ${book === 'cash' ? 'Cash Book' : 'Pass Book'}`;

/**
 * Check a statement row by row: the starting row in the column of its sign, each listed item in the
 * column that moves the starting book towards the other one, the totals, and the result in the column
 * of its sign. `moveOf` is how much an item makes the pass book exceed the starting figure's book.
 */
function checkBrs(q: FormatQuestion, p: { book: Book; start: number; listed: It[]; startLabel: string; startGiven: boolean; moveOf: (i: It) => number }, label: string): number {
  expect(q.columns, label).toEqual(['Plus ₹', 'Minus ₹']);
  const rows = q.answer;
  const first = rows[0] as FormatRow;
  expect(first.label, label).toBe(p.startLabel);
  expect(first.given === true, label).toBe(p.startGiven);
  expect(first.cells, label).toEqual(p.start >= 0 ? [p.start, null] : [null, -p.start]);
  const body = rows.slice(1, -2);
  expect(body.length, label).toBe(p.listed.length);
  const used = new Set<number>();
  let target = p.start;
  for (const r of body) {
    const at = p.listed.findIndex((i, k) => !used.has(k) && LABEL[i.type] === r.label);
    expect(at, `${label}: row ${r.label} matches no printed item`).toBeGreaterThanOrEqual(0);
    used.add(at);
    const it = p.listed[at] as It;
    const move = p.moveOf(it);
    // From the cash book the pass book is cash book + move; from the pass book the cash book is pass book - move.
    const raises = p.book === 'cash' ? move > 0 : move < 0;
    expect(r.cells, `${label}: ${r.label}`).toEqual(raises ? [Math.abs(move), null] : [null, Math.abs(move)]);
    target += p.book === 'cash' ? move : -move;
  }
  const P = sum(rows.slice(0, -2).map((r) => r.cells[0] ?? 0));
  const M = sum(rows.slice(0, -2).map((r) => r.cells[1] ?? 0));
  const total = rows[rows.length - 2] as FormatRow;
  expect([total.label, total.subtotal, total.cells], label).toEqual(['Total', true, [P, M]]);
  expect(P - M, label).toBe(target);
  const last = rows[rows.length - 1] as FormatRow;
  const other: Book = p.book === 'cash' ? 'pass' : 'cash';
  expect(last.label, label).toBe(resultLabel(other, target >= 0));
  expect(last.cells, label).toEqual(target >= 0 ? [target, null] : [null, -target]);
  // Every scored label is offered, and so is the other kind of result.
  for (const r of rows) if (r.given !== true) expect(q.labels, `${label}: ${r.label} offered`).toContain(r.label);
  expect(q.labels, label).toContain(resultLabel(other, target < 0));
  return target;
}

/** Statement slips: one per listed item (the other column) and the wrong kind of result. */
function checkBrsSlips(q: FormatQuestion, startBook: Book, label: string, resultMistake: RegExp) {
  expect(q.errors.some((e) => e.key === true), label).toBe(true);
  const last = q.answer[q.answer.length - 1] as FormatRow;
  for (const e of q.errors) {
    const row = q.answer.find((r) => r.label === e.value);
    expect(row, `${label}: error on ${e.value}`).toBeDefined();
    if (e.value === last.label) {
      expect(e.mistake, label).toMatch(resultMistake);
      continue;
    }
    if (/^Started from the cash book balance before its corrections\.$/.test(e.mistake)) {
      expect(row, label).toBe(q.answer[0]);
      continue;
    }
    const inPlus = row?.cells[0] !== null;
    const m = /^Put (.+) in the (Plus|Minus) column\.$/.exec(e.mistake);
    expect(m, `${label}: ${e.mistake}`).not.toBeNull();
    expect(m?.[1], label).toBe(e.value.toLowerCase());
    expect(m?.[2], `${label}: ${e.mistake}`).toBe(inPlus ? 'Minus' : 'Plus');
    expect(e.why, label).toContain(`starting from the ${startBook === 'cash' ? 'cash book' : 'pass book'}, it goes in the ${inPlus ? 'Plus' : 'Minus'} column.`);
  }
}

/** Which printed item an adjusted cash book label stands for, and whether its side word fits. */
function acbItem(lbl: string, its: It[], used: Set<number>): It {
  const name = lbl.slice(3);
  const test = (i: It): boolean => {
    switch (i.type) {
      case 'charges':
        return name === 'Bank Charges';
      case 'interest':
        return name === 'Interest';
      case 'odInterest':
        return name === 'Interest on Overdraft';
      case 'direct':
        return name === 'Debtor (direct deposit)';
      case 'dividend':
        return name === 'Dividend';
      case 'dishonoured':
        return name === 'Debtor (cheque dishonoured)';
      case 'standing': {
        const head = /insurance premium/.test(i.text) ? 'Insurance Premium' : /telephone bill/.test(i.text) ? 'Telephone Expenses' : 'Electricity Expenses';
        return name === head;
      }
      case 'cashColumn':
        return name === 'Cheque entered in cash column';
      case 'paymentWrong':
        return name === `Cheque issued recorded at a ${-i.cb > -i.truth ? 'higher' : 'lower'} amount`;
      case 'receiptWrong':
        return name === `Cheque deposited recorded at a ${i.cb > i.truth ? 'higher' : 'lower'} amount`;
      case 'receiptsCasting':
        return name === `${/overcast/.test(i.text) ? 'Overcasting' : 'Undercasting'} of receipts side`;
      case 'paymentsCasting':
        return name === `${/overcast/.test(i.text) ? 'Overcasting' : 'Undercasting'} of payments side`;
      default:
        return false;
    }
  };
  const at = its.findIndex((i, k) => !used.has(k) && test(i));
  if (at < 0) throw new Error(`acb label ${lbl} matches no printed item`);
  used.add(at);
  return its[at] as It;
}

/** Check an adjusted cash book row by row; returns the adjusted balance. */
function checkAcb(q: FormatQuestion, start: number, its: It[], label: string): number {
  expect(q.columns, label).toEqual(['Dr ₹', 'Cr ₹']);
  const rows = q.answer;
  expect(rows[0], label).toEqual(start >= 0 ? { label: 'To Balance b/d', cells: [start, null], given: true } : { label: 'By Balance b/d', cells: [null, -start], given: true });
  const fixers = its.filter((i) => fix(i) !== 0);
  const body = rows.slice(1, -2);
  expect(body.length, label).toBe(fixers.length);
  const used = new Set<number>();
  for (const r of body) {
    const it = acbItem(r.label, its, used);
    const f = fix(it);
    expect(f, `${label}: ${r.label} is not a cash book item`).not.toBe(0);
    expect(r.label.startsWith(f > 0 ? 'To ' : 'By '), `${label}: ${r.label}`).toBe(true);
    expect(r.cells, `${label}: ${r.label}`).toEqual(f > 0 ? [f, null] : [null, -f]);
  }
  const adj = start + sum(its.map(fix));
  const closing = rows[rows.length - 2] as FormatRow;
  expect(closing, label).toEqual(adj >= 0 ? { label: 'By Balance c/d', cells: [null, adj] } : { label: 'To Balance c/d', cells: [-adj, null] });
  const dr = sum(rows.slice(0, -1).map((r) => r.cells[0] ?? 0));
  const cr = sum(rows.slice(0, -1).map((r) => r.cells[1] ?? 0));
  expect(dr, label).toBe(cr);
  expect(rows[rows.length - 1], label).toEqual({ label: 'Total', cells: [dr, cr], subtotal: true });
  for (const r of rows) if (r.given !== true) expect(q.labels, `${label}: ${r.label} offered`).toContain(r.label);
  // Slips: the key points at the closing balance (timing items entered), the others at an item on its wrong side.
  for (const e of q.errors) {
    if (e.key === true) {
      expect(e.value, label).toBe(closing.label);
      expect(e.mistake, label).toBe('Entered the cheques not yet presented or not yet credited in the cash book.');
      continue;
    }
    const row = body.find((r) => r.label === e.value);
    expect(row, `${label}: ${e.value}`).toBeDefined();
    expect(e.mistake, label).toBe(`Entered ${e.value.slice(3)} on the wrong side.`);
    expect(e.why, label).toMatch(row?.cells[0] !== null ? /The cash book is debited to put it right\.$/ : /The cash book is credited to put it right\.$/);
  }
  return adj;
}

const BRS_LAYOUT_TEXT = 'Enter each item in the Plus or the Minus column. The Total row shows both column totals; the last line shows the result (Plus total less Minus total): a favourable balance in the Plus column, an overdraft in the Minus column.';

// ---------------------------------------------------------------- numeric

describe('A07 probe: numeric balances, recomputed from the printed items', () => {
  it('pass book from cash book', () => {
    const id = 'A07.pass-book-from-cash-book';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>(id, seed);
      const s = readStart(q.prompt.text);
      const its = items(q);
      expect([s.book, s.bal > 0], `${id} ${seed}`).toEqual(['cash', true]);
      checkStartConvention(q, s.book, s.bal);
      const T = gOf(its, ['timing']);
      const B = gOf(its, ['bank']);
      expect(its.every((i) => i.cat === 'timing' || i.cat === 'bank'), `${id} ${seed}`).toBe(true);
      expect(q.answer, `${id} ${seed}`).toBe(s.bal + T + B);
      checkNumericSlips(q, [
        [/^Added and deducted every item the wrong way round\.$/, s.bal - T - B],
        [/^Left out the items found only in the pass book\.$/, s.bal + T],
        [/^Left out the cheques not yet presented or not yet credited\.$/, s.bal + B],
        [/^Reversed only the cheques not yet presented or credited\.$/, s.bal - T + B],
        [/^Reversed only the items recorded by the bank\.$/, s.bal + T - B],
      ], `${id} ${seed}`);
      // The why of the timing-reversal slip speaks of the timing items actually listed, and only those.
      const rev = q.errors.find((e) => e.mistake.startsWith('Reversed only the cheques'));
      if (rev) {
        expect(/presented/.test(rev.why), `${id} ${seed}`).toBe(its.some((i) => i.type.startsWith('issued')));
        expect(/collected/.test(rev.why), `${id} ${seed}`).toBe(its.some((i) => i.type.startsWith('deposited')));
        br.add('timing-why');
      }
      br.add(/What is the balance as per the pass book/.test(q.prompt.text) ? 'ask-what' : 'ask-find');
      for (const i of its) br.add(i.type);
    }
    seen(br, ['ask-what', 'ask-find', 'timing-why', 'issued', 'deposited', 'charges', 'interest', 'direct', 'dividend', 'dishonoured', 'standing'], id);
  });

  it('cash book from pass book', () => {
    const id = 'A07.cash-book-from-pass-book';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>(id, seed);
      const s = readStart(q.prompt.text);
      const its = items(q);
      expect([s.book, s.bal > 0], `${id} ${seed}`).toEqual(['pass', true]);
      checkStartConvention(q, s.book, s.bal);
      const G = gOf(its);
      const E = gOf(its, ['cbError', 'bankError']);
      const T = gOf(its, ['timing']);
      expect(q.answer, `${id} ${seed}`).toBe(s.bal - G);
      checkNumericSlips(q, [
        [/^Used the directions of a cash-book start\.$/, s.bal + G],
        [/^Left out the errors\.$/, s.bal - G + E],
        [/^Left out the cheques not yet presented or not yet credited\.$/, s.bal - G + T],
        [/^Reversed the errors\.$/, s.bal - G + 2 * E],
      ], `${id} ${seed}`);
      for (const i of its) br.add(i.type);
      if (its.some((i) => i.cat === 'bankError')) br.add('bank-error');
    }
    seen(br, ['bank-error', 'issued', 'issuedPart', 'deposited', 'depositedPart', 'cashColumn', 'paymentWrong', 'receiptWrong', 'receiptsCasting', 'paymentsCasting', 'bankDebit', 'bankCredit', 'interest'], id);
  });

  it('overdraft as per pass book, from a cash book overdraft', () => {
    const id = 'A07.overdraft-pass-book';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>(id, seed);
      const s = readStart(q.prompt.text);
      const its = items(q);
      expect([s.book, s.bal < 0], `${id} ${seed}`).toEqual(['cash', true]);
      checkStartConvention(q, s.book, s.bal);
      expect(q.conventions, id).toContain('Give the overdraft as a positive amount in whole rupees.');
      const S = -s.bal;
      const T = gOf(its, ['timing']);
      const B = gOf(its, ['bank']);
      const pb = s.bal + T + B;
      expect(pb, `${id} ${seed}`).toBeLessThan(0);
      expect(q.answer, `${id} ${seed}`).toBe(-pb);
      checkNumericSlips(q, [
        [/^Worked the overdraft as if it were a favourable balance\.$/, S + T + B],
        [/^Left out the items found only in the pass book\.$/, S - T],
        [/^Left out the cheques not yet presented or not yet credited\.$/, S - B],
        [/^Reversed only the cheques not yet presented or credited\.$/, S + T - B],
      ], `${id} ${seed}`);
      const rev = q.errors.find((e) => e.mistake.startsWith('Reversed only the cheques'));
      if (rev) {
        expect(/presented/.test(rev.why), `${id} ${seed}`).toBe(its.some((i) => i.type.startsWith('issued')));
        expect(/collected/.test(rev.why), `${id} ${seed}`).toBe(its.some((i) => i.type.startsWith('deposited')));
      }
      // Interest on an overdraft, never interest allowed, in an overdraft case.
      expect(its.some((i) => i.type === 'interest'), `${id} ${seed}`).toBe(false);
      for (const i of its) br.add(i.type);
    }
    seen(br, ['issued', 'issuedPart', 'deposited', 'depositedPart', 'charges', 'odInterest', 'direct', 'dividend', 'dishonoured', 'standing'], id);
  });

  it('overdraft as per cash book, from a pass book overdraft', () => {
    const id = 'A07.overdraft-cash-book';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>(id, seed);
      const s = readStart(q.prompt.text);
      const its = items(q);
      expect([s.book, s.bal < 0], `${id} ${seed}`).toEqual(['pass', true]);
      checkStartConvention(q, s.book, s.bal);
      const S = -s.bal;
      const G = gOf(its);
      const E = gOf(its, ['cbError', 'bankError']);
      const T = gOf(its, ['timing']);
      const cb = s.bal - G;
      expect(cb, `${id} ${seed}`).toBeLessThan(0);
      expect(q.answer, `${id} ${seed}`).toBe(-cb);
      checkNumericSlips(q, [
        [/^Worked the overdraft as if it were a favourable balance\.$/, S - G],
        [/^Left out the errors\.$/, S + G - E],
        [/^Left out the cheques not yet presented or not yet credited\.$/, S + G - T],
        [/^Reversed the errors\.$/, S + G - 2 * E],
      ], `${id} ${seed}`);
      for (const i of its) br.add(i.type);
    }
    seen(br, ['issued', 'issuedPart', 'deposited', 'depositedPart', 'odInterest', 'cashColumn', 'paymentWrong', 'receiptWrong', 'receiptsCasting', 'paymentsCasting', 'bankDebit', 'bankCredit'], id);
  });

  it('adjusted cash book balance', () => {
    const id = 'A07.adjusted-cash-book-balance';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>(id, seed);
      const s = readStart(q.prompt.text);
      const its = items(q);
      expect([s.book, s.bal > 0], `${id} ${seed}`).toEqual(['cash', true]);
      checkStartConvention(q, s.book, s.bal);
      const adj = s.bal + sum(its.map(fix));
      expect(q.answer, `${id} ${seed}`).toBe(adj);
      const fixBank = sum(its.filter((i) => i.cat === 'bank').map(fix));
      const fixCb = sum(its.filter((i) => i.cat === 'cbError').map(fix));
      checkNumericSlips(q, [
        [/^Adjusted the cash book for every item, arriving at the pass book balance\.$/, s.bal + gOf(its)],
        [/^Corrected the bank’s error in the cash book\.$/, adj + gOf(its, ['bankError'])],
        [/^Left out the cash book’s own errors\.$/, s.bal + fixBank],
        [/^Entered the corrections on the wrong side\.$/, s.bal - fixBank - fixCb],
      ], `${id} ${seed}`);
      br.add(/brought up to date/.test(q.prompt.text) ? 'ask-up-to-date' : 'ask-adjusted');
      if (its.some((i) => i.cat === 'bankError')) br.add('bank-error');
      for (const i of its) br.add(i.type);
    }
    seen(br, ['ask-up-to-date', 'ask-adjusted', 'bank-error', 'cashColumn', 'paymentWrong', 'receiptWrong', 'receiptsCasting', 'paymentsCasting', 'interest', 'standing', 'dishonoured'], id);
  });

  it('cash book corrected for its own errors', () => {
    const id = 'A07.corrected-cash-book';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>(id, seed);
      const s = readStart(q.prompt.text);
      const its = items(q);
      expect([s.book, s.bal > 0], `${id} ${seed}`).toEqual(['cash', true]);
      expect(its.filter((i) => i.cat === 'bankError').length, `${id} ${seed}`).toBe(1);
      expect(its.filter((i) => i.cat === 'timing').length, `${id} ${seed}`).toBe(1);
      const F = sum(its.map(fix));
      expect(q.answer, `${id} ${seed}`).toBe(s.bal + F);
      checkNumericSlips(q, [
        [/^Corrected the bank’s error in the cash book as well\.$/, s.bal + F + gOf(its, ['bankError'])],
        [/^Corrected each error in the wrong direction\.$/, s.bal - F],
        [/^Also adjusted the timing difference\.$/, s.bal + F + gOf(its, ['timing'])],
        [/^Adjusted for every item, arriving at the pass book balance\.$/, s.bal + gOf(its)],
      ], `${id} ${seed}`);
      for (const i of its) br.add(i.type);
    }
    seen(br, ['cashColumn', 'paymentWrong', 'receiptWrong', 'receiptsCasting', 'paymentsCasting', 'bankDebit', 'bankCredit', 'issued', 'deposited'], id);
  });

  it('the missing figure', () => {
    const id = 'A07.missing-figure';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>(id, seed);
      const s = readStart(q.prompt.text);
      const its = items(q);
      const m = /On the same date the pass book showed a credit balance of ₹ ([\d,]+)\./.exec(q.prompt.text);
      expect(m, `${id} ${seed}`).not.toBeNull();
      const pb = Number((m?.[1] ?? '').replace(/,/g, ''));
      const hidden = its.filter((i) => i.unknown);
      expect(hidden.length, `${id} ${seed}`).toBe(1);
      const h = hidden[0] as It;
      const known = its.filter((i) => !i.unknown);
      const K = gOf(known);
      const Kt = gOf(known, ['timing']);
      const gap = pb - s.bal;
      // The hidden cheques fill the gap left: unpresented cheques raise the pass book, uncredited ones lower it.
      const x = h.type === 'issued' ? gap - K : K - gap;
      expect(q.prompt.text, `${id} ${seed}`).toContain(h.type === 'issued' ? 'Find the total of the cheques issued but not presented.' : 'Find the total of the cheques deposited but not credited.');
      expect(q.answer, `${id} ${seed}`).toBe(x);
      checkNumericSlips(q, [
        [/^Turned the known items the wrong way round\.$/, Math.abs(gap + K)],
        [/^Took the whole difference between the balances\.$/, Math.abs(gap)],
        [/^Used only the other timing difference\.$/, Math.abs(gap - Kt)],
        [/^Left out the other timing difference\.$/, Math.abs(gap - (K - Kt))],
      ], `${id} ${seed}`);
      br.add(`hidden-${h.type}`);
      for (const i of known) br.add(i.type);
    }
    seen(br, ['hidden-issued', 'hidden-deposited', 'issued', 'deposited', 'cashColumn', 'bankDebit', 'bankCredit', 'charges'], id);
  });
});

// ---------------------------------------------------------------- multiple choice built from balances

const optFav = (v: number) => rs(v);
const optKind = (v: number) => (v >= 0 ? `Favourable balance of ${rs(v)}` : `Overdraft of ${rs(-v)}`);

describe('A07 probe: one-item and side questions', () => {
  function oneItem(id: string, opts: { book?: Book; overdraft: boolean }, expectBr: string[]) {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>(id, seed);
      const s = readStart(q.prompt.text);
      const its = items(q);
      if (opts.book) expect(s.book, `${id} ${seed}`).toBe(opts.book);
      expect(s.bal < 0, `${id} ${seed}`).toBe(opts.overdraft);
      checkStartConvention(q, s.book, s.bal);
      const dir = s.book === 'cash' ? 1 : -1;
      const want = otherOf(s.book, s.bal, its);
      expect(Math.sign(want), `${id} ${seed}`).toBe(Math.sign(s.bal));
      const opt = opts.overdraft ? optKind : optFav;
      const at = (ds: number[]) => opt(s.bal + dir * sum(ds));
      let slips: [RegExp, string][];
      if (its.length === 2) {
        const [a, b] = its as [It, It];
        expect([a.cat, b.cat], `${id} ${seed}`).toEqual(['bank', 'bank']);
        const esc = (t: string) => t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        slips = [
          [/^Moved the balance the wrong way for both items\.$/, at([-g(a), -g(b)])],
          [new RegExp(`^Moved the balance the wrong way for the ${esc(LABEL[a.type])}\\.$`), at([-g(a), g(b)])],
          [new RegExp(`^Moved the balance the wrong way for the ${esc(LABEL[b.type])}\\.$`), at([g(a), -g(b)])],
          [new RegExp(`^Left out the ${esc(LABEL[a.type])}\\.$`), at([g(b)])],
          [new RegExp(`^Left out the ${esc(LABEL[b.type])}\\.$`), at([g(a)])],
        ];
        br.add('pair');
      } else {
        expect(its.length, `${id} ${seed}`).toBe(1);
        const it = its[0] as It;
        const [x = 0, y = 0] = rupeesIn(it.text);
        const sg = Math.sign(g(it));
        slips = [
          [/^Moved the balance in the wrong direction\.$/, at([-g(it)])],
          [/^Used all the cheques, not only those still outstanding\.$/, at([sg * x])],
          [/^Used the cheques already cleared instead of those outstanding\.$/, at([sg * y])],
          [/^Adjusted by the whole cheque instead of the difference\.$/, at([sg * x])],
          [/^Treated it as the bank’s error and left it out\.$/, at([0])],
        ];
        br.add(`single-${it.type}`);
      }
      checkMcqSlips(q, opt(want), slips, `${id} ${seed}`);
      br.add(`book-${s.book}`);
    }
    seen(br, expectBr, id);
  }

  it('one pair of bank items, from the cash book', () => {
    oneItem('A07.mcq-one-item-from-cash-book', { book: 'cash', overdraft: false }, ['pair', 'book-cash']);
  });

  it('one item, from the pass book', () => {
    oneItem('A07.mcq-one-item-from-pass-book', { book: 'pass', overdraft: false }, ['pair', 'single-issuedPart', 'single-depositedPart', 'single-paymentWrong', 'single-receiptWrong']);
  });

  it('one item with an overdraft, from either book', () => {
    oneItem('A07.mcq-one-item-overdraft', { overdraft: true }, ['book-cash', 'book-pass', 'single-issuedPart', 'single-depositedPart', 'single-paymentWrong', 'single-receiptWrong']);
  });

  it('which side the other book shows', () => {
    const id = 'A07.mcq-other-book-side';
    const br = new Set<string>();
    const side = (book: Book, v: number) => `${(book === 'cash') === v >= 0 ? 'Debit' : 'Credit'} balance of ${rs(Math.abs(v))}`;
    for (const seed of SEEDS) {
      const q = build<McqQuestion>(id, seed);
      const s = readStart(q.prompt.text);
      const its = items(q);
      checkStartConvention(q, s.book, s.bal);
      const target: Book = s.book === 'cash' ? 'pass' : 'cash';
      expect(q.prompt.text, id).toContain(`Which of these does the ${target === 'cash' ? 'bank column of the cash book' : 'pass book'} show on that date?`);
      const t = otherOf(s.book, s.bal, its);
      const rev = s.book === 'cash' ? s.bal - gOf(its) : s.bal + gOf(its);
      checkMcqSlips(q, side(target, t), [
        [/^Gave the (pass|cash) book the same side as the (cash|pass) book\.$/, side(s.book, t)],
        [/^Added and deducted the items the wrong way round\.$/, side(target, rev)],
        [/^Used the same side and turned the items the wrong way round\.$/, side(s.book, rev)],
      ], `${id} ${seed}`);
      // The explanation uses the right article.
      expect(q.explanation, id).not.toMatch(/\ba overdraft/);
      br.add(`${s.book}-${s.bal >= 0 ? 'fav' : 'od'}`);
    }
    seen(br, ['cash-fav', 'cash-od', 'pass-fav', 'pass-od'], id);
  });

  it('a result that changes sign', () => {
    const id = 'A07.mcq-sign-change';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>(id, seed);
      const s = readStart(q.prompt.text);
      const its = items(q);
      checkStartConvention(q, s.book, s.bal);
      const t = otherOf(s.book, s.bal, its);
      expect(Math.sign(t), `${id} ${seed}: the result crosses nil`).toBe(-Math.sign(s.bal));
      expect(Math.abs(t), `${id} ${seed}`).toBeGreaterThanOrEqual(3000);
      expect(Math.abs(s.bal), `${id} ${seed}`).toBeGreaterThanOrEqual(3000);
      // Neither kind of interest: it would tie the case to one side of nil.
      expect(its.some((i) => i.type === 'interest' || i.type === 'odInterest'), `${id} ${seed}`).toBe(false);
      const dir = s.book === 'cash' ? 1 : -1;
      const T = gOf(its, ['timing']);
      const B = gOf(its, ['bank']);
      checkMcqSlips(q, optKind(t), [
        [/^Kept the result (favourable|an overdraft) because the starting balance was (favourable|an overdraft)\.$/, optKind(-t)],
        [/^Added and deducted the items the wrong way round\.$/, optKind(s.bal - dir * (T + B))],
        [/^Left out the cheques not yet presented or not yet credited\.$/, optKind(s.bal + dir * B)],
        [/^Left out the items found only in the pass book\.$/, optKind(s.bal + dir * T)],
      ], `${id} ${seed}`);
      const key = q.errors.find((e) => e.key === true);
      expect(key?.mistake, id).toBe(t < 0 ? 'Kept the result favourable because the starting balance was favourable.' : 'Kept the result an overdraft because the starting balance was an overdraft.');
      expect(q.explanation, id).toContain(`shows ${t >= 0 ? 'a favourable balance' : 'an overdraft'} of ${rs(Math.abs(t))}.`);
      br.add(`${s.book}-${s.bal >= 0 ? 'fav-to-od' : 'od-to-fav'}`);
    }
    seen(br, ['cash-fav-to-od', 'cash-od-to-fav', 'pass-fav-to-od', 'pass-od-to-fav'], id);
  });
});

// ---------------------------------------------------------------- statements

describe('A07 probe: statements and adjusted cash books, row by row', () => {
  function statement(id: string, opts: { book?: Book; overdraft?: boolean; flip?: boolean }, expectBr: string[]) {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>(id, seed);
      const s = readStart(q.prompt.text);
      const its = items(q);
      if (opts.book) expect(s.book, `${id} ${seed}`).toBe(opts.book);
      if (opts.overdraft !== undefined) expect(s.bal < 0, `${id} ${seed}`).toBe(opts.overdraft);
      checkStartConvention(q, s.book, s.bal);
      expect(q.conventions, id).toContain(BRS_LAYOUT_TEXT);
      const t = checkBrs(q, { book: s.book, start: s.bal, listed: its, startLabel: `${resultLabel(s.book, s.bal >= 0)}`, startGiven: true, moveOf: g }, `${id} ${seed}`);
      expect(t, `${id} ${seed}`).toBe(otherOf(s.book, s.bal, its));
      const flipped = Math.sign(t) !== Math.sign(s.bal);
      expect(flipped, `${id} ${seed}: result sign`).toBe(opts.flip === true);
      const startFav = s.bal >= 0;
      checkBrsSlips(
        q,
        s.book,
        `${id} ${seed}`,
        opts.flip
          ? startFav
            ? /^Showed the result as a favourable balance because the starting balance was favourable\.$/
            : /^Showed the result as an overdraft because the starting balance was an overdraft\.$/
          : startFav
            ? /^Showed the result as an overdraft\.$/
            : /^Treated the overdraft as a favourable balance\.$/,
      );
      if (opts.flip) expect(q.errors.find((e) => e.key === true)?.value, id).toBe(q.answer[q.answer.length - 1]?.label);
      // Each overdraft case uses interest on the overdraft, each favourable one interest allowed.
      if (!opts.flip) expect(its.some((i) => i.type === (s.bal < 0 ? 'interest' : 'odInterest')), `${id} ${seed}`).toBe(false);
      br.add(`${s.book}-${startFav ? 'fav' : 'od'}`);
      br.add(/to find the figure as per/.test(q.prompt.text) ? 'task-find' : /shows a different figure/.test(q.prompt.text) ? 'task-different' : /Using the items below, reconcile/.test(q.prompt.text) ? 'task-reconcile' : 'task-other');
      for (const i of its) br.add(i.type);
    }
    expect(br.has('task-other'), id).toBe(false);
    seen(br, expectBr, id);
  }

  it('starter statement', () => {
    statement('A07.format-brs-starter', { book: 'cash', overdraft: false }, ['cash-fav', 'task-find', 'task-different', 'task-reconcile', 'issued', 'deposited', 'charges', 'interest', 'direct', 'dividend', 'dishonoured', 'standing']);
  });
  it('statement from the cash book', () => {
    statement('A07.format-brs-from-cash-book', { book: 'cash', overdraft: false }, ['cash-fav', 'issuedPart', 'depositedPart', 'cashColumn', 'paymentWrong', 'receiptWrong', 'receiptsCasting', 'paymentsCasting', 'bankDebit', 'bankCredit']);
  });
  it('statement from the pass book', () => {
    statement('A07.format-brs-from-pass-book', { book: 'pass', overdraft: false }, ['pass-fav', 'issuedPart', 'depositedPart', 'cashColumn', 'paymentWrong', 'receiptWrong', 'receiptsCasting', 'paymentsCasting', 'bankDebit', 'bankCredit']);
  });
  it('statement from a pass book overdraft', () => {
    statement('A07.format-brs-overdraft-pass-book', { book: 'pass', overdraft: true }, ['pass-od', 'odInterest', 'issuedPart', 'depositedPart', 'cashColumn', 'bankDebit', 'bankCredit']);
  });
  it('statement from a cash book overdraft', () => {
    statement('A07.format-brs-overdraft-cash-book', { book: 'cash', overdraft: true }, ['cash-od', 'odInterest', 'issuedPart', 'depositedPart', 'cashColumn', 'bankDebit', 'bankCredit']);
  });
  it('exam-size statement, either book and either balance', () => {
    statement('A07.format-brs-exam', {}, ['cash-fav', 'cash-od', 'pass-fav', 'pass-od', 'interest', 'odInterest', 'bankDebit', 'bankCredit']);
  });
  it('statement whose result changes sign', () => {
    statement('A07.format-brs-sign-change', { flip: true }, ['cash-fav', 'cash-od', 'pass-fav', 'pass-od', 'task-find', 'task-different', 'task-reconcile', 'cashColumn', 'bankDebit', 'bankCredit', 'dishonoured', 'standing']);
  });

  it('adjusted cash book', () => {
    const id = 'A07.format-adjusted-cash-book';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>(id, seed);
      const s = readStart(q.prompt.text);
      const its = items(q);
      expect(s.book, id).toBe('cash');
      checkStartConvention(q, s.book, s.bal, true);
      const adj = checkAcb(q, s.bal, its, `${id} ${seed}`);
      expect(Math.sign(adj), `${id} ${seed}`).toBe(Math.sign(s.bal));
      br.add(s.bal >= 0 ? 'fav' : 'od');
      br.add(/Before reconciling/.test(q.prompt.text) ? 'task-before' : 'task-prepare');
      for (const i of its) if (fix(i) !== 0) br.add(i.type);
    }
    seen(br, ['fav', 'od', 'task-before', 'task-prepare', 'charges', 'interest', 'odInterest', 'direct', 'dividend', 'dishonoured', 'standing', 'cashColumn', 'paymentWrong', 'receiptWrong', 'receiptsCasting', 'paymentsCasting'], id);
  });

  /** The statement after the adjusted cash book: starts from the adjusted balance, lists only timing items and bank errors. */
  function afterAdjustment(q: FormatQuestion, start: number, its: It[], label: string) {
    const adj = start + sum(its.map(fix));
    const listed = its.filter((i) => i.cat === 'timing' || i.cat === 'bankError');
    expect(q.conventions, label).toContain('Correct the cash book first for every item it must record or correct, then start the statement from that adjusted balance.');
    const t = checkBrs(q, { book: 'cash', start: adj, listed, startLabel: `${adj >= 0 ? 'Adjusted balance' : 'Adjusted overdraft'} as per Cash Book`, startGiven: false, moveOf: (i) => i.bank - i.truth }, label);
    expect(t, label).toBe(otherOf('cash', start, its));
    checkBrsSlips(q, 'cash', label, adj >= 0 ? /^Showed the result as an overdraft\.$/ : /^Treated the overdraft as a favourable balance\.$/);
    return adj;
  }

  it('statement after the adjusted cash book', () => {
    const id = 'A07.format-brs-after-adjustment';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>(id, seed);
      const s = readStart(q.prompt.text);
      const its = items(q);
      expect(s.book, id).toBe('cash');
      checkStartConvention(q, s.book, s.bal, true);
      afterAdjustment(q, s.bal, its, `${id} ${seed}`);
      br.add(s.bal >= 0 ? 'fav' : 'od');
      br.add(/The accountant first adjusts/.test(q.prompt.text) ? 'task-accountant' : 'task-correct');
      if (its.some((i) => i.cat === 'bankError')) br.add('bank-error');
    }
    seen(br, ['fav', 'od', 'task-accountant', 'task-correct', 'bank-error'], id);
  });

  it('set: adjusted cash book, then the statement', () => {
    const id = 'A07.set-adjusted-cash-book-and-brs';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>(id, seed);
      const s = readStart(q.prompt.text);
      const its = items(q);
      expect(s.book, id).toBe('cash');
      checkStartConvention(q, s.book, s.bal, true);
      expect(q.items.map((x) => [x.kind, x.marks]), id).toEqual([['format', 5], ['format', 5]]);
      expect(q.marks, id).toBe(10);
      const [a, b] = q.items as [FormatQuestion, FormatQuestion];
      const adj = checkAcb(a, s.bal, its, `${id} ${seed} (a)`);
      expect(afterAdjustment(b, s.bal, its, `${id} ${seed} (b)`), id).toBe(adj);
      expect(its.filter((i) => i.cat === 'bankError').length, id).toBe(1);
      br.add(s.bal >= 0 ? 'fav' : 'od');
      br.add(/received its pass book/.test(q.prompt.text) ? 'intro-received' : 'intro-does-not-agree');
    }
    seen(br, ['fav', 'od', 'intro-received', 'intro-does-not-agree'], id);
  });
});

// ---------------------------------------------------------------- theory

/** My own reading of each recognition description: does it make the pass book higher, and does the cash book record or correct it? */
const GENERIC_READ: [RegExp, number, boolean, string][] = [
  [/^Cheques issued but not yet presented for payment$/, 1, false, 'timing'],
  [/^Cheques deposited but not yet credited by the bank$/, -1, false, 'timing'],
  [/^Bank charges recorded only in the pass book$/, -1, true, 'bank'],
  [/^Interest on the bank balance credited only in the pass book$/, 1, true, 'bank'],
  [/^A customer’s payment made directly into the bank account$/, 1, true, 'bank'],
  [/^A dividend collected and credited by the bank$/, 1, true, 'bank'],
  [/^A cheque deposited earlier and now dishonoured$/, -1, true, 'bank'],
  [/^An insurance premium paid by the bank under a standing instruction$/, -1, true, 'bank'],
  [/^Interest on the overdraft debited by the bank$/, -1, true, 'bank'],
  [/^A cheque deposited but entered in the cash column of the cash book$/, 1, true, 'cb'],
  [/^Overcasting of the receipts \(debit\) side of the bank column$/, -1, true, 'cb'],
  [/^Undercasting of the receipts \(debit\) side of the bank column$/, 1, true, 'cb'],
  [/^Overcasting of the payments \(credit\) side of the bank column$/, 1, true, 'cb'],
  [/^Undercasting of the payments \(credit\) side of the bank column$/, -1, true, 'cb'],
  [/^A cheque of another customer wrongly debited by the bank$/, -1, false, 'bankError'],
  [/^An amount wrongly credited by the bank$/, 1, false, 'bankError'],
];
function generic(text: string) {
  const r = GENERIC_READ.find(([re]) => re.test(text));
  if (!r) throw new Error(`probe cannot read option: ${text}`);
  return { up: r[1], fixes: r[2], key: r[0].source };
}

/** True/false statements by hand: [pattern, truth]. */
const TF_TRUTH: Record<string, [RegExp, boolean][]> = {
  'A07.tf-mirror-entries': [
    [/the bank column of its cash book is debited and the bank credits the firm’s account in the pass book\.$/, true],
    [/the bank column of its cash book and the firm’s account in the pass book are both debited\.$/, false],
    [/^A debit balance in the pass book of .+ means the firm has an overdraft\.$/, true],
    [/^A debit balance in the pass book of .+ means the firm has money lying in the bank\.$/, false],
    [/^A credit balance in the bank column of the cash book of .+ means the firm has an overdraft\.$/, true],
    [/^A credit balance in the bank column of the cash book of .+ means the firm has money lying in the bank\.$/, false],
    [/is credited in its cash book on the day it is issued, but the bank debits the account only when the cheque is presented for payment\.$/, true],
    [/is debited by the bank on the day the firm writes it, before it is presented for payment\.$/, false],
    [/is a copy of the firm’s account in the bank’s books, so its entries mirror those in the bank column of the cash book\.$/, true],
    [/is written up from the firm’s side, so its entries are on the same side as those in the bank column of the cash book\.$/, false],
  ],
  'A07.tf-timing-or-error': [
    [/but not presented by 31 March are a timing difference, so the cash book needs no correction for them\.$/, true],
    [/but not presented by 31 March are an error in the cash book and must be corrected there\.$/, false],
    [/by the bank is put right by the bank, and the firm makes no entry for it in the cash book\.$/, true],
    [/by the bank must be credited in the bank column of the firm’s cash book\.$/, false],
    [/in the cash column instead of the bank column, the bank balance in the cash book is understated\.$/, true],
    [/in the cash column instead of the bank column, the bank balance in the cash book is overstated\.$/, false],
    [/^Overcasting the receipts side .+ makes the cash book balance higher than it should be\.$/, true],
    [/^Overcasting the receipts side .+ makes the cash book balance lower than it should be\.$/, false],
    [/^Undercasting the payments side .+ makes the cash book balance higher than it should be\.$/, true],
    [/^Undercasting the payments side .+ makes the cash book balance lower than it should be\.$/, false],
  ],
  'A07.tf-adjusted-cash-book': [
    [/bank charges shown only in the pass book are entered on the credit side of the bank column\.$/, true],
    [/bank charges shown only in the pass book are entered on the debit side of the bank column\.$/, false],
    [/interest credited by the bank is entered on the debit side of the bank column\.$/, true],
    [/interest credited by the bank is entered on the credit side of the bank column\.$/, false],
    [/later dishonoured, shown so far only in the pass book, is entered on the credit side of the adjusted cash book\.$/, true],
    [/later dishonoured, shown so far only in the pass book, is entered on the debit side of the adjusted cash book\.$/, false],
    [/but not yet presented are left out of the adjusted cash book and shown in the bank reconciliation statement\.$/, true],
    [/but not yet presented are entered in the adjusted cash book\.$/, false],
    [/a bank reconciliation statement is still needed for the timing differences and the bank’s own errors\.$/, true],
    [/no bank reconciliation statement is needed because the two balances now agree\.$/, false],
  ],
};

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const statementOf = (q: TfQuestion) => {
  expect(q.prompt.text.startsWith(`${TF_ASK}\n\n`), q.id).toBe(true);
  return q.prompt.text.slice(TF_ASK.length + 2);
};
function checkTfShape(q: TfQuestion, label: string) {
  expect(q.marks, label).toBe(2);
  expect(q.errors.length, label).toBe(1);
  expect(q.errors[0]?.value, label).toBe(!q.answer);
  expect(q.errors[0]?.key, label).toBe(true);
  expect(q.explanation, label).toBe(`${q.answer ? 'True' : 'False'}. ${q.reason}`);
}

describe('A07 probe: true/false, recognition, entry and long answers', () => {
  for (const id of Object.keys(TF_TRUTH)) {
    it(`${id}: every statement judged by hand`, () => {
      const br = new Set<string>();
      const table = TF_TRUTH[id] ?? [];
      for (const seed of SEEDS) {
        const q = build<TfQuestion>(id, seed);
        checkTfShape(q, `${id} ${seed}`);
        const st = statementOf(q);
        const hit = table.findIndex(([re]) => re.test(st));
        expect(hit, `${id} ${seed}: unread statement ${st}`).toBeGreaterThanOrEqual(0);
        expect(q.answer, `${id} ${seed}: ${st}`).toBe(table[hit]?.[1]);
        br.add(String(hit));
      }
      seen(br, table.map((_, i) => String(i)), id);
    });
  }

  it('A07.tf-balance-meaning: the side and the meaning of a balance', () => {
    const id = 'A07.tf-balance-meaning';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<TfQuestion>(id, seed);
      checkTfShape(q, `${id} ${seed}`);
      const st = statementOf(q);
      let m = /^On 31 March (the bank column of the cash book|the pass book) of .+ shows a (debit|credit) balance of ₹ [\d,]+\. If the two books have no differences, (the bank column of the cash book|the pass book) shows a (debit|credit) balance of ₹ [\d,]+ on the same date\.$/.exec(st);
      if (m) {
        expect(m[1], id).not.toBe(m[3]);
        const [a1, a2] = rupeesIn(st);
        expect(a1, id).toBe(a2);
        // The other book shows the same balance on the opposite side.
        expect(q.answer, `${id} ${seed}`).toBe(m[2] !== m[4]);
        br.add(`mirror-${m[1]?.includes('cash') ? 'cash' : 'pass'}-${m[2]}-${q.answer}`);
        continue;
      }
      m = /^(The bank column of the cash book|The pass book) of .+ shows a (debit|credit) balance of ₹ [\d,]+\. This means (the bank owes the firm|the firm owes the bank) ₹ [\d,]+\.$/.exec(st);
      expect(m, `${id} ${seed}: ${st}`).not.toBeNull();
      const cash = m?.[1]?.includes('cash') === true;
      const favourable = cash === (m?.[2] === 'debit');
      expect(q.answer, `${id} ${seed}`).toBe(favourable === (m?.[3] === 'the bank owes the firm'));
      br.add(`meaning-${cash ? 'cash' : 'pass'}-${m?.[2]}-${q.answer}`);
    }
    const all: string[] = [];
    for (const kind of ['mirror', 'meaning']) for (const b of ['cash', 'pass']) for (const s of ['debit', 'credit']) for (const v of ['true', 'false']) all.push(`${kind}-${b}-${s}-${v}`);
    seen(br, all, id);
  });

  it('A07.tf-direction: the claimed figure in the other book', () => {
    const id = 'A07.tf-direction';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<TfQuestion>(id, seed);
      checkTfShape(q, `${id} ${seed}`);
      const s = readStart(q.prompt.text);
      const its = items(q);
      expect(its.length, id).toBe(1);
      const m = /Therefore the (bank column of the cash book|pass book) shows a (debit|credit) balance( \(overdraft\))? of ₹ ([\d,]+)\.$/.exec(q.prompt.text);
      expect(m, `${id} ${seed}`).not.toBeNull();
      const book: Book = m?.[1] === 'pass book' ? 'pass' : 'cash';
      expect(book, id).not.toBe(s.book);
      const amount = Number((m?.[4] ?? '').replace(/,/g, ''));
      const fav = (book === 'cash') === (m?.[2] === 'debit');
      expect(m?.[3] === undefined, id).toBe(fav);
      const truth = otherOf(s.book, s.bal, its);
      expect(q.answer, `${id} ${seed}`).toBe((fav ? amount : -amount) === truth);
      expect(q.reason, id).toContain(`shows ${truth >= 0 ? 'a favourable balance' : 'an overdraft'} of ${rs(Math.abs(truth))}.`);
      if (!q.answer) {
        // The false figure is the item turned the wrong way.
        expect(fav ? amount : -amount, `${id} ${seed}`).toBe(s.book === 'cash' ? s.bal - gOf(its) : s.bal + gOf(its));
      }
      br.add(`${s.book}-${s.bal >= 0 ? 'fav' : 'od'}-${q.answer}`);
      br.add((its[0] as It).type);
    }
    seen(br, ['cash-fav-true', 'cash-fav-false', 'cash-od-true', 'cash-od-false', 'pass-fav-true', 'pass-fav-false', 'pass-od-true', 'pass-od-false', 'issued', 'deposited', 'charges', 'direct', 'dishonoured', 'standing', 'cashColumn', 'bankDebit', 'bankCredit', 'interest', 'odInterest'], id);
  });

  it('A07.mcq-pick-the-item: only the right option moves the balance the asked way', () => {
    const id = 'A07.mcq-pick-the-item';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>(id, seed);
      const m = /starting from the favourable balance as per the (cash book|pass book)\. Which of these items is (added|deducted) to arrive at the balance as per the (cash book|pass book)\?$/.exec(q.prompt.text);
      expect(m, `${id} ${seed}`).not.toBeNull();
      expect(m?.[1], id).not.toBe(m?.[3]);
      const dir = m?.[1] === 'cash book' ? 1 : -1;
      const want = m?.[2] === 'added' ? 1 : -1;
      const p = mcqParts(q);
      expect(dir * generic(p.answer).up, `${id} ${seed}: ${p.answer}`).toBe(want);
      for (const w of p.wrong) {
        expect(dir * generic(w.text).up, `${id} ${seed}: ${w.text}`).toBe(-want);
        expect(w.mistake, id).toBe(`Chose an item that is ${want > 0 ? 'deducted' : 'added'}.`);
      }
      expect(q.errors.some((e) => e.key === true), id).toBe(true);
      br.add(`${m?.[1]}-${m?.[2]}`);
      br.add(generic(p.answer).key);
    }
    seen(br, ['cash book-added', 'cash book-deducted', 'pass book-added', 'pass book-deducted'], id);
    expect(GENERIC_READ.filter(([re]) => br.has(re.source)).length, `${id}: right answers seen`).toBeGreaterThanOrEqual(14);
  });

  it('A07.mcq-nature-of-difference: the kind of difference by hand', () => {
    const id = 'A07.mcq-nature-of-difference';
    const br = new Set<string>();
    const NAT: Record<Cat, string> = { timing: 'A timing difference', bank: 'An item recorded by the bank but not yet in the cash book', cbError: 'An error in the cash book', bankError: 'An error made by the bank' };
    const KEY: Record<Cat, Cat> = { timing: 'cbError', bank: 'timing', cbError: 'bankError', bankError: 'cbError' };
    for (const seed of SEEDS) {
      const q = build<McqQuestion>(id, seed);
      const it = items(q)[0] as It;
      const p = mcqParts(q);
      expect(p.answer, `${id} ${seed}: ${it.text}`).toBe(NAT[it.cat]);
      expect(new Set(q.options.map((o) => o.text)), id).toEqual(new Set(Object.values(NAT)));
      expect(p.wrong.find((w) => w.key)?.text, id).toBe(NAT[KEY[it.cat]]);
      br.add(it.cat);
      br.add(it.type);
    }
    seen(br, ['timing', 'bank', 'cbError', 'bankError', 'issued', 'issuedPart', 'deposited', 'depositedPart', 'cashColumn', 'paymentWrong', 'receiptWrong', 'receiptsCasting', 'paymentsCasting', 'bankDebit', 'bankCredit', 'dividend', 'standing'], id);
  });

  it('A07.mcq-adjusted-cash-book-item: in or out of the adjusted cash book', () => {
    const id = 'A07.mcq-adjusted-cash-book-item';
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>(id, seed);
      const entered = !q.prompt.text.includes('is not entered');
      const p = mcqParts(q);
      expect(generic(p.answer).fixes, `${id} ${seed}: ${p.answer}`).toBe(entered);
      for (const w of p.wrong) expect(generic(w.text).fixes, `${id} ${seed}: ${w.text}`).toBe(!entered);
      br.add(entered ? 'ask-entered' : 'ask-not-entered');
      br.add(generic(p.answer).key);
    }
    seen(br, ['ask-entered', 'ask-not-entered'], id);
    expect(GENERIC_READ.filter(([re]) => br.has(re.source)).length, `${id}: right answers seen`).toBeGreaterThanOrEqual(15);
  });

  it('A07.entry-pass-book-item: the entry by hand', () => {
    const id = 'A07.entry-pass-book-item';
    const br = new Set<string>();
    const L = (account: string, side: 'dr' | 'cr', amount: number): EntryLine => ({ account, side, amount });
    const key = (ls: EntryLine[]) => ls.map((l) => `${l.account}|${l.side}|${l.amount}`).sort().join(';');
    for (const seed of SEEDS) {
      const q = build<EntryQuestion>(id, seed);
      const it = items(q)[0] as It;
      const text = it.text;
      const a = it.amount;
      const customer = /(?:from|received from) (.+?)(?:,| by bank transfer)/.exec(text)?.[1] ?? /^(.+?) paid ₹/.exec(text)?.[1];
      let want: EntryLine[];
      switch (it.type) {
        case 'charges':
          want = [L('Bank Charges A/c', 'dr', a), L('Bank A/c', 'cr', a)];
          break;
        case 'interest':
          want = [L('Bank A/c', 'dr', a), L('Interest Received A/c', 'cr', a)];
          break;
        case 'dividend':
          want = [L('Bank A/c', 'dr', a), L('Dividend Received A/c', 'cr', a)];
          break;
        case 'direct':
          want = [L('Bank A/c', 'dr', a), L(`${customer} A/c`, 'cr', a)];
          break;
        case 'dishonoured':
          want = [L(`${customer} A/c`, 'dr', a), L('Bank A/c', 'cr', a)];
          break;
        case 'standing': {
          const head = /insurance premium/.test(text) ? 'Insurance Premium' : /telephone bill/.test(text) ? 'Telephone Expenses' : 'Electricity Expenses';
          want = [L(`${head} A/c`, 'dr', a), L('Bank A/c', 'cr', a)];
          break;
        }
        default:
          throw new Error(`unexpected entry item ${text}`);
      }
      expect(key(q.answer), `${id} ${seed}: ${text}`).toBe(key(want));
      for (const l of q.answer) expect(q.accounts, id).toContain(l.account);
      const flip = want.map((l) => ({ ...l, side: l.side === 'dr' ? ('cr' as const) : ('dr' as const) }));
      const cash = want.map((l) => (l.account === 'Bank A/c' ? { ...l, account: 'Cash A/c' } : l));
      checkSlips<EntryLine[]>(
        q.errors,
        [
          [/^Reversed the entry\.$/, flip],
          [/^Used the cash account instead of the bank account\.$/, cash],
          [/^Treated the deposit as a fresh sale\.$/, [L('Bank A/c', 'dr', a), L('Sales A/c', 'cr', a)]],
          [/^Wrote the amount off as a bad debt at once\.$/, [L('Bad Debts A/c', 'dr', a), L('Bank A/c', 'cr', a)]],
        ],
        `${id} ${seed}`,
        (x, y) => key(x) === key(y),
      );
      expect(q.errors.find((e) => e.key === true)?.mistake, id).toBe('Reversed the entry.');
      if (it.type === 'dishonoured') expect(q.errors.some((e) => /bad debt/.test(e.mistake)), id).toBe(true);
      br.add(it.type === 'standing' ? `standing-${want[0]?.account}` : it.type);
    }
    seen(br, ['charges', 'interest', 'dividend', 'direct', 'dishonoured', 'standing-Insurance Premium A/c', 'standing-Telephone Expenses A/c', 'standing-Electricity Expenses A/c'], id);
  });

  it('long answers: four one-mark steps that add to the marks', () => {
    for (const id of ['A07.long-reasons-for-difference', 'A07.long-purpose-of-brs', 'A07.long-adjusted-cash-book']) {
      const prompts = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<LongQuestion>(id, seed);
        expect(q.steps.length, id).toBe(4);
        expect(q.steps.every((s) => s.marks === 1), id).toBe(true);
        expect(sum(q.steps.map((s) => s.marks)), id).toBe(q.marks);
        prompts.add(q.prompt.text.replace(/of .+?(,|\?|\.| with| prepares| reconciles| should)/, 'of X$1'));
      }
      expect(prompts.size, `${id}: wordings`).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('A07 probe coverage', () => {
  it('probed every template', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });

  it('read every item wording a question can print', () => {
    const all = [
      'issued:dated', 'issued:week', 'issued:unknown', 'deposited:dated', 'deposited:last-day', 'deposited:unknown',
      'issuedPart:one', 'depositedPart:one', 'charges:shows', 'charges:quarter', 'interest:credited', 'interest:allowed',
      'odInterest:one', 'direct:directly', 'direct:transfer', 'dividend:one', 'dishonoured:one',
      'standing:an insurance premium', 'standing:a telephone bill', 'standing:an electricity bill', 'cashColumn:one',
      'paymentWrong:higher', 'paymentWrong:lower', 'receiptWrong:higher', 'receiptWrong:lower',
      'receiptsCasting:over', 'receiptsCasting:under', 'paymentsCasting:over', 'paymentsCasting:under', 'bankDebit:one', 'bankCredit:one',
    ];
    for (const w of all) expect(wordings.has(w), `wording ${w} never read`).toBe(true);
  });
});
