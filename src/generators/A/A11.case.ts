/**
 * A11 case model: the trial balance of a sole trader and the closing adjustments, built from a seed.
 * `generate` side: the Trading Account, the Profit and Loss Account and the Balance Sheet worked out by
 * plain formulas from the model, plus the printed trial balance and adjustments and the named slips
 * behind wrong answers. The `verify` side lives in A11.check.ts: it reads the printed tables back,
 * posts each adjustment as a journal entry to a ledger and draws the statements up from the ledger.
 */
import type { FormatRow, Table } from '@/content/types';
import { table } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import type { Rng } from '../rng';
import { err, firstOf, left, pickTrader, pickYear, right, roundToUnit, rupees, sumOf, totalRow, yearEnd, yearStart, type Trader } from './A11.shared';
import type { CommonError } from '@/content/types';

export type ExpenseHead = 'Salaries' | 'Rent' | 'Insurance' | 'Advertisement' | 'General Expenses' | 'Carriage Outwards' | 'Printing and Stationery' | 'Repairs';
export type IncomeHead = 'Commission Received' | 'Rent Received' | 'Discount Received';
export type AssetHead = 'Buildings' | 'Machinery' | 'Furniture and Fittings' | 'Motor Van';
export type OutstandingHead = 'Wages' | 'Salaries' | 'Rent';

export interface Fixed {
  head: AssetHead;
  /** Balance in the trial balance (written-down value, including any addition). */
  amount: number;
  rate: number;
  /** An item bought during the year on the 1st of month `month` (0 = April), included in `amount`. */
  addition?: { cost: number; month: number };
}

export interface CaseModel {
  trader: Trader;
  /** Calendar year in which the financial year starts on 1 April. */
  y: number;
  openingStock: number;
  purchases: number;
  purchasesReturns: number;
  sales: number;
  salesReturns: number;
  wages: number;
  carriageIn: number;
  expenses: { head: ExpenseHead; amount: number }[];
  incomes: { head: IncomeHead; amount: number }[];
  badDebts: number;
  oldProvision: number;
  fixed: Fixed[];
  debtors: number;
  creditors: number;
  billsPayable: number;
  cash: number;
  bank: number;
  drawings: number;
  capital: number;
  /** A loan taken on 1 April; `paidMonths` of interest are in the trial balance. */
  loan?: { amount: number; rate: number; paidMonths: number };
  // ------------------------------------------------ adjustments
  closingStock: { value: number; cost?: number; nrv?: number };
  outstanding?: { head: OutstandingHead; amount: number };
  /** Prepaid insurance; with `premium` and `month`, a yearly premium paid on the 1st of that month. */
  prepaid?: { amount: number; premium?: number; month?: number };
  accrued?: number;
  advance?: number;
  provision: { further: number; rate: number };
  ioc?: number;
  iod?: number;
  withdrawn?: number;
  samples?: number;
  fire?: { cost: number; claim: number };
}

export type AdjKey =
  | 'outstanding'
  | 'outstandingWages'
  | 'prepaid'
  | 'prepaidMonths'
  | 'accrued'
  | 'advance'
  | 'addition'
  | 'ioc'
  | 'iod'
  | 'withdrawn'
  | 'samples'
  | 'fire'
  | 'loan'
  | 'nrv';

// ---------------------------------------------------------------- building a case

const pctOf = (n: number, p: number) => (n * p) / 100;
const r1000 = (n: number) => roundToUnit(n, 1000);
const r500 = (n: number) => roundToUnit(n, 500);

const LIKELY_EXTRA: ExpenseHead[] = ['Carriage Outwards', 'Printing and Stationery', 'Repairs'];

/**
 * Build a case with closing stock, depreciation, further bad debts and the provision for doubtful debts,
 * plus every adjustment in `picks`. Purchases are set so the gross profit lands near a believable margin;
 * the capital is a round figure and the bank balance balances the trial balance. Null on an awkward draw.
 */
