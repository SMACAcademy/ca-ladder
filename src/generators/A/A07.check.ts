/**
 * The A07 checking route. Every `verify` reads the printed question back: the starting balance from
 * the prompt, each item from its printed text. Instead of the generator's direction table it records,
 * for each item, what the cash book entered, what the bank entered and what the cash book should have
 * entered (signed: money in positive, money out negative). Then
 *   pass book = cash book + sum of (bank - cash book entry)
 *   adjusted cash book = cash book + sum of (correct - cash book entry).
 */
import type { FormatRow, Table } from '@/content/types';
import { BRS_LABEL, STANDING, acbLabel, balanceLabel, type Book, type ItemKind } from './A07.model';
import { near, rupeesIn, sumOf } from './A07.shared';

export interface Read {
  kind: ItemKind;
  /** Entered in the bank column of the cash book. */
  cb: number;
  /** Entered by the bank. */
  bank: number;
  /** What the cash book should carry. */
  truth: number;
  label: string;
  acb: string;
  /** The amount was not printed (find-the-missing-figure). */
  unknown: boolean;
}

/** Which kind of item a printed text describes; null when no rule fits. */
export function classify(text: string): ItemKind | null {
  const t = text.toLowerCase();
  const n = rupeesIn(text);
  if (t.includes('dishonoured')) return 'dishonoured';
  if (t.includes('wrongly debited')) return 'bankDebit';
  if (t.includes('wrongly credited')) return 'bankCredit';
  if (/overcast|undercast/.test(t)) {
    const over = /overcast/.test(t);
    if (t.includes('receipts (debit)')) return over ? 'debitOver' : 'debitUnder';
    if (t.includes('payments (credit)')) return over ? 'creditOver' : 'creditUnder';
    return null;
  }
  if (t.includes('entered in the cash book as')) {
    const [x, y] = n;
    if (x === undefined || y === undefined || x === y) return null;
    if (t.includes('the bank paid')) return y > x ? 'paymentOver' : 'paymentUnder';
    if (t.includes('the bank collected')) return y > x ? 'receiptOver' : 'receiptUnder';
    return null;
  }
  if (t.includes('cash column')) return 'cashColumn';
  if (t.includes('of which')) {
    if (t.includes('presented')) return 'issuedPart';
    if (t.includes('credited')) return 'depositedPart';
    return null;
  }
  if (t.includes('on the overdraft')) return 'odInterest';
  if (t.includes('standing instruction')) return 'standing';
  if (t.includes('dividend')) return 'dividend';
  if (t.includes('directly into') || t.includes('bank transfer')) return 'direct';
  if (t.includes('interest')) return 'interest';
  if (t.includes('charges')) return 'charges';
  if (t.includes('issued') && t.includes('presented')) return 'issued';
  if ((t.includes('deposited') || t.includes('paid into the bank')) && (t.includes('credited') || t.includes('collected'))) return 'deposited';
  return null;
}

/** Read one printed item. Null when it cannot be classified or its amounts do not fit its kind. */
export function readItem(text: string): Read | null {
  const kind = classify(text);
  if (kind === null) return null;
  const n = rupeesIn(text);
  const [x = NaN, y = NaN] = n;
  const unknown = n.length === 0 && (kind === 'issued' || kind === 'deposited');
  const a = unknown ? 0 : x;
  if (!unknown && !(a > 0)) return null;
  const t = txn(kind, a, x, y);
  if (t === null) return null;
  const { cb, bank, truth } = t;
  const head = kind === 'standing' ? STANDING.find((s) => text.includes(s.what))?.head : undefined;
  if (kind === 'standing' && head === undefined) return null;
  const fixes = !near(truth, cb);
  return { kind, cb, bank, truth, label: BRS_LABEL[kind], acb: fixes ? acbLabel(kind, head) : '', unknown };
}

/**
 * What the cash book entered, what the bank entered and what the cash book should carry for an item of
 * `kind`: `a` is its single amount, `x` and `y` the first and second amounts printed. Null when the
 * amounts do not fit the kind.
 */
