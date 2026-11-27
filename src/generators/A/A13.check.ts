/**
 * A13 independent check: reads the printed opening balances, Receipts and Payments Account and closing
 * information back from a question's tables, posts them to ledger accounts and rebuilds the Income and
 * Expenditure Account, the closing Balance Sheet and the opening statement of affairs. It shares no
 * arithmetic with A13.case.ts; only the printed labels are common.
 */
import type { FormatRow, Table } from '@/content/types';
import { ENTRANCE_CAPITAL, near, readAmount, sumOf } from './A13.shared';

/** Heads a special fund pays for; a payment under one of these is charged to the fund. */
const FUND_SPENDING = ['Prizes Awarded', 'Medical Relief to Patients', 'Scholarships Paid'];

export interface Books {
  consumable: string;
  fund?: string;
  open: Map<string, number>;
  receipts: Map<string, number>;
  payments: Map<string, number>;
  close: Map<string, number>;
  openingCash?: number;
  closingCash?: number;
  depRate?: number;
  entranceCapital: boolean;
}

const strip = (s: string) => s.replace(/^(To|By) /, '');

/** Read the tables of a question; null when a figure cannot be read. */
export function booksFrom(tables: Table[] | undefined, conventions: string[]): Books | null {
  if (!tables) return null;
  const open = new Map<string, number>();
  const receipts = new Map<string, number>();
  const payments = new Map<string, number>();
  const close = new Map<string, number>();
  let openingCash: number | undefined;
  let closingCash: number | undefined;
  let depRate: number | undefined;
  for (const t of tables) {
    const cap = t.caption ?? '';
    if (cap.startsWith('Balances on')) {
      for (const [label = '', cell] of t.rows) open.set(label, readAmount(cell));
    } else if (cap.startsWith('Information on')) {
      for (const [label = '', cell = ''] of t.rows) {
        if (label === 'Depreciation on furniture') depRate = Number(/^(\d+)% a year$/.exec(cell)?.[1] ?? NaN);
        else close.set(label, readAmount(cell));
      }
    } else if (cap.startsWith('Receipts and Payments Account')) {
      for (const [a = '—', b, c = '—', d] of t.rows) {
        if (a === 'Total') continue;
        if (a !== '—') {
          if (a.startsWith('To Balance b/d')) openingCash = readAmount(b);
          else receipts.set(strip(a), readAmount(b));
        }
        if (c !== '—') {
          if (c.startsWith('By Balance c/d')) closingCash = readAmount(d);
          else payments.set(strip(c), readAmount(d));
        }
      }
    }
  }
  const all = [...open.values(), ...receipts.values(), ...payments.values(), ...close.values()];
  if (all.some((n) => !Number.isFinite(n))) return null;
  const supplier = [...payments.keys()].find((k) => k.endsWith(' (paid to suppliers)'));
  const stockLabel = [...open.keys(), ...close.keys()].find((k) => k.startsWith('Stock of '));
  const consumable = supplier?.replace(' (paid to suppliers)', '') ?? (stockLabel ? stockLabel.slice(9).replace(/\b\w/g, (ch) => ch.toUpperCase()) : '');
  if (consumable === '') return null;
  const fundInv = [...open.keys()].find((k) => k.endsWith(' Investments'));
  const fund = fundInv?.replace(' Investments', '');
  const out: Books = { consumable, open, receipts, payments, close, entranceCapital: conventions.includes(ENTRANCE_CAPITAL) };
  if (fund !== undefined) out.fund = fund;
  if (openingCash !== undefined) out.openingCash = openingCash;
  if (closingCash !== undefined) out.closingCash = closingCash;
  if (depRate !== undefined && Number.isFinite(depRate)) out.depRate = depRate;
  return out;
}

const g = (m: Map<string, number>, k: string) => m.get(k) ?? 0;

/** The heads of receipts the check knows; any other receipt is a plain income of the year. */
function knownReceipt(b: Books, head: string): boolean {
  return (
    ['Subscriptions', 'Entrance Fees', 'General Donations', 'Legacy', 'Life Membership Fees', 'Sale of Old Furniture'].includes(head) ||
    (b.fund !== undefined && (head === `Donations for ${b.fund}` || head === `Interest on ${b.fund} Investments`))
  );
}