export function buildCase(rng: Rng, picks: AdjKey[]): CaseModel | null {
  const has = (k: AdjKey) => picks.includes(k);
  const trader = pickTrader(rng);
  const y = pickYear(rng);

  const sales = rng.step(1200000, 4000000, 10000);
  const salesReturns = r1000(pctOf(sales, rng.int(1, 3)));
  const net = sales - salesReturns;
  const openingStock = r1000(pctOf(net, rng.int(8, 14)));
  let cs = r1000(pctOf(net, rng.int(8, 15)));
  if (cs === openingStock) cs += 5000;
  const wages = r1000(pctOf(net, rng.int(2, 5)));
  const carriageIn = rng.step(5000, 30000, 500);

  // Adjustments that change the purchases or the gross profit, drawn first so purchases can allow for them.
  const withdrawn = has('withdrawn') ? rng.step(3000, 15000, 500) : undefined;
  const samples = has('samples') ? rng.step(2000, 8000, 500) : undefined;
  const fireCost = has('fire') ? rng.step(10000, 60000, 1000) : 0;
  const fire = has('fire') ? { cost: fireCost, claim: rng.bool(0.75) ? r1000((fireCost * rng.int(50, 90)) / 100) : 0 } : undefined;
  if (fire && fire.claim >= fire.cost) return null;

  const margin = rng.int(20, 30);
  const targetCost = pctOf(net, 100 - margin);
  const purchasesReturns0 = r1000(pctOf(targetCost, rng.int(1, 3)));
  const purchases = r1000(targetCost - openingStock - wages - carriageIn + cs + purchasesReturns0 + (withdrawn ?? 0) + (samples ?? 0) + fireCost);
  const purchasesReturns = purchasesReturns0;

  // Closing stock: valued at cost, or at the lower of cost and net realisable value (either may be lower).
  const gapUp = rng.step(2000, 12000, 1000);
  const closingStock: CaseModel['closingStock'] = !has('nrv')
    ? { value: cs }
    : rng.bool()
      ? { value: cs, cost: cs + gapUp, nrv: cs }
      : { value: cs, cost: cs, nrv: cs + gapUp };

  // Indirect expenses: always salaries, rent, insurance, general expenses and advertisement, plus one more.
  const extra = rng.pick(LIKELY_EXTRA);
  const premium = has('prepaidMonths') ? rng.step(6000, 36000, 1200) : 0;
  const insuranceOther = rng.step(2000, 12000, 500);
  const expenses: { head: ExpenseHead; amount: number }[] = [
    { head: 'Salaries', amount: r1000(pctOf(net, rng.int(6, 10))) },
    { head: 'Rent', amount: roundToUnit(pctOf(net, rng.int(2, 4)), 3000) },
    { head: 'Insurance', amount: premium > 0 ? premium + insuranceOther : rng.step(6000, 30000, 500) },
    { head: 'Advertisement', amount: r1000(pctOf(net, rng.int(10, 20) / 10)) },
    { head: 'General Expenses', amount: r500(pctOf(net, rng.int(5, 15) / 10)) },
    { head: extra, amount: r500(pctOf(net, rng.int(4, 10) / 10)) },
  ];

  const incomes: { head: IncomeHead; amount: number }[] = [];
  if (has('accrued') || rng.bool(0.4)) incomes.push({ head: 'Commission Received', amount: rng.step(6000, 30000, 500) });
  if (has('advance')) incomes.push({ head: 'Rent Received', amount: rng.step(24000, 72000, 2000) });
  if (rng.bool(0.5)) incomes.push({ head: 'Discount Received', amount: rng.step(2000, 12000, 500) });

  // Fixed assets: two or three, at believable rates; an addition on the first one when asked.
  const pool: { head: AssetHead; lo: number; hi: number; unit: number; rates: number[] }[] = [
    { head: 'Machinery', lo: 100000, hi: 600000, unit: 10000, rates: [10, 15] },
    { head: 'Furniture and Fittings', lo: 30000, hi: 150000, unit: 5000, rates: [5, 10] },
    { head: 'Motor Van', lo: 150000, hi: 500000, unit: 10000, rates: [15, 20] },
    { head: 'Buildings', lo: 300000, hi: 800000, unit: 50000, rates: [5] },
  ];
  const chosen = rng.shuffle(pool).slice(0, rng.int(2, 3));
  const fixed: Fixed[] = chosen.map((a) => ({ head: a.head, amount: rng.step(a.lo, a.hi, a.unit), rate: rng.pick(a.rates) }));
  if (has('addition')) {
    const f = fixed.find((x) => x.head !== 'Buildings') ?? fixed[0];
    if (f === undefined) return null;
    const month = rng.int(3, 9); // bought between 1 July and 1 January
    const cost = rng.step(24000, Math.max(24000, Math.min(240000, f.amount / 2)), 12000);
    if (cost >= f.amount) return null;
    f.addition = { cost, month };
  }

  // Debtors: the further bad debts are taken out first, so what is left is a round figure.
  const further = rng.step(1000, 6000, 500);
  const remaining = r1000(pctOf(net, rng.int(8, 15)));
  const debtors = remaining + further;
  const rate = rng.pick([2, 5, 10]);
  const badDebts = rng.step(1000, 8000, 500);
  const newProvision = pctOf(remaining, rate);
  const oldProvision = rng.bool(0.8) ? roundToUnit(newProvision * (rng.int(60, 140) / 100), 100) : 0;
  if (badDebts + further + newProvision - oldProvision <= 0) return null;

  const creditors = r1000(pctOf(purchases, rng.int(8, 12)));
  const billsPayable = rng.bool(0.5) ? rng.step(10000, 50000, 5000) : 0;
  const cash = rng.step(5000, 40000, 500);
  const drawings = r1000(pctOf(net, rng.int(2, 5)));

  const loan = has('loan') || rng.bool(0.3)
    ? { amount: rng.step(100000, 400000, 50000), rate: rng.pick([9, 10, 12]), paidMonths: has('loan') ? rng.pick([6, 9]) : 12 }
    : undefined;
  const loanPaid = loan ? (loan.amount * loan.rate * loan.paidMonths) / 1200 : 0;
  if (!isWhole(loanPaid) || (loan && !isWhole((loan.amount * loan.rate) / 100))) return null;

  const outstandingHead: OutstandingHead | undefined = has('outstandingWages') ? 'Wages' : has('outstanding') ? rng.pick(['Salaries', 'Rent'] as const) : undefined;
  const outstanding = outstandingHead
    ? { head: outstandingHead, amount: outstandingHead === 'Rent' ? r500((expenses[1]?.amount ?? 0) / 11) : rng.step(2000, 12000, 500) }
    : undefined;

  const prepaid = has('prepaidMonths')
    ? (() => {
        const month = rng.int(6, 11); // paid between 1 October and 1 March
        return { amount: (premium * month) / 12, premium, month };
      })()
    : has('prepaid')
      ? { amount: rng.step(1000, 6000, 500) }
      : undefined;
  // A prepaid part stated as a figure is at most half the insurance balance; a premium paid during the year may leave more.
  const insurance = expenses[2]?.amount ?? 0;
  if (prepaid && (!isWhole(prepaid.amount) || prepaid.amount >= insurance || (!has('prepaidMonths') && 2 * prepaid.amount > insurance))) return null;

  const accrued = has('accrued') ? rng.step(1000, 6000, 500) : undefined;
  const advance = has('advance') ? rng.step(2000, 8000, 1000) : undefined;

  const m: CaseModel = {
    trader,
    y,
    openingStock,
    purchases,
    purchasesReturns,
    sales,
    salesReturns,
    wages,
    carriageIn,
    expenses,
    incomes,
    badDebts,
    oldProvision,
    fixed,
    debtors,
    creditors,
    billsPayable,
    cash,
    bank: 0,
    drawings,
    capital: 0,
    closingStock,
    provision: { further, rate },
    ...(loan ? { loan } : {}),
    ...(outstanding ? { outstanding } : {}),
    ...(prepaid ? { prepaid } : {}),
    ...(accrued !== undefined ? { accrued } : {}),
    ...(advance !== undefined ? { advance } : {}),
    ...(has('ioc') ? { ioc: rng.pick([5, 6, 8, 10]) } : {}),
    ...(has('iod') ? { iod: rng.step(500, 4000, 100) } : {}),
    ...(withdrawn !== undefined ? { withdrawn } : {}),
    ...(samples !== undefined ? { samples } : {}),
    ...(fire ? { fire } : {}),
  };

  // The capital is a round figure above what the other balances need; the bank balance closes the gap.
  const gap = sumOf(tbLines(m).map((l) => (l.side === 'dr' ? l.amount : -l.amount)));
  m.capital = Math.ceil((gap + rng.step(20000, 120000, 1000)) / 10000) * 10000;
  m.bank = m.capital - gap;
  if (m.capital < 200000 || m.bank < 10000) return null;

  const s = statementsOf(m);
  // A believable year: a net profit of at least 3% of the opening capital and at least the interest on capital,
  // but not more than the opening capital.
  if (s.gp <= 0 || s.np < 0.03 * m.capital || s.np < s.interestOnCapital || s.np > m.capital || s.closingCapital <= 0) return null;
  if (!isWhole(s.np) || !isWhole(s.gp) || s.depreciation.some((d) => !isWhole(d.amount))) return null;
  return m;
}

