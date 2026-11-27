/**
 * A14 templates on the statement of affairs and the capital comparison (statement of profit or loss)
 * method: capital from a list of assets and liabilities, capital after closing adjustments, the
 * statement of affairs as a format, profit by comparing capitals, the opening capital worked back, profit
 * from two statements of affairs, the statement of profit as a format, profit or loss as a choice, and
 * net profit after adjustments and interest on capital. Every `verify` reads the printed figures back and
 * recomputes by its own route.
 */
import type { CommonError, FormatQuestion, FormatRow, McqQuestion, NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  AMOUNT_COL,
  CAPITAL_RULE,
  FY_END,
  LIAB_ASSET,
  WHOLE,
  WHOLE_ANSWER,
  answerIs,
  err,
  formatBody,
  formatOk,
  get,
  left,
  mcqBody,
  meta,
  near,
  numberAfter,
  numericBody,
  one,
  optionText,
  pickTrader,
  pickYear,
  right,
  rowsOf,
  rupees,
  rupeeSlips,
  sumOf,
  totalRow,
  yearEnd,
  yearStart,
  type Rows,
} from './A14.shared';

const AMOUNT_HEAD = ['Item', 'Amount'];

/** Which side a printed label belongs to; the templates never pass this, verify uses it to classify. */
const ASSETS = new Set(['Cash in hand', 'Cash at bank', 'Cash and bank', 'Sundry debtors', 'Stock', 'Furniture', 'Machinery', 'Prepaid rent', 'Bills receivable']);
const LIABILITIES = new Set(['Sundry creditors', 'Outstanding expenses', 'Bills payable', 'Bank loan', 'Bank overdraft']);

/** Assets less liabilities of the rows (column `col`); NaN when a label is unknown or a cell unreadable. */
function netWorth(rows: Rows, col = 1): number {
  let net = 0;
  for (const row of rows) {
    const label = row[0] ?? '';
    const cell = row[col];
    if (cell === '—') continue;
    const v = Number((cell ?? '').replace(/[^\d]/g, ''));
    if (!Number.isFinite(v) || cell === undefined) return NaN;
    if (ASSETS.has(label)) net += v;
    else if (LIABILITIES.has(label)) net -= v;
    else return NaN;
  }
  return net;
}

interface Position {
  rows: [string, number][];
  assets: number;
  liabilities: number;
}

/** A believable position of a small trader; `overdraft` swaps the bank balance for an overdraft. */
function position(rng: Rng, overdraft = false, extra = true): Position {
  const a: [string, number][] = [
    ['Cash in hand', rng.step(5000, 40000, 500)],
    ...(overdraft ? [] : ([['Cash at bank', rng.step(20000, 150000, 1000)]] as [string, number][])),
    ['Sundry debtors', rng.step(40000, 250000, 1000)],
    ['Stock', rng.step(60000, 300000, 1000)],
    ['Furniture', rng.step(20000, 120000, 1000)],
    ...(extra ? ([['Prepaid rent', rng.step(1000, 9000, 500)]] as [string, number][]) : []),
  ];
  const l: [string, number][] = [
    ['Sundry creditors', rng.step(30000, 200000, 1000)],
    ...(extra ? ([['Outstanding expenses', rng.step(2000, 15000, 500)]] as [string, number][]) : []),
    ...(overdraft ? ([['Bank overdraft', rng.step(10000, 60000, 1000)]] as [string, number][]) : []),
  ];
  return { rows: [...a, ...l], assets: sumOf(a.map((x) => x[1])), liabilities: sumOf(l.map((x) => x[1])) };
}

const amountOf = (p: Position, label: string) => p.rows.find((r) => r[0] === label)?.[1] ?? 0;
const positionTable = (p: Position, caption?: string) => table(AMOUNT_HEAD, p.rows.map(([n, v]) => [n, rupees(v)]), caption);

// ---------------------------------------------------------------- c2: capital from a statement of affairs

