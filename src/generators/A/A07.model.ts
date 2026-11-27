/**
 * The A07 case model (the generator's route): the items that make a cash book and a pass book
 * disagree, how each one moves the pass book balance against the cash book balance, the item texts
 * printed in a question, and the rows of a bank reconciliation statement and of an adjusted cash book.
 *
 * Sign convention used throughout: a favourable balance is positive and an overdraft negative, in both
 * books. `d` of an item is what it adds to the pass book balance compared with the cash book balance.
 * The checking route in A07.check.ts reads the printed question back and works from what each book
 * actually recorded instead.
 */
import type { FormatRow, RichText } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Rng } from '../rng';
import { pickCustomer, pickFirm, pickSupplier, pickYear, rupees, statementDate, sumOf, type Firm } from './A07.shared';

export type ItemKind =
  | 'issued'
  | 'issuedPart'
  | 'deposited'
  | 'depositedPart'
  | 'charges'
  | 'interest'
  | 'direct'
  | 'dividend'
  | 'dishonoured'
  | 'standing'
  | 'odInterest'
  | 'cashColumn'
  | 'paymentOver'
  | 'paymentUnder'
  | 'receiptOver'
  | 'receiptUnder'
  | 'debitOver'
  | 'debitUnder'
  | 'creditOver'
  | 'creditUnder'
  | 'bankDebit'
  | 'bankCredit';

/** timing: both books will agree in time; bank: recorded by the bank, not yet in the cash book; cbError and bankError: mistakes. */
export type Category = 'timing' | 'bank' | 'cbError' | 'bankError';

/** Direction (+1: the pass book is higher than the cash book by the amount) and category of each kind. */
export const EFFECT: Record<ItemKind, { e: 1 | -1; cat: Category }> = {
  issued: { e: 1, cat: 'timing' },
  issuedPart: { e: 1, cat: 'timing' },
  deposited: { e: -1, cat: 'timing' },
  depositedPart: { e: -1, cat: 'timing' },
  charges: { e: -1, cat: 'bank' },
  interest: { e: 1, cat: 'bank' },
  direct: { e: 1, cat: 'bank' },
  dividend: { e: 1, cat: 'bank' },
  dishonoured: { e: -1, cat: 'bank' },
  standing: { e: -1, cat: 'bank' },
  odInterest: { e: -1, cat: 'bank' },
  cashColumn: { e: 1, cat: 'cbError' },
  paymentOver: { e: 1, cat: 'cbError' },
  paymentUnder: { e: -1, cat: 'cbError' },
  receiptOver: { e: -1, cat: 'cbError' },
  receiptUnder: { e: 1, cat: 'cbError' },
  debitOver: { e: -1, cat: 'cbError' },
  debitUnder: { e: 1, cat: 'cbError' },
  creditOver: { e: 1, cat: 'cbError' },
  creditUnder: { e: -1, cat: 'cbError' },
  bankDebit: { e: -1, cat: 'bankError' },
  bankCredit: { e: 1, cat: 'bankError' },
};

/** Item kinds that are corrected in the cash book before a statement is drawn up. */
export const adjustsCashBook = (k: ItemKind) => EFFECT[k].cat === 'bank' || EFFECT[k].cat === 'cbError';

/** Neutral row labels for the statement (the column, not the label, carries the direction). */
export const BRS_LABEL: Record<ItemKind, string> = {
  issued: 'Cheques issued but not presented',
  issuedPart: 'Cheques issued but not presented',
  deposited: 'Cheques deposited but not credited',
  depositedPart: 'Cheques deposited but not credited',
  charges: 'Bank charges not in the cash book',
  interest: 'Interest credited by the bank',
  direct: 'Direct deposit by a customer',
  dividend: 'Dividend collected by the bank',
  dishonoured: 'Cheque dishonoured',
  standing: 'Payment under standing instruction',
  odInterest: 'Interest on overdraft debited by the bank',
  cashColumn: 'Cheque entered in the cash column',
  paymentOver: 'Cheque issued recorded at a wrong amount',
  paymentUnder: 'Cheque issued recorded at a wrong amount',
  receiptOver: 'Cheque deposited recorded at a wrong amount',
  receiptUnder: 'Cheque deposited recorded at a wrong amount',
  debitOver: 'Casting error on the receipts side',
  debitUnder: 'Casting error on the receipts side',
  creditOver: 'Casting error on the payments side',
  creditUnder: 'Casting error on the payments side',
  bankDebit: 'Wrong debit by the bank',
  bankCredit: 'Wrong credit by the bank',
};

