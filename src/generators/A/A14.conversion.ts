/**
 * A14 conversion method: the opening entry from a statement of affairs, and a case of a single entry
 * trader whose figures are converted into final accounts: opening capital, credit sales and purchases
 * from the total accounts, the closing cash and bank balance, the Trading Account, the net profit, a set
 * of missing figures, and the full final accounts as an exam-size set. `generate` works the case from
 * its own variables; `verify` reads the printed tables back, posts them to ledger accounts and compares.
 */
import type { CommonError, EntryLine, EntryQuestion, FormatQuestion, FormatRow, NumericQuestion, Question, SetQuestion, Table } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  CAPITAL_RULE,
  DR_CR,
  FY_END,
  LIAB_ASSET,
  NO_OTHER,
  T_FORM,
  TOPIC,
  WHOLE,
  WHOLE_ANSWER,
  answerIs,
  entryBody,
  entryOk,
  err,
  formatBody,
  formatOk,
  left,
  line,
  longTemplate,
  meta,
  near,
  numericBody,
  pickTrader,
  pickYear,
  right,
  rowsOf,
  rupees,
  sumOf,
  totalRow,
  yearEnd,
  yearStart,
  type Body,
  type Trader,
} from './A14.shared';

// ---------------------------------------------------------------- the opening entry

const OPEN_ASSETS = ['Cash at bank', 'Sundry debtors', 'Stock', 'Furniture'] as const;
const OPEN_LIABS = ['Sundry creditors', 'Bills payable'] as const;
const ACCOUNT: Record<string, string> = {
  'Cash at bank': 'Bank A/c',
  'Sundry debtors': 'Sundry Debtors A/c',
  Stock: 'Stock A/c',
  Furniture: 'Furniture A/c',
  'Sundry creditors': 'Sundry Creditors A/c',
  'Bills payable': 'Bills Payable A/c',
};
const ac = (label: string) => ACCOUNT[label] ?? `${label} A/c`;

function openingLines(rows: string[][]): EntryLine[] | null {
  const lines: EntryLine[] = [];
  let assets = 0;
  let liabs = 0;
  for (const [label, cell] of rows) {
    const v = Number((cell ?? '').replace(/[^\d]/g, ''));
    if ((OPEN_ASSETS as readonly string[]).includes(label ?? '')) {
      assets += v;
      lines.push(line(ac(label ?? ''), 'dr', v));
    } else if ((OPEN_LIABS as readonly string[]).includes(label ?? '')) {
      liabs += v;
      lines.push(line(ac(label ?? ''), 'cr', v));
    } else return null;
  }
  return [...lines, line('Capital A/c', 'cr', assets - liabs)];
}

export const entryOpeningEntryTemplate: Template<EntryQuestion> = {
  ...meta('A14.entry-opening-entry', 'c8', 'entry', 'medium', 3),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const withBills = rng.bool();
    const pairs: [string, number][] = [
      ['Cash at bank', rng.step(20000, 120000, 1000)],
      ['Sundry debtors', rng.step(40000, 250000, 1000)],
      ['Stock', rng.step(60000, 300000, 1000)],
      ['Furniture', rng.step(20000, 120000, 1000)],
      ['Sundry creditors', rng.step(30000, 200000, 1000)],
      ...(withBills ? ([['Bills payable', rng.step(10000, 60000, 1000)]] as [string, number][]) : []),
    ];
    const rows = pairs.map(([l, v]) => [l, rupees(v)]);
    const answer = openingLines(rows);
    if (answer === null) return null;
    const capital = answer.at(-1)?.amount ?? 0;
    if (capital < 100000) return null;
    const assets = answer.filter((l) => l.side === 'dr');
    const liabs = answer.filter((l) => l.side === 'cr' && l.account !== 'Capital A/c');
    const assetTotal = sumOf(assets.map((l) => l.amount));
    const liabTotal = sumOf(liabs.map((l) => l.amount));
    return entryBody(rng, {
      prompt: rich(`${t.owner} has kept the books of ${t.firm} by single entry and decides to change to double entry from ${yearStart(y)}. The statement of affairs on that date shows the items below. Pass the opening entry.`, [table(['Item', 'Amount'], rows)]),
      conventions: [WHOLE, CAPITAL_RULE, 'Pass one compound entry, with the capital as the balancing figure.'],
      hints: ['Every asset is debited and every liability credited.', 'Capital is the figure that balances the entry.'],
      working: [
        { title: 'Assets', text: rupees(assetTotal) },
        { title: 'Liabilities', text: rupees(liabTotal) },
        { title: 'Capital', text: `${rupees(assetTotal)} - ${rupees(liabTotal)} = ${rupees(capital)}` },
      ],
      explanation: `The opening entry debits each asset and credits each liability; the capital of ${rupees(capital)} is credited as the balancing figure.`,
      answer,
      narration: 'Being the assets and liabilities brought into the books on changing to double entry.',
      distractors: ['Drawings A/c', 'Purchases A/c', 'Profit and Loss A/c', 'Cash A/c'],
      errors: [
        err([...assets, ...liabs.map((l) => ({ ...l, side: 'dr' as const })), line('Capital A/c', 'cr', assetTotal + liabTotal)], 'Debited the liabilities as well as the assets.', 'Liabilities are amounts owed by the business, so their accounts are credited.', true),
        err([...assets, line('Capital A/c', 'cr', assetTotal)], 'Left out the liabilities and credited the whole of the assets to capital.', 'Capital is only what is left after the liabilities.'),
        err(answer.map((l) => ({ ...l, side: l.side === 'dr' ? ('cr' as const) : ('dr' as const) })), 'Reversed the entry.', 'Assets have debit balances and liabilities and capital credit balances.'),
      ],
    });
  },
  verify(q) {
    const expected = openingLines(rowsOf(q));
    return expected !== null && entryOk(q, expected);
  },
};