export const capitalFromAffairsTemplate: Template<NumericQuestion> = {
  ...meta('A14.capital-from-affairs', 'c2', 'numeric', 'easy', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const od = rng.bool(0.35);
    const p = position(rng, od);
    const capital = p.assets - p.liabilities;
    if (capital < 100000) return null;
    const drawings = rng.step(24000, 120000, 1000);
    const keyLiability = od ? 'Bank overdraft' : 'Outstanding expenses';
    const kl = amountOf(p, keyLiability);
    return numericBody({
      prompt: rich(
        rng.pick([
          `${t.owner} keeps incomplete records for ${t.firm}. The assets and liabilities on ${yearEnd(y)} are listed below. During the year ${t.owner} withdrew ${rupees(drawings)} for personal use. Find the capital on ${yearEnd(y)}.`,
          `${t.firm}, a ${t.goods} shop in ${t.city}, does not keep double entry books. From the position on ${yearEnd(y)} below, find the capital by a statement of affairs. (The proprietor’s drawings for the year were ${rupees(drawings)}.)`,
        ]),
        [positionTable(p)],
      ),
      conventions: [WHOLE_ANSWER, CAPITAL_RULE],
      hints: ['Sort each item: does the business own it or owe it?', 'Drawings of the year do not enter a statement of affairs on one date.'],
      working: [
        { title: 'Assets', text: rupees(p.assets) },
        { title: 'Outside liabilities', text: rupees(p.liabilities) },
        { title: 'Capital', text: `${rupees(p.assets)} - ${rupees(p.liabilities)} = ${rupees(capital)}` },
      ],
      explanation: `The capital on ${yearEnd(y)} is the excess of the assets over the outside liabilities: ${rupees(capital)}.`,
      answer: capital,
      errors: [
        err(capital + 2 * kl, od ? 'Showed the bank overdraft as an asset.' : 'Showed the outstanding expenses as an asset.', od ? 'An overdraft is money owed to the bank.' : 'Expenses still unpaid are owed by the business.', true),
        err(p.assets, 'Left out the liabilities.', 'Capital is what remains for the proprietor after the outside liabilities are met.'),
        err(capital - drawings, 'Deducted the drawings.', 'A statement of affairs lists what is owned and owed on one date; the drawings are already reflected in the assets.'),
        err(capital - amountOf(p, 'Prepaid rent'), 'Left out the prepaid rent.', 'Rent paid in advance is a benefit still to come, an asset.'),
      ],
    });
  },
  verify(q) {
    return answerIs(q, netWorth(rowsOf(q)));
  },
};

const DEP_TEXT = (r: number) => `Furniture is to be depreciated by ${r}%.`;
const PROV_TEXT = (p: number) => `A provision for doubtful debts of ${p}% is to be made on sundry debtors.`;

function readRates(q: { prompt: { tables?: { rows: string[][] }[] } }): { dep: number; prov: number } {
  const text = rowsOf(q, 1).map((r) => r[1] ?? '').join(' ');
  return {
    dep: Number(/Furniture is to be depreciated by (\d+)%/.exec(text)?.[1] ?? NaN),
    prov: Number(/provision for doubtful debts of (\d+)%/.exec(text)?.[1] ?? NaN),
  };
}

export const mcqCapitalFromAffairsTemplate: Template<McqQuestion> = {
  ...meta('A14.mcq-capital-from-affairs', 'c2', 'mcq', 'medium', 1, 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const p = position(rng, false);
    const r = rng.pick([5, 10, 15, 20]);
    const pv = rng.pick([2, 4, 5]);
    const dep = (amountOf(p, 'Furniture') * r) / 100;
    const prov = (amountOf(p, 'Sundry debtors') * pv) / 100;
    const capital = p.assets - p.liabilities - dep - prov;
    if (capital < 100000) return null;
    const out = amountOf(p, 'Outstanding expenses');
    const prepaid = amountOf(p, 'Prepaid rent');
    return mcqBody(rng, {
      prompt: rich(`The figures of ${t.firm} on ${yearEnd(y)} are below, before the adjustments listed. What is the capital shown by the statement of affairs on that date?`, [
        positionTable(p),
        table(['No.', 'Adjustment'], [['1', DEP_TEXT(r)], ['2', PROV_TEXT(pv)]], 'Adjustments'),
      ]),
      conventions: [CAPITAL_RULE],
      hints: ['Bring each asset to its value after the adjustments first.', 'Then take the outside liabilities off the assets.'],
      working: [
        { title: 'Depreciation', text: `${rupees(amountOf(p, 'Furniture'))} × ${r}% = ${rupees(dep)}` },
        { title: 'Provision', text: `${rupees(amountOf(p, 'Sundry debtors'))} × ${pv}% = ${rupees(prov)}` },
        { title: 'Capital', text: `${rupees(p.assets)} - ${rupees(dep)} - ${rupees(prov)} - ${rupees(p.liabilities)} = ${rupees(capital)}` },
      ],
      explanation: `Furniture and debtors are shown after the depreciation and the provision, so the capital is ${rupees(capital)}.`,
      correct: rupees(capital),
      errors: rupeeSlips(capital, [
        err(capital + dep, 'Did not deduct the depreciation on furniture.', 'Furniture is shown at its value after this year’s depreciation.', true),
        err(capital + prov, 'Did not make the provision for doubtful debts.', 'Debtors are shown at the amount expected to be collected.'),
        err(capital + dep + prov, 'Ignored both adjustments.', 'Each adjustment lowers an asset and so lowers the capital.'),
        err(capital + 2 * out, 'Showed the outstanding expenses as an asset.', 'Unpaid expenses are owed by the business.'),
        err(capital - 2 * prepaid, 'Showed the prepaid rent as a liability.', 'Rent paid in advance is a benefit still to come to the business, so it is an asset.'),
      ]),
    });
  },
  verify(q) {
    const { dep, prov } = readRates(q);
    const rows = rowsOf(q);
    const want = netWorth(rows) - (get(rows, 'Furniture') * dep) / 100 - (get(rows, 'Sundry debtors') * prov) / 100;
    return Number.isFinite(want) && optionText(q, q.answer) === rupees(want) && q.errors.some((e) => e.key === true);
  },
};