/** What a bank pays under a standing instruction, with the account it is charged to. */
export const STANDING = [
  { what: 'an insurance premium', head: 'Insurance Premium' },
  { what: 'a telephone bill', head: 'Telephone Expenses' },
  { what: 'an electricity bill', head: 'Electricity Expenses' },
] as const;

/** Adjusted cash book label of an item that is corrected in the cash book ('To' on the debit side, 'By' on the credit side). */
export function acbLabel(kind: ItemKind, standingHead = 'Insurance Premium'): string {
  switch (kind) {
    case 'charges':
      return 'By Bank Charges';
    case 'interest':
      return 'To Interest';
    case 'direct':
      return 'To Debtor (direct deposit)';
    case 'dividend':
      return 'To Dividend';
    case 'dishonoured':
      return 'By Debtor (cheque dishonoured)';
    case 'standing':
      return `By ${standingHead}`;
    case 'odInterest':
      return 'By Interest on Overdraft';
    case 'cashColumn':
      return 'To Cheque entered in cash column';
    case 'paymentOver':
      return 'To Cheque issued recorded at a higher amount';
    case 'paymentUnder':
      return 'By Cheque issued recorded at a lower amount';
    case 'receiptOver':
      return 'By Cheque deposited recorded at a higher amount';
    case 'receiptUnder':
      return 'To Cheque deposited recorded at a lower amount';
    case 'debitOver':
      return 'By Overcasting of receipts side';
    case 'debitUnder':
      return 'To Undercasting of receipts side';
    case 'creditOver':
      return 'To Overcasting of payments side';
    case 'creditUnder':
      return 'By Undercasting of payments side';
    default:
      return '';
  }
}

/** The same label on the other side of the account: a wrong-side distractor. */
export const mirrorLabel = (label: string) => (label.startsWith('To ') ? `By ${label.slice(3)}` : label.startsWith('By ') ? `To ${label.slice(3)}` : label);

/** Short descriptions without amounts, for recognition questions. */
export const GENERIC: Partial<Record<ItemKind, string>> = {
  issued: 'Cheques issued but not yet presented for payment',
  deposited: 'Cheques deposited but not yet credited by the bank',
  charges: 'Bank charges recorded only in the pass book',
  interest: 'Interest on the bank balance credited only in the pass book',
  direct: 'A customer’s payment made directly into the bank account',
  dividend: 'A dividend collected and credited by the bank',
  dishonoured: 'A cheque deposited earlier and now dishonoured',
  standing: 'An insurance premium paid by the bank under a standing instruction',
  odInterest: 'Interest on the overdraft debited by the bank',
  cashColumn: 'A cheque deposited but entered in the cash column of the cash book',
  debitOver: 'Overcasting of the receipts (debit) side of the bank column',
  debitUnder: 'Undercasting of the receipts (debit) side of the bank column',
  creditOver: 'Overcasting of the payments (credit) side of the bank column',
  creditUnder: 'Undercasting of the payments (credit) side of the bank column',
  bankDebit: 'A cheque of another customer wrongly debited by the bank',
  bankCredit: 'An amount wrongly credited by the bank',
};

// ---------------------------------------------------------------- items

export interface Item {
  kind: ItemKind;
  /** The difference the item makes, always positive. */
  amount: number;
  /** The text printed in the question. */
  text: string;
  /** Statement label. */
  label: string;
  /** Adjusted cash book label; empty for items that are not corrected in the cash book. */
  acb: string;
}

/** Swap the hundreds and tens digits of a whole number: 4560 becomes 4650. Null when they are the same. */
export function transpose(n: number): number | null {
  const h = Math.floor(n / 100) % 10;
  const t = Math.floor(n / 10) % 10;
  if (h === t) return null;
  return n - h * 100 - t * 10 + t * 100 + h * 10;
}

const day = (rng: Rng) => rng.int(20, 30);
const aprilDay = (rng: Rng) => rng.int(2, 6);

