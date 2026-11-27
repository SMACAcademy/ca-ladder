/**
 * A14 templates on the gross profit ratio used to find a missing figure: cost of goods sold from sales,
 * sales from cost, converting a percentage on cost to one on sales and back, closing stock (or stock
 * destroyed) estimated from the ratio, and purchases found from the ratio. Rates are whole or one-third
 * percentages (20%, 25%, 33⅓%, 50%), so every figure is exact; amounts are kept to multiples that divide
 * evenly. Every `verify` reads the printed figures and recomputes.
 */
import type { CommonError, McqQuestion, NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  FY_END,
  NO_OTHER,
  WHOLE_ANSWER,
  answerIs,
  err,
  get,
  mcqBody,
  meta,
  numericBody,
  optionText,
  pickTrader,
  pickYear,
  rowsOf,
  rupees,
  rupeeSlips,
  tfTemplate,
  yearEnd,
  type TfItem,
  type Trader,
} from './A14.shared';

// ---------------------------------------------------------------- percentages in thirds

/** A percentage held as three times its value, so 33⅓% is 100. */
export const pct3 = (n3: number) => `${Math.floor(n3 / 3)}${['', '⅓', '⅔'][n3 % 3] ?? ''}%`;
/** The percentage in thirds of the first 'NN%' or 'NN⅓%' in a text, NaN when absent. */
export function parsePct3(s: string): number {
  const m = /(\d+)(⅓|⅔)?%/.exec(s);
  if (!m) return NaN;
  return 3 * Number(m[1]) + (m[2] === '⅓' ? 1 : m[2] === '⅔' ? 2 : 0);
}

/** 20%, 25%, 33⅓% and 50%, in thirds. */
const RATES = [60, 75, 100, 150];

type Basis = 'cost' | 'sales';
const basisText = (b: Basis) => (b === 'cost' ? 'on cost' : 'on sales');
const rateText = (n3: number, b: Basis) => `${pct3(n3)} ${basisText(b)}`;

/** Cost of goods sold from sales: sales less a margin on sales, or sales divided by (1 + mark-up on cost). */
const cogsOf = (sales: number, n3: number, b: Basis) => (b === 'sales' ? (sales * (300 - n3)) / 300 : (sales * 300) / (300 + n3));
/** Sales from cost: cost plus a mark-up on cost, or cost divided by (1 - margin on sales). */
const salesOf = (cost: number, n3: number, b: Basis) => (b === 'cost' ? (cost * (300 + n3)) / 300 : (cost * 300) / (300 - n3));
const other = (b: Basis): Basis => (b === 'cost' ? 'sales' : 'cost');

/** Read 'NN% on cost' or 'NN% on sales' from a text. */
function readRate(s: string): { n3: number; basis: Basis } | null {
  const m = /(\d+(?:⅓|⅔)?%) on (cost|sales)/.exec(s);
  if (!m) return null;
  return { n3: parsePct3(m[1] ?? ''), basis: m[2] === 'cost' ? 'cost' : 'sales' };
}

const amount = (s: string, before: string) => {
  const at = s.indexOf(before);
  if (at < 0) return NaN;
  const m = /₹ ([\d,]+)/.exec(s.slice(at));
  return m ? Number((m[1] ?? '').replace(/,/g, '')) : NaN;
};

// ---------------------------------------------------------------- cost of goods sold from sales