export function txn(kind: ItemKind, a: number, x: number, y: number): { cb: number; bank: number; truth: number } | null {
  let cb = 0;
  let bank = 0;
  let truth = 0;
  switch (kind) {
    case 'issued':
      [cb, bank, truth] = [-a, 0, -a];
      break;
    case 'deposited':
      [cb, bank, truth] = [a, 0, a];
      break;
    case 'issuedPart':
      if (!(y > 0 && y < x)) return null;
      [cb, bank, truth] = [-x, -y, -x];
      break;
    case 'depositedPart':
      if (!(y > 0 && y < x)) return null;
      [cb, bank, truth] = [x, y, x];
      break;
    case 'charges':
    case 'dishonoured':
    case 'standing':
    case 'odInterest':
      [cb, bank, truth] = [0, -a, -a];
      break;
    case 'interest':
    case 'direct':
    case 'dividend':
    case 'cashColumn':
      [cb, bank, truth] = [0, a, a];
      break;
    case 'paymentOver':
    case 'paymentUnder':
      [cb, bank, truth] = [-y, -x, -x];
      break;
    case 'receiptOver':
    case 'receiptUnder':
      [cb, bank, truth] = [y, x, x];
      break;
    case 'debitOver':
    case 'creditUnder':
      [cb, bank, truth] = [a, 0, 0];
      break;
    case 'debitUnder':
    case 'creditOver':
      [cb, bank, truth] = [-a, 0, 0];
      break;
    case 'bankDebit':
      [cb, bank, truth] = [0, -a, 0];
      break;
    case 'bankCredit':
      [cb, bank, truth] = [0, a, 0];
      break;
  }
  return { cb, bank, truth };
}

/** Sample amounts that fit `kind`: a recorded figure above the true one for the 'Over' wrong-amount kinds. */
const unitTxn = (kind: ItemKind) => (kind === 'paymentOver' || kind === 'receiptOver' ? txn(kind, 1, 1, 2) : txn(kind, 1, 2, 1));

/** +1 when an item of `kind` makes the pass book higher than the cash book, -1 when lower. */
export function gapSign(kind: ItemKind): number {
  const t = unitTxn(kind);
  return t === null ? 0 : Math.sign(t.bank - t.cb);
}

/** True when an item of `kind` is entered in the adjusted cash book. */
export function fixesCashBook(kind: ItemKind): boolean {
  const t = unitTxn(kind);
  return t !== null && !near(t.truth, t.cb);
}

export type Nature = 'timing' | 'bank' | 'cash book error' | 'bank error';

/** The nature of each kind of difference, kept apart from the generator's table. */
export function natureOf(kind: ItemKind): Nature {
  if (kind === 'issued' || kind === 'issuedPart' || kind === 'deposited' || kind === 'depositedPart') return 'timing';
  if (kind === 'bankDebit' || kind === 'bankCredit') return 'bank error';
  if (/(Over|Under)$/.test(kind) || kind === 'cashColumn') return 'cash book error';
  return 'bank';
}

/** Read every row of the items table; null when any row cannot be read. */
export function readItems(t: Table | undefined): Read[] | null {
  if (!t) return null;
  const out: Read[] = [];
  for (const row of t.rows) {
    const r = readItem(row[1] ?? '');
    if (r === null) return null;
    out.push(r);
  }
  return out;
}

/** The starting balance from the prompt: which book and the signed balance (overdraft negative). */
export function readStart(text: string): { book: Book; balance: number } | null {
  const m = /(cash book|pass book) of .+? showed a (debit|credit) balance(?: \(overdraft\))? of ₹ ([\d,]+)/.exec(text);
  if (!m) return null;
  const book: Book = m[1] === 'cash book' ? 'cash' : 'pass';
  const amount = Number((m[3] ?? '').replace(/,/g, ''));
  const favourable = (book === 'cash') === (m[2] === 'debit');
  return { book, balance: favourable ? amount : -amount };
}

