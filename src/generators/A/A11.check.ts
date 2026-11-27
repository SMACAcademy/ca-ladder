/**
 * A11 independent check: read a printed trial balance (or extract) and the printed adjustments back from a
 * question, post every adjustment as a double entry to a ledger, then draw the Trading Account, the Profit
 * and Loss Account and the Balance Sheet up from the ledger by classifying each account. Nothing here uses
 * the case model of A11.case.ts; `verify` compares what the model printed with what this ledger gives.
 */
import type { FormatRow, Table } from '@/content/types';
import { MONTHS, near, readAmount, sumOf } from './A11.shared';

type Place = 'trading-dr' | 'trading-cr' | 'pl-dr' | 'pl-cr' | 'asset' | 'liability' | 'capital' | 'drawings' | 'np' | 'none';

const FIXED = ['Buildings', 'Machinery', 'Furniture and Fittings', 'Motor Van'];
const EXPENSES = ['Salaries', 'Rent', 'Insurance', 'Advertisement', 'General Expenses', 'Carriage Outwards', 'Printing and Stationery', 'Repairs', 'Interest on Loan'];
const INCOMES = ['Commission Received', 'Rent Received', 'Discount Received', 'Interest on Drawings'];

/** Where each ledger account goes, and the row it is shown in. */
function placeOf(account: string): [Place, string] | undefined {
  const fixed: Record<string, [Place, string]> = {
    'Opening Stock': ['trading-dr', 'To Opening Stock'],
    Purchases: ['trading-dr', 'To Purchases less Returns'],
    'Purchases Returns': ['trading-dr', 'To Purchases less Returns'],
    Wages: ['trading-dr', 'To Wages'],
    'Carriage Inwards': ['trading-dr', 'To Carriage Inwards'],
    Sales: ['trading-cr', 'By Sales less Returns'],
    'Sales Returns': ['trading-cr', 'By Sales less Returns'],
    'Trading A/c (closing stock)': ['trading-cr', 'By Closing Stock'],
    'Trading A/c (goods lost by fire)': ['trading-cr', 'By Goods Lost by Fire'],
    'Bad Debts': ['pl-dr', 'To Bad Debts and Provision'],
    'Interest on Capital': ['pl-dr', 'To Interest on Capital'],
    'Loss by Fire': ['pl-dr', 'To Loss by Fire'],
    'Gross Profit (from the Trading Account)': ['pl-cr', 'By Gross Profit b/d'],
    'Net Profit for the year (after all adjustments)': ['np', 'Net Profit'],
    Capital: ['capital', 'Capital'],
    Drawings: ['drawings', 'Drawings'],
    'Closing Stock': ['asset', 'Closing Stock'],
    'Sundry Debtors': ['asset', 'Sundry Debtors less Provision'],
    'Provision for Doubtful Debts': ['asset', 'Sundry Debtors less Provision'],
    'Insurance Claim Receivable': ['asset', 'Insurance Claim Receivable'],
    'Prepaid Insurance': ['asset', 'Prepaid Insurance'],
    'Accrued Commission': ['asset', 'Accrued Commission'],
    'Cash in Hand': ['asset', 'Cash in Hand'],
    'Cash at Bank': ['asset', 'Cash at Bank'],
    'Sundry Creditors': ['liability', 'Sundry Creditors'],
    'Bills Payable': ['liability', 'Bills Payable'],
    'Bank Loan': ['liability', 'Bank Loan'],
    'Outstanding Wages': ['liability', 'Outstanding Wages'],
    'Outstanding Salaries': ['liability', 'Outstanding Salaries'],
    'Outstanding Rent': ['liability', 'Outstanding Rent'],
    'Outstanding Interest on Loan': ['liability', 'Outstanding Interest on Loan'],
    'Rent Received in Advance': ['liability', 'Rent Received in Advance'],
  };
  if (account in fixed) return fixed[account];
  if (FIXED.includes(account)) return ['asset', account];
  if (EXPENSES.includes(account)) return ['pl-dr', `To ${account}`];
  if (INCOMES.includes(account)) return ['pl-cr', `By ${account}`];
  const dep = /^Depreciation on (.+)$/.exec(account);
  if (dep && FIXED.includes(dep[1] ?? '')) return ['pl-dr', `To ${account}`];
  return undefined;
}