export const cogsFromMarginTemplate: Template<NumericQuestion> = {
  ...meta('A14.cogs-from-margin', 'c7', 'numeric', 'easy', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const sales = rng.step(240000, 2400000, 12000);
    const n3 = rng.pick(RATES);
    const b: Basis = rng.bool() ? 'cost' : 'sales';
    const cogs = cogsOf(sales, n3, b);
    return numericBody({
      prompt: rich(`The sales of ${t.firm} for the year ended ${yearEnd(y)} were ${rupees(sales)}. The firm earns a uniform gross profit of ${rateText(n3, b)}. Find the cost of goods sold.`),
      conventions: [FY_END, WHOLE_ANSWER],
      hints: [b === 'cost' ? 'A profit on cost is added to cost to give sales: sales = cost + profit.' : 'A profit on sales is part of the sales figure.', 'Write sales as 100 parts if the profit is on sales, or cost as 100 parts if it is on cost.'],
      working: [
        {
          title: 'Cost of goods sold',
          text: b === 'sales' ? `${rupees(sales)} - ${pct3(n3)} of ${rupees(sales)} = ${rupees(cogs)}` : `${rupees(sales)} × 100 ÷ (100 + ${pct3(n3).replace('%', '')}) = ${rupees(cogs)}`,
        },
      ],
      explanation: `With a gross profit of ${rateText(n3, b)}, the cost of goods sold is ${rupees(cogs)} and the gross profit ${rupees(sales - cogs)}.`,
      answer: cogs,
      errors: [
        err(cogsOf(sales, n3, other(b)), `Treated the profit as ${basisText(other(b))}.`, b === 'cost' ? 'A profit on cost is a share of cost, so it is a smaller share of sales.' : 'A profit on sales is a share of the sales figure itself.', true),
        err(sales - cogs, 'Gave the gross profit.', 'The question asks for the cost of goods sold.'),
        err((sales * (300 + n3)) / 300, 'Added the profit to sales.', 'Sales already include the profit; cost is what is left after taking it out.'),
      ],
    });
  },
  verify(q) {
    const s = q.prompt.text;
    const r = readRate(s);
    const sales = amount(s, 'were ');
    if (r === null) return false;
    // Sales = cost + profit; profit is a share of cost (on cost) or of sales (on sales).
    const cost = r.basis === 'cost' ? sales / (1 + r.n3 / 300) : sales - (sales * r.n3) / 300;
    return answerIs(q, Math.round(cost));
  },
};

// ---------------------------------------------------------------- sales from cost