/** What the item moves the pass book against the cash book. */
export const gap = (r: Read) => r.bank - r.cb;
/** What the item moves the cash book when it is corrected there. */
export const fix = (r: Read) => r.truth - r.cb;

/** Pass book from cash book, or cash book from pass book. */
export function otherBalance(book: Book, balance: number, reads: Read[]): number {
  const g = sumOf(reads.map(gap));
  return book === 'cash' ? balance + g : balance - g;
}

/** Cash book balance after its corrections. */
export const adjustedBalance = (cashBook: number, reads: Read[]) => cashBook + sumOf(reads.map(fix));

/**
 * The statement rows worked from the readings: an item goes to the Plus column when it raises the
 * book being found. `adjusted` starts from the corrected cash book and lists only what the cash book
 * does not correct.
 */
export function expectedBrs(book: Book, balance: number, reads: Read[], startGiven: boolean, adjusted = false): FormatRow[] {
  const rows: FormatRow[] = [];
  const startLabel = balanceLabel(book, balance >= 0, adjusted);
  const cell = (label: string, n: number, toPlus: boolean, given = false): FormatRow => {
    const cells: (number | null)[] = toPlus ? [n, null] : [null, n];
    return given ? { label, cells, given } : { label, cells };
  };
  rows.push(cell(startLabel, Math.abs(balance), balance >= 0, startGiven));
  const listed = adjusted ? reads.filter((r) => near(r.truth, r.cb) || !near(r.bank, r.truth)) : reads;
  for (const r of listed) {
    const move = adjusted ? r.bank - r.truth : gap(r);
    const raises = book === 'cash' ? move > 0 : move < 0;
    rows.push(cell(r.label, Math.abs(move), raises));
  }
  const target = (book === 'cash' ? 1 : -1) * sumOf(listed.map((r) => (adjusted ? r.bank - r.truth : gap(r)))) + balance;
  const P = sumOf(rows.map((r) => r.cells[0] ?? 0));
  const M = sumOf(rows.map((r) => r.cells[1] ?? 0));
  rows.push({ label: 'Total', cells: [P, M], subtotal: true });
  const other: Book = book === 'cash' ? 'pass' : 'cash';
  rows.push(cell(balanceLabel(other, target >= 0), Math.abs(target), target >= 0));
  return rows;
}

/** Adjusted cash book rows worked from the readings. */
export function expectedAcb(cashBook: number, reads: Read[]): FormatRow[] {
  const rows: FormatRow[] = [cashBook >= 0 ? { label: 'To Balance b/d', cells: [cashBook, null], given: true } : { label: 'By Balance b/d', cells: [null, -cashBook], given: true }];
  for (const r of reads) {
    const f = fix(r);
    if (near(f, 0)) continue;
    rows.push(f > 0 ? { label: r.acb, cells: [f, null] } : { label: r.acb, cells: [null, -f] });
  }
  const closing = adjustedBalance(cashBook, reads);
  rows.push(closing >= 0 ? { label: 'By Balance c/d', cells: [null, closing] } : { label: 'To Balance c/d', cells: [-closing, null] });
  const dr = sumOf(rows.map((r) => r.cells[0] ?? 0));
  const cr = sumOf(rows.map((r) => r.cells[1] ?? 0));
  rows.push({ label: 'Total', cells: [dr, cr], subtotal: true });
  return rows;
}

/** Rows equal as multisets keyed by label: same cells, same given and subtotal flags. */
export function sameRows(a: FormatRow[], b: FormatRow[]): boolean {
  if (a.length !== b.length) return false;
  const key = (r: FormatRow) => `${r.label}|${r.cells.map((c) => (c === null ? '-' : String(Math.round(c)))).join(',')}|${r.given === true}|${r.subtotal === true}`;
  return a.map(key).sort().join('\n') === b.map(key).sort().join('\n');
}