export interface Ledger {
  /** Signed balances: debit positive, credit negative. */
  bal: Map<string, number>;
  /** Accounts that came from the trial balance, and accounts an adjustment posted to. */
  fromTb: Set<string>;
  touched: Set<string>;
  /** Amounts printed in the trial balance, by account. */
  printed: Map<string, number>;
}

/** Read a trial balance table; a 'Total' row, if present, must agree on both sides. Null when unreadable. */
export function readTb(t: Table | undefined): Ledger | null {
  if (t === undefined || t.head.length !== 3) return null;
  const ledger: Ledger = { bal: new Map(), fromTb: new Set(), touched: new Set(), printed: new Map() };
  let drTotal = 0;
  let crTotal = 0;
  for (const row of t.rows) {
    const [label, drCell, crCell] = row;
    if (label === undefined || drCell === undefined || crCell === undefined) return null;
    const dr = drCell === '—' ? 0 : readAmount(drCell);
    const cr = crCell === '—' ? 0 : readAmount(crCell);
    if (!Number.isFinite(dr) || !Number.isFinite(cr)) return null;
    if (label === 'Total') {
      if (!near(dr, cr) || !near(dr, drTotal) || !near(cr, crTotal)) return null;
      continue;
    }
    if ((dr > 0) === (cr > 0)) return null;
    if (placeOf(label) === undefined || ledger.bal.has(label)) return null;
    drTotal += dr;
    crTotal += cr;
    ledger.bal.set(label, dr - cr);
    ledger.fromTb.add(label);
    ledger.printed.set(label, dr > 0 ? dr : cr);
  }
  return ledger;
}

function post(l: Ledger, debit: string, credit: string, amount: number): void {
  l.bal.set(debit, (l.bal.get(debit) ?? 0) + amount);
  l.bal.set(credit, (l.bal.get(credit) ?? 0) - amount);
  l.touched.add(debit);
  l.touched.add(credit);
}

const num = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));
const R = '₹ ([\\d,]+)';

/**
 * Post one printed adjustment. False when the sentence is not one this checker knows, or when a figure it
 * needs from the trial balance is missing.
 */