function knownPayment(b: Books, head: string): boolean {
  return ['Salaries', `${b.consumable} (paid to suppliers)`, 'Insurance', 'Purchase of Furniture'].includes(head) || FUND_SPENDING.includes(head);
}

export interface Rebuilt {
  ie: FormatRow[];
  bs: FormatRow[];
  surplus: number;
  subscriptions: number;
  consumed: number;
  capitalFund1: number;
  capitalFund2: number;
  fund2: number;
  cash2: number;
}

const D = (label: string, n: number, given?: boolean): FormatRow => (given ? { label, cells: [n, null], given } : { label, cells: [n, null] });
const C = (label: string, n: number, given?: boolean): FormatRow => (given ? { label, cells: [null, n], given } : { label, cells: [null, n] });

/** Post the books to accounts and draw up the year's statements; null when a needed figure is missing. */
export function rebuild(b: Books): Rebuilt | null {
  if (b.depRate === undefined || b.openingCash === undefined) return null;
  const c = b.consumable;
  const o = (k: string) => g(b.open, k);
  const z = (k: string) => g(b.close, k);
  const lc = c.toLowerCase();

  // Subscriptions account: credit side less debit side is the income.
  const subsCredit = o('Subscriptions received in advance') + g(b.receipts, 'Subscriptions') + z('Subscriptions outstanding');
  const subsDebit = o('Subscriptions outstanding') + z('Subscriptions received in advance');
  const subscriptions = subsCredit - subsDebit;

  // Creditors account gives the purchases; the stock account gives the amount consumed.
  const purchases = g(b.payments, `${c} (paid to suppliers)`) + z(`Creditors for ${lc}`) - o(`Creditors for ${lc}`);
  const consumed = o(`Stock of ${lc}`) + purchases - z(`Stock of ${lc}`);

  const salaries = g(b.payments, 'Salaries') + z('Outstanding salaries') - o('Outstanding salaries');
  const hasInsurance = b.payments.has('Insurance');
  const insurance = g(b.payments, 'Insurance') - z('Prepaid insurance');

  // Furniture account.
  const sold = z('Book value of the old furniture sold (on the date of sale)');
  const held = o('Furniture') + g(b.payments, 'Purchase of Furniture') - sold;
  const dep = Math.round((held * b.depRate) / 100);
  const hasSale = b.receipts.has('Sale of Old Furniture');
  const onSale = g(b.receipts, 'Sale of Old Furniture') - sold;

  const plainIn = [...b.receipts].filter(([h]) => !knownReceipt(b, h));
  const plainOut = [...b.payments].filter(([h]) => !knownPayment(b, h));

  const entrance = g(b.receipts, 'Entrance Fees');
  const debit: FormatRow[] = [D('To Salaries', salaries), D(`To ${c} Consumed`, consumed), ...plainOut.map(([h, n]) => D(`To ${h}`, n, true))];
  if (hasInsurance) debit.push(D('To Insurance', insurance));
  debit.push(D('To Depreciation on Furniture', dep));
  if (hasSale && onSale < 0) debit.push(D('To Loss on Sale of Furniture', -onSale));
  const credit: FormatRow[] = [C('By Subscriptions', subscriptions)];
  if (b.receipts.has('Entrance Fees') && !b.entranceCapital) credit.push(C('By Entrance Fees', entrance));
  if (b.receipts.has('General Donations')) credit.push(C('By General Donations', g(b.receipts, 'General Donations')));
  credit.push(...plainIn.map(([h, n]) => C(`By ${h}`, n, true)));
  if (hasSale && onSale > 0) credit.push(C('By Profit on Sale of Furniture', onSale));
  const dSum = sumOf(debit.map((r) => r.cells[0] ?? 0));
  const cSum = sumOf(credit.map((r) => r.cells[1] ?? 0));
  const surplus = cSum - dSum;
  if (surplus > 0) debit.push(D('To Excess of Income over Expenditure', surplus));
  if (surplus < 0) credit.push(C('By Excess of Expenditure over Income', -surplus));
  const ie = [...debit, ...credit, { label: 'Total', cells: [Math.max(dSum, cSum), Math.max(dSum, cSum)], subtotal: true }];

  // Cash: the opening balance plus every receipt less every payment.
  const cash2 = b.openingCash + sumOf(b.receipts.values()) - sumOf(b.payments.values());
  if (b.closingCash !== undefined && !near(b.closingCash, cash2)) return null;

  // Special fund account.
  const fundSpent = sumOf([...b.payments].filter(([h]) => FUND_SPENDING.includes(h)).map(([, n]) => n));
  const fund2 = b.fund === undefined ? 0 : o(b.fund) + g(b.receipts, `Donations for ${b.fund}`) + g(b.receipts, `Interest on ${b.fund} Investments`) - fundSpent;
  const investments = b.fund === undefined ? 0 : o(`${b.fund} Investments`);

  // Capital fund: opening assets less opening liabilities, plus capital receipts and the surplus.
  const assets1 = b.openingCash + o('Furniture') + o(`Stock of ${lc}`) + investments + o('Subscriptions outstanding');
  const liabilities1 = o('Subscriptions received in advance') + o(`Creditors for ${lc}`) + o('Outstanding salaries') + (b.fund === undefined ? 0 : o(b.fund));
  const capitalFund1 = assets1 - liabilities1;
  const capitalReceipts = g(b.receipts, 'Legacy') + g(b.receipts, 'Life Membership Fees') + (b.entranceCapital ? entrance : 0);
  const capitalFund2 = capitalFund1 + capitalReceipts + surplus;

  const liab: FormatRow[] = [D('Capital Fund', capitalFund2)];
  if (b.fund !== undefined) liab.push(D(b.fund, fund2));
  liab.push(D('Subscriptions Received in Advance', z('Subscriptions received in advance')), D(`Creditors for ${c}`, z(`Creditors for ${lc}`)), D('Outstanding Salaries', z('Outstanding salaries')));
  const assets: FormatRow[] = [C('Furniture', held - dep)];
  if (b.fund !== undefined) assets.push(C(`${b.fund} Investments`, investments, true));
  assets.push(C(`Stock of ${c}`, z(`Stock of ${lc}`)), C('Subscriptions Outstanding', z('Subscriptions outstanding')));
  if (hasInsurance) assets.push(C('Prepaid Insurance', z('Prepaid insurance')));
  assets.push(C('Cash and Bank Balance', cash2));
  const total = sumOf(assets.map((r) => r.cells[1] ?? 0));
  const bs = [...liab, ...assets, { label: 'Total', cells: [total, total], subtotal: true }];
  return { ie, bs, surplus, subscriptions, consumed, capitalFund1, capitalFund2, fund2, cash2 };
}