/** Build one item of `kind`; `unknown` prints a timing item without its amount (find-the-missing-figure). */
export function makeItem(rng: Rng, kind: ItemKind, unknown = false): Item | null {
  const label = BRS_LABEL[kind];
  const done = (amount: number, text: string, standingHead?: string): Item => ({
    kind,
    amount,
    text,
    label,
    acb: adjustsCashBook(kind) ? acbLabel(kind, standingHead) : '',
  });
  switch (kind) {
    case 'issued': {
      if (unknown) return done(0, 'Some cheques issued in March had not been presented for payment by 31 March; their total is not recorded.');
      const a = rng.step(1500, 40000, 10);
      return rng.bool()
        ? done(a, `A cheque of ${rupees(a)} issued to ${pickSupplier(rng)} on ${day(rng)} March was presented for payment only on ${aprilDay(rng)} April.`)
        : done(a, `Cheques of ${rupees(a)} issued to suppliers in the last week of March had not been presented for payment by 31 March.`);
    }
    case 'deposited': {
      if (unknown) return done(0, 'Some cheques paid into the bank in March had not been credited by the bank by 31 March; their total is not recorded.');
      const a = rng.step(1500, 40000, 10);
      return rng.bool()
        ? done(a, `A cheque of ${rupees(a)} received from ${pickCustomer(rng)} and deposited on ${day(rng)} March was credited by the bank only on ${aprilDay(rng)} April.`)
        : done(a, `Cheques of ${rupees(a)} paid into the bank on 31 March had not yet been collected and credited by the bank.`);
    }
    case 'issuedPart': {
      const x = rng.step(12000, 60000, 100);
      const y = rng.step(Math.round(x * 0.3), Math.round(x * 0.8), 100);
      if (y <= 0 || y >= x) return null;
      return done(x - y, `Cheques of ${rupees(x)} were issued in March, of which cheques of ${rupees(y)} were presented for payment by 31 March.`);
    }
    case 'depositedPart': {
      const x = rng.step(12000, 60000, 100);
      const y = rng.step(Math.round(x * 0.3), Math.round(x * 0.8), 100);
      if (y <= 0 || y >= x) return null;
      return done(x - y, `Cheques of ${rupees(x)} were deposited in March, of which cheques of ${rupees(y)} were collected and credited by the bank by 31 March.`);
    }
    case 'charges': {
      const a = rng.step(150, 1500, 10);
      return rng.bool()
        ? done(a, `The pass book shows bank charges of ${rupees(a)} not yet entered in the cash book.`)
        : done(a, `The bank debited ${rupees(a)} as charges for the quarter; the firm learnt of it only from the pass book.`);
    }
    case 'interest': {
      const a = rng.step(300, 4000, 10);
      return rng.bool()
        ? done(a, `Interest of ${rupees(a)} on the bank balance was credited in the pass book but not entered in the cash book.`)
        : done(a, `The bank allowed interest of ${rupees(a)} on the balance, which appears only in the pass book.`);
    }
    case 'direct': {
      const a = rng.step(2000, 30000, 10);
      const c = pickCustomer(rng);
      return rng.bool()
        ? done(a, `${c} paid ${rupees(a)} directly into the firm’s bank account; the cash book does not show it.`)
        : done(a, `An amount of ${rupees(a)} received from ${c} by bank transfer appears only in the pass book.`);
    }
    case 'dividend': {
      const a = rng.step(1000, 15000, 50);
      return done(a, `The bank collected a dividend of ${rupees(a)} on the firm’s investments and credited it; no entry was made in the cash book.`);
    }
    case 'dishonoured': {
      const a = rng.step(2000, 25000, 10);
      return done(a, `A cheque of ${rupees(a)} from ${pickCustomer(rng)}, deposited and entered in the cash book, was dishonoured; only the pass book records the dishonour.`);
    }
    case 'standing': {
      const a = rng.step(1000, 12000, 10);
      const s = rng.pick(STANDING);
      return done(a, `Under a standing instruction the bank paid ${s.what} of ${rupees(a)}; it is not entered in the cash book.`, s.head);
    }
    case 'odInterest': {
      const a = rng.step(500, 6000, 10);
      return done(a, `The bank debited interest of ${rupees(a)} on the overdraft; it is not entered in the cash book.`);
    }
    case 'cashColumn': {
      const a = rng.step(1000, 20000, 10);
      return done(a, `A cheque of ${rupees(a)} received from ${pickCustomer(rng)} was deposited in the bank but entered in the cash column of the cash book.`);
    }
    case 'paymentOver':
    case 'paymentUnder':
    case 'receiptOver':
    case 'receiptUnder': {
      const drawn = rng.int(1000, 49999);
      const swapped = transpose(drawn);
      if (swapped === null) return null;
      // x is the true amount, y the amount entered: entered higher for the 'Over' kinds.
      const want = kind === 'paymentOver' || kind === 'receiptOver';
      const [x, y] = swapped > drawn === want ? [drawn, swapped] : [swapped, drawn];
      const payment = kind.startsWith('payment');
      const text = payment
        ? `A cheque of ${rupees(x)} issued to ${pickSupplier(rng)} was entered in the cash book as ${rupees(y)}; the bank paid ${rupees(x)}.`
        : `A cheque of ${rupees(x)} from ${pickCustomer(rng)} was entered in the cash book as ${rupees(y)}; the bank collected ${rupees(x)}.`;
      return done(Math.abs(y - x), text);
    }
    case 'debitOver':
    case 'debitUnder':
    case 'creditOver':
    case 'creditUnder': {
      const a = rng.pick([100, 200, 500, 1000, 2000, 5000]);
      const side = kind.startsWith('debit') ? 'receipts (debit)' : 'payments (credit)';
      const how = kind.endsWith('Over') ? 'overcast' : 'undercast';
      return done(a, `The ${side} side of the bank column of the cash book was ${how} by ${rupees(a)}.`);
    }
    case 'bankDebit': {
      const a = rng.step(1000, 15000, 10);
      return done(a, `The bank wrongly debited the firm’s account with a cheque of ${rupees(a)} drawn by another customer.`);
    }
    case 'bankCredit': {
      const a = rng.step(1000, 15000, 10);
      return done(a, `The bank wrongly credited the firm’s account with ${rupees(a)} belonging to another customer.`);
    }
  }
}