// ---------------------------------------------------------------- the case

interface Case {
  t: Trader;
  y: number;
  openCash: number;
  openDebtors: number;
  openStock: number;
  furniture: number;
  openCreditors: number;
  closeDebtors: number;
  closeStock: number;
  closeCreditors: number;
  cashSales: number;
  fromDebtors: number;
  toCreditors: number;
  cashPurchases: number;
  wages: number;
  salaries: number;
  rent: number;
  drawings: number;
  discA: number;
  bad: number;
  discR: number;
  depRate: number;
}

/** The figures the case leads to, worked from its variables. */
interface Results {
  openCapital: number;
  creditSales: number;
  creditPurchases: number;
  closeCash: number;
  sales: number;
  purchases: number;
  gp: number;
  dep: number;
  np: number;
  closeCapital: number;
}

const r1000 = (n: number) => Math.round(n / 1000) * 1000;

function buildCase(rng: Rng): { m: Case; res: Results } | null {
  const creditSales = rng.step(300000, 1000000, 5000);
  const creditPurchases = r1000((creditSales * rng.int(65, 80)) / 100);
  const m: Case = {
    t: pickTrader(rng),
    y: pickYear(rng),
    openCash: rng.step(20000, 100000, 1000),
    openDebtors: rng.step(50000, 250000, 1000),
    openStock: rng.step(60000, 250000, 1000),
    furniture: rng.step(40000, 150000, 1000),
    openCreditors: rng.step(40000, 200000, 1000),
    closeDebtors: rng.step(50000, 300000, 1000),
    closeStock: rng.step(60000, 300000, 1000),
    closeCreditors: rng.step(40000, 220000, 1000),
    cashSales: 0,
    fromDebtors: 0,
    toCreditors: 0,
    cashPurchases: rng.step(20000, 100000, 1000),
    wages: rng.step(20000, 100000, 1000),
    salaries: rng.step(36000, 180000, 1000),
    rent: rng.step(24000, 96000, 3000),
    drawings: rng.step(36000, 150000, 1000),
    discA: rng.step(2000, 15000, 500),
    bad: rng.step(1000, 10000, 500),
    discR: rng.step(1000, 12000, 500),
    depRate: rng.pick([5, 10, 15, 20]),
  };
  m.fromDebtors = m.openDebtors + creditSales - m.discA - m.bad - m.closeDebtors;
  m.toCreditors = m.openCreditors + creditPurchases - m.discR - m.closeCreditors;
  if (m.fromDebtors < creditSales / 2 || m.toCreditors < creditPurchases / 2) return null;
  const closeCash = m.openCash + rng.step(5000, 100000, 1000);
  // Cash sales are what the summary needs to leave the chosen closing balance.
  m.cashSales = closeCash + m.toCreditors + m.cashPurchases + m.wages + m.salaries + m.rent + m.drawings - m.openCash - m.fromDebtors;
  if (m.cashSales < 30000) return null;
  const sales = creditSales + m.cashSales;
  const purchases = creditPurchases + m.cashPurchases;
  const gp = sales + m.closeStock - m.openStock - purchases - m.wages;
  const dep = (m.furniture * m.depRate) / 100;
  const np = gp + m.discR - m.salaries - m.rent - m.discA - m.bad - dep;
  if (gp <= 0 || np < 10000) return null;
  const openCapital = m.openCash + m.openDebtors + m.openStock + m.furniture - m.openCreditors;
  if (openCapital < 100000) return null;
  return { m, res: { openCapital, creditSales, creditPurchases, closeCash, sales, purchases, gp, dep, np, closeCapital: openCapital + np - m.drawings } };
}

/** Build a case, trying a few draws so one awkward draw does not reject the whole attempt. */
function caseFor(rng: Rng): { m: Case; res: Results } | null {
  for (let i = 0; i < 4; i++) {
    const built = buildCase(rng);
    if (built !== null) return built;
  }
  return null;
}

const L = {
  cash: 'Cash and bank',
  debtors: 'Sundry debtors',
  stock: 'Stock',
  furniture: 'Furniture',
  creditors: 'Sundry creditors',
  cashSales: 'Cash sales',
  fromDebtors: 'Received from debtors',
  toCreditors: 'Paid to creditors',
  cashPurchases: 'Cash purchases',
  wages: 'Wages',
  salaries: 'Salaries',
  rent: 'Rent',
  drawings: 'Drawings',
} as const;