export function postAdjustment(l: Ledger, text: string): boolean {
  const tb = (a: string) => l.printed.get(a);
  let m: RegExpExecArray | null;

  if ((m = new RegExp(`^Closing stock on .+ was valued at ${R}\\.$`).exec(text))) {
    post(l, 'Closing Stock', 'Trading A/c (closing stock)', num(m[1]));
    return true;
  }
  if ((m = new RegExp(`^Closing stock on .+ cost ${R}; its net realisable value was ${R}\\.$`).exec(text))) {
    post(l, 'Closing Stock', 'Trading A/c (closing stock)', Math.min(num(m[1]), num(m[2])));
    return true;
  }
  if ((m = new RegExp(`^(Wages|Salaries|Rent) of ${R} for March \\d{4} (?:is|are) still unpaid\\.$`).exec(text))) {
    post(l, m[1] ?? '', `Outstanding ${m[1]}`, num(m[2]));
    return true;
  }
  if ((m = new RegExp(`^Insurance prepaid at the year end is ${R}\\.$`).exec(text))) {
    post(l, 'Prepaid Insurance', 'Insurance', num(m[1]));
    return true;
  }
  if ((m = new RegExp(`^Insurance includes a premium of ${R} paid on 1 (\\w+) \\d{4} for one year\\.$`).exec(text))) {
    const paid = MONTHS.findIndex((x) => x === m?.[2]);
    if (paid < 0) return false;
    // Months of cover used by 31 March, counted from the month of payment; the rest is prepaid.
    const used = MONTHS.length - paid;
    post(l, 'Prepaid Insurance', 'Insurance', (num(m[1]) * (12 - used)) / 12);
    return true;
  }
  if ((m = new RegExp(`^Commission of ${R} earned during the year is still to be received\\.$`).exec(text))) {
    post(l, 'Accrued Commission', 'Commission Received', num(m[1]));
    return true;
  }
  if ((m = new RegExp(`^Rent Received includes ${R} received in advance for the next year\\.$`).exec(text))) {
    post(l, 'Rent Received', 'Rent Received in Advance', num(m[1]));
    return true;
  }
  if ((m = /^Charge depreciation on (.+) at (\d+)% a year\.$/.exec(text))) {
    const asset = m[1] ?? '';
    const bal = tb(asset);
    if (bal === undefined || !FIXED.includes(asset)) return false;
    post(l, `Depreciation on ${asset}`, asset, (bal * Number(m[2])) / 100);
    return true;
  }
  if ((m = new RegExp(`^(.+) includes an item costing ${R} bought on 1 (\\w+) \\d{4}; charge depreciation on (.+) at (\\d+)% a year, on that item for the months it was in use\\.$`).exec(text))) {
    const asset = m[1] ?? '';
    const bal = tb(asset);
    const bought = MONTHS.findIndex((x) => x === m?.[3]);
    if (bal === undefined || m[4] !== asset || bought < 0) return false;
    const cost = num(m[2]);
    const rate = Number(m[5]);
    // Month by month: the old part every month, the new item from the month it was bought.
    let dep = 0;
    for (let i = 0; i < 12; i++) dep += ((i >= bought ? bal : bal - cost) * rate) / 1200;
    post(l, `Depreciation on ${asset}`, asset, dep);
    return true;
  }
  if ((m = new RegExp(`^Write off a further ${R} as bad debts and make the provision for doubtful debts (\\d+)% of the remaining debtors\\.$`).exec(text))) {
    if (tb('Sundry Debtors') === undefined) return false;
    post(l, 'Bad Debts', 'Sundry Debtors', num(m[1]));
    const wanted = ((l.bal.get('Sundry Debtors') ?? 0) * Number(m[2])) / 100;
    const held = -(l.bal.get('Provision for Doubtful Debts') ?? 0);
    const change = wanted - held;
    if (change >= 0) post(l, 'Bad Debts', 'Provision for Doubtful Debts', change);
    else post(l, 'Provision for Doubtful Debts', 'Bad Debts', -change);
    return true;
  }
  if ((m = /^The Bank Loan was taken on 1 April \d{4} at (\d+)% interest a year; Interest on Loan in the trial balance covers (\d+) months\.$/.exec(text))) {
    const loan = tb('Bank Loan');
    const paid = tb('Interest on Loan');
    if (loan === undefined || paid === undefined) return false;
    const yearly = (loan * Number(m[1])) / 100;
    if (!near(paid, (yearly * Number(m[2])) / 12)) return false;
    post(l, 'Interest on Loan', 'Outstanding Interest on Loan', yearly - paid);
    return true;
  }
  if ((m = /^Allow interest on capital at (\d+)% a year\.$/.exec(text))) {
    const cap = tb('Capital');
    if (cap === undefined) return false;
    post(l, 'Interest on Capital', 'Capital', (cap * Number(m[1])) / 100);
    return true;
  }
  if ((m = new RegExp(`^Interest on drawings amounts to ${R}\\.$`).exec(text))) {
    post(l, 'Drawings', 'Interest on Drawings', num(m[1]));
    return true;
  }
  if ((m = new RegExp(`^The proprietor took goods costing ${R} for personal use; no entry has been made\\.$`).exec(text))) {
    post(l, 'Drawings', 'Purchases', num(m[1]));
    return true;
  }
  if ((m = new RegExp(`^Goods costing ${R} were given away as free samples; no entry has been made\\.$`).exec(text))) {
    post(l, 'Advertisement', 'Purchases', num(m[1]));
    return true;
  }
  if ((m = new RegExp(`^Goods costing ${R} were destroyed by fire; the insurer admitted a claim of ${R}, not yet received\\. No entry has been made\\.$`).exec(text))) {
    post(l, 'Loss by Fire', 'Trading A/c (goods lost by fire)', num(m[1]));
    post(l, 'Insurance Claim Receivable', 'Loss by Fire', num(m[2]));
    return true;
  }
  if ((m = new RegExp(`^Goods costing ${R} were destroyed by fire; they were not insured\\. No entry has been made\\.$`).exec(text))) {
    post(l, 'Loss by Fire', 'Trading A/c (goods lost by fire)', num(m[1]));
    return true;
  }
  return false;
}

/** Read the trial balance (table 0) and post every adjustment (table 1, column 2). */
export function ledgerFrom(tables: Table[] | undefined): Ledger | null {
  const l = readTb(tables?.[0]);
  const adj = tables?.[1];
  if (l === null || adj === undefined) return null;
  for (const row of adj.rows) {
    if (!postAdjustment(l, row[1] ?? '')) return null;
  }
  return l;
}