/** Build one item of `kind`, retrying a few draws (the wrong-amount kinds need a transposition in the right direction). */
export function makeItemRetry(rng: Rng, kind: ItemKind): Item | null {
  for (let i = 0; i < 8; i++) {
    const item = makeItem(rng, kind);
    if (item !== null) return item;
  }
  return null;
}

/** Why the item makes the pass book balance higher or lower than the cash book balance. */
export const WHY: Record<ItemKind, string> = {
  issued: 'The cash book has already deducted these cheques, but the bank pays them only when they are presented, so the pass book balance is higher.',
  issuedPart: 'The cash book has already deducted all the cheques, but the bank has paid only those presented, so the pass book balance is higher by the rest.',
  deposited: 'The cash book has already added these cheques, but the bank credits them only when they are collected, so the pass book balance is lower.',
  depositedPart: 'The cash book has already added all the cheques, but the bank has credited only those collected, so the pass book balance is lower by the rest.',
  charges: 'The bank has deducted the charges but the cash book has not, so the pass book balance is lower.',
  interest: 'The bank has added the interest but the cash book has not, so the pass book balance is higher.',
  direct: 'The bank has received the money but the cash book has not recorded it, so the pass book balance is higher.',
  dividend: 'The bank has credited the dividend but the cash book has not, so the pass book balance is higher.',
  dishonoured: 'The bank has taken back the dishonoured cheque but the cash book still counts it, so the pass book balance is lower.',
  standing: 'The bank has paid the amount out but the cash book has not recorded the payment, so the pass book balance is lower.',
  odInterest: 'The bank has charged the interest but the cash book has not, so the pass book shows a larger overdraft.',
  cashColumn: 'The cheque went into the bank, but the bank column of the cash book never received it, so the pass book balance is higher.',
  paymentOver: 'The cash book deducted more than the bank paid, so the pass book balance is higher by the difference.',
  paymentUnder: 'The cash book deducted less than the bank paid, so the pass book balance is lower by the difference.',
  receiptOver: 'The cash book added more than the bank collected, so the pass book balance is lower by the difference.',
  receiptUnder: 'The cash book added less than the bank collected, so the pass book balance is higher by the difference.',
  debitOver: 'Overcasting the receipts side makes the cash book balance too high, so the pass book balance is lower.',
  debitUnder: 'Undercasting the receipts side makes the cash book balance too low, so the pass book balance is higher.',
  creditOver: 'Overcasting the payments side makes the cash book balance too low, so the pass book balance is higher.',
  creditUnder: 'Undercasting the payments side makes the cash book balance too high, so the pass book balance is lower.',
  bankDebit: 'The bank deducted an amount it should not have, so the pass book balance is lower.',
  bankCredit: 'The bank added an amount that is not the firm’s, so the pass book balance is higher.',
};