// ---------------------------------------------------------------- the trial balance

export interface TbLine {
  label: string;
  side: 'dr' | 'cr';
  amount: number;
}

export const LOAN_INTEREST = 'Interest on Loan';

/** Trial balance lines in the usual order, without capital and bank when those are still 0. */
export function tbLines(m: CaseModel): TbLine[] {
  const dr = (label: string, amount: number): TbLine => ({ label, side: 'dr', amount });
  const cr = (label: string, amount: number): TbLine => ({ label, side: 'cr', amount });
  const lines: TbLine[] = [
    ...(m.capital > 0 ? [cr('Capital', m.capital)] : []),
    dr('Drawings', m.drawings),
    ...m.fixed.map((f) => dr(f.head, f.amount)),
    dr('Opening Stock', m.openingStock),
    dr('Purchases', m.purchases),
    cr('Purchases Returns', m.purchasesReturns),
    cr('Sales', m.sales),
    dr('Sales Returns', m.salesReturns),
    dr('Wages', m.wages),
    dr('Carriage Inwards', m.carriageIn),
    ...m.expenses.map((e) => dr(e.head, e.amount)),
    ...(m.loan ? [dr(LOAN_INTEREST, (m.loan.amount * m.loan.rate * m.loan.paidMonths) / 1200)] : []),
    ...m.incomes.map((i) => cr(i.head, i.amount)),
    dr('Bad Debts', m.badDebts),
    ...(m.oldProvision > 0 ? [cr('Provision for Doubtful Debts', m.oldProvision)] : []),
    dr('Sundry Debtors', m.debtors),
    cr('Sundry Creditors', m.creditors),
    ...(m.billsPayable > 0 ? [cr('Bills Payable', m.billsPayable)] : []),
    ...(m.loan ? [cr('Bank Loan', m.loan.amount)] : []),
    dr('Cash in Hand', m.cash),
    ...(m.bank > 0 ? [dr('Cash at Bank', m.bank)] : []),
  ];
  return lines;
}

export const TB_HEAD = ['Particulars', 'Dr ₹', 'Cr ₹'];
const tbRow = (l: TbLine): string[] => [l.label, l.side === 'dr' ? rupees(l.amount) : '—', l.side === 'cr' ? rupees(l.amount) : '—'];

/** The whole trial balance with its total row. */
export function tbTable(m: CaseModel): Table {
  const lines = tbLines(m);
  const total = sumOf(lines.filter((l) => l.side === 'dr').map((l) => l.amount));
  return table(TB_HEAD, [...lines.map(tbRow), ['Total', rupees(total), rupees(total)]], `Trial balance of ${m.trader.firm} on ${yearEnd(m.y)}`);
}