// ---------------------------------------------------------------- statements from the ledger

interface Built {
  rows: FormatRow[];
  /** Left minus right before the balancing row. */
  balance: number;
}

const DEBIT_NATURE = new Set<Place>(['trading-dr', 'pl-dr', 'asset']);

/** Group the ledger accounts of the given places into rows; null if a row comes out negative. */
function group(l: Ledger, leftPlace: Place, rightPlace: Place): { left: FormatRow[]; right: FormatRow[] } | null {
  const rows = new Map<string, { place: Place; value: number; accounts: string[] }>();
  for (const [account, bal] of l.bal) {
    const p = placeOf(account);
    if (p === undefined) return null;
    const [place, row] = p;
    if (place !== leftPlace && place !== rightPlace) continue;
    const r = rows.get(row) ?? { place, value: 0, accounts: [] };
    r.value += DEBIT_NATURE.has(place) ? bal : -bal;
    r.accounts.push(account);
    rows.set(row, r);
  }
  const out = { left: [] as FormatRow[], right: [] as FormatRow[] };
  for (const [label, r] of rows) {
    if (near(r.value, 0)) continue;
    if (r.value < 0) return null;
    const only = r.accounts.length === 1 ? r.accounts[0] : undefined;
    const given = only !== undefined && l.fromTb.has(only) && !l.touched.has(only);
    const row: FormatRow = { label, cells: r.place === leftPlace ? [r.value, null] : [null, r.value], ...(given ? { given } : {}) };
    (r.place === leftPlace ? out.left : out.right).push(row);
  }
  return out;
}

const side = (rows: FormatRow[], i: 0 | 1) => sumOf(rows.map((r) => r.cells[i] ?? 0));

function close(rows: { left: FormatRow[]; right: FormatRow[] }, balancingLabel: string, balancing: number): Built {
  const all = [...rows.left, { label: balancingLabel, cells: [balancing, null] }, ...rows.right];
  const total = side(all, 1);
  return { rows: [...all, { label: 'Total', cells: [total, total], subtotal: true }], balance: balancing };
}

/** Trading Account from the ledger; null when there are no sales or the result is not a gross profit. */
export function tradingFrom(l: Ledger): Built | null {
  if (!l.bal.has('Sales')) return null;
  const g = group(l, 'trading-dr', 'trading-cr');
  if (g === null) return null;
  const gp = side(g.right, 1) - side(g.left, 0);
  return gp > 0 ? close(g, 'To Gross Profit c/d', gp) : null;
}

/**
 * Profit and Loss Account from the ledger. The gross profit comes from the Trading Account when the
 * ledger has one, or from the printed gross profit line. Null unless the result is a net profit.
 */
export function plFrom(l: Ledger): Built | null {
  const g = group(l, 'pl-dr', 'pl-cr');
  if (g === null) return null;
  if (!g.right.some((r) => r.label === 'By Gross Profit b/d')) {
    const t = tradingFrom(l);
    if (t === null) return null;
    g.right.unshift({ label: 'By Gross Profit b/d', cells: [null, t.balance] });
  }
  const np = side(g.right, 1) - side(g.left, 0);
  return np > 0 ? close(g, 'To Net Profit transferred to Capital', np) : null;
}

/**
 * Balance Sheet from the ledger. The net profit comes from the printed net profit line when there is one,
 * otherwise from the Profit and Loss Account. Null unless the two sides agree.
 */
export function bsFrom(l: Ledger): Built | null {
  const printedNp = l.bal.get('Net Profit for the year (after all adjustments)');
  const np = printedNp !== undefined ? -printedNp : plFrom(l)?.balance;
  if (np === undefined || !l.bal.has('Capital')) return null;
  const g = group(l, 'liability', 'asset');
  if (g === null) return null;
  const capital = -(l.bal.get('Capital') ?? 0) + np - (l.bal.get('Drawings') ?? 0);
  const rows = [{ label: 'Capital', cells: [capital, null] }, ...g.left, ...g.right];
  const liabilities = side(rows, 0);
  const assets = side(rows, 1);
  if (!near(liabilities, assets) || !(capital > 0)) return null;
  return { rows: [...rows, { label: 'Total', cells: [assets, assets], subtotal: true }], balance: capital };
}