// The statement of affairs as a format, with the printed figures filled in.

function affairsRows(rows: Rows, dep: number, prov: number): FormatRow[] {
  const v = (label: string) => get(rows, label);
  const furniture = v('Furniture') * (1 - dep / 100);
  const debtors = v('Sundry debtors') * (1 - prov / 100);
  const assets = v('Cash in hand') + v('Cash at bank') + debtors + v('Stock') + furniture + v('Prepaid rent');
  const liabilities = v('Sundry creditors') + v('Outstanding expenses');
  return [
    left('Sundry Creditors', v('Sundry creditors'), true),
    left('Outstanding Expenses', v('Outstanding expenses'), true),
    left('Capital (balancing figure)', assets - liabilities),
    right('Cash in Hand', v('Cash in hand'), true),
    right('Cash at Bank', v('Cash at bank'), true),
    right('Sundry Debtors less Provision', debtors),
    right('Stock', v('Stock'), true),
    right('Furniture less Depreciation', furniture),
    right('Prepaid Rent', v('Prepaid rent'), true),
    totalRow(assets),
  ];
}

export const formatStatementOfAffairsTemplate: Template<FormatQuestion> = {
  ...meta('A14.format-statement-of-affairs', 'c2', 'format', 'medium', 4),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const p = position(rng, false);
    const r = rng.pick([5, 10, 15, 20]);
    const pv = rng.pick([2, 4, 5]);
    const tables = [positionTable(p, 'Figures before the adjustments'), table(['No.', 'Adjustment'], [['1', DEP_TEXT(r)], ['2', PROV_TEXT(pv)]], 'Adjustments')];
    const answer = affairsRows(tables[0]?.rows ?? [], r, pv);
    const capital = answer[2]?.cells[0] ?? 0;
    if (capital < 100000) return null;
    const dep = (amountOf(p, 'Furniture') * r) / 100;
    const prov = (amountOf(p, 'Sundry debtors') * pv) / 100;
    return formatBody(rng, {
      prompt: rich(
        rng.pick([
          `${t.owner} keeps incomplete records for ${t.firm}. Prepare the statement of affairs as at ${yearEnd(y)} from the figures and adjustments below. The figures already known are filled in.`,
          `Prepare the statement of affairs of ${t.firm}, ${t.city}, as at ${yearEnd(y)}, after the adjustments given. Complete the rows that are not filled in.`,
        ]),
        tables,
      ),
      conventions: [WHOLE, CAPITAL_RULE, 'Show furniture and debtors at their figures after the adjustments, each in one row.'],
      hints: ['Work out furniture after depreciation and debtors after the provision.', 'Capital is the figure that makes the two sides equal.'],
      working: [
        { title: 'Furniture', text: `${rupees(amountOf(p, 'Furniture'))} - ${rupees(dep)} = ${rupees(amountOf(p, 'Furniture') - dep)}` },
        { title: 'Debtors', text: `${rupees(amountOf(p, 'Sundry debtors'))} - ${rupees(prov)} = ${rupees(amountOf(p, 'Sundry debtors') - prov)}` },
        { title: 'Capital', text: `${rupees(answer.at(-1)?.cells[1] ?? 0)} - ${rupees(p.liabilities)} = ${rupees(capital)}` },
      ],
      explanation: `With furniture and debtors after the adjustments, the assets total ${rupees(answer.at(-1)?.cells[1] ?? 0)}; less the outside liabilities of ${rupees(p.liabilities)}, the capital is ${rupees(capital)}.`,
      title: `Statement of Affairs of ${t.firm} as at ${yearEnd(y)}`,
      columns: LIAB_ASSET,
      answer,
      distractors: ['Drawings', 'Net Profit', 'Bank Overdraft', 'Opening Stock', 'Provision for Doubtful Debts'],
      errors: [
        err('Furniture less Depreciation', 'Showed furniture before depreciation.', 'Furniture is shown at its value after this year’s depreciation.', true),
        err('Sundry Debtors less Provision', 'Did not deduct the provision from debtors.', 'Debtors are shown at what is expected to be collected.'),
        err('Capital (balancing figure)', 'Took the capital as the total of the assets.', 'Capital is the assets less the outside liabilities.'),
      ],
    });
  },
  verify(q) {
    const { dep, prov } = readRates(q);
    return formatOk(q, affairsRows(rowsOf(q), dep, prov));
  },
};