export const mcqSalesFromCostTemplate: Template<McqQuestion> = {
  ...meta('A14.mcq-sales-from-cost', 'c7', 'mcq', 'easy', 1),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const cost = rng.step(120000, 1200000, 12000);
    const n3 = rng.pick(RATES);
    const b: Basis = rng.bool() ? 'cost' : 'sales';
    const sales = salesOf(cost, n3, b);
    return mcqBody(rng, {
      prompt: rich(`The cost of goods sold of ${t.firm} for the year ended ${yearEnd(y)} was ${rupees(cost)}. The firm’s gross profit is ${rateText(n3, b)}. What were the sales?`),
      conventions: [FY_END],
      hints: ['Sales = cost of goods sold + gross profit.', b === 'cost' ? 'The profit is a share of the cost.' : 'The profit is a share of the sales, so cost is the rest of the sales.'],
      working: [{ title: 'Sales', text: b === 'cost' ? `${rupees(cost)} + ${pct3(n3)} of ${rupees(cost)} = ${rupees(sales)}` : `${rupees(cost)} × 100 ÷ (100 - ${pct3(n3).replace('%', '')}) = ${rupees(sales)}` }],
      explanation: `Sales are ${rupees(sales)}: cost ${rupees(cost)} plus gross profit ${rupees(sales - cost)}, which is ${rateText(n3, b)}.`,
      correct: rupees(sales),
      errors: rupeeSlips(sales, [
        err(salesOf(cost, n3, other(b)), `Treated the profit as ${basisText(other(b))}.`, b === 'cost' ? 'The profit is a share of the cost, not of the sales.' : 'The profit is a share of the sales, so it is a larger share of the cost.', true),
        err(sales - cost, 'Gave the gross profit.', 'The question asks for the sales.'),
        err((cost * (300 - n3)) / 300, 'Deducted the profit from the cost.', 'Goods are sold above cost, so the profit is added.'),
      ]),
    });
  },
  verify(q) {
    const s = q.prompt.text;
    const r = readRate(s);
    const cost = amount(s, 'was ');
    if (r === null) return false;
    // Cost is (100 - margin)% of sales when the profit is on sales; sales are (100 + mark-up)% of cost otherwise.
    const sales = r.basis === 'sales' ? cost / (1 - r.n3 / 300) : cost * (1 + r.n3 / 300);
    return optionText(q, q.answer) === rupees(Math.round(sales)) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- on cost to on sales, and back

export const mcqMarkupToMarginTemplate: Template<McqQuestion> = {
  ...meta('A14.mcq-markup-to-margin', 'c7', 'mcq', 'medium', 1),
  generate(rng) {
    const t = pickTrader(rng);
    const forward = rng.bool();
    const n3 = rng.pick(forward ? RATES : [60, 75, 100]);
    const correct = forward ? (300 * n3) / (300 + n3) : (300 * n3) / (300 - n3);
    const wrongWay = forward ? (300 * n3) / (300 - n3) : (300 * n3) / (300 + n3);
    const costShare = forward ? (300 * 300) / (300 + n3) : 300 - n3;
    if (![correct, wrongWay, costShare].every(Number.isInteger)) return null;
    const from = forward ? 'cost' : 'sales';
    const to = forward ? 'sales' : 'cost';
    return mcqBody(rng, {
      prompt: rich(`${t.firm} earns a gross profit of ${pct3(n3)} on ${from}. What is the gross profit as a percentage of ${to}?`),
      conventions: [],
      hints: [forward ? 'Take cost as 100: sales are 100 plus the profit.' : 'Take sales as 100: cost is 100 less the profit.', `Divide the profit by the ${to} figure.`],
      working: [
        {
          title: 'Convert',
          text: forward
            ? `Cost 100, profit ${pct3(n3).replace('%', '')}, sales ${pct3(300 + n3).replace('%', '')}: ${pct3(n3).replace('%', '')} ÷ ${pct3(300 + n3).replace('%', '')} = ${pct3(correct)}`
            : `Sales 100, profit ${pct3(n3).replace('%', '')}, cost ${pct3(300 - n3).replace('%', '')}: ${pct3(n3).replace('%', '')} ÷ ${pct3(300 - n3).replace('%', '')} = ${pct3(correct)}`,
        },
      ],
      explanation: `A profit of ${pct3(n3)} on ${from} is ${pct3(correct)} on ${to}: the same rupees of profit, measured against a ${forward ? 'larger' : 'smaller'} base.`,
      correct: pct3(correct),
      errors: [
        err(pct3(n3), 'Gave the same percentage.', `The profit is the same in rupees, but ${to} is a ${forward ? 'larger' : 'smaller'} base than ${from}.`, true),
        err(pct3(wrongWay), 'Converted the wrong way.', forward ? 'Sales are cost plus profit, so divide by 100 plus the profit.' : 'Cost is sales less profit, so divide by 100 less the profit.'),
        err(pct3(costShare), forward ? 'Gave the cost as a percentage of sales.' : 'Gave the cost as a percentage of sales instead of the profit on cost.', 'The question asks for the profit, not the cost.'),
      ],
    });
  },
  verify(q) {
    const s = q.prompt.text;
    const n3 = parsePct3(s);
    const forward = /% on cost\. What is the gross profit as a percentage of sales\?$/.test(s);
    const backward = /% on sales\. What is the gross profit as a percentage of cost\?$/.test(s);
    if (forward === backward) return false;
    const f = n3 / 300;
    const want = forward ? f / (1 + f) : f / (1 - f);
    return Math.abs(parsePct3(optionText(q, q.answer)) / 300 - want) < 1e-9 && q.errors.some((e) => e.key === true);
  },
};

const marginItems: ((t: Trader, rng: Rng) => TfItem)[] = [
  (t, rng) => {
    const n3 = rng.pick(RATES);
    const right = (300 * n3) / (300 + n3);
    const ok = rng.bool();
    const shown = ok ? right : rng.bool() ? n3 : (300 * n3) / (300 - n3);
    return {
      statement: `${t.firm} adds a gross profit of ${pct3(n3)} on cost. This is the same as a gross profit of ${pct3(shown)} on sales.`,
      answer: ok,
      reason: `Taking cost as 100, sales are ${pct3(300 + n3).replace('%', '')} and the profit ${pct3(n3).replace('%', '')}, so the profit is ${pct3(right)} of sales.`,
      mistake: ok ? 'Thought a profit on cost is the same share of sales.' : 'Accepted a wrong conversion from cost to sales.',
      why: 'The same rupees of profit are a smaller share of sales than of cost, because sales include the profit.',
      working: `Profit on sales = ${pct3(n3).replace('%', '')} ÷ ${pct3(300 + n3).replace('%', '')} = ${pct3(right)}.`,
    };
  },
  (t, rng) => {
    const n3 = rng.pick(RATES);
    const sales = rng.step(240000, 1200000, 12000);
    const ok = rng.bool();
    const shown = ok ? cogsOf(sales, n3, 'sales') : cogsOf(sales, n3, 'cost');
    return {
      statement: `${t.firm} sold goods for ${rupees(sales)} at a gross profit of ${pct3(n3)} on sales. Its cost of goods sold was ${rupees(shown)}.`,
      answer: ok,
      reason: `A profit of ${pct3(n3)} on sales is ${rupees(sales - cogsOf(sales, n3, 'sales'))}, so the cost of goods sold is ${rupees(cogsOf(sales, n3, 'sales'))}.`,
      mistake: ok ? 'Took the profit as a share of cost.' : 'Accepted a cost worked out as if the profit were on cost.',
      why: 'A profit on sales is a share of the sales figure itself.',
      working: `${rupees(sales)} - ${pct3(n3)} of ${rupees(sales)} = ${rupees(cogsOf(sales, n3, 'sales'))}.`,
    };
  },
];

function judgeMargin(s: string): boolean | undefined {
  let m = /gross profit of (\d+(?:⅓|⅔)?%) on cost\. This is the same as a gross profit of (\d+(?:⅓|⅔)?%) on sales\./.exec(s);
  if (m) {
    const f = parsePct3(m[1] ?? '') / 300;
    return Math.abs(parsePct3(m[2] ?? '') / 300 - f / (1 + f)) < 1e-9;
  }
  m = /sold goods for ₹ ([\d,]+) at a gross profit of (\d+(?:⅓|⅔)?%) on sales\. Its cost of goods sold was ₹ ([\d,]+)\./.exec(s);
  if (m) {
    const sales = Number((m[1] ?? '').replace(/,/g, ''));
    const cost = Number((m[3] ?? '').replace(/,/g, ''));
    return Math.abs(sales * (1 - parsePct3(m[2] ?? '') / 300) - cost) < 1e-6;
  }
  return undefined;
}

export const tfMarginMarkupTemplate = tfTemplate({
  id: 'A14.tf-margin-markup',
  conceptId: 'c7',
  difficulty: 'easy',
  items: marginItems,
  hints: ['Is the profit a share of cost or a share of sales?', 'Take the base as 100 and work out the other figures.'],
  judge: judgeMargin,
});

// ---------------------------------------------------------------- closing stock from the ratio

const O_STOCK = 'Stock on 1 April';
const PURCH = 'Purchases';
const SALES = 'Sales';

export const closingStockByGpTemplate: Template<NumericQuestion> = {
  ...meta('A14.closing-stock-by-gp', 'c7', 'numeric', 'medium', 3),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const sales = rng.step(240000, 1200000, 12000);
    const n3 = rng.pick(RATES);
    const b: Basis = rng.bool() ? 'cost' : 'sales';
    const open = rng.step(40000, 200000, 1000);
    const close = open + rng.step(5000, 80000, 1000);
    const cogs = cogsOf(sales, n3, b);
    const purchases = cogs + close - open;
    const fire = rng.bool();
    return numericBody({
      prompt: rich(
        fire
          ? `${t.firm} keeps incomplete records. All the stock in hand was destroyed by fire at the close of business on ${yearEnd(y)}, before it could be counted. The firm earns a uniform gross profit of ${rateText(n3, b)}. Find the cost of the stock destroyed.`
          : `${t.firm} keeps incomplete records and did not count its stock on ${yearEnd(y)}. The firm earns a uniform gross profit of ${rateText(n3, b)}. Estimate the closing stock.`,
        [table(['Item', 'Amount'], [[O_STOCK, rupees(open)], [PURCH, rupees(purchases)], [SALES, rupees(sales)]])],
      ),
      conventions: [FY_END, WHOLE_ANSWER, NO_OTHER, 'Stock is valued at cost.'],
      hints: ['Find the cost of goods sold from the sales and the gross profit ratio.', 'Closing stock = opening stock + purchases - cost of goods sold.'],
      working: [
        { title: 'Cost of goods sold', text: `${rupees(sales)} less gross profit of ${rateText(n3, b)} = ${rupees(cogs)}` },
        { title: fire ? 'Stock destroyed' : 'Closing stock', text: `${rupees(open)} + ${rupees(purchases)} - ${rupees(cogs)} = ${rupees(close)}` },
      ],
      explanation: `Goods available at cost were ${rupees(open + purchases)}; the goods sold cost ${rupees(cogs)}, so ${rupees(close)} of stock ${fire ? 'was destroyed' : 'remained'}.`,
      answer: close,
      errors: [
        err(open + purchases - cogsOf(sales, n3, other(b)), `Treated the profit as ${basisText(other(b))}.`, b === 'cost' ? 'A profit on cost is added to cost to give sales.' : 'A profit on sales is a share of the sales figure itself.', true),
        err(purchases - cogs, 'Left out the opening stock.', 'Goods in hand at the start were also available for sale.'),
        err(open + purchases - sales, 'Deducted the sales at selling price.', 'Stock is at cost, so the goods sold must be taken out at cost.'),
        err(open + purchases - (sales - cogs), 'Deducted the gross profit instead of the cost of goods sold.', 'What leaves the stock is the cost of the goods sold.'),
      ],
    });
  },
  verify(q) {
    const r = readRate(q.prompt.text);
    const rows = rowsOf(q);
    if (r === null) return false;
    const sales = get(rows, SALES);
    const gp = r.basis === 'sales' ? (sales * r.n3) / 300 : sales - sales / (1 + r.n3 / 300);
    return answerIs(q, Math.round(get(rows, O_STOCK) + get(rows, PURCH) - (sales - gp)));
  },
};

