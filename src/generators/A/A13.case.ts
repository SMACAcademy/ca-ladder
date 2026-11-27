/**
 * A13 case model: one year of a not-for-profit organisation. It holds the opening balances, the Receipts
 * and Payments Account and the closing information; it prints them as three tables and works out, by
 * formula, the opening statement of affairs, the Income and Expenditure Account and the closing Balance
 * Sheet. A13.check.ts reads the printed tables back and rebuilds the statements by its own route.
 */
import type { CommonError, FormatRow, Table } from '@/content/types';
import { table } from '@/content/rich';
import type { Rng } from '../rng';
import {
  ENTRANCE_CAPITAL,
  ENTRANCE_REVENUE,
  FUND_RULE,
  FY_END,
  GENERAL_DONATION_REVENUE,
  LEGACY_RULE,
  LIFE_RULE,
  err,
  lower,
  pickOrg,
  pickYear,
  rupees,
  sumOf,
  yearEnd,
  yearStart,
  type Org,
} from './A13.shared';

// ---------------------------------------------------------------- the model

export interface Fund {
  /** 'Prize Fund' */
  name: string;
  /** What the fund pays for, as a payment head: 'Prizes Awarded' */
  spentHead: string;
  open: number;
  /** Investments of the fund, held all year. */
  investments: number;
  donations: number;
  interest: number;
  spent: number;
}

export interface Head {
  head: string;
  amount: number;
}

export interface CaseModel {
  org: Org;
  y: number;
  // balances on 1 April
  cash1: number;
  furniture1: number;
  stock1: number;
  subsOut1: number;
  subsAdv1: number;
  creditors1: number;
  outSal1: number;
  fund?: Fund;
  // receipts
  subsRecv: number;
  entrance?: { amount: number; capital: boolean };
  donation?: number;
  legacy?: number;
  life?: number;
  incomes: Head[];
  sale?: { proceeds: number; bookValue: number };
  // payments
  salaries: number;
  consumablePaid: number;
  expenses: Head[];
  insurance?: { paid: number; prepaid: number };
  furnitureBought?: number;
  // information on 31 March
  subsOut2: number;
  subsAdv2: number;
  stock2: number;
  creditors2: number;
  outSal2: number;
  depRate: number;
}

const FUNDS: Record<Org['kind'], { name: string; spentHead: string }> = {
  club: { name: 'Prize Fund', spentHead: 'Prizes Awarded' },
  dispensary: { name: 'Medical Relief Fund', spentHead: 'Medical Relief to Patients' },
  school: { name: 'Scholarship Fund', spentHead: 'Scholarships Paid' },
  library: { name: 'Prize Fund', spentHead: 'Prizes Awarded' },
  society: { name: 'Prize Fund', spentHead: 'Prizes Awarded' },
};

export const fundFor = (o: Org) => FUNDS[o.kind];

const INCOME_HEADS = ['Hall Rent', 'Sale of Old Newspapers', 'Interest on Savings Bank Account', 'Locker Rent'];
/** A believable range for each plain income head. */
const INCOME_RANGE: Record<string, [number, number, number]> = {
  'Hall Rent': [6000, 40000, 1000],
  'Sale of Old Newspapers': [500, 4000, 100],
  'Interest on Savings Bank Account': [1000, 9000, 100],
  'Locker Rent': [2000, 15000, 500],
};
const EXPENSE_HEADS = ['Electricity Charges', 'Rent of Premises', 'Repairs and Maintenance', 'Honorarium to Secretary', 'Printing and Postage'];

export interface CaseOptions {
  fund?: boolean;
  sale?: boolean;
  entrance?: boolean;
  capitalReceipts?: boolean;
}

const k = (n: number, unit = 1000) => Math.max(unit, Math.round(n / unit) * unit);