// ---------------------------------------------------------------- c3: profit by comparing capitals

const L_OPEN = 'Capital at the beginning of the year';
const L_CLOSE = 'Capital at the end of the year';
const L_DRAW = 'Drawings during the year';
const L_ADD = 'Additional capital introduced';

export const profitByCapitalComparisonTemplate: Template<NumericQuestion> = {
  ...meta('A14.profit-by-capital-comparison', 'c3', 'numeric', 'easy', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const open = rng.step(150000, 800000, 5000);
    const profit = rng.step(40000, 250000, 1000);
    const drawings = rng.step(24000, 150000, 1000);
    const add = rng.step(10000, 100000, 5000);
    const close = open + profit - drawings + add;
    if (close <= 0) return null;
    return numericBody({
      prompt: rich(
        rng.pick([
          `${t.owner} keeps the books of ${t.firm} on the single entry system. Find the profit for the year ended ${yearEnd(y)} from the figures below.`,
          `From the following, find the profit of ${t.firm} for the year ended ${yearEnd(y)} by the capital comparison method.`,
        ]),
        [table(AMOUNT_HEAD, [[L_OPEN, rupees(open)], [L_CLOSE, rupees(close)], [L_DRAW, rupees(drawings)], [L_ADD, rupees(add)]])],
      ),
      conventions: [FY_END, WHOLE_ANSWER],
      hints: ['Drawings took profit out of the business: add them back.', 'Fresh capital is not profit: take it off.'],
      working: [
        { title: 'Adjusted closing capital', text: `${rupees(close)} + ${rupees(drawings)} - ${rupees(add)} = ${rupees(close + drawings - add)}` },
        { title: 'Profit', text: `${rupees(close + drawings - add)} - ${rupees(open)} = ${rupees(profit)}` },
      ],
      explanation: `Profit = closing capital + drawings - additional capital - opening capital = ${rupees(profit)}.`,
      answer: profit,
      errors: [
        err(profit - drawings, 'Did not add back the drawings.', 'The drawings reduced the closing capital but were not a loss of the business.', true),
        err(profit + add, 'Did not deduct the additional capital.', 'Fresh capital raised the closing capital without being earned.'),
        err(profit - 2 * drawings + 2 * add, 'Deducted the drawings and added the additional capital.', 'Each adjustment works the other way: drawings are added back, fresh capital taken off.'),
        err(close - open, 'Took the change in capital as the profit.', 'The change in capital includes drawings and fresh capital as well as the profit.'),
      ],
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    // Opening capital + profit - drawings + fresh capital = closing capital, solved for the profit.
    return answerIs(q, get(rows, L_CLOSE) - get(rows, L_OPEN) + get(rows, L_DRAW) - get(rows, L_ADD));
  },
};

const PROFIT_TEXT = (n: number) => `The profit for the year was ${rupees(n)}.`;
const MONTHLY_TEXT = (owner: string, n: number) => `${owner} withdrew ${rupees(n)} a month for personal use.`;
const ADD_TEXT = (n: number) => `Additional capital of ${rupees(n)} was brought in during the year.`;

export const openingCapitalFromProfitTemplate: Template<NumericQuestion> = {
  ...meta('A14.opening-capital-from-profit', 'c3', 'numeric', 'medium', 3),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const p = position(rng, false, rng.bool());
    const close = p.assets - p.liabilities;
    const monthly = rng.step(2000, 10000, 500);
    const add = rng.step(10000, 80000, 5000);
    const profit = rng.step(40000, 200000, 1000);
    const open = close + 12 * monthly - add - profit;
    if (open < 80000 || close < 100000) return null;
    return numericBody({
      prompt: rich(
        `The assets and liabilities of ${t.firm} on ${yearEnd(y)} are below. ${PROFIT_TEXT(profit)} ${MONTHLY_TEXT(t.owner, monthly)} ${ADD_TEXT(add)} Find the capital on ${yearStart(y)}.`,
        [positionTable(p)],
      ),
      conventions: [FY_END, WHOLE_ANSWER, CAPITAL_RULE],
      hints: ['Find the closing capital first.', 'Then work back: closing capital = opening capital + profit + additional capital - drawings.'],
      working: [
        { title: 'Closing capital', text: `${rupees(p.assets)} - ${rupees(p.liabilities)} = ${rupees(close)}` },
        { title: 'Drawings', text: `${rupees(monthly)} × 12 = ${rupees(12 * monthly)}` },
        { title: 'Opening capital', text: `${rupees(close)} + ${rupees(12 * monthly)} - ${rupees(add)} - ${rupees(profit)} = ${rupees(open)}` },
      ],
      explanation: `Working back from the closing capital of ${rupees(close)}, the capital on ${yearStart(y)} was ${rupees(open)}.`,
      answer: open,
      errors: [
        err(open + 2 * profit, 'Added the profit instead of deducting it.', 'The profit was earned during the year, so it is not part of the opening capital.', true),
        err(open - 11 * monthly, 'Took the drawings of one month only.', 'The drawings run for all twelve months.'),
        err(open + add, 'Did not deduct the additional capital.', 'Capital brought in during the year was not there at the start.'),
        err(close, 'Gave the closing capital.', 'The question asks for the capital at the start of the year.'),
      ],
    });
  },
  verify(q) {
    const s = q.prompt.text;
    const close = netWorth(rowsOf(q));
    const profit = numberAfter(s, 'profit for the year was ₹ ');
    const monthly = numberAfter(s, 'withdrew ₹ ');
    const add = numberAfter(s, 'Additional capital of ₹ ');
    return answerIs(q, close - profit - add + 12 * monthly);
  },
};

// Profit from two statements of affairs.

const TWO_LABELS: [string, 'A' | 'L'][] = [
  ['Cash and bank', 'A'],
  ['Sundry debtors', 'A'],
  ['Stock', 'A'],
  ['Furniture', 'A'],
  ['Sundry creditors', 'L'],
  ['Bills payable', 'L'],
];

export const profitFromTwoStatementsTemplate: Template<NumericQuestion> = {
  ...meta('A14.profit-from-two-statements', 'c3', 'numeric', 'medium', 3),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const fig = (label: string): [number, number] => {
      const base =
        label === 'Cash and bank' ? rng.step(20000, 120000, 1000)
        : label === 'Sundry debtors' ? rng.step(50000, 250000, 1000)
        : label === 'Stock' ? rng.step(100000, 300000, 1000)
        : label === 'Furniture' ? rng.step(30000, 120000, 1000)
        : label === 'Sundry creditors' ? rng.step(40000, 180000, 1000)
        : rng.step(10000, 60000, 1000);
      return [base, base + rng.step(-10000, 30000, 1000)];
    };
    const rows = TWO_LABELS.map(([label, side]) => ({ label, side, v: fig(label) }));
    const cap = (i: 0 | 1) => sumOf(rows.map((r) => (r.side === 'A' ? r.v[i] : -r.v[i])));
    const assets = (i: 0 | 1) => sumOf(rows.filter((r) => r.side === 'A').map((r) => r.v[i]));
    const open = cap(0);
    const profit = rng.step(40000, 200000, 1000);
    const drawings = rng.step(24000, Math.min(120000, profit), 1000);
    const add = rng.step(10000, 60000, 5000);
    // The closing stock is set so the closing capital carries this year's profit.
    const stock = rows.find((r) => r.label === 'Stock');
    if (stock === undefined) return null;
    stock.v[1] += open + profit - drawings + add - cap(1);
    if (rows.some((r) => r.v[1] <= 5000) || open < 80000) return null;
    const close = cap(1);
    const cr = rows.find((r) => r.label === 'Sundry creditors')?.v ?? [0, 0];
    return numericBody({
      prompt: rich(
        `${t.firm} keeps incomplete records. Its assets and liabilities at the start and end of the year ended ${yearEnd(y)} are below. During the year ${t.owner} withdrew ${rupees(drawings)} and brought in further capital of ${rupees(add)}. Find the profit for the year.`,
        [table(['Item', yearStart(y), yearEnd(y)], rows.map((r) => [r.label, rupees(r.v[0]), rupees(r.v[1])]))],
      ),
      conventions: [FY_END, WHOLE_ANSWER, CAPITAL_RULE],
      hints: ['Find the capital on each date: assets less liabilities.', 'Then adjust the closing capital for drawings and fresh capital.'],
      working: [
        { title: `Capital on ${yearStart(y)}`, text: rupees(open) },
        { title: `Capital on ${yearEnd(y)}`, text: rupees(close) },
        { title: 'Profit', text: `${rupees(close)} + ${rupees(drawings)} - ${rupees(add)} - ${rupees(open)} = ${rupees(profit)}` },
      ],
      explanation: `The capital rose from ${rupees(open)} to ${rupees(close)}; adding back the drawings and taking off the fresh capital gives a profit of ${rupees(profit)}.`,
      answer: profit,
      errors: [
        err(profit - drawings, 'Did not add back the drawings.', 'Drawings lowered the closing capital without being a loss.', true),
        err(assets(1) - assets(0) + drawings - add, 'Compared the assets only, ignoring the liabilities.', 'Capital is assets less liabilities on each date.'),
        err(profit + add, 'Did not deduct the further capital.', 'Capital brought in is not earned.'),
        err(profit + 2 * (cr[1] - cr[0]), 'Treated the creditors as an asset.', 'Creditors are amounts owed by the business.'),
      ],
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    const s = q.prompt.text;
    const drawings = numberAfter(s, 'withdrew ₹ ');
    const add = numberAfter(s, 'further capital of ₹ ');
    return answerIs(q, netWorth(rows, 2) - netWorth(rows, 1) + drawings - add);
  },
};

// The statement of profit as a one-column format.

const S_CLOSE = 'Capital at the end of the year';
const S_DRAW = 'Add: Drawings during the year';
const S_ADD = 'Less: Additional capital introduced';
const S_ADJ = 'Adjusted capital at the end of the year';
const S_OPEN = 'Less: Capital at the beginning of the year';
const S_PROFIT = 'Profit for the year';

function profitRows(close: number, drawings: number, add: number, open: number): FormatRow[] {
  const adjusted = close + drawings - add;
  return [one(S_CLOSE, close), one(S_DRAW, drawings), one(S_ADD, add, true), one(S_ADJ, adjusted), one(S_OPEN, open, true), one(S_PROFIT, adjusted - open)];
}

export const formatStatementOfProfitTemplate: Template<FormatQuestion> = {
  ...meta('A14.format-statement-of-profit', 'c3', 'format', 'medium', 4),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const p = position(rng, false);
    const close = p.assets - p.liabilities;
    const monthly = rng.step(2000, 9000, 500);
    const goods = rng.step(2000, 15000, 500);
    const add = rng.step(10000, 80000, 5000);
    const profit = rng.step(40000, 200000, 1000);
    const drawings = 12 * monthly + goods;
    const open = close + drawings - add - profit;
    if (open < 80000) return null;
    const answer = profitRows(close, drawings, add, open);
    const out = amountOf(p, 'Outstanding expenses');
    return formatBody(rng, {
      prompt: rich(
        `${t.owner} keeps incomplete records for ${t.firm}. The capital on ${yearStart(y)} was ${rupees(open)}. The assets and liabilities on ${yearEnd(y)} are below. During the year ${t.owner} withdrew ${rupees(monthly)} a month in cash and took goods costing ${rupees(goods)} for personal use, and brought in additional capital of ${rupees(add)}. Prepare the statement of profit for the year ended ${yearEnd(y)}.`,
        [positionTable(p, `Position on ${yearEnd(y)}`)],
      ),
      conventions: [FY_END, WHOLE, CAPITAL_RULE, 'Show the drawings of the year (cash and goods) as one figure.'],
      hints: ['Closing capital = assets - liabilities on the last day.', 'Drawings include the goods taken, at cost.', 'Profit = adjusted closing capital - opening capital.'],
      working: [
        { title: 'Closing capital', text: `${rupees(p.assets)} - ${rupees(p.liabilities)} = ${rupees(close)}` },
        { title: 'Drawings', text: `${rupees(monthly)} × 12 + ${rupees(goods)} = ${rupees(drawings)}` },
        { title: 'Profit', text: `${rupees(close)} + ${rupees(drawings)} - ${rupees(add)} - ${rupees(open)} = ${rupees(profit)}` },
      ],
      explanation: `The closing capital of ${rupees(close)}, adjusted for drawings of ${rupees(drawings)} and fresh capital of ${rupees(add)}, exceeds the opening capital by the profit of ${rupees(profit)}.`,
      title: `Statement of Profit of ${t.firm} for the year ended ${yearEnd(y)}`,
      columns: AMOUNT_COL,
      answer,
      distractors: ['Less: Drawings during the year', 'Add: Additional capital introduced', 'Add: Capital at the beginning of the year', 'Net Profit transferred to Capital'],
      errors: [
        err(S_PROFIT, 'Did not add back the drawings.', 'Drawings lowered the closing capital but were not a loss of the business.', true),
        err(S_DRAW, 'Left out the goods taken for personal use.', 'Goods taken by the proprietor are drawings, at cost.'),
        err(S_CLOSE, out > 0 ? 'Left the outstanding expenses out of the liabilities.' : 'Did not deduct the liabilities.', 'Closing capital is the assets less every outside liability.'),
      ],
    });
  },
  verify(q) {
    const s = q.prompt.text;
    const close = netWorth(rowsOf(q));
    const drawings = 12 * numberAfter(s, 'withdrew ₹ ') + numberAfter(s, 'took goods costing ₹ ');
    const add = numberAfter(s, 'additional capital of ₹ ');
    const open = numberAfter(s, 'was ₹ ');
    const expected = profitRows(close, drawings, add, open);
    const cells = q.answer.map((r) => r.cells[0] ?? NaN);
    // The statement adds down: close + drawings - add = adjusted; adjusted - open = profit.
    const adds = near((cells[0] ?? 0) + (cells[1] ?? 0) - (cells[2] ?? 0), cells[3] ?? NaN) && near((cells[3] ?? 0) - (cells[4] ?? 0), cells[5] ?? NaN);
    return adds && formatOk(q, expected);
  },
};

// Profit or loss, as a choice.

const result = (v: number) => (v > 0 ? `Profit of ${rupees(v)}` : `Loss of ${rupees(-v)}`);

export const mcqCapitalComparisonTemplate: Template<McqQuestion> = {
  ...meta('A14.mcq-capital-comparison', 'c3', 'mcq', 'medium', 1),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const open = rng.step(150000, 600000, 5000);
    const r = rng.step(-80000, 150000, 1000);
    const drawings = rng.step(24000, 120000, 1000);
    const add = rng.step(10000, 100000, 5000);
    const close = open + r - drawings + add;
    if (r === 0 || close <= 0) return null;
    const slips: CommonError<string>[] = [
      err(r - drawings, 'Did not add back the drawings.', 'Drawings lowered the closing capital without being a loss.', true),
      err(r + add, 'Did not deduct the additional capital.', 'Fresh capital raised the closing capital without being earned.'),
      err(r - 2 * drawings + 2 * add, 'Deducted the drawings and added the additional capital.', 'Drawings are added back and fresh capital is taken off.'),
      err(-r, 'Read the comparison the wrong way round.', 'A rise in adjusted capital over the opening capital is a profit; a fall is a loss.'),
    ]
      .filter((e) => e.value !== 0)
      .map((e) => ({ ...e, value: result(e.value) }));
    return mcqBody(rng, {
      prompt: rich(`From the figures of ${t.firm} below, find the result for the year ended ${yearEnd(y)}.`, [
        table(AMOUNT_HEAD, [[L_OPEN, rupees(open)], [L_CLOSE, rupees(close)], [L_DRAW, rupees(drawings)], [L_ADD, rupees(add)]]),
      ]),
      conventions: [FY_END],
      hints: ['Adjusted closing capital = closing capital + drawings - additional capital.', 'Compare it with the opening capital.'],
      working: [
        { title: 'Adjusted closing capital', text: `${rupees(close)} + ${rupees(drawings)} - ${rupees(add)} = ${rupees(close + drawings - add)}` },
        { title: 'Result', text: `${rupees(close + drawings - add)} - ${rupees(open)}: ${result(r).toLowerCase()}` },
      ],
      explanation: `The adjusted closing capital of ${rupees(close + drawings - add)} is ${r > 0 ? 'above' : 'below'} the opening capital of ${rupees(open)}, so the year shows a ${result(r).toLowerCase()}.`,
      correct: result(r),
      errors: slips,
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    const v = get(rows, L_CLOSE) + get(rows, L_DRAW) - get(rows, L_ADD) - get(rows, L_OPEN);
    return Number.isFinite(v) && v !== 0 && optionText(q, q.answer) === result(v) && q.errors.some((e) => e.key === true);
  },
};

// Net profit after closing adjustments and interest on capital.

type AdjLabel = 'Cash and bank' | 'Sundry debtors' | 'Stock' | 'Furniture' | 'Sundry creditors';

export const profitAfterAdjustmentsTemplate: Template<NumericQuestion> = {
  ...meta('A14.profit-after-adjustments', 'c3', 'numeric', 'complex', 4),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const furniture = rng.step(40000, 150000, 1000);
    const o = { cash: rng.step(20000, 100000, 1000), debtors: rng.step(50000, 200000, 1000), stock: rng.step(60000, 250000, 1000), creditors: rng.step(40000, 160000, 1000) };
    const c = { cash: rng.step(30000, 150000, 1000), debtors: rng.step(60000, 260000, 1000), stock: rng.step(80000, 320000, 1000), creditors: rng.step(40000, 180000, 1000) };
    const r = rng.pick([5, 10, 15]);
    const pv = rng.pick([2, 4, 5]);
    const out = rng.step(2000, 15000, 500);
    const ioc = rng.pick([5, 6, 8, 10]);
    const monthly = rng.step(2000, 9000, 500);
    const open = o.cash + o.debtors + o.stock + furniture - o.creditors;
    const dep = (furniture * r) / 100;
    const prov = (c.debtors * pv) / 100;
    const close = c.cash + c.debtors - prov + c.stock + furniture - dep - c.creditors - out;
    const interest = (open * ioc) / 100;
    const before = close + 12 * monthly - open;
    const np = before - interest;
    if (np < 10000 || open < 80000) return null;
    const rows = [
      ['Cash and bank', o.cash, c.cash],
      ['Sundry debtors', o.debtors, c.debtors],
      ['Stock', o.stock, c.stock],
      ['Furniture', furniture, furniture],
      ['Sundry creditors', o.creditors, c.creditors],
    ] as const;
    return numericBody({
      prompt: rich(
        `${t.firm} keeps its books by single entry. Its position at the start and end of the year ended ${yearEnd(y)} is below, before the adjustments listed. Find the net profit for the year.`,
        [
          table(['Item', yearStart(y), yearEnd(y)], rows.map(([l, a, b]) => [l, rupees(a), rupees(b)])),
          table(
            ['No.', 'Adjustment'],
            [
              ['1', `Depreciate furniture by ${r}% at the year end.`],
              ['2', `Make a provision for doubtful debts of ${pv}% on the debtors at the year end.`],
              ['3', `Salaries of ${rupees(out)} were outstanding at the year end.`],
              ['4', `${t.owner} withdrew ${rupees(monthly)} a month during the year.`],
              ['5', `Allow interest on capital at ${ioc}% a year on the capital at the start of the year.`],
            ],
            'Adjustments',
          ),
        ],
      ),
      conventions: [FY_END, WHOLE_ANSWER, CAPITAL_RULE, 'No additional capital was introduced during the year.', 'Interest on capital is charged in arriving at the net profit.'],
      hints: ['Find the opening capital, then the closing capital after the adjustments.', 'Add back the drawings to get the profit before interest on capital.', 'Interest on capital is then deducted.'],
      working: [
        { title: 'Opening capital', text: `${rupees(o.cash)} + ${rupees(o.debtors)} + ${rupees(o.stock)} + ${rupees(furniture)} - ${rupees(o.creditors)} = ${rupees(open)}` },
        { title: 'Closing capital', text: `${rupees(c.cash)} + (${rupees(c.debtors)} - ${rupees(prov)}) + ${rupees(c.stock)} + (${rupees(furniture)} - ${rupees(dep)}) - ${rupees(c.creditors)} - ${rupees(out)} = ${rupees(close)}` },
        { title: 'Profit before interest on capital', text: `${rupees(close)} + ${rupees(12 * monthly)} - ${rupees(open)} = ${rupees(before)}` },
        { title: 'Net profit', text: `${rupees(before)} - ${rupees(interest)} = ${rupees(np)}` },
      ],
      explanation: `The capital comparison gives ${rupees(before)} before interest on capital; less interest of ${rupees(interest)}, the net profit is ${rupees(np)}.`,
      answer: np,
      errors: [
        err(np + dep + prov + out, 'Did not apply the adjustments to the closing figures.', 'Depreciation, the provision and the unpaid salaries all lower the closing capital.', true),
        err(np + interest, 'Did not deduct the interest on capital.', 'Interest on capital is a charge against profit; the capital comparison gives the profit before it.'),
        err(np - 11 * monthly, 'Added back one month’s drawings only.', 'The drawings run for all twelve months.'),
        err(np + out, 'Ignored the outstanding salaries.', 'Salaries owed at the year end are a liability.'),
      ],
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    const adj = rowsOf(q, 1).map((r) => r[1] ?? '');
    const n = (i: number, re: RegExp) => Number((re.exec(adj[i] ?? '')?.[1] ?? '').replace(/,/g, ''));
    const v = (label: AdjLabel, col: 1 | 2) => get(rows, label, col);
    const open = v('Cash and bank', 1) + v('Sundry debtors', 1) + v('Stock', 1) + v('Furniture', 1) - v('Sundry creditors', 1);
    const depRate = n(0, /by (\d+)%/);
    const provRate = n(1, /of (\d+)%/);
    const out = n(2, /of ₹ ([\d,]+)/);
    const monthly = n(3, /withdrew ₹ ([\d,]+)/);
    const ioc = n(4, /at (\d+)%/);
    const closeAssets = v('Cash and bank', 2) + v('Sundry debtors', 2) * (1 - provRate / 100) + v('Stock', 2) + v('Furniture', 2) * (1 - depRate / 100);
    const close = closeAssets - v('Sundry creditors', 2) - out;
    return answerIs(q, close + 12 * monthly - open - (open * ioc) / 100);
  },
};

export const capitalTemplates: Template[] = [
  capitalFromAffairsTemplate,
  mcqCapitalFromAffairsTemplate,
  formatStatementOfAffairsTemplate,
  profitByCapitalComparisonTemplate,
  openingCapitalFromProfitTemplate,
  profitFromTwoStatementsTemplate,
  formatStatementOfProfitTemplate,
  mcqCapitalComparisonTemplate,
  profitAfterAdjustmentsTemplate,
];