function caseTables(m: Case): Table[] {
  return [
    table(
      ['Item', yearStart(m.y), yearEnd(m.y)],
      [
        [L.cash, rupees(m.openCash), '—'],
        [L.debtors, rupees(m.openDebtors), rupees(m.closeDebtors)],
        [L.stock, rupees(m.openStock), rupees(m.closeStock)],
        [L.furniture, rupees(m.furniture), '—'],
        [L.creditors, rupees(m.openCreditors), rupees(m.closeCreditors)],
      ],
      'Balances',
    ),
    table(
      ['Item', 'Amount'],
      [
        [L.cashSales, rupees(m.cashSales)],
        [L.fromDebtors, rupees(m.fromDebtors)],
        [L.toCreditors, rupees(m.toCreditors)],
        [L.cashPurchases, rupees(m.cashPurchases)],
        [L.wages, rupees(m.wages)],
        [L.salaries, rupees(m.salaries)],
        [L.rent, rupees(m.rent)],
        [L.drawings, rupees(m.drawings)],
      ],
      'Cash and bank summary for the year',
    ),
    table(
      ['No.', 'Other information'],
      [
        ['1', `Discount allowed to debtors: ${rupees(m.discA)}.`],
        ['2', `Bad debts written off: ${rupees(m.bad)}.`],
        ['3', `Discount received from creditors: ${rupees(m.discR)}.`],
        ['4', `Depreciate furniture by ${m.depRate}% a year. No furniture was bought or sold during the year.`],
      ],
      'Other information',
    ),
  ];
}

const CASE_CONVENTIONS = [FY_END, WHOLE, NO_OTHER, CAPITAL_RULE, 'Cash in hand and cash at bank are taken together.'];

/** The printed figures read back from a case question. */
interface Printed {
  open: Record<string, number>;
  close: Record<string, number>;
  cash: Record<string, number>;
  discA: number;
  bad: number;
  discR: number;
  depRate: number;
}

function readPrinted(tables: Table[] | undefined): Printed | null {
  const [bal, cb, info] = tables ?? [];
  if (bal === undefined || cb === undefined || info === undefined) return null;
  const col = (i: 1 | 2) => Object.fromEntries(bal.rows.filter((r) => r[i] !== '—').map((r) => [r[0] ?? '', Number((r[i] ?? '').replace(/[^\d]/g, ''))]));
  const text = info.rows.map((r) => r[1] ?? '').join(' ');
  const amt = (re: RegExp) => Number((re.exec(text)?.[1] ?? '').replace(/,/g, ''));
  const p: Printed = {
    open: col(1),
    close: col(2),
    cash: Object.fromEntries(cb.rows.map((r) => [r[0] ?? '', Number((r[1] ?? '').replace(/[^\d]/g, ''))])),
    discA: amt(/Discount allowed to debtors: ₹ ([\d,]+)/),
    bad: amt(/Bad debts written off: ₹ ([\d,]+)/),
    discR: amt(/Discount received from creditors: ₹ ([\d,]+)/),
    depRate: amt(/Depreciate furniture by (\d+)%/),
  };
  return [p.discA, p.bad, p.discR, p.depRate].every(Number.isFinite) ? p : null;
}

/** Post the printed figures to ledger accounts (debit positive) and read the results off them. */
function ledgerResults(p: Printed): Results {
  const bal = new Map<string, number>();
  const post = (dr: string, cr: string, n: number) => {
    bal.set(dr, (bal.get(dr) ?? 0) + n);
    bal.set(cr, (bal.get(cr) ?? 0) - n);
  };
  const b = (a: string) => bal.get(a) ?? 0;
  // Opening balances against capital.
  for (const a of [L.cash, L.debtors, L.stock, L.furniture]) post(a, 'Capital', p.open[a] ?? 0);
  post('Capital', L.creditors, p.open[L.creditors] ?? 0);
  const openCapital = -b('Capital');
  // The cash and bank summary.
  const c = p.cash;
  post(L.cash, 'Sales', c[L.cashSales] ?? 0);
  post(L.cash, L.debtors, c[L.fromDebtors] ?? 0);
  post(L.creditors, L.cash, c[L.toCreditors] ?? 0);
  post('Purchases', L.cash, c[L.cashPurchases] ?? 0);
  post('Wages', L.cash, c[L.wages] ?? 0);
  post('Salaries', L.cash, c[L.salaries] ?? 0);
  post('Rent', L.cash, c[L.rent] ?? 0);
  post('Drawings', L.cash, c[L.drawings] ?? 0);
  // Non-cash items.
  post('Discount Allowed', L.debtors, p.discA);
  post('Bad Debts', L.debtors, p.bad);
  post(L.creditors, 'Discount Received', p.discR);
  // Credit sales and purchases close the personal accounts to their closing balances.
  const creditSales = (p.close[L.debtors] ?? 0) - b(L.debtors);
  post(L.debtors, 'Sales', creditSales);
  const creditPurchases = b(L.creditors) + (p.close[L.creditors] ?? 0);
  post('Purchases', L.creditors, creditPurchases);
  const dep = ((p.open[L.furniture] ?? 0) * p.depRate) / 100;
  post('Depreciation', L.furniture, dep);
  // Trading and Profit and Loss.
  const closeStock = p.close[L.stock] ?? 0;
  const gp = -b('Sales') + closeStock - b(L.stock) - b('Purchases') - b('Wages');
  const np = gp - b('Discount Received') - b('Salaries') - b('Rent') - b('Discount Allowed') - b('Bad Debts') - b('Depreciation');
  return {
    openCapital,
    creditSales,
    creditPurchases,
    closeCash: b(L.cash),
    sales: -b('Sales'),
    purchases: b('Purchases'),
    gp,
    dep,
    np,
    closeCapital: openCapital + np - b('Drawings'),
  };
}