/** What the item adds to the pass book balance compared with the cash book balance. */
export const dOf = (i: Pick<Item, 'kind' | 'amount'>) => EFFECT[i.kind].e * i.amount;

// ---------------------------------------------------------------- pools

const TIMING: ItemKind[] = ['issued', 'deposited', 'issuedPart', 'depositedPart'];
const BANK_FAV: ItemKind[] = ['charges', 'interest', 'direct', 'dividend', 'dishonoured', 'standing'];
const BANK_OD: ItemKind[] = ['charges', 'odInterest', 'direct', 'dividend', 'dishonoured', 'standing'];
const CB_ERRORS: ItemKind[] = ['cashColumn', 'paymentOver', 'paymentUnder', 'receiptOver', 'receiptUnder', 'debitOver', 'debitUnder', 'creditOver', 'creditUnder'];
const BANK_ERRORS: ItemKind[] = ['bankDebit', 'bankCredit'];

export const POOLS = {
  timing: TIMING,
  simpleTiming: ['issued', 'deposited'] as ItemKind[],
  bank: (overdraft: boolean) => (overdraft ? BANK_OD : BANK_FAV),
  cbErrors: CB_ERRORS,
  bankErrors: BANK_ERRORS,
};

/** How many items of each category a case draws, as [min, max]. */
export interface Mix {
  timing: [number, number];
  bank: [number, number];
  cbError: [number, number];
  bankError: [number, number];
  /** Use only the plain one-amount timing items. */
  simpleTiming?: boolean;
  /** Draw bank items from this pool instead of the one for the kind of balance. */
  bankKinds?: ItemKind[];
}

/**
 * Draw items for a case: never two with the same statement label (so each row is unique), at least
 * one on each side of the statement. Null when the draw cannot meet that.
 */
export function drawItems(rng: Rng, mix: Mix, overdraft: boolean): Item[] | null {
  const out: Item[] = [];
  const used = new Set<string>();
  const take = (pool: ItemKind[], [lo, hi]: [number, number]) => {
    const n = rng.int(lo, hi);
    let got = 0;
    for (const k of rng.shuffle(pool)) {
      if (got >= n) break;
      if (used.has(BRS_LABEL[k])) continue;
      const item = makeItem(rng, k);
      if (item === null) continue;
      used.add(item.label);
      out.push(item);
      got++;
    }
    return got >= lo;
  };
  const ok =
    take(mix.simpleTiming ? POOLS.simpleTiming : POOLS.timing, mix.timing) &&
    take(mix.bankKinds ?? POOLS.bank(overdraft), mix.bank) &&
    take(POOLS.cbErrors, mix.cbError) &&
    take(POOLS.bankErrors, mix.bankError);
  if (!ok) return null;
  if (!out.some((i) => dOf(i) > 0) || !out.some((i) => dOf(i) < 0)) return null;
  return rng.shuffle(out);
}

// ---------------------------------------------------------------- cases

export type Book = 'cash' | 'pass';

export interface Case {
  firm: Firm;
  y: number;
  /** Which record the statement starts from (cash book or pass book), and its balance (overdraft negative). */
  book: Book;
  start: number;
  items: Item[];
}

export const other = (b: Book): Book => (b === 'cash' ? 'pass' : 'cash');
export const bookName = (b: Book) => (b === 'cash' ? 'Cash Book' : 'Pass Book');

/** The other book's balance: PB = CB + sum of d; CB = PB - sum of d. */
export function targetOf(c: Pick<Case, 'book' | 'start' | 'items'>): number {
  const s = sumOf(c.items.map(dOf));
  return c.book === 'cash' ? c.start + s : c.start - s;
}

/** The cash book balance after the items it should carry are entered (a case that starts from the cash book). */
export function adjustedOf(c: Pick<Case, 'start' | 'items'>): number {
  return c.start + sumOf(c.items.filter((i) => adjustsCashBook(i.kind)).map(dOf));
}