/** A case; null when the draw gives a cash balance or a fund that is not comfortably positive, or a nil surplus. */
export function buildCase(rng: Rng, opts: CaseOptions = {}): CaseModel | null {
  const org = pickOrg(rng);
  const y = pickYear(rng);
  const subsRecv = rng.step(120000, 400000, 2000);
  const pick = (p: number, forced?: boolean) => (forced === undefined ? rng.bool(p) : forced);
  const furniture1 = rng.step(40000, 200000, 10000);
  const f = fundFor(org);
  let fund: Fund | undefined;
  if (pick(0.5, opts.fund)) {
    const open = rng.step(20000, 100000, 5000);
    const donations = rng.bool(0.6) ? rng.step(5000, 30000, 1000) : 0;
    const interest = (open * rng.int(6, 9)) / 100;
    const spent = rng.step(3000, Math.max(3000, Math.floor((open + donations + interest) / 2000) * 1000), 500);
    fund = { name: f.name, spentHead: f.spentHead, open, investments: open, donations, interest, spent };
  }
  const bookValue = rng.step(4000, Math.min(20000, furniture1 / 2), 1000);
  const sale = pick(0.4, opts.sale) ? { bookValue, proceeds: bookValue + (rng.bool() ? 1 : -1) * rng.step(1000, 3000, 500) } : undefined;
  const capitalReceipts = opts.capitalReceipts;
  const m: CaseModel = {
    org,
    y,
    cash1: rng.step(5000, 60000, 500),
    furniture1,
    stock1: rng.step(5000, 30000, 500),
    subsOut1: rng.step(2000, 15000, 500),
    subsAdv1: rng.step(1000, 8000, 500),
    creditors1: rng.step(2000, 12000, 500),
    outSal1: rng.step(2000, 10000, 500),
    ...(fund ? { fund } : {}),
    subsRecv,
    ...(pick(0.7, opts.entrance) ? { entrance: { amount: rng.step(5000, 30000, 500), capital: rng.bool() } } : {}),
    ...(rng.bool(0.5) ? { donation: rng.step(10000, 60000, 1000) } : {}),
    ...(pick(0.4, capitalReceipts) ? { legacy: rng.step(20000, 100000, 5000) } : {}),
    ...(pick(0.4, capitalReceipts) ? { life: rng.step(10000, 50000, 1000) } : {}),
    incomes: rng
      .shuffle(org.kind === 'club' ? INCOME_HEADS : INCOME_HEADS.filter((h) => h !== 'Locker Rent'))
      .slice(0, rng.int(1, 2))
      .map((head) => {
        const [lo, hi, unit] = INCOME_RANGE[head] ?? [3000, 30000, 500];
        return { head, amount: rng.step(lo, hi, unit) };
      }),
    ...(sale ? { sale } : {}),
    salaries: k(subsRecv * (rng.bool(0.15) ? rng.int(62, 78) : rng.int(35, 55)) / 100),
    consumablePaid: k(subsRecv * rng.int(10, 22) / 100, 500),
    expenses: rng
      .shuffle(EXPENSE_HEADS)
      .slice(0, rng.int(1, 2))
      .map((head) => ({ head, amount: k(subsRecv * rng.int(4, 10) / 100, 500) })),
    ...(rng.bool(0.6) ? (() => {
      const paid = rng.step(6000, 24000, 1200);
      return { insurance: { paid, prepaid: rng.step(1000, Math.floor(paid / 1000) * 500, 500) } };
    })() : {}),
    ...(rng.bool(0.5) ? { furnitureBought: rng.step(10000, 60000, 1000) } : {}),
    subsOut2: rng.step(2000, 15000, 500),
    subsAdv2: rng.step(1000, 8000, 500),
    stock2: rng.step(5000, 30000, 500),
    creditors2: rng.step(2000, 12000, 500),
    outSal2: rng.step(2000, 10000, 500),
    depRate: rng.pick([5, 10, 15]),
  };
  if (m.subsOut2 === m.subsOut1 || m.subsAdv2 === m.subsAdv1 || m.stock2 === m.stock1 || m.creditors2 === m.creditors1 || m.outSal2 === m.outSal1) return null;
  const s = figuresOf(m);
  if (s.cash2 < 2000 || s.surplus === 0 || s.capitalFund1 <= 0 || s.capitalFund2 <= 0) return null;
  if (m.fund && s.fund2 <= 0) return null;
  return m;
}

// ---------------------------------------------------------------- figures by formula