export const GP_LINE = 'Gross Profit (from the Trading Account)';
export const NP_LINE = 'Net Profit for the year (after all adjustments)';

/** An extract of the trial balance: only the lines whose label passes `keep`, plus any extra lines. */
export function tbExtract(m: CaseModel, keep: (label: string) => boolean, extra: TbLine[] = []): Table {
  const lines = [...tbLines(m).filter((l) => keep(l.label)), ...extra];
  return table(TB_HEAD, lines.map(tbRow), `Extract of the trial balance of ${m.trader.firm} on ${yearEnd(m.y)}`);
}

// ---------------------------------------------------------------- the adjustments as printed

export type AdjText = { key: string; text: string };

const verbFor = (head: OutstandingHead) => (head === 'Rent' ? 'is' : 'are');

/** One printed sentence per adjustment, in the usual order. `only` limits them to the keys given. */
export function adjustmentTexts(m: CaseModel, only?: Set<string>): AdjText[] {
  const end = yearEnd(m.y);
  const out: AdjText[] = [];
  const add = (key: string, text: string) => {
    if (!only || only.has(key)) out.push({ key, text });
  };
  const c = m.closingStock;
  add(
    'closing',
    c.cost !== undefined && c.nrv !== undefined
      ? `Closing stock on ${end} cost ${rupees(c.cost)}; its net realisable value was ${rupees(c.nrv)}.`
      : `Closing stock on ${end} was valued at ${rupees(c.value)}.`,
  );
  if (m.outstanding) add('outstanding', `${m.outstanding.head} of ${rupees(m.outstanding.amount)} for March ${m.y + 1} ${verbFor(m.outstanding.head)} still unpaid.`);
  if (m.prepaid) {
    add(
      'prepaid',
      m.prepaid.premium !== undefined && m.prepaid.month !== undefined
        ? `Insurance includes a premium of ${rupees(m.prepaid.premium)} paid on ${firstOf(m.y, m.prepaid.month)} for one year.`
        : `Insurance prepaid at the year end is ${rupees(m.prepaid.amount)}.`,
    );
  }
  if (m.accrued !== undefined) add('accrued', `Commission of ${rupees(m.accrued)} earned during the year is still to be received.`);
  if (m.advance !== undefined) add('advance', `Rent Received includes ${rupees(m.advance)} received in advance for the next year.`);
  for (const f of m.fixed) {
    add(
      `dep:${f.head}`,
      f.addition
        ? `${f.head} includes an item costing ${rupees(f.addition.cost)} bought on ${firstOf(m.y, f.addition.month)}; charge depreciation on ${f.head} at ${f.rate}% a year, on that item for the months it was in use.`
        : `Charge depreciation on ${f.head} at ${f.rate}% a year.`,
    );
  }
  add(
    'provision',
    `Write off a further ${rupees(m.provision.further)} as bad debts and make the provision for doubtful debts ${m.provision.rate}% of the remaining debtors.`,
  );
  if (m.loan && m.loan.paidMonths < 12) {
    add('loan', `The Bank Loan was taken on ${yearStart(m.y)} at ${m.loan.rate}% interest a year; ${LOAN_INTEREST} in the trial balance covers ${m.loan.paidMonths} months.`);
  }
  if (m.ioc !== undefined) add('ioc', `Allow interest on capital at ${m.ioc}% a year.`);
  if (m.iod !== undefined) add('iod', `Interest on drawings amounts to ${rupees(m.iod)}.`);
  if (m.withdrawn !== undefined) add('withdrawn', `The proprietor took goods costing ${rupees(m.withdrawn)} for personal use; no entry has been made.`);
  if (m.samples !== undefined) add('samples', `Goods costing ${rupees(m.samples)} were given away as free samples; no entry has been made.`);
  if (m.fire) {
    add(
      'fire',
      m.fire.claim > 0
        ? `Goods costing ${rupees(m.fire.cost)} were destroyed by fire; the insurer admitted a claim of ${rupees(m.fire.claim)}, not yet received. No entry has been made.`
        : `Goods costing ${rupees(m.fire.cost)} were destroyed by fire; they were not insured. No entry has been made.`,
    );
  }
  return out;
}

export const ADJ_HEAD = ['No.', 'Adjustment'];
export const adjTable = (texts: AdjText[]): Table => table(ADJ_HEAD, texts.map((a, i) => [String(i + 1), a.text]), 'Adjustments');

// ---------------------------------------------------------------- conventions

export const NET_ROWS =
  'In the Trading Account, show purchases in one row after deducting purchases returns and any goods withdrawn or given away as samples, and sales in one row after deducting sales returns.';
export const FIRE_ROWS = 'Show goods lost by fire at cost on the credit side of the Trading Account, and the part not covered by insurance in the Profit and Loss Account.';
export const BAD_DEBT_ROW =
  'Show the bad debts in the trial balance, the further bad debts and the change in the provision for doubtful debts in one row of the Profit and Loss Account.';
export const FULL_YEAR_DEP = 'Depreciation is charged for a full year on the balances in the trial balance unless an adjustment says otherwise.';
export const NET_ASSETS =
  'In the Balance Sheet, show each fixed asset after its depreciation, sundry debtors after the further bad debts and the provision, and the capital as one closing figure.';