// The statements laid out from the results and the printed figures.

function debtorsAccount(p: Printed, r: Results): FormatRow[] {
  const open = p.open[L.debtors] ?? 0;
  return [
    left('To Balance b/d', open, true),
    left('To Credit Sales', r.creditSales),
    right('By Cash and Bank', p.cash[L.fromDebtors] ?? 0, true),
    right('By Discount Allowed', p.discA, true),
    right('By Bad Debts', p.bad, true),
    right('By Balance c/d', p.close[L.debtors] ?? 0, true),
    totalRow(open + r.creditSales),
  ];
}

function creditorsAccount(p: Printed, r: Results): FormatRow[] {
  const open = p.open[L.creditors] ?? 0;
  return [
    left('To Cash and Bank', p.cash[L.toCreditors] ?? 0, true),
    left('To Discount Received', p.discR, true),
    left('To Balance c/d', p.close[L.creditors] ?? 0, true),
    right('By Balance b/d', open, true),
    right('By Credit Purchases', r.creditPurchases),
    totalRow(open + r.creditPurchases),
  ];
}

function tradingAccount(p: Printed, r: Results): FormatRow[] {
  const close = p.close[L.stock] ?? 0;
  return [
    left('To Opening Stock', p.open[L.stock] ?? 0, true),
    left('To Purchases', r.purchases),
    left('To Wages', p.cash[L.wages] ?? 0, true),
    left('To Gross Profit c/d', r.gp),
    right('By Sales', r.sales),
    right('By Closing Stock', close, true),
    totalRow(r.sales + close),
  ];
}

function plAccount(p: Printed, r: Results): FormatRow[] {
  return [
    left('To Salaries', p.cash[L.salaries] ?? 0, true),
    left('To Rent', p.cash[L.rent] ?? 0, true),
    left('To Discount Allowed', p.discA, true),
    left('To Bad Debts', p.bad, true),
    left('To Depreciation on Furniture', r.dep),
    left('To Net Profit transferred to Capital', r.np),
    right('By Gross Profit b/d', r.gp),
    right('By Discount Received', p.discR, true),
    totalRow(r.gp + p.discR),
  ];
}

function balanceSheet(p: Printed, r: Results): FormatRow[] {
  const total = r.closeCapital + (p.close[L.creditors] ?? 0);
  return [
    left('Capital', r.closeCapital),
    left('Sundry Creditors', p.close[L.creditors] ?? 0, true),
    right('Furniture less Depreciation', (p.open[L.furniture] ?? 0) - r.dep),
    right('Closing Stock', p.close[L.stock] ?? 0, true),
    right('Sundry Debtors', p.close[L.debtors] ?? 0, true),
    right('Cash and Bank', r.closeCash),
    totalRow(total),
  ];
}

/** The printed figures of a freshly built case, without reading text back (for generate). */
function printedOf(m: Case): Printed {
  return {
    open: { [L.cash]: m.openCash, [L.debtors]: m.openDebtors, [L.stock]: m.openStock, [L.furniture]: m.furniture, [L.creditors]: m.openCreditors },
    close: { [L.debtors]: m.closeDebtors, [L.stock]: m.closeStock, [L.creditors]: m.closeCreditors },
    cash: {
      [L.cashSales]: m.cashSales,
      [L.fromDebtors]: m.fromDebtors,
      [L.toCreditors]: m.toCreditors,
      [L.cashPurchases]: m.cashPurchases,
      [L.wages]: m.wages,
      [L.salaries]: m.salaries,
      [L.rent]: m.rent,
      [L.drawings]: m.drawings,
    },
    discA: m.discA,
    bad: m.bad,
    discR: m.discR,
    depRate: m.depRate,
  };
}

// ---------------------------------------------------------------- numeric bodies on the case

type NumBody = Body<NumericQuestion>;

function openCapitalBody(m: Case, r: Results, prompt: NumBody['prompt'], conventions: string[]): NumBody | null {
  const assets = m.openCash + m.openDebtors + m.openStock + m.furniture;
  return numericBody({
    prompt,
    conventions,
    hints: ['Opening capital = opening assets - opening liabilities.'],
    working: [{ title: 'Opening capital', text: `${rupees(m.openCash)} + ${rupees(m.openDebtors)} + ${rupees(m.openStock)} + ${rupees(m.furniture)} - ${rupees(m.openCreditors)} = ${rupees(r.openCapital)}` }],
    explanation: `The opening statement of affairs gives assets of ${rupees(assets)} less creditors of ${rupees(m.openCreditors)}: capital ${rupees(r.openCapital)}.`,
    answer: r.openCapital,
    errors: [
      err(assets, 'Left out the opening creditors.', 'Capital is what remains after the outside liabilities.', true),
      err(r.openCapital + 2 * m.openCreditors, 'Added the creditors as if they were an asset.', 'Creditors are owed by the business.'),
      err(r.openCapital - m.openStock, 'Left out the opening stock.', 'Stock in hand at the start is an asset.'),
    ],
  });
}