export interface Figures {
  subscriptions: number;
  creditPurchases: number;
  consumed: number;
  salaries: number;
  insurance: number;
  depBase: number;
  dep: number;
  saleResult: number;
  fund2: number;
  receipts: number;
  payments: number;
  cash2: number;
  income: number;
  expenditure: number;
  surplus: number;
  capitalAdds: number;
  capitalFund1: number;
  capitalFund2: number;
  furniture2: number;
  bsTotal: number;
  soaTotal: number;
}

export function receiptHeads(m: CaseModel): Head[] {
  const out: Head[] = [{ head: 'Subscriptions', amount: m.subsRecv }];
  if (m.entrance) out.push({ head: 'Entrance Fees', amount: m.entrance.amount });
  if (m.donation !== undefined) out.push({ head: 'General Donations', amount: m.donation });
  if (m.legacy !== undefined) out.push({ head: 'Legacy', amount: m.legacy });
  if (m.life !== undefined) out.push({ head: 'Life Membership Fees', amount: m.life });
  if (m.fund && m.fund.donations > 0) out.push({ head: `Donations for ${m.fund.name}`, amount: m.fund.donations });
  if (m.fund) out.push({ head: `Interest on ${m.fund.name} Investments`, amount: m.fund.interest });
  out.push(...m.incomes);
  if (m.sale) out.push({ head: 'Sale of Old Furniture', amount: m.sale.proceeds });
  return out;
}

export function paymentHeads(m: CaseModel): Head[] {
  const out: Head[] = [
    { head: 'Salaries', amount: m.salaries },
    { head: `${m.org.consumable} (paid to suppliers)`, amount: m.consumablePaid },
    ...m.expenses,
  ];
  if (m.insurance) out.push({ head: 'Insurance', amount: m.insurance.paid });
  if (m.furnitureBought !== undefined) out.push({ head: 'Purchase of Furniture', amount: m.furnitureBought });
  if (m.fund) out.push({ head: m.fund.spentHead, amount: m.fund.spent });
  return out;
}

export function figuresOf(m: CaseModel): Figures {
  const subscriptions = m.subsRecv - m.subsOut1 + m.subsOut2 + m.subsAdv1 - m.subsAdv2;
  const creditPurchases = m.consumablePaid - m.creditors1 + m.creditors2;
  const consumed = m.stock1 + creditPurchases - m.stock2;
  const salaries = m.salaries - m.outSal1 + m.outSal2;
  const insurance = m.insurance ? m.insurance.paid - m.insurance.prepaid : 0;
  const depBase = m.furniture1 - (m.sale?.bookValue ?? 0) + (m.furnitureBought ?? 0);
  const dep = (depBase * m.depRate) / 100;
  const saleResult = m.sale ? m.sale.proceeds - m.sale.bookValue : 0;
  const fund2 = m.fund ? m.fund.open + m.fund.donations + m.fund.interest - m.fund.spent : 0;
  const receipts = sumOf(receiptHeads(m).map((h) => h.amount));
  const payments = sumOf(paymentHeads(m).map((h) => h.amount));
  const cash2 = m.cash1 + receipts - payments;
  const income = subscriptions + (m.entrance && !m.entrance.capital ? m.entrance.amount : 0) + (m.donation ?? 0) + sumOf(m.incomes.map((h) => h.amount)) + Math.max(saleResult, 0);
  const expenditure = salaries + consumed + sumOf(m.expenses.map((h) => h.amount)) + insurance + dep + Math.max(-saleResult, 0);
  const surplus = income - expenditure;
  const capitalAdds = (m.legacy ?? 0) + (m.life ?? 0) + (m.entrance?.capital ? m.entrance.amount : 0);
  const soaTotal = m.cash1 + m.furniture1 + m.stock1 + (m.fund?.investments ?? 0) + m.subsOut1;
  const capitalFund1 = soaTotal - m.subsAdv1 - m.creditors1 - m.outSal1 - (m.fund?.open ?? 0);
  const capitalFund2 = capitalFund1 + capitalAdds + surplus;
  const furniture2 = depBase - dep;
  const bsTotal = furniture2 + (m.fund?.investments ?? 0) + m.stock2 + m.subsOut2 + (m.insurance?.prepaid ?? 0) + cash2;
  return { subscriptions, creditPurchases, consumed, salaries, insurance, depBase, dep, saleResult, fund2, receipts, payments, cash2, income, expenditure, surplus, capitalAdds, capitalFund1, capitalFund2, furniture2, bsTotal, soaTotal };
}