export const OPENING_CAPITAL = 'The capital in the trial balance is the capital at the start of the year; no capital was introduced during the year.';
export const STOCK_RULE = 'Closing stock is valued at the lower of cost and net realisable value.';
export const INSURANCE_SPREAD = 'Insurance is spread evenly over the months it covers.';

/** The conventions a statement drawn up from `m` depends on. */
export function caseConventions(m: CaseModel, parts: { trading?: boolean; pl?: boolean; bs?: boolean }): string[] {
  const out: string[] = ['The financial year ends on 31 March.', 'Amounts are in whole rupees.'];
  if (parts.trading) out.push(NET_ROWS, STOCK_RULE);
  if (m.fire && (parts.trading || parts.pl)) out.push(FIRE_ROWS);
  if (parts.pl) out.push(BAD_DEBT_ROW, FULL_YEAR_DEP);
  if (m.prepaid?.premium !== undefined && (parts.pl || parts.bs)) out.push(INSURANCE_SPREAD);
  if (parts.bs) out.push(NET_ASSETS);
  if (m.ioc !== undefined && (parts.pl || parts.bs)) out.push(OPENING_CAPITAL);
  return out;
}

// ---------------------------------------------------------------- the statements, by formula

export interface Statements {
  trading: FormatRow[];
  pl: FormatRow[];
  bs: FormatRow[];
  gp: number;
  np: number;
  closingCapital: number;
  bsTotal: number;
  purchasesNet: number;
  salesNet: number;
  newProvision: number;
  badDebtCharge: number;
  depreciation: { head: AssetHead; amount: number; full: number }[];
  interestOnCapital: number;
  loanOutstanding: number;
  fireLoss: number;
}

/** Depreciation on one asset: a full year on the old part, the months in use on an addition. */
export function depreciationOf(f: Fixed): number {
  if (!f.addition) return (f.amount * f.rate) / 100;
  return ((f.amount - f.addition.cost) * f.rate) / 100 + (f.addition.cost * f.rate * (12 - f.addition.month)) / 1200;
}

const expenseOf = (m: CaseModel, head: ExpenseHead) => m.expenses.find((e) => e.head === head)?.amount ?? 0;

/** P&L figure for an indirect expense after the adjustments on it. */
function expenseCharged(m: CaseModel, head: ExpenseHead): number {
  let x = expenseOf(m, head);
  if (m.outstanding?.head === head) x += m.outstanding.amount;
  if (head === 'Insurance' && m.prepaid) x -= m.prepaid.amount;
  if (head === 'Advertisement' && m.samples !== undefined) x += m.samples;
  return x;
}

function expenseTouched(m: CaseModel, head: ExpenseHead): boolean {
  return m.outstanding?.head === head || (head === 'Insurance' && m.prepaid !== undefined) || (head === 'Advertisement' && m.samples !== undefined);
}

function incomeCredited(m: CaseModel, head: IncomeHead, amount: number): number {
  if (head === 'Commission Received' && m.accrued !== undefined) return amount + m.accrued;
  if (head === 'Rent Received' && m.advance !== undefined) return amount - m.advance;
  return amount;
}

const incomeTouched = (m: CaseModel, head: IncomeHead) =>
  (head === 'Commission Received' && m.accrued !== undefined) || (head === 'Rent Received' && m.advance !== undefined);

export const L = {
  os: 'To Opening Stock',
  purchases: 'To Purchases less Returns',
  wages: 'To Wages',
  carriage: 'To Carriage Inwards',
  gpCd: 'To Gross Profit c/d',
  sales: 'By Sales less Returns',
  fire: 'By Goods Lost by Fire',
  closing: 'By Closing Stock',
  gpBd: 'By Gross Profit b/d',
  badDebts: 'To Bad Debts and Provision',
  ioc: 'To Interest on Capital',
  loss: 'To Loss by Fire',
  np: 'To Net Profit transferred to Capital',
  iod: 'By Interest on Drawings',
  loanInterest: `To ${LOAN_INTEREST}`,
  capital: 'Capital',
  debtors: 'Sundry Debtors less Provision',
  stock: 'Closing Stock',
  claim: 'Insurance Claim Receivable',
  prepaid: 'Prepaid Insurance',
  accrued: 'Accrued Commission',
  advance: 'Rent Received in Advance',
  loanOutstanding: 'Outstanding Interest on Loan',
} as const;

export const depLabel = (head: AssetHead) => `To Depreciation on ${head}`;
export const outstandingLabel = (head: OutstandingHead) => `Outstanding ${head}`;

/**
 * The three statements worked out by formula. `gpGiven` marks the gross profit row of the Profit and Loss
 * Account as printed (when the question gives the gross profit instead of the Trading Account).
 */