/** A starting balance: favourable or overdraft, in lakhs-and-thousands sizes. */
export function pickStart(rng: Rng, overdraft: boolean): number {
  return overdraft ? -rng.step(20000, 200000, 10) : rng.step(20000, 250000, 10);
}

/**
 * Build a case whose target (and adjusted cash book balance, if asked) keeps the sign of the start
 * and stays at least ₹ 2,000 away from nil. A few draws are tried before giving up.
 */
export function buildCase(rng: Rng, p: { book: Book; overdraft: boolean; mix: Mix; adjusted?: boolean }): Case | null {
  for (let i = 0; i < 6; i++) {
    const items = drawItems(rng, p.mix, p.overdraft);
    if (items === null) continue;
    const c: Case = { firm: pickFirm(rng), y: pickYear(rng), book: p.book, start: pickStart(rng, p.overdraft), items };
    const t = targetOf(c);
    if (Math.sign(t) !== Math.sign(c.start) || Math.abs(t) < 2000) continue;
    if (p.adjusted) {
      const a = adjustedOf(c);
      if (Math.sign(a) !== Math.sign(c.start) || Math.abs(a) < 2000) continue;
    }
    return c;
  }
  return null;
}

/** Bank items that fit a case whichever side of nil its balances fall (no interest allowed or charged). */
export const BANK_EITHER: ItemKind[] = ['charges', 'direct', 'dividend', 'dishonoured', 'standing'];

/**
 * Build a case whose result changes sign: the items move the other book's figure past nil, so a
 * favourable start ends as an overdraft or an overdraft start ends favourable. The start is drawn after
 * the items, at least ₹ 3,000 from nil and leaving the result at least ₹ 3,000 on the other side.
 */
export function buildFlipCase(rng: Rng, p: { book: Book; mix: Mix }): Case | null {
  for (let i = 0; i < 8; i++) {
    const items = drawItems(rng, { ...p.mix, bankKinds: p.mix.bankKinds ?? BANK_EITHER }, false);
    if (items === null) continue;
    // The result is start + move.
    const move = (p.book === 'cash' ? 1 : -1) * sumOf(items.map(dOf));
    if (Math.abs(move) < 8000) continue;
    const size = rng.step(3000, Math.abs(move) - 3000, 10);
    const c: Case = { firm: pickFirm(rng), y: pickYear(rng), book: p.book, start: move < 0 ? size : -size, items };
    const t = targetOf(c);
    if (Math.sign(t) === Math.sign(c.start) || Math.abs(t) < 3000) continue;
    return c;
  }
  return null;
}

// ---------------------------------------------------------------- prompt pieces

/** 'On 31 March 2026 the bank column of the cash book of Meera & Co. showed a debit balance of ₹ 45,600.' */
export function startSentence(c: Pick<Case, 'firm' | 'y' | 'book' | 'start'>): string {
  const date = statementDate(c.y);
  const amount = rupees(Math.abs(c.start));
  if (c.book === 'cash') {
    return c.start >= 0
      ? `On ${date} the bank column of the cash book of ${c.firm.name} showed a debit balance of ${amount}.`
      : `On ${date} the bank column of the cash book of ${c.firm.name} showed a credit balance (overdraft) of ${amount}.`;
  }
  return c.start >= 0
    ? `On ${date} the pass book of ${c.firm.name} showed a credit balance of ${amount}.`
    : `On ${date} the pass book of ${c.firm.name} showed a debit balance (overdraft) of ${amount}.`;
}

/** The convention naming the starting figure: which book, which side, favourable or overdraft. */
export function startConvention(c: Pick<Case, 'book' | 'start'>, beforeAdjustment = false): string {
  const side = (c.book === 'cash') === c.start >= 0 ? 'debit' : 'credit';
  const nature = c.start >= 0 ? 'a favourable balance' : 'an overdraft';
  const what = c.book === 'cash' ? 'cash book (bank column)' : 'pass book';
  return beforeAdjustment
    ? `The balance given is the ${what} balance before any adjustment: a ${side} balance, which is ${nature}.`
    : `The starting figure is the ${what} balance: a ${side} balance, which is ${nature}.`;
}