// ---------------------------------------------------------------- labels

export const L = {
  salaries: 'To Salaries',
  consumed: (c: string) => `To ${c} Consumed`,
  insurance: 'To Insurance',
  dep: 'To Depreciation on Furniture',
  loss: 'To Loss on Sale of Furniture',
  surplus: 'To Excess of Income over Expenditure',
  subs: 'By Subscriptions',
  entrance: 'By Entrance Fees',
  donation: 'By General Donations',
  profit: 'By Profit on Sale of Furniture',
  deficit: 'By Excess of Expenditure over Income',
  capitalFund: 'Capital Fund',
  advance: 'Subscriptions Received in Advance',
  creditors: (c: string) => `Creditors for ${c}`,
  outSal: 'Outstanding Salaries',
  furniture: 'Furniture',
  investments: (fund: string) => `${fund} Investments`,
  stock: (c: string) => `Stock of ${c}`,
  outstanding: 'Subscriptions Outstanding',
  prepaid: 'Prepaid Insurance',
  cash: 'Cash and Bank Balance',
  total: 'Total',
} as const;

/** Accepted other spellings of the A13 row labels. */
export const SYNONYMS: Record<string, string[]> = {
  [L.surplus]: ['To Surplus', 'To Surplus transferred to Capital Fund'],
  [L.deficit]: ['By Deficit', 'By Deficit transferred to Capital Fund'],
  [L.subs]: ['By Subscription', 'By Subscriptions for the year'],
  [L.dep]: ['To Depreciation'],
  [L.capitalFund]: ['General Fund', 'Capital Fund (closing)'],
  [L.advance]: ['Subscriptions in Advance', 'Advance Subscriptions'],
  [L.outstanding]: ['Outstanding Subscriptions', 'Subscriptions Receivable'],
  [L.cash]: ['Cash and Bank', 'Cash at Bank and in Hand'],
  [L.total]: ['Totals'],
};

export function alternativesFor(rows: FormatRow[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const r of rows) {
    if (r.given === true) continue;
    const alts = SYNONYMS[r.label];
    if (alts) out[r.label] = alts;
  }
  return out;
}

const dr = (label: string, n: number, given = false): FormatRow => (given ? { label, cells: [n, null], given } : { label, cells: [n, null] });
const cr = (label: string, n: number, given = false): FormatRow => (given ? { label, cells: [null, n], given } : { label, cells: [null, n] });
const totalRow = (n: number): FormatRow => ({ label: L.total, cells: [n, n], subtotal: true });

// ---------------------------------------------------------------- statements by formula

export const IE_COLUMNS = ['Expenditure ₹', 'Income ₹'];
export const BS_COLUMNS = ['Liabilities ₹', 'Assets ₹'];

/** Income and Expenditure Account rows: items with no adjustment are given. */
export function ieRows(m: CaseModel, x = figuresOf(m)): FormatRow[] {
  const c = m.org.consumable;
  const rows: FormatRow[] = [dr(L.salaries, x.salaries), dr(L.consumed(c), x.consumed), ...m.expenses.map((e) => dr(`To ${e.head}`, e.amount, true))];
  if (m.insurance) rows.push(dr(L.insurance, x.insurance));
  rows.push(dr(L.dep, x.dep));
  if (x.saleResult < 0) rows.push(dr(L.loss, -x.saleResult));
  if (x.surplus > 0) rows.push(dr(L.surplus, x.surplus));
  rows.push(cr(L.subs, x.subscriptions));
  if (m.entrance && !m.entrance.capital) rows.push(cr(L.entrance, m.entrance.amount));
  if (m.donation !== undefined) rows.push(cr(L.donation, m.donation));
  rows.push(...m.incomes.map((h) => cr(`By ${h.head}`, h.amount, true)));
  if (x.saleResult > 0) rows.push(cr(L.profit, x.saleResult));
  if (x.surplus < 0) rows.push(cr(L.deficit, -x.surplus));
  rows.push(totalRow(Math.max(x.income, x.expenditure)));
  return rows;
}