export function statementsOf(m: CaseModel, opts: { gpGiven?: boolean } = {}): Statements {
  const withdrawn = m.withdrawn ?? 0;
  const samples = m.samples ?? 0;
  const fireCost = m.fire?.cost ?? 0;
  const outWages = m.outstanding?.head === 'Wages' ? m.outstanding.amount : 0;
  const purchasesNet = m.purchases - m.purchasesReturns - withdrawn - samples;
  const salesNet = m.sales - m.salesReturns;
  const wagesCharged = m.wages + outWages;
  const debit = m.openingStock + purchasesNet + wagesCharged + m.carriageIn;
  const credit = salesNet + fireCost + m.closingStock.value;
  const gp = credit - debit;
  const trading: FormatRow[] = [
    left(L.os, m.openingStock, true),
    left(L.purchases, purchasesNet),
    left(L.wages, wagesCharged, outWages === 0),
    left(L.carriage, m.carriageIn, true),
    left(L.gpCd, gp),
    right(L.sales, salesNet),
    ...(fireCost > 0 ? [right(L.fire, fireCost)] : []),
    right(L.closing, m.closingStock.value),
    totalRow(credit),
  ];

  const remaining = m.debtors - m.provision.further;
  const newProvision = (remaining * m.provision.rate) / 100;
  const badDebtCharge = m.badDebts + m.provision.further + newProvision - m.oldProvision;
  const depreciation = m.fixed.map((f) => ({ head: f.head, amount: depreciationOf(f), full: (f.amount * f.rate) / 100 }));
  const interestOnCapital = m.ioc !== undefined ? (m.capital * m.ioc) / 100 : 0;
  const loanFull = m.loan ? (m.loan.amount * m.loan.rate) / 100 : 0;
  const loanPaid = m.loan ? (m.loan.amount * m.loan.rate * m.loan.paidMonths) / 1200 : 0;
  const loanOutstanding = loanFull - loanPaid;
  const fireLoss = m.fire ? m.fire.cost - m.fire.claim : 0;
  const plDebits: FormatRow[] = [
    ...m.expenses.map((e) => left(`To ${e.head}`, expenseCharged(m, e.head), !expenseTouched(m, e.head))),
    ...(m.loan ? [left(L.loanInterest, loanFull, loanOutstanding === 0)] : []),
    left(L.badDebts, badDebtCharge),
    ...depreciation.map((d) => left(depLabel(d.head), d.amount)),
    ...(interestOnCapital > 0 ? [left(L.ioc, interestOnCapital)] : []),
    ...(fireLoss > 0 ? [left(L.loss, fireLoss)] : []),
  ];
  const plCredits: FormatRow[] = [
    right(L.gpBd, gp, opts.gpGiven === true),
    ...m.incomes.map((i) => right(`By ${i.head}`, incomeCredited(m, i.head, i.amount), !incomeTouched(m, i.head))),
    ...(m.iod !== undefined ? [right(L.iod, m.iod)] : []),
  ];
  const plCr = sumOf(plCredits.map((r) => r.cells[1] ?? 0));
  const np = plCr - sumOf(plDebits.map((r) => r.cells[0] ?? 0));
  const pl: FormatRow[] = [...plDebits, left(L.np, np), ...plCredits, totalRow(plCr)];

  const closingCapital = m.capital + np + interestOnCapital - m.drawings - withdrawn - (m.iod ?? 0);
  const liabilities: FormatRow[] = [
    left(L.capital, closingCapital),
    ...(m.loan ? [left('Bank Loan', m.loan.amount, true)] : []),
    left('Sundry Creditors', m.creditors, true),
    ...(m.billsPayable > 0 ? [left('Bills Payable', m.billsPayable, true)] : []),
    ...(m.outstanding ? [left(outstandingLabel(m.outstanding.head), m.outstanding.amount)] : []),
    ...(loanOutstanding > 0 ? [left(L.loanOutstanding, loanOutstanding)] : []),
    ...(m.advance !== undefined ? [left(L.advance, m.advance)] : []),
  ];
  const assets: FormatRow[] = [
    ...m.fixed.map((f, i) => right(f.head, f.amount - (depreciation[i]?.amount ?? NaN))),
    right(L.stock, m.closingStock.value),
    right(L.debtors, remaining - newProvision),
    ...(m.fire && m.fire.claim > 0 ? [right(L.claim, m.fire.claim)] : []),
    ...(m.prepaid ? [right(L.prepaid, m.prepaid.amount)] : []),
    ...(m.accrued !== undefined ? [right(L.accrued, m.accrued)] : []),
    right('Cash at Bank', m.bank, true),
    right('Cash in Hand', m.cash, true),
  ];
  const bsTotal = sumOf(assets.map((r) => r.cells[1] ?? 0));
  const bs: FormatRow[] = [...liabilities, ...assets, totalRow(bsTotal)];

  return {
    trading,
    pl,
    bs,
    gp,
    np,
    closingCapital,
    bsTotal,
    purchasesNet,
    salesNet,
    newProvision,
    badDebtCharge,
    depreciation,
    interestOnCapital,
    loanOutstanding,
    fireLoss,
  };
}

// ---------------------------------------------------------------- working lines