export const itemsTable = (items: Pick<Item, 'text'>[]) =>
  table(
    ['No.', 'Item'],
    items.map((it, i) => [String(i + 1), it.text]),
  );

export const casePrompt = (c: Case, task: string): RichText => rich(`${startSentence(c)} ${task}`, [itemsTable(c.items)]);

// ---------------------------------------------------------------- statement rows

export const PLUS_MINUS = ['Plus ₹', 'Minus ₹'];
export const DR_CR = ['Dr ₹', 'Cr ₹'];

export const balanceLabel = (b: Book, favourable: boolean, adjusted = false) =>
  `${adjusted ? (favourable ? 'Adjusted balance' : 'Adjusted overdraft') : favourable ? 'Balance' : 'Overdraft'} as per ${bookName(b)}`;

const plus = (label: string, n: number, given = false): FormatRow => (given ? { label, cells: [n, null], given } : { label, cells: [n, null] });
const minus = (label: string, n: number, given = false): FormatRow => (given ? { label, cells: [null, n], given } : { label, cells: [null, n] });

/**
 * Rows of a statement that starts from `start` in `book` and lists `items`: the starting row, one row
 * per item in the Plus or Minus column, the Total row, and the result on the last line (a favourable
 * balance in the Plus column, an overdraft in the Minus column).
 */
export function brsRows(p: { book: Book; start: number; items: Item[]; startGiven: boolean; adjusted?: boolean }): FormatRow[] {
  const rows: FormatRow[] = [];
  const startLabel = balanceLabel(p.book, p.start >= 0, p.adjusted === true);
  rows.push(p.start >= 0 ? plus(startLabel, p.start, p.startGiven) : minus(startLabel, -p.start, p.startGiven));
  for (const it of p.items) {
    const d = dOf(it);
    const toPlus = p.book === 'cash' ? d > 0 : d < 0;
    rows.push(toPlus ? plus(it.label, it.amount) : minus(it.label, it.amount));
  }
  const P = sumOf(rows.map((r) => r.cells[0] ?? 0));
  const M = sumOf(rows.map((r) => r.cells[1] ?? 0));
  rows.push({ label: 'Total', cells: [P, M], subtotal: true });
  const net = P - M;
  const target = other(p.book);
  rows.push(net >= 0 ? plus(balanceLabel(target, true), net) : minus(balanceLabel(target, false), -net));
  return rows;
}

/**
 * Rows of the bank column of the adjusted cash book: the opening balance (given), every item that is
 * corrected in the cash book on its side, the balance carried down and the Total row.
 */
export function acbRows(start: number, items: Item[]): FormatRow[] {
  const rows: FormatRow[] = [start >= 0 ? plus('To Balance b/d', start, true) : minus('By Balance b/d', -start, true)];
  for (const it of items.filter((i) => adjustsCashBook(i.kind))) rows.push(dOf(it) > 0 ? plus(it.acb, it.amount) : minus(it.acb, it.amount));
  const dr = sumOf(rows.map((r) => r.cells[0] ?? 0));
  const cr = sumOf(rows.map((r) => r.cells[1] ?? 0));
  const closing = dr - cr;
  rows.push(closing >= 0 ? minus('By Balance c/d', closing) : plus('To Balance c/d', -closing));
  const total = Math.max(dr, cr);
  rows.push({ label: 'Total', cells: [total, total], subtotal: true });
  return rows;
}

/** Accepted other spellings of the labels the A07 formats use. */
export const SYNONYMS: Record<string, string[]> = {
  'Balance as per Pass Book': ['Credit balance as per Pass Book', 'Favourable balance as per Pass Book'],
  'Overdraft as per Pass Book': ['Debit balance as per Pass Book', 'Overdraft balance as per Pass Book'],
  'Balance as per Cash Book': ['Debit balance as per Cash Book', 'Favourable balance as per Cash Book'],
  'Overdraft as per Cash Book': ['Credit balance as per Cash Book', 'Overdraft balance as per Cash Book'],
  'Adjusted balance as per Cash Book': ['Balance as per Adjusted Cash Book'],
  'Adjusted overdraft as per Cash Book': ['Overdraft as per Adjusted Cash Book'],
  'By Balance c/d': ['By Adjusted Balance c/d'],
  'To Balance c/d': ['To Adjusted Balance c/d'],
  Total: ['Totals'],
};