/** Closing Balance Sheet rows: the fund investments are given. */
export function bsRows(m: CaseModel, x = figuresOf(m)): FormatRow[] {
  const c = m.org.consumable;
  const rows: FormatRow[] = [dr(L.capitalFund, x.capitalFund2)];
  if (m.fund) rows.push(dr(m.fund.name, x.fund2));
  rows.push(dr(L.advance, m.subsAdv2), dr(L.creditors(c), m.creditors2), dr(L.outSal, m.outSal2));
  rows.push(cr(L.furniture, x.furniture2));
  if (m.fund) rows.push(cr(L.investments(m.fund.name), m.fund.investments, true));
  rows.push(cr(L.stock(c), m.stock2), cr(L.outstanding, m.subsOut2));
  if (m.insurance) rows.push(cr(L.prepaid, m.insurance.prepaid));
  rows.push(cr(L.cash, x.cash2), totalRow(x.bsTotal));
  return rows;
}

/** Opening statement of affairs rows: the capital fund is the balancing figure; furniture and cash are given. */
export function soaRows(m: CaseModel, x = figuresOf(m)): FormatRow[] {
  const c = m.org.consumable;
  const rows: FormatRow[] = [dr(L.capitalFund, x.capitalFund1)];
  if (m.fund) rows.push(dr(m.fund.name, m.fund.open));
  rows.push(dr(L.advance, m.subsAdv1), dr(L.creditors(c), m.creditors1), dr(L.outSal, m.outSal1));
  rows.push(cr(L.furniture, m.furniture1, true));
  if (m.fund) rows.push(cr(L.investments(m.fund.name), m.fund.investments));
  rows.push(cr(L.stock(c), m.stock1), cr(L.outstanding, m.subsOut1), cr(L.cash, m.cash1, true), totalRow(x.soaTotal));
  return rows;
}

// ---------------------------------------------------------------- printed tables

/** Labels the printed tables use; A13.check.ts reads them back. */
export const P = {
  furniture: 'Furniture',
  stock: (c: string) => `Stock of ${lower(c)}`,
  investments: (fund: string) => `${fund} Investments`,
  subsOut: 'Subscriptions outstanding',
  subsAdv: 'Subscriptions received in advance',
  creditors: (c: string) => `Creditors for ${lower(c)}`,
  outSal: 'Outstanding salaries',
  cash: 'Cash and bank balance',
  prepaid: 'Prepaid insurance',
  bookValue: 'Book value of the old furniture sold (on the date of sale)',
  dep: 'Depreciation on furniture',
  openingCash: 'To Balance b/d (cash and bank)',
  closingCash: 'By Balance c/d (cash and bank)',
} as const;

export const BAL_HEAD = ['Item', '₹'];

export function openingTable(m: CaseModel, withCash = false): Table {
  const c = m.org.consumable;
  const rows: string[][] = [];
  if (withCash) rows.push([P.cash, rupees(m.cash1)]);
  rows.push([P.furniture, rupees(m.furniture1)], [P.stock(c), rupees(m.stock1)]);
  if (m.fund) rows.push([P.investments(m.fund.name), rupees(m.fund.investments)]);
  rows.push([P.subsOut, rupees(m.subsOut1)], [P.subsAdv, rupees(m.subsAdv1)], [P.creditors(c), rupees(m.creditors1)], [P.outSal, rupees(m.outSal1)]);
  if (m.fund) rows.push([m.fund.name, rupees(m.fund.open)]);
  return table(BAL_HEAD, rows, `Balances on ${yearStart(m.y)}`);
}

export const RP_HEAD = ['Receipts', '₹', 'Payments', '₹'];