function creditSalesBody(m: Case, r: Results, prompt: NumBody['prompt'], conventions: string[]): NumBody | null {
  return numericBody({
    prompt,
    conventions,
    hints: ['Credit sales balance the total debtors account.'],
    working: [{ title: 'Credit sales', text: `${rupees(m.fromDebtors)} + ${rupees(m.discA)} + ${rupees(m.bad)} + ${rupees(m.closeDebtors)} - ${rupees(m.openDebtors)} = ${rupees(r.creditSales)}` }],
    explanation: `The credit side of the total debtors account (cash, discount, bad debts and closing balance) less the opening debtors gives credit sales of ${rupees(r.creditSales)}.`,
    answer: r.creditSales,
    errors: [
      err(r.creditSales - m.discA - m.bad, 'Left out the discount allowed and the bad debts.', 'Both reduce what debtors owe without any cash.', true),
      err(r.creditSales + m.cashSales, 'Added the cash sales.', 'Cash sales never pass through the debtors.'),
      err(r.creditSales + 2 * m.openDebtors, 'Put the opening debtors on the credit side.', 'Opening debtors are a debit balance brought down.'),
    ],
  });
}

function creditPurchasesBody(m: Case, r: Results, prompt: NumBody['prompt'], conventions: string[]): NumBody | null {
  return numericBody({
    prompt,
    conventions,
    hints: ['Credit purchases balance the total creditors account.'],
    working: [{ title: 'Credit purchases', text: `${rupees(m.toCreditors)} + ${rupees(m.discR)} + ${rupees(m.closeCreditors)} - ${rupees(m.openCreditors)} = ${rupees(r.creditPurchases)}` }],
    explanation: `The debit side of the total creditors account (cash paid, discount received and closing balance) less the opening creditors gives credit purchases of ${rupees(r.creditPurchases)}.`,
    answer: r.creditPurchases,
    errors: [
      err(r.creditPurchases - m.discR, 'Left out the discount received.', 'Discount received reduces what is owed without any cash.', true),
      err(r.creditPurchases + m.cashPurchases, 'Added the cash purchases.', 'Cash purchases never pass through the creditors.'),
      err(r.creditPurchases + 2 * m.openCreditors, 'Put the opening creditors on the debit side.', 'Opening creditors are a credit balance brought down.'),
    ],
  });
}

function closeCashBody(m: Case, r: Results, prompt: NumBody['prompt'], conventions: string[]): NumBody | null {
  const receipts = m.openCash + m.cashSales + m.fromDebtors;
  return numericBody({
    prompt,
    conventions,
    hints: ['Opening balance plus receipts, less payments.'],
    working: [{ title: 'Closing balance', text: `${rupees(receipts)} - ${rupees(receipts - r.closeCash)} = ${rupees(r.closeCash)}` }],
    explanation: `The cash and bank balance at the year end is ${rupees(r.closeCash)}.`,
    answer: r.closeCash,
    errors: [
      err(r.closeCash - m.openCash, 'Left out the opening balance.', 'The opening balance was available for the year’s payments.', true),
      err(r.closeCash + m.drawings, 'Did not deduct the drawings.', 'Cash taken by the proprietor is a payment.'),
      err(r.closeCash + m.cashPurchases, 'Did not deduct the cash purchases.', 'Goods bought for cash are paid out of the cash and bank balance.'),
    ],
  });
}

function netProfitBody(m: Case, r: Results, prompt: NumBody['prompt'], conventions: string[]): NumBody | null {
  return numericBody({
    prompt,
    conventions,
    hints: ['Find credit sales and credit purchases from the total accounts first.', 'Gross profit, then the indirect expenses, discounts, bad debts and depreciation.'],
    working: [
      { title: 'Sales and purchases', text: `Sales ${rupees(m.cashSales)} + ${rupees(r.creditSales)} = ${rupees(r.sales)}; purchases ${rupees(m.cashPurchases)} + ${rupees(r.creditPurchases)} = ${rupees(r.purchases)}` },
      { title: 'Gross profit', text: `${rupees(r.sales)} + ${rupees(m.closeStock)} - ${rupees(m.openStock)} - ${rupees(r.purchases)} - ${rupees(m.wages)} = ${rupees(r.gp)}` },
      { title: 'Net profit', text: `${rupees(r.gp)} + ${rupees(m.discR)} - ${rupees(m.salaries)} - ${rupees(m.rent)} - ${rupees(m.discA)} - ${rupees(m.bad)} - ${rupees(r.dep)} = ${rupees(r.np)}` },
    ],
    explanation: `The gross profit of ${rupees(r.gp)}, less the indirect expenses and losses and plus the discount received, gives a net profit of ${rupees(r.np)}.`,
    answer: r.np,
    errors: [
      err(r.np + r.dep, 'Did not charge the depreciation on furniture.', 'Depreciation is an expense of the year.', true),
      err(r.np - m.cashSales + m.cashPurchases, 'Used only the credit sales and credit purchases.', 'Cash sales and cash purchases belong in the Trading Account too.'),
      err(r.np - m.drawings, 'Charged the drawings as an expense.', 'Drawings are taken out of capital, not charged to profit.'),
      err(r.np + m.discA + m.bad, 'Left out the discount allowed and the bad debts.', 'Both are losses of the year, charged in the Profit and Loss Account.'),
    ],
  });
}

/** The case figures read back from a question, worked through the ledger. */
function ledgerOf(q: Pick<Question, 'prompt'>): { p: Printed; r: Results } | null {
  const p = readPrinted(q.prompt.tables);
  return p === null ? null : { p, r: ledgerResults(p) };
}