/** Working notes for the adjustments, one line each, as a learner would write them. */
export function workingNotes(m: CaseModel, s: Statements): { title: string; text: string }[] {
  const out: { title: string; text: string }[] = [];
  const c = m.closingStock;
  if (c.cost !== undefined && c.nrv !== undefined) {
    out.push({ title: 'Closing stock', text: `Lower of cost ${rupees(c.cost)} and net realisable value ${rupees(c.nrv)} = ${rupees(c.value)}` });
  }
  const less = [rupees(m.purchasesReturns), ...(m.withdrawn !== undefined ? [rupees(m.withdrawn)] : []), ...(m.samples !== undefined ? [rupees(m.samples)] : [])];
  out.push({ title: 'Purchases less returns', text: `${rupees(m.purchases)} - ${less.join(' - ')} = ${rupees(s.purchasesNet)}` });
  const remaining = m.debtors - m.provision.further;
  out.push({
    title: 'Bad debts and provision',
    text: `New provision ${rupees(remaining)} × ${m.provision.rate}% = ${rupees(s.newProvision)}; charge ${rupees(m.badDebts)} + ${rupees(m.provision.further)} + ${rupees(s.newProvision)} - ${rupees(m.oldProvision)} = ${rupees(s.badDebtCharge)}`,
  });
  for (const f of m.fixed) {
    const d = depreciationOf(f);
    out.push({
      title: `Depreciation on ${f.head}`,
      text: f.addition
        ? `(${rupees(f.amount)} - ${rupees(f.addition.cost)}) × ${f.rate}% + ${rupees(f.addition.cost)} × ${f.rate}% × ${12 - f.addition.month}/12 = ${rupees(d)}`
        : `${rupees(f.amount)} × ${f.rate}% = ${rupees(d)}`,
    });
  }
  if (m.prepaid?.premium !== undefined && m.prepaid.month !== undefined) {
    out.push({ title: 'Prepaid insurance', text: `${rupees(m.prepaid.premium)} × ${m.prepaid.month}/12 = ${rupees(m.prepaid.amount)}` });
  }
  if (m.loan && s.loanOutstanding > 0) {
    out.push({ title: 'Interest on loan outstanding', text: `${rupees(m.loan.amount)} × ${m.loan.rate}% × ${12 - m.loan.paidMonths}/12 = ${rupees(s.loanOutstanding)}` });
  }
  if (m.ioc !== undefined) out.push({ title: 'Interest on capital', text: `${rupees(m.capital)} × ${m.ioc}% = ${rupees(s.interestOnCapital)}` });
  if (m.fire) out.push({ title: 'Loss by fire', text: `${rupees(m.fire.cost)} - claim ${rupees(m.fire.claim)} = ${rupees(s.fireLoss)}` });
  const minus = [rupees(m.drawings), ...(m.withdrawn !== undefined ? [rupees(m.withdrawn)] : []), ...(m.iod !== undefined ? [rupees(m.iod)] : [])];
  out.push({
    title: 'Closing capital',
    text: `${rupees(m.capital)} + ${rupees(s.np)}${m.ioc !== undefined ? ` + ${rupees(s.interestOnCapital)}` : ''} - ${minus.join(' - ')} = ${rupees(s.closingCapital)}`,
  });
  return out;
}

// ---------------------------------------------------------------- named slips

/** Wrong gross profits, each the exact result of one slip. */
export function gpSlips(m: CaseModel, s: Statements): CommonError<number>[] {
  const out: CommonError<number>[] = [];
  out.push(err(s.gp + m.salesReturns, 'Did not deduct the sales returns from sales.', 'Goods returned by customers are not sales; they come off the sales figure.'));
  out.push(err(s.gp - m.purchasesReturns, 'Did not deduct the purchases returns from purchases.', 'Goods sent back to suppliers are not part of the cost of goods bought.'));
  if (m.withdrawn !== undefined) {
    out.push(err(s.gp - m.withdrawn, 'Did not take the goods withdrawn out of purchases.', 'Goods taken by the proprietor were not sold, so their cost leaves purchases (and goes to drawings).', true));
  }
  if (m.fire) out.push(err(s.gp - m.fire.cost, 'Did not credit the goods lost by fire to the Trading Account.', 'Goods lost by fire were bought but neither sold nor in stock; crediting them keeps the gross profit to normal trading.', m.withdrawn === undefined ? true : undefined));
  if (m.outstanding?.head === 'Wages') out.push(err(s.gp + m.outstanding.amount, 'Left out the outstanding wages.', 'Wages for March are an expense of this year even though they are unpaid.', m.withdrawn === undefined && !m.fire ? true : undefined));
  if (m.samples !== undefined) out.push(err(s.gp - m.samples, 'Did not take the free samples out of purchases.', 'Goods given away as samples were not sold; their cost moves from purchases to advertisement.'));
  const c = m.closingStock;
  if (c.cost !== undefined && c.nrv !== undefined) {
    const other = Math.max(c.cost, c.nrv);
    out.push(err(s.gp + other - c.value, `Valued the closing stock at the higher figure, ${rupees(other)}.`, 'Stock is valued at the lower of cost and net realisable value.'));
  }
  const co = expenseOf(m, 'Carriage Outwards');
  if (co > 0) out.push(err(s.gp - co, 'Charged carriage outwards in the Trading Account.', 'Carriage outwards is a selling expense of the Profit and Loss Account.'));
  out.push(err(s.gp - m.closingStock.value, 'Left out the closing stock.', 'Goods still in hand on 31 March were not sold; they are credited to the Trading Account.'));
  if (!out.some((e) => e.key === true)) out[out.length - 1] = { ...out[out.length - 1]!, key: true };
  return out;
}