/** The opening statement of affairs from a table of opening balances that includes the cash. */
export function soaFrom(tables: Table[] | undefined): FormatRow[] | null {
  const t = tables?.find((x) => (x.caption ?? '').startsWith('Balances on'));
  if (!t) return null;
  const open = new Map(t.rows.map(([l = '', a]) => [l, readAmount(a)] as const));
  if ([...open.values()].some((n) => !Number.isFinite(n))) return null;
  const stock = [...open.keys()].find((k) => k.startsWith('Stock of '));
  const fundInv = [...open.keys()].find((k) => k.endsWith(' Investments'));
  if (stock === undefined) return null;
  const lc = stock.slice(9);
  const c = lc.replace(/\b\w/g, (ch) => ch.toUpperCase());
  const fund = fundInv?.replace(' Investments', '');
  const o = (k: string) => g(open, k);
  const assets: FormatRow[] = [C('Furniture', o('Furniture'), true)];
  if (fundInv) assets.push(C(fundInv, o(fundInv)));
  assets.push(C(`Stock of ${c}`, o(stock)), C('Subscriptions Outstanding', o('Subscriptions outstanding')), C('Cash and Bank Balance', o('Cash and bank balance'), true));
  const outside: FormatRow[] = [];
  if (fund !== undefined) outside.push(D(fund, o(fund)));
  outside.push(D('Subscriptions Received in Advance', o('Subscriptions received in advance')), D(`Creditors for ${c}`, o(`Creditors for ${lc}`)), D('Outstanding Salaries', o('Outstanding salaries')));
  const totalAssets = sumOf(assets.map((r) => r.cells[1] ?? 0));
  const capital = totalAssets - sumOf(outside.map((r) => r.cells[0] ?? 0));
  return [D('Capital Fund', capital), ...outside, ...assets, { label: 'Total', cells: [totalAssets, totalAssets], subtotal: true }];
}