function caseText(m: Case, ask: string): string {
  return `${m.t.owner} runs ${m.t.firm}, a ${m.t.goods} business in ${m.t.city}, and keeps incomplete records. The balances, a summary of the cash and bank transactions and other information for the year ended ${yearEnd(m.y)} are given below. ${ask}`;
}

// ---------------------------------------------------------------- the Trading Account and the net profit

export const formatTradingIncompleteTemplate: Template<FormatQuestion> = {
  ...meta('A14.format-trading-incomplete', 'c8', 'format', 'complex', 5),
  generate(rng) {
    const built = caseFor(rng);
    if (built === null) return null;
    const { m, res } = built;
    const p = printedOf(m);
    return formatBody(rng, {
      prompt: rich(caseText(m, `Prepare the Trading Account for the year ended ${yearEnd(m.y)}. The figures already known are filled in.`), caseTables(m)),
      conventions: [...CASE_CONVENTIONS, T_FORM, 'Show cash and credit purchases in one row, and cash and credit sales in one row.'],
      hints: ['Credit sales balance the total debtors account; credit purchases balance the total creditors account.', 'Add the cash sales and cash purchases.', 'Gross profit balances the Trading Account.'],
      working: [
        { title: 'Credit sales', text: `${rupees(m.fromDebtors)} + ${rupees(m.discA)} + ${rupees(m.bad)} + ${rupees(m.closeDebtors)} - ${rupees(m.openDebtors)} = ${rupees(res.creditSales)}` },
        { title: 'Credit purchases', text: `${rupees(m.toCreditors)} + ${rupees(m.discR)} + ${rupees(m.closeCreditors)} - ${rupees(m.openCreditors)} = ${rupees(res.creditPurchases)}` },
        { title: 'Gross profit', text: `${rupees(res.sales)} + ${rupees(m.closeStock)} - ${rupees(m.openStock)} - ${rupees(res.purchases)} - ${rupees(m.wages)} = ${rupees(res.gp)}` },
      ],
      explanation: `Sales of ${rupees(res.sales)} and closing stock of ${rupees(m.closeStock)} exceed the opening stock, purchases of ${rupees(res.purchases)} and wages by the gross profit of ${rupees(res.gp)}.`,
      title: `Trading Account of ${m.t.firm} for the year ended ${yearEnd(m.y)}`,
      columns: DR_CR,
      answer: tradingAccount(p, res),
      distractors: ['To Salaries', 'To Drawings', 'By Received from Debtors', 'To Paid to Creditors', 'To Discount Allowed'],
      errors: [
        err('By Sales', 'Entered only the cash received from debtors as sales.', 'Credit sales are the balancing figure of the total debtors account, not the cash collected.', true),
        err('To Purchases', 'Left out the cash purchases.', 'Purchases include goods bought for cash and on credit.'),
        err('To Gross Profit c/d', 'Charged salaries or rent in the Trading Account.', 'Only direct expenses such as wages go to the Trading Account.'),
      ],
    });
  },
  verify(q) {
    const l = ledgerOf(q);
    return l !== null && formatOk(q, tradingAccount(l.p, l.r));
  },
};

export const netProfitConversionTemplate: Template<NumericQuestion> = {
  ...meta('A14.net-profit-conversion', 'c8', 'numeric', 'complex', 4),
  generate(rng) {
    const built = caseFor(rng);
    if (built === null) return null;
    const { m, res } = built;
    return netProfitBody(m, res, rich(caseText(m, 'Find the net profit for the year by the conversion method.'), caseTables(m)), [...CASE_CONVENTIONS, WHOLE_ANSWER]);
  },
  verify(q) {
    const l = ledgerOf(q);
    return l !== null && answerIs(q, l.r.np);
  },
};

// ---------------------------------------------------------------- sets

function itemOf<Q extends Question>(id: string, version: number, seed: number, n: number, conceptId: string, difficulty: Question['difficulty'], kind: Q['kind'], marks: number, body: Omit<Q, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>) {
  return { ...body, id: `gen:${id}:${version}:${seed}#${n}`, templateId: id, topicId: TOPIC, conceptId, kind, difficulty, marks, hints: [], working: [] } as unknown as Q;
}

const SET_MISSING_ID = 'A14.set-missing-figures';