/** Wrong net profits, each the exact result of one slip. */
export function npSlips(m: CaseModel, s: Statements): CommonError<number>[] {
  const out: CommonError<number>[] = [];
  if (m.oldProvision > 0) {
    out.push(err(s.np - m.oldProvision, 'Charged the new provision in full without taking off the old provision.', 'The old provision is already in the books, so only the change is charged this year.', true));
  }
  out.push(
    err(
      s.np - (m.provision.further * m.provision.rate) / 100,
      'Worked out the provision on the debtors before writing off the further bad debts.',
      'The provision is made on the debtors that remain after the further bad debts.',
      m.oldProvision > 0 ? undefined : true,
    ),
  );
  if (m.outstanding) out.push(err(s.np + m.outstanding.amount, `Left out the outstanding ${m.outstanding.head.toLowerCase()}.`, 'An expense of this year is charged whether or not it has been paid.'));
  if (m.prepaid) out.push(err(s.np - 2 * m.prepaid.amount, 'Added the prepaid insurance to the expense instead of deducting it.', 'The prepaid part belongs to next year, so it comes off this year’s insurance.'));
  if (m.accrued !== undefined) out.push(err(s.np - m.accrued, 'Left out the commission still to be received.', 'Income earned this year counts even before the cash comes in.'));
  if (m.advance !== undefined) out.push(err(s.np + m.advance, 'Did not deduct the rent received in advance.', 'Rent received for next year is not income of this year; it is a liability.'));
  if (m.fire && m.fire.claim > 0) out.push(err(s.np - m.fire.claim, 'Charged the whole cost of the goods lost by fire, ignoring the insurance claim.', 'Only the part the insurer will not pay is a loss to the business.'));
  if (m.ioc !== undefined) out.push(err(s.np + s.interestOnCapital, 'Left out the interest on capital.', 'Interest allowed on capital is charged to the Profit and Loss Account before the net profit.'));
  if (m.iod !== undefined) out.push(err(s.np - m.iod, 'Left out the interest on drawings.', 'Interest charged on drawings is an income of the business.'));
  if (m.samples !== undefined) out.push(err(s.np + m.samples, 'Took the samples out of purchases but did not add them to advertisement.', 'Free samples are an advertising expense of the business.'));
  if (s.loanOutstanding > 0) out.push(err(s.np + s.loanOutstanding, 'Charged only the loan interest already paid.', 'Interest for the whole year the loan was used belongs to this year.'));
  const add = m.fixed.find((f) => f.addition);
  if (add) {
    const d = s.depreciation.find((x) => x.head === add.head);
    if (d) out.push(err(s.np - (d.full - d.amount), `Charged a full year of depreciation on the item added to ${add.head}.`, 'An item bought during the year is depreciated only for the months it was in use.'));
  }
  out.push(err(s.np - m.closingStock.value, 'Left out the closing stock.', 'Goods still in hand on 31 March are credited to the Trading Account.'));
  return out;
}

/** Wrong closing capitals. */
export function capitalSlips(m: CaseModel, s: Statements): CommonError<number>[] {
  const out: CommonError<number>[] = [];
  if (m.withdrawn !== undefined) out.push(err(s.closingCapital + m.withdrawn, 'Did not add the goods withdrawn to drawings.', 'Goods taken for personal use are drawings and reduce the capital.', true));
  if (m.ioc !== undefined) out.push(err(s.closingCapital - s.interestOnCapital, 'Did not add the interest on capital to the capital.', 'Interest on capital is credited to the proprietor’s capital.', m.withdrawn === undefined ? true : undefined));
  if (m.iod !== undefined) out.push(err(s.closingCapital + 2 * m.iod, 'Added the interest on drawings to the capital instead of deducting it.', 'Interest on drawings is charged to the proprietor and reduces the capital.'));
  out.push(err(s.closingCapital + m.drawings, 'Did not deduct the drawings.', 'Drawings are taken out of the capital.', m.withdrawn === undefined && m.ioc === undefined ? true : undefined));
  out.push(err(s.closingCapital - s.np, 'Left out the net profit.', 'The net profit of the year belongs to the proprietor and is added to the capital.'));
  return out;
}

/** Wrong Balance Sheet totals, worked out on the assets side. */
export function bsSlips(m: CaseModel, s: Statements): CommonError<number>[] {
  const dep = sumOf(s.depreciation.map((d) => d.amount));
  const out: CommonError<number>[] = [
    err(s.bsTotal + dep, 'Showed the fixed assets at the trial balance figures, without deducting depreciation.', 'Each asset is shown at its balance less this year’s depreciation.', true),
    err(s.bsTotal + s.newProvision, 'Did not deduct the provision for doubtful debts from the debtors.', 'Debtors are shown at the amount expected to be collected.'),
    err(s.bsTotal - m.closingStock.value, 'Left the closing stock out of the Balance Sheet.', 'Closing stock is credited in the Trading Account and also shown as a current asset.'),
  ];
  if (m.prepaid) out.push(err(s.bsTotal - m.prepaid.amount, 'Did not show the prepaid insurance as an asset.', 'Insurance paid for next year is a benefit still to come.'));
  if (m.fire && m.fire.claim > 0) out.push(err(s.bsTotal - m.fire.claim, 'Did not show the insurance claim as an asset.', 'The claim admitted is money due to the business.'));
  out.push(err(s.bsTotal + m.provision.further, 'Did not deduct the further bad debts from the debtors.', 'Debts written off will never be collected.'));
  return out;
}