export function rpTable(m: CaseModel, x = figuresOf(m), withClosing = true): Table {
  const left: [string, string][] = [[P.openingCash, rupees(m.cash1)], ...receiptHeads(m).map((h): [string, string] => [`To ${h.head}`, rupees(h.amount)])];
  const right: [string, string][] = paymentHeads(m).map((h): [string, string] => [`By ${h.head}`, rupees(h.amount)]);
  if (withClosing) right.push([P.closingCash, rupees(x.cash2)]);
  const n = Math.max(left.length, right.length);
  const rows: string[][] = [];
  for (let i = 0; i < n; i++) rows.push([...(left[i] ?? ['—', '—']), ...(right[i] ?? ['—', '—'])]);
  if (withClosing) rows.push(['Total', rupees(m.cash1 + x.receipts), 'Total', rupees(m.cash1 + x.receipts)]);
  return table(RP_HEAD, rows, `Receipts and Payments Account of ${m.org.name} for the year ended ${yearEnd(m.y)}`);
}

export function closingTable(m: CaseModel): Table {
  const c = m.org.consumable;
  const rows: string[][] = [
    [P.subsOut, rupees(m.subsOut2)],
    [P.subsAdv, rupees(m.subsAdv2)],
    [P.stock(c), rupees(m.stock2)],
    [P.creditors(c), rupees(m.creditors2)],
    [P.outSal, rupees(m.outSal2)],
  ];
  if (m.insurance) rows.push([P.prepaid, rupees(m.insurance.prepaid)]);
  if (m.sale) rows.push([P.bookValue, rupees(m.sale.bookValue)]);
  rows.push([P.dep, `${m.depRate}% a year`]);
  return table(BAL_HEAD, rows, `Information on ${yearEnd(m.y)}`);
}

// ---------------------------------------------------------------- conventions and working

export const DEP_RULE = 'Depreciation on furniture is charged for a full year on the furniture held on 31 March: the opening balance less the book value of any furniture sold, plus any furniture bought during the year.';
export const SALE_RULE = 'The profit or loss on furniture sold (proceeds less book value) goes to the Income and Expenditure Account; the proceeds are not income.';
export const ARREARS_RULE = 'Subscriptions outstanding on 31 March include any arrears of earlier years still unpaid.';
export const CASH_RULE = 'Cash and bank balances are shown together.';

export function caseConventions(m: CaseModel, opts: { bs?: boolean } = {}): string[] {
  const out = [FY_END, ARREARS_RULE, DEP_RULE, CASH_RULE];
  if (m.sale) out.push(SALE_RULE);
  if (m.entrance) out.push(m.entrance.capital ? ENTRANCE_CAPITAL : ENTRANCE_REVENUE);
  if (m.donation !== undefined) out.push(GENERAL_DONATION_REVENUE);
  if (opts.bs !== false) {
    if (m.legacy !== undefined) out.push(LEGACY_RULE);
    if (m.life !== undefined) out.push(LIFE_RULE);
  }
  if (m.fund) out.push(FUND_RULE);
  return out;
}