// ---------------------------------------------------------------- purchases from the ratio

const CASH_S = 'Cash sales';
const CREDIT_S = 'Credit sales';
const C_STOCK = 'Stock on 31 March';
const CASH_P = 'Cash purchases';

export const purchasesByGpTemplate: Template<NumericQuestion> = {
  ...meta('A14.purchases-by-gp', 'c7', 'numeric', 'complex', 4),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const cashS = rng.step(120000, 600000, 12000);
    const creditS = rng.step(240000, 1200000, 12000);
    const sales = cashS + creditS;
    const n3 = rng.pick(RATES);
    const b: Basis = rng.bool() ? 'cost' : 'sales';
    const open = rng.step(40000, 200000, 1000);
    const close = rng.step(40000, 220000, 1000);
    const cashP = rng.step(20000, 150000, 1000);
    const cogs = cogsOf(sales, n3, b);
    const total = cogs + close - open;
    const creditP = total - cashP;
    if (creditP < total / 2) return null;
    const errors: CommonError<number>[] = [
      err(cogsOf(sales, n3, other(b)) + close - open - cashP, `Treated the profit as ${basisText(other(b))}.`, b === 'cost' ? 'A profit on cost is added to cost to give sales.' : 'A profit on sales is a share of the sales figure itself.', true),
      err(total, 'Did not deduct the cash purchases.', 'The question asks for the credit purchases only.'),
      err(cogs + open - close - cashP, 'Swapped the opening and closing stock.', 'Purchases = cost of goods sold + closing stock - opening stock.'),
      err(cogsOf(creditS, n3, b) + close - open - cashP, 'Used the credit sales only.', 'The gross profit ratio applies to all sales, cash and credit.'),
    ];
    return numericBody({
      prompt: rich(`${t.firm} keeps incomplete records. Its purchases for the year ended ${yearEnd(y)} were not recorded, apart from the cash purchases. The firm earns a uniform gross profit of ${rateText(n3, b)}. Find the credit purchases.`, [
        table(['Item', 'Amount'], [[CASH_S, rupees(cashS)], [CREDIT_S, rupees(creditS)], [O_STOCK, rupees(open)], [C_STOCK, rupees(close)], [CASH_P, rupees(cashP)]]),
      ]),
      conventions: [FY_END, WHOLE_ANSWER, NO_OTHER, 'Stock is valued at cost.'],
      hints: ['Cost of goods sold comes from the total sales and the ratio.', 'Total purchases = cost of goods sold + closing stock - opening stock.', 'Then take off the cash purchases.'],
      working: [
        { title: 'Cost of goods sold', text: `${rupees(sales)} less gross profit of ${rateText(n3, b)} = ${rupees(cogs)}` },
        { title: 'Total purchases', text: `${rupees(cogs)} + ${rupees(close)} - ${rupees(open)} = ${rupees(total)}` },
        { title: 'Credit purchases', text: `${rupees(total)} - ${rupees(cashP)} = ${rupees(creditP)}` },
      ],
      explanation: `The goods sold cost ${rupees(cogs)}; with the change in stock, total purchases were ${rupees(total)}, of which ${rupees(creditP)} were on credit.`,
      answer: creditP,
      errors,
    });
  },
  verify(q) {
    const r = readRate(q.prompt.text);
    const rows = rowsOf(q);
    if (r === null) return false;
    const sales = get(rows, CASH_S) + get(rows, CREDIT_S);
    const cost = r.basis === 'sales' ? sales * (1 - r.n3 / 300) : sales / (1 + r.n3 / 300);
    // Trading account: opening stock + purchases = cost of goods sold + closing stock.
    return answerIs(q, Math.round(cost + get(rows, C_STOCK) - get(rows, O_STOCK) - get(rows, CASH_P)));
  },
};

export const ratioTemplates: Template[] = [cogsFromMarginTemplate, mcqSalesFromCostTemplate, mcqMarkupToMarginTemplate, tfMarginMarkupTemplate, closingStockByGpTemplate, purchasesByGpTemplate];