export const setMissingFiguresTemplate: Template<SetQuestion> = {
  ...meta(SET_MISSING_ID, 'c8', 'set', 'medium', 8),
  generate(rng, ctx): Body<SetQuestion> | null {
    const built = caseFor(rng);
    if (built === null) return null;
    const { m, res } = built;
    const conv = [...CASE_CONVENTIONS, WHOLE_ANSWER];
    const parts = [
      openCapitalBody(m, res, rich(`(a) Find the capital on ${yearStart(m.y)}.`), conv),
      creditSalesBody(m, res, rich('(b) Find the credit sales for the year.'), conv),
      creditPurchasesBody(m, res, rich('(c) Find the credit purchases for the year.'), conv),
      closeCashBody(m, res, rich(`(d) Find the cash and bank balance on ${yearEnd(m.y)}.`), conv),
    ];
    if (parts.some((x) => x === null)) return null;
    const concepts = ['c2', 'c4', 'c5', 'c6'];
    const items = (parts as NumBody[]).map((b, i) => itemOf<NumericQuestion>(SET_MISSING_ID, 1, ctx.seed, i + 1, concepts[i] ?? 'c8', 'medium', 'numeric', 2, b));
    return {
      prompt: rich(caseText(m, 'Find the missing figures below.'), caseTables(m)),
      conventions: conv,
      hints: ['Opening capital from the opening statement of affairs.', 'Credit sales and purchases are the balancing figures of the total accounts.', 'The closing cash and bank balance comes from the summary.'],
      working: [
        { title: 'Opening capital', text: rupees(res.openCapital) },
        { title: 'Credit sales and purchases', text: `${rupees(res.creditSales)} and ${rupees(res.creditPurchases)}` },
        { title: 'Closing cash and bank', text: rupees(res.closeCash) },
      ],
      explanation: `Opening capital ${rupees(res.openCapital)}, credit sales ${rupees(res.creditSales)}, credit purchases ${rupees(res.creditPurchases)}, closing cash and bank ${rupees(res.closeCash)}.`,
      items,
    };
  },
  verify(q) {
    const l = ledgerOf(q);
    if (l === null || q.items.length !== 4) return false;
    const want = [l.r.openCapital, l.r.creditSales, l.r.creditPurchases, l.r.closeCash];
    return (
      q.items.every((x, i) => x.kind === 'numeric' && near(x.answer, want[i] ?? NaN) && x.errors.some((e) => e.key === true) && x.errors.every((e) => !near(e.value, x.answer))) &&
      sumOf(q.items.map((x) => x.marks)) === q.marks
    );
  },
};

const SET_FINAL_ID = 'A14.set-final-accounts-incomplete';
const FINAL_MARKS = [1, 1, 1, 2, 2, 3];
const FINAL_VERSION = 2;