export function workingNotes(m: CaseModel, x = figuresOf(m)) {
  const c = m.org.consumable;
  const notes = [
    { title: 'Subscriptions', text: `${rupees(m.subsRecv)} received - ${rupees(m.subsOut1)} outstanding at the start + ${rupees(m.subsOut2)} outstanding at the end + ${rupees(m.subsAdv1)} in advance at the start - ${rupees(m.subsAdv2)} in advance at the end = ${rupees(x.subscriptions)}` },
    { title: `${c} consumed`, text: `Purchases: ${rupees(m.consumablePaid)} paid - ${rupees(m.creditors1)} opening creditors + ${rupees(m.creditors2)} closing creditors = ${rupees(x.creditPurchases)}. Consumed: ${rupees(m.stock1)} + ${rupees(x.creditPurchases)} - ${rupees(m.stock2)} = ${rupees(x.consumed)}` },
    { title: 'Salaries', text: `${rupees(m.salaries)} paid - ${rupees(m.outSal1)} for last year + ${rupees(m.outSal2)} outstanding = ${rupees(x.salaries)}` },
  ];
  if (m.insurance) notes.push({ title: 'Insurance', text: `${rupees(m.insurance.paid)} - ${rupees(m.insurance.prepaid)} prepaid = ${rupees(x.insurance)}` });
  notes.push({ title: 'Depreciation', text: `(${rupees(m.furniture1)}${m.sale ? ` - ${rupees(m.sale.bookValue)}` : ''}${m.furnitureBought !== undefined ? ` + ${rupees(m.furnitureBought)}` : ''}) x ${m.depRate}% = ${rupees(x.dep)}; furniture at the end ${rupees(x.furniture2)}` });
  if (m.sale) notes.push({ title: 'Furniture sold', text: `${rupees(m.sale.proceeds)} - ${rupees(m.sale.bookValue)} = ${x.saleResult > 0 ? 'profit' : 'loss'} of ${rupees(Math.abs(x.saleResult))}` });
  if (m.fund) notes.push({ title: m.fund.name, text: `${rupees(m.fund.open)}${m.fund.donations > 0 ? ` + ${rupees(m.fund.donations)} donations` : ''} + ${rupees(m.fund.interest)} interest - ${rupees(m.fund.spent)} spent = ${rupees(x.fund2)}` });
  notes.push({ title: 'Capital fund', text: `Opening ${rupees(x.capitalFund1)}${x.capitalAdds > 0 ? ` + capital receipts ${rupees(x.capitalAdds)}` : ''} ${x.surplus > 0 ? '+ surplus' : '- deficit'} ${rupees(Math.abs(x.surplus))} = ${rupees(x.capitalFund2)}` });
  return notes;
}

// ---------------------------------------------------------------- named mistakes on the statements

export function ieErrors(m: CaseModel): CommonError<string>[] {
  const c = m.org.consumable;
  const out: CommonError<string>[] = [
    err(L.subs, 'Took the subscriptions received in cash as the income.', 'Income is the subscription for this year: add what is outstanding at the end and the advance received last year, and take off last year’s arrears and the advance for next year.', true),
    err(L.consumed(c), `Charged the cash paid for ${lower(c)} instead of the amount used.`, 'Only what was used up in the year is an expense: opening stock plus purchases less closing stock.'),
    err(L.salaries, 'Did not take off the salaries of last year paid this year.', 'Salaries outstanding on 1 April belong to last year.'),
    err(L.dep, 'Left out the depreciation on furniture.', 'Depreciation is a non-cash expense: it never appears in the Receipts and Payments Account but is charged in the Income and Expenditure Account.'),
  ];
  if (m.legacy !== undefined || m.life !== undefined) out.push(err(L.surplus, 'Credited the legacy or life membership fees as income.', 'They are capital receipts, added to the capital fund.'));
  if (m.furnitureBought !== undefined) out.push(err(L.surplus, 'Charged the furniture bought as an expense.', 'Furniture is a capital payment: an asset, not an expense.'));
  if (m.sale) out.push(err(m.sale.proceeds > m.sale.bookValue ? L.profit : L.loss, 'Credited the whole sale proceeds of the old furniture as income.', 'Only the profit (or loss) on sale goes to the Income and Expenditure Account.'));
  return out;
}

export function bsErrors(m: CaseModel): CommonError<string>[] {
  const out: CommonError<string>[] = [
    err(L.capitalFund, 'Did not add the surplus (or capital receipts) to the opening capital fund.', 'The capital fund grows by the surplus of the year and by every receipt that is capitalised.', true),
    err(L.cash, 'Took the cash balance from the opening balances.', 'The closing balance of the Receipts and Payments Account is the cash and bank on 31 March.'),
    err(L.advance, 'Left out the subscriptions received in advance.', 'Subscriptions received for next year are owed back to the members as service: a liability.'),
    err(L.outstanding, 'Left out the subscriptions outstanding.', 'Subscriptions due for this year but unpaid are an asset.'),
    err(L.furniture, 'Showed the furniture before depreciation.', 'Fixed assets are shown at book value after depreciation.'),
  ];
  if (m.fund) out.push(err(m.fund.name, 'Credited the interest or donations of the fund to income.', 'Income and donations of a special fund are added to the fund itself, and its spending is charged to it.'));
  return out;
}