export const setFinalAccountsIncompleteTemplate: Template<SetQuestion> = {
  ...meta(SET_FINAL_ID, 'c8', 'set', 'complex', 10, FINAL_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const built = caseFor(rng);
    if (built === null) return null;
    const { m, res } = built;
    const p = printedOf(m);
    const end = yearEnd(m.y);
    // The format rows depend on these layouts, so they are stated (house rule: every convention the answer depends on).
    const conv = [
      ...CASE_CONVENTIONS,
      T_FORM,
      'Show cash and credit sales in one row, and cash and credit purchases in one row.',
      'In the Balance Sheet, show the capital as one closing figure (opening capital + net profit - drawings) and the furniture after depreciation, each in one row.',
    ];
    const fmt = (title: string, columns: string[], answer: FormatRow[], distractors: string[], errors: CommonError<string>[], prompt: string, explanation: string) =>
      formatBody(rng, { prompt: rich(prompt), conventions: conv, hints: [], working: [], explanation, title, columns, answer, distractors, errors });
    const parts = [
      openCapitalBody(m, res, rich(`(a) Find the capital on ${yearStart(m.y)} from the opening statement of affairs.`), [...CASE_CONVENTIONS, WHOLE_ANSWER]),
      fmt(`Total Debtors Account for the year ended ${end}`, DR_CR, debtorsAccount(p, res), ['To Cash Sales', 'By Credit Sales'], [err('To Credit Sales', 'Left out the discount allowed and the bad debts.', 'Both reduce what debtors owe.', true)], '(b) Prepare the total debtors account.', `Credit sales of ${rupees(res.creditSales)} balance the total debtors account.`),
      fmt(`Total Creditors Account for the year ended ${end}`, DR_CR, creditorsAccount(p, res), ['By Cash Purchases', 'To Credit Purchases'], [err('By Credit Purchases', 'Left out the discount received.', 'It reduces what is owed to creditors.', true)], '(c) Prepare the total creditors account.', `Credit purchases of ${rupees(res.creditPurchases)} balance the total creditors account.`),
      fmt(`Trading Account for the year ended ${end}`, DR_CR, tradingAccount(p, res), ['To Salaries', 'By Received from Debtors'], [err('By Sales', 'Entered the cash received from debtors as sales.', 'Credit sales come from the total debtors account.', true), err('To Purchases', 'Left out the cash purchases.', 'Purchases are cash and credit.')], `(d) Prepare the Trading Account for the year ended ${end}.`, `Sales of ${rupees(res.sales)} (cash and credit) and purchases of ${rupees(res.purchases)} give a gross profit of ${rupees(res.gp)}.`),
      fmt(`Profit and Loss Account for the year ended ${end}`, DR_CR, plAccount(p, res), ['To Drawings', 'To Wages', 'By Discount Allowed'], [err('To Depreciation on Furniture', 'Did not charge depreciation.', 'Depreciation is an expense of the year.', true), err('To Net Profit transferred to Capital', 'Charged the drawings as an expense.', 'Drawings reduce capital, not profit.')], `(e) Prepare the Profit and Loss Account for the year ended ${end}.`, `After depreciation of ${rupees(res.dep)} and the other charges, the net profit is ${rupees(res.np)}.`),
      fmt(`Balance Sheet as at ${end}`, LIAB_ASSET, balanceSheet(p, res), ['Drawings', 'Opening Stock', 'Net Profit'], [err('Capital', 'Did not deduct the drawings from the capital.', 'Closing capital = opening capital + net profit - drawings.', true), err('Cash and Bank', 'Left out the opening cash and bank balance.', 'The closing balance starts from the opening one.')], `(f) Prepare the Balance Sheet as at ${end}.`, `Capital closes at ${rupees(res.closeCapital)}, the cash and bank balance at ${rupees(res.closeCash)}, and both sides total ${rupees(res.closeCapital + m.closeCreditors)}.`),
    ];
    if (parts.some((x) => x === null)) return null;
    const concepts = ['c2', 'c4', 'c5', 'c8', 'c8', 'c8'];
    const items = parts.map((b, i) =>
      i === 0
        ? itemOf<NumericQuestion>(SET_FINAL_ID, FINAL_VERSION, ctx.seed, 1, 'c2', 'complex', 'numeric', FINAL_MARKS[0] ?? 1, b as NumBody)
        : itemOf<FormatQuestion>(SET_FINAL_ID, FINAL_VERSION, ctx.seed, i + 1, concepts[i] ?? 'c8', 'complex', 'format', FINAL_MARKS[i] ?? 1, b as Body<FormatQuestion>),
    );
    return {
      prompt: rich(caseText(m, `Prepare the final accounts for the year ended ${end} by the conversion method, in the parts below. The figures already known are filled in.`), caseTables(m)),
      conventions: conv,
      hints: [
        'Start with the opening statement of affairs to find the opening capital.',
        'Credit sales and credit purchases come from the total accounts; add the cash sales and purchases.',
        'The closing cash and bank balance comes from the summary; the Balance Sheet must then agree.',
      ],
      working: [
        { title: 'Opening capital', text: rupees(res.openCapital) },
        { title: 'Credit sales and credit purchases', text: `${rupees(res.creditSales)} and ${rupees(res.creditPurchases)}` },
        { title: 'Gross profit and net profit', text: `${rupees(res.gp)} and ${rupees(res.np)}` },
        { title: 'Closing capital', text: `${rupees(res.openCapital)} + ${rupees(res.np)} - ${rupees(m.drawings)} = ${rupees(res.closeCapital)}` },
        { title: 'Closing cash and bank', text: rupees(res.closeCash) },
      ],
      explanation: `Gross profit ${rupees(res.gp)}, net profit ${rupees(res.np)}, closing capital ${rupees(res.closeCapital)}; the Balance Sheet totals ${rupees(res.closeCapital + m.closeCreditors)} on both sides.`,
      items,
    };
  },
  verify(q) {
    const l = ledgerOf(q);
    if (l === null || q.items.length !== 6) return false;
    const [a, b, c, d, e, f] = q.items;
    const bs = balanceSheet(l.p, l.r);
    // The Balance Sheet drawn from the ledger must itself agree.
    const assets = sumOf(bs.filter((x) => !x.subtotal).map((x) => x.cells[1] ?? 0));
    const liabs = sumOf(bs.filter((x) => !x.subtotal).map((x) => x.cells[0] ?? 0));
    return (
      near(assets, liabs) &&
      a?.kind === 'numeric' &&
      near(a.answer, l.r.openCapital) &&
      b?.kind === 'format' &&
      formatOk(b, debtorsAccount(l.p, l.r)) &&
      c?.kind === 'format' &&
      formatOk(c, creditorsAccount(l.p, l.r)) &&
      d?.kind === 'format' &&
      formatOk(d, tradingAccount(l.p, l.r)) &&
      e?.kind === 'format' &&
      formatOk(e, plAccount(l.p, l.r)) &&
      f?.kind === 'format' &&
      formatOk(f, bs) &&
      sumOf(q.items.map((x) => x.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- long answer

export const longConversionStepsTemplate = longTemplate({
  id: 'A14.long-conversion-steps',
  conceptId: 'c8',
  difficulty: 'medium',
  prompts: [
    (t) => `${t.owner} keeps incomplete records for ${t.firm} but wants a Trading and Profit and Loss Account and a Balance Sheet. Explain the steps of the conversion method.`,
    (t) => `How are final accounts prepared from the incomplete records of a trader such as ${t.firm}? Explain the steps.`,
  ],
  steps: [
    'Opening statement of affairs: list the assets and liabilities at the start of the year to find the opening capital.',
    'Total debtors account: post the opening and closing debtors, cash received, discounts, returns and bad debts; the balancing figure is the credit sales.',
    'Total creditors account: post the opening and closing creditors, cash paid, discounts, returns and bills accepted; the balancing figure is the credit purchases.',
    'Cash and bank summary: summarise receipts and payments to find the closing balance or a missing item such as drawings or cash sales.',
    'Final accounts: prepare the Trading and Profit and Loss Account with the closing adjustments, and the Balance Sheet with capital as opening capital plus net profit less drawings.',
  ],
  checks: [/^Opening statement of affairs: .*opening capital/, /^Total debtors account: .*credit sales/, /^Total creditors account: .*credit purchases/, /^Cash and bank summary: .*closing balance/, /^Final accounts: .*Balance Sheet.*drawings/],
  hints: ['Think of the missing figures one by one: capital, sales, purchases, cash.'],
  working: 'Five steps: opening capital, credit sales, credit purchases, cash, final accounts.',
  explanation: 'The conversion method rebuilds the missing figures from the opening statement of affairs, the total accounts and the cash summary, then prepares full final accounts.',
});

export const conversionTemplates: Template[] = [
  entryOpeningEntryTemplate,
  formatTradingIncompleteTemplate,
  netProfitConversionTemplate,
  setMissingFiguresTemplate,
  setFinalAccountsIncompleteTemplate,
  longConversionStepsTemplate,
];

/** For the tests: build a case and read it back. */
export const caseForTest = { buildCase, caseTables, readPrinted, ledgerResults };
