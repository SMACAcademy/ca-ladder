/**
 * A08 templates on inventory record systems (c6), inventory taking around the balance sheet date
 * (c7) and the scope of AS 2 (c8).
 */
import type { LongQuestion, McqQuestion, NumericQuestion, Table } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  FY_END,
  WHOLE_ANSWER,
  amountOf,
  answerText,
  err,
  meta,
  near,
  numericBody,
  pickGoods,
  pickYear,
  qty,
  retrying,
  rupees,
  sumOf,
  textMcq,
  tfTemplate,
  yearEnd,
  type Goods,
  type TfItem,
} from './A08.shared';

const rowsOf = (q: { prompt: { tables?: Table[] } }, t = 0) => q.prompt.tables?.[t]?.rows ?? [];
const rowAmount = (q: { prompt: { tables?: Table[] } }, start: string) =>
  amountOf(rowsOf(q).find((r) => (r[0] ?? '').startsWith(start))?.[1]);

// ================================================================ c6: cost of goods sold, periodic

export const cogsPeriodicTemplate: Template<NumericQuestion> = {
  ...meta('A08.cogs-periodic', 'c6', 'numeric', 'easy', 2),
  generate: retrying((rng) => {
    const g = pickGoods(rng);
    const opening = rng.step(40000, 400000, 1000);
    const purchases = rng.step(300000, 2500000, 5000);
    const returns = rng.step(5000, Math.max(6000, Math.round(purchases / 20 / 1000) * 1000), 1000);
    const carriageIn = rng.step(3000, 40000, 500);
    const carriageOut = rng.step(3000, 40000, 500);
    const closing = rng.step(30000, Math.max(31000, Math.round((opening + purchases) / 3 / 1000) * 1000), 1000);
    const cogs = opening + purchases - returns + carriageIn - closing;
    if (cogs <= 0) return null;
    const y = pickYear(rng);
    return numericBody({
      prompt: rich(
        `${g.firm} uses the periodic inventory system for its ${g.item}: inventory is counted only at the year end. From the figures below, find the cost of goods sold for the year ended ${yearEnd(y)}.`,
        [
          table(['Particulars', 'Amount'], [
            [`Opening inventory on 1 April ${y}`, rupees(opening)],
            ['Purchases', rupees(purchases)],
            ['Purchase returns', rupees(returns)],
            ['Carriage inwards', rupees(carriageIn)],
            ['Carriage outwards', rupees(carriageOut)],
            [`Closing inventory counted on ${yearEnd(y)}`, rupees(closing)],
          ]),
        ],
      ),
      conventions: ['Closing inventory is already valued at the lower of cost and net realisable value.', FY_END, WHOLE_ANSWER],
      hints: ['Cost of goods sold = opening inventory + net purchases + direct costs − closing inventory.', 'Carriage outwards is a selling cost.'],
      working: [
        { title: 'Goods available', text: `${rupees(opening)} + ${rupees(purchases)} − ${rupees(returns)} + ${rupees(carriageIn)} = ${rupees(opening + purchases - returns + carriageIn)}` },
        { title: 'Less closing inventory', text: `${rupees(opening + purchases - returns + carriageIn)} − ${rupees(closing)} = ${rupees(cogs)}` },
      ],
      explanation: `Under the periodic system the cost of goods sold is a balancing figure: goods available less the counted closing inventory, ${rupees(cogs)}. Carriage outwards is a selling cost and goes to the Profit and Loss Account.`,
      answer: cogs,
      errors: [
        err(cogs + carriageOut, 'Included carriage outwards.', 'Carriage outwards takes goods to customers; it is a selling cost, not part of the cost of goods sold.', true),
        err(cogs + returns, 'Did not deduct purchase returns.', 'Goods sent back to suppliers are no longer available, so returns reduce purchases.'),
        err(cogs - carriageIn, 'Left out carriage inwards.', 'Carriage inwards is a cost of bringing goods in and is part of the cost of goods sold.'),
        err(cogs + 2 * closing, 'Added the closing inventory instead of deducting it.', 'Goods still in hand were not sold, so their cost is taken off.'),
      ],
    });
  }),
  verify(q) {
    const want =
      rowAmount(q, 'Opening') + rowAmount(q, 'Purchases') - rowAmount(q, 'Purchase returns') + rowAmount(q, 'Carriage inwards') - rowAmount(q, 'Closing');
    return near(q.answer, want);
  },
};

// ================================================================ c6: shortage found on a count (perpetual)

export const shortagePerpetualTemplate: Template<NumericQuestion> = {
  ...meta('A08.shortage-perpetual', 'c6', 'numeric', 'medium', 3),
  generate: retrying((rng) => {
    const g = pickGoods(rng);
    const book = rng.step(400, 3000, 10);
    const normal = rng.step(5, Math.max(10, Math.round(book / 100)), 5);
    const abnormal = rng.step(10, Math.max(20, Math.round(book / 25)), 5);
    const counted = book - normal - abnormal;
    const r = rng.int(g.lo, g.hi);
    const y = pickYear(rng);
    const answer = abnormal * r;
    return numericBody({
      prompt: rich(
        `${g.firm} keeps its stores ledger for ${g.item} on the perpetual system. On ${yearEnd(y)} the ledger shows a balance of ${qty(book, g.unit)}, but a physical count finds only ${qty(counted, g.unit)}. A shortage of ${qty(normal, g.unit)} is normal for the year (${g.unit === 'kg' ? 'loss in weight while handling' : 'handling breakages'}); the rest is not explained. The ledger rate is ${rupees(r)} per ${g.per}. Find the amount of the abnormal shortage to be written off.`,
      ),
      conventions: ['The normal shortage is absorbed in the cost of the goods issued; the abnormal shortage is written off to the Profit and Loss Account at the ledger rate.', WHOLE_ANSWER],
      hints: ['Total shortage = ledger balance − physical count.', 'Take the normal part out; value the rest at the ledger rate.'],
      working: [
        { title: 'Total shortage', text: `${qty(book, g.unit)} − ${qty(counted, g.unit)} = ${qty(book - counted, g.unit)}` },
        { title: 'Abnormal part', text: `${qty(book - counted, g.unit)} − ${qty(normal, g.unit)} normal = ${qty(abnormal, g.unit)}; × ${rupees(r)} = ${rupees(answer)}` },
      ],
      explanation: `The perpetual system shows what should be in hand, so a count reveals the shortage. The abnormal part, ${qty(abnormal, g.unit)}, is written off at ${rupees(answer)}; the ledger is then corrected to the physical count.`,
      answer,
      errors: [
        err((book - counted) * r, 'Wrote off the whole shortage.', 'The normal shortage is an expected part of handling and is absorbed in cost; only the abnormal part is written off.', true),
        err(normal * r, 'Wrote off only the normal shortage.', 'It is the unexplained, abnormal shortage that is written off.'),
        err(counted * r, 'Gave the value of the goods counted.', 'The question asks for the abnormal shortage, not the closing inventory.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const n = (re: RegExp) => Number((re.exec(t)?.[1] ?? 'NaN').replace(/,/g, ''));
    const book = n(/balance of ([\d,]+) /);
    const counted = n(/finds only ([\d,]+) /);
    const normal = n(/shortage of ([\d,]+) /);
    const r = n(/rate is ₹ ([\d,]+) /);
    return near(q.answer / r + normal + counted, book);
  },
};

// ================================================================ c6: features of the two systems

const PERPETUAL_FEATURES = [
  'Every receipt and issue is recorded as it happens, so the balance is known at any time',
  'Shortages and losses come to light when the ledger balance is compared with a count',
  'It is kept through stores ledgers or bin cards with a running balance',
];
const PERIODIC_FEATURES = [
  'Inventory is known only when it is counted at the end of the period',
  'Cost of goods sold is found as a balancing figure after the count',
  'Losses are hidden in the cost of goods sold, because no book balance is kept',
];

export const mcqRecordSystemsTemplate: Template<McqQuestion> = {
  ...meta('A08.mcq-record-systems', 'c6', 'mcq', 'easy', 1),
  generate: retrying((rng) => {
    const askPerpetual = rng.bool();
    const right = rng.pick(askPerpetual ? PERPETUAL_FEATURES : PERIODIC_FEATURES);
    const wrong = rng.shuffle(askPerpetual ? PERIODIC_FEATURES : PERPETUAL_FEATURES);
    const name = askPerpetual ? 'perpetual' : 'periodic';
    const other = askPerpetual ? 'periodic' : 'perpetual';
    return textMcq(rng, {
      prompt: rich(`Which of these describes the ${name} inventory system?`),
      conventions: [],
      hints: ['The perpetual system keeps a running balance; the periodic system relies on a count at the end.'],
      working: [{ title: 'Match the feature', text: `${right}: a feature of the ${name} system.` }],
      explanation: `${right}. This is how the ${name} system works; the other options describe the ${other} system.`,
      correct: right,
      errors: wrong.map((w, i) => err(w, `Chose a feature of the ${other} system.`, `${w} describes the ${other} system.`, i === 0 ? true : undefined)),
    });
  }),
  verify(q) {
    const perpetual = /perpetual inventory system/.test(q.prompt.text);
    const own = perpetual ? PERPETUAL_FEATURES : PERIODIC_FEATURES;
    const mine = q.options.filter((o) => own.includes(o.text));
    return mine.length === 1 && mine[0]?.id === q.answer && q.options.every((o) => [...PERPETUAL_FEATURES, ...PERIODIC_FEATURES].includes(o.text));
  },
};

const tfRec = (statement: string, answer: boolean, reason: string, mistake: string, why: string) => (g: Goods): TfItem => ({
  statement: statement.replace('{firm}', g.firm).replace('{item}', g.item),
  answer,
  reason,
  mistake,
  why,
  working: reason,
});

export const tfRecordSystemsTemplate = tfTemplate({
  id: 'A08.tf-record-systems',
  conceptId: 'c6',
  difficulty: 'easy',
  items: [
    tfRec('Under the perpetual system, {firm} can tell the quantity of {item} in hand on any day without counting.', true, 'The perpetual system records every receipt and issue as it happens, so the stores ledger shows a running balance.', 'Confused the perpetual system with the periodic system.', 'A running balance is the whole point of the perpetual system.'),
    tfRec('A business using the perpetual system never needs to count its inventory.', false, 'Physical counts are still needed to check the ledger balances and to find shortages, losses and errors.', 'Thought the ledger balance replaces a count.', 'Records can be wrong and goods can go missing; only a count confirms what is there.'),
    tfRec('Under the periodic system, the cost of goods sold is found only after the closing inventory has been counted.', true, 'The periodic system keeps no running balance, so cost of goods sold = opening inventory + purchases − counted closing inventory.', 'Thought the periodic system records each issue at cost.', 'Without issue records, the cost of goods sold can only be worked out as a balancing figure.'),
    tfRec('Under the periodic system, losses of {item} through theft are shown separately from the cost of goods sold.', false, 'With no book balance to compare, missing goods simply reduce the closing count and are hidden in the cost of goods sold.', 'Thought the periodic system reveals losses.', 'Only a running book balance compared with a count shows a shortage.'),
    tfRec('Bin cards and stores ledgers are records kept under the perpetual system.', true, 'Both show receipts, issues and a running balance for each item, which is what the perpetual system needs.', 'Thought these records belong to the periodic system.', 'The periodic system needs no running record of each item.'),
    tfRec('The periodic system gives better control over inventory than the perpetual system.', false, 'The perpetual system gives better control, because the ledger balance can be checked against counts at any time and shortages traced.', 'Ranked the simpler system as the stronger control.', 'Control comes from having a book balance to check; the periodic system has none.'),
  ],
  hints: ['Perpetual: running balance, counts used to check it.', 'Periodic: no running balance; the count gives the closing figure.'],
  judge(t) {
    if (/without counting|found only after the closing|Bin cards/.test(t)) return true;
    if (/never needs to count|shown separately|better control over inventory than the perpetual/.test(t)) return false;
    return undefined;
  },
});

// ================================================================ c7: inventory taking after or before the year end

export type Basis = { kind: 'margin' | 'markup'; pct: number };

export function basisText(b: Basis): string {
  return b.kind === 'margin' ? `The firm earns a gross profit of ${b.pct}% on sales.` : `The firm sells its goods at cost plus ${b.pct}%.`;
}
export const costOf = (sales: number, b: Basis) => (b.kind === 'margin' ? (sales * (100 - b.pct)) / 100 : (sales * 100) / (100 + b.pct));
/** The other reading of the same percentage: the usual slip. */
export const costOfSwapped = (sales: number, b: Basis) => costOf(sales, { kind: b.kind === 'margin' ? 'markup' : 'margin', pct: b.pct });

export function basisFrom(text: string): Basis | null {
  const m = /gross profit of (\d+)% on sales/.exec(text);
  if (m) return { kind: 'margin', pct: Number(m[1]) };
  const k = /cost plus (\d+)%/.exec(text);
  return k ? { kind: 'markup', pct: Number(k[1]) } : null;
}

/** Cost of sales as a multiple of 12,000 so every basis gives a whole selling price. */
function sale(rng: Rng): { b: Basis; cost: number; sales: number } {
  const b: Basis = { kind: rng.bool() ? 'margin' : 'markup', pct: rng.pick([20, 25]) };
  const cost = rng.step(12000, 360000, 12000);
  const sales = b.kind === 'margin' ? (cost * 100) / (100 - b.pct) : (cost * (100 + b.pct)) / 100;
  return { b, cost, sales };
}

export const rollBackTemplate: Template<NumericQuestion> = {
  ...meta('A08.roll-back', 'c7', 'numeric', 'medium', 3),
  generate: retrying((rng) => {
    const g = pickGoods(rng);
    const y = pickYear(rng);
    const day = rng.int(5, 12);
    const counted = rng.step(150000, 900000, 1000);
    const s = sale(rng);
    const bought = rng.step(10000, 200000, 1000);
    const answer = counted + s.cost - bought;
    const date = `${day} April ${y + 1}`;
    if (!Number.isInteger(s.sales)) return null;
    return numericBody({
      prompt: rich(
        `${g.firm} could not count its inventory on ${yearEnd(y)}. The count was taken on ${date} and valued at cost. ${basisText(s.b)} Find the value of the inventory on ${yearEnd(y)}.`,
        [table(['Between 1 April and the count date', 'Amount'], [['Inventory counted, at cost', rupees(counted)], ['Sales made', rupees(s.sales)], ['Purchases received', rupees(bought)]])],
      ),
      conventions: ['Inventory is valued at cost; its net realisable value is higher.', 'All sales are made at the firm’s usual selling price, and all purchases received after the year end were bought after it.', WHOLE_ANSWER],
      hints: ['Work backwards from the count to the year end.', 'Goods sold after the year end were in hand at the year end: add them back at cost.', 'Goods received after the year end were not in hand at the year end: take them out.'],
      working: [
        { title: 'Cost of the sales', text: `${rupees(s.sales)} → cost ${rupees(s.cost)}` },
        { title: 'Back to the year end', text: `${rupees(counted)} + ${rupees(s.cost)} − ${rupees(bought)} = ${rupees(answer)}` },
      ],
      explanation: `Inventory at the year end = count value + cost of goods sold since the year end − goods received since the year end: ${rupees(answer)}. Sales are turned into cost because inventory is held at cost.`,
      answer,
      errors: [
        err(counted + s.sales - bought, 'Added the sales at selling price.', 'Inventory is valued at cost, so the goods sold must be added back at their cost, not their selling price.', true),
        err(counted + costOfSwapped(s.sales, s.b) - bought, s.b.kind === 'margin' ? 'Read the gross profit on sales as a mark-up on cost.' : 'Read the mark-up on cost as a gross profit on sales.', s.b.kind === 'margin' ? 'A profit of a given percentage of sales means cost is the rest of the sales figure.' : 'Cost plus a percentage means the selling price is more than cost by that percentage of cost.'),
        err(counted - s.cost + bought, 'Moved the figures the wrong way.', 'Working back to the year end, goods that left are added back and goods that arrived are taken out.'),
        err(counted + s.cost, 'Did not take out the purchases received after the year end.', 'Goods received after the year end were not part of the inventory on the year-end date.'),
      ],
    });
  }),
  verify(q) {
    const b = basisFrom(q.prompt.text);
    if (b === null) return false;
    const salesCost = b.kind === 'margin' ? rowAmount(q, 'Sales') * (1 - b.pct / 100) : rowAmount(q, 'Sales') / (1 + b.pct / 100);
    return near(q.answer - rowAmount(q, 'Inventory counted') + rowAmount(q, 'Purchases'), salesCost);
  },
};

export const rollForwardTemplate: Template<NumericQuestion> = {
  ...meta('A08.roll-forward', 'c7', 'numeric', 'medium', 3),
  generate: retrying((rng) => {
    const g = pickGoods(rng);
    const y = pickYear(rng);
    const day = rng.int(20, 27);
    const counted = rng.step(150000, 900000, 1000);
    const s = sale(rng);
    const bought = rng.step(10000, 200000, 1000);
    const answer = counted + bought - s.cost;
    if (answer <= 0 || !Number.isInteger(s.sales)) return null;
    const date = `${day} March ${y + 1}`;
    return numericBody({
      prompt: rich(
        `${g.firm} counted its inventory early, on ${date}, and valued it at cost. ${basisText(s.b)} Find the value of the inventory on ${yearEnd(y)}.`,
        [table([`Between the count and ${yearEnd(y)}`, 'Amount'], [['Inventory counted, at cost', rupees(counted)], ['Sales made', rupees(s.sales)], ['Purchases received', rupees(bought)]])],
      ),
      conventions: ['Inventory is valued at cost; its net realisable value is higher.', 'All sales are made at the firm’s usual selling price.', WHOLE_ANSWER],
      hints: ['Work forwards from the count to the year end.', 'Goods received after the count are added; goods sold after the count are taken out at cost.'],
      working: [
        { title: 'Cost of the sales', text: `${rupees(s.sales)} → cost ${rupees(s.cost)}` },
        { title: 'On to the year end', text: `${rupees(counted)} + ${rupees(bought)} − ${rupees(s.cost)} = ${rupees(answer)}` },
      ],
      explanation: `Inventory at the year end = count value + goods received after the count − cost of goods sold after the count: ${rupees(answer)}.`,
      answer,
      errors: [
        err(counted + bought - s.sales, 'Deducted the sales at selling price.', 'Inventory is held at cost, so goods sold are taken out at their cost.', true),
        err(counted + bought - costOfSwapped(s.sales, s.b), s.b.kind === 'margin' ? 'Read the gross profit on sales as a mark-up on cost.' : 'Read the mark-up on cost as a gross profit on sales.', 'The percentage must be applied to the base the question gives: sales for a gross profit on sales, cost for a mark-up.'),
        err(counted - bought + s.cost, 'Moved the figures the wrong way.', 'Working forward, goods received are added and goods sold are taken out.'),
        err(counted - s.cost, 'Left out the purchases received after the count.', 'Goods received before the year end are part of the year-end inventory.'),
      ],
    });
  }),
  verify(q) {
    const b = basisFrom(q.prompt.text);
    if (b === null) return false;
    const salesCost = b.kind === 'margin' ? rowAmount(q, 'Sales') * (1 - b.pct / 100) : rowAmount(q, 'Sales') / (1 + b.pct / 100);
    return near(rowAmount(q, 'Inventory counted') + rowAmount(q, 'Purchases') - q.answer, salesCost);
  },
};

// ================================================================ c7: roll back with returns

interface RollBack {
  g: Goods;
  y: number;
  date: string;
  b: Basis;
  counted: number;
  sales: number;
  salesCost: number;
  bought: number;
  salesReturns: number;
  srCost: number;
  purchaseReturns: number;
  answer: number;
}

function rollBackData(rng: Rng): RollBack | null {
  const g = pickGoods(rng);
  const y = pickYear(rng);
  const s = sale(rng);
  const srCost = 12000 * rng.int(1, Math.max(1, Math.floor(s.cost / 48000)));
  const salesReturns = s.b.kind === 'margin' ? (srCost * 100) / (100 - s.b.pct) : (srCost * (100 + s.b.pct)) / 100;
  if (srCost >= s.cost || !Number.isInteger(salesReturns) || !Number.isInteger(s.sales)) return null;
  const counted = rng.step(200000, 900000, 1000);
  const bought = rng.step(20000, 200000, 1000);
  const purchaseReturns = rng.step(2000, Math.max(3000, Math.round(bought / 5 / 1000) * 1000), 1000);
  const answer = counted + s.cost - bought - srCost + purchaseReturns;
  return { g, y, date: `${rng.int(6, 12)} April ${y + 1}`, b: s.b, counted, sales: s.sales, salesCost: s.cost, bought, salesReturns, srCost, purchaseReturns, answer };
}

function rollBackTable(d: RollBack): Table {
  return table(['Between 1 April and the count date', 'Amount'], [
    ['Inventory counted, at cost', rupees(d.counted)],
    ['Sales made', rupees(d.sales)],
    ['Purchases received', rupees(d.bought)],
    ['Sales returns received (goods sold before the year end)', rupees(d.salesReturns)],
    ['Purchase returns sent back (goods bought before the year end)', rupees(d.purchaseReturns)],
  ]);
}

function rollBackPrompt(d: RollBack, ask: string): string {
  return `${d.g.firm} took its inventory count on ${d.date}, not on ${yearEnd(d.y)}, and valued it at cost. ${basisText(d.b)} ${ask}`;
}

const ROLL_CONVENTIONS = [
  'Inventory is valued at cost; its net realisable value is higher.',
  'Sales and sales returns are at the firm’s usual selling price; purchases received after the year end were bought after it.',
];

function rollBackFromPrompt(q: { prompt: { text: string; tables?: Table[] } }): number {
  const b = basisFrom(q.prompt.text);
  if (b === null) return NaN;
  const toCost = (x: number) => (b.kind === 'margin' ? x - (x * b.pct) / 100 : (x * 100) / (100 + b.pct));
  // Net goods that left after the year end, at cost, less net goods that came in.
  const out = toCost(rowAmount(q, 'Sales made') - rowAmount(q, 'Sales returns'));
  const inn = rowAmount(q, 'Purchases received') - rowAmount(q, 'Purchase returns');
  return rowAmount(q, 'Inventory counted') + out - inn;
}

export const rollBackReturnsTemplate: Template<NumericQuestion> = {
  ...meta('A08.roll-back-returns', 'c7', 'numeric', 'complex', 4),
  generate: retrying((rng) => {
    const d = rollBackData(rng);
    if (d === null) return null;
    return numericBody({
      prompt: rich(rollBackPrompt(d, `Find the value of the inventory on ${yearEnd(d.y)}.`), [rollBackTable(d)]),
      conventions: [...ROLL_CONVENTIONS, WHOLE_ANSWER],
      hints: [
        'Ask of each item: was this stock in hand on the year-end date, and is it in the count?',
        'Sales and purchase returns sent out after the year end were in hand at the year end: add them back (sales at cost).',
        'Purchases and sales returns received after the year end were not in hand at the year end: take them out (returns at cost).',
      ],
      working: [
        { title: 'Turn selling prices into cost', text: `Sales ${rupees(d.sales)} → ${rupees(d.salesCost)}; sales returns ${rupees(d.salesReturns)} → ${rupees(d.srCost)}` },
        {
          title: 'Back to the year end',
          text: `${rupees(d.counted)} + ${rupees(d.salesCost)} − ${rupees(d.bought)} − ${rupees(d.srCost)} + ${rupees(d.purchaseReturns)} = ${rupees(d.answer)}`,
        },
      ],
      explanation: `Goods that left after the year end (sales and purchase returns) were in hand on ${yearEnd(d.y)}, so they are added back at cost. Goods that came in after it (purchases and sales returns) are taken out. Inventory on ${yearEnd(d.y)}: ${rupees(d.answer)}.`,
      answer: d.answer,
      errors: [
        err(d.counted + d.salesCost - d.bought + d.srCost - d.purchaseReturns, 'Treated the returns the wrong way round.', 'Sales returns came back after the year end, so they were not in hand on that date and are taken out; purchase returns left after it, so they are added back.', true),
        err(d.counted + d.sales - d.bought - d.salesReturns + d.purchaseReturns, 'Used selling prices for sales and sales returns.', 'Inventory is valued at cost, so goods sold and returned are adjusted at cost.'),
        err(d.counted + d.salesCost - d.bought, 'Ignored both kinds of return.', 'Returns move goods in and out after the year end just as sales and purchases do.'),
        err(d.counted - d.salesCost + d.bought + d.srCost - d.purchaseReturns, 'Moved every figure the wrong way.', 'Working back to the year end, goods that left are added back and goods that arrived are taken out.'),
      ],
    });
  }),
  verify(q) {
    return near(q.answer, rollBackFromPrompt(q));
  },
};

// ================================================================ c7: direction of an adjustment

export const ADD_COST = 'Add its cost to the count value';
export const DEDUCT_COST = 'Deduct its cost from the count value';
export const ADD_SP = 'Add its selling price to the count value';
export const DEDUCT_SP = 'Deduct its selling price from the count value';
export const NONE = 'Make no adjustment';

const COUNT_CASES = [
  { after: true, text: 'the firm sold and delivered goods to a customer', correct: ADD_COST, why: 'they were in hand at the year end but left before the count' },
  { after: true, text: 'the firm received goods from a supplier, bought after the year end', correct: DEDUCT_COST, why: 'they are in the count but were not in hand at the year end' },
  { after: true, text: 'a customer returned goods that had been sold before the year end', correct: DEDUCT_COST, why: 'they are in the count but had been sold, so were not in hand at the year end' },
  { after: true, text: 'the firm returned to a supplier goods bought before the year end', correct: ADD_COST, why: 'they were in hand at the year end but left before the count' },
  { after: false, text: 'the firm sold and delivered goods to a customer', correct: DEDUCT_COST, why: 'they are in the count but left before the year end' },
  { after: false, text: 'the firm received goods from a supplier', correct: ADD_COST, why: 'they arrived after the count but were in hand at the year end' },
] as const;

export const mcqCountAdjustmentTemplate: Template<McqQuestion> = {
  ...meta('A08.mcq-count-adjustment', 'c7', 'mcq', 'medium', 1),
  generate: retrying((rng) => {
    const c = rng.pick(COUNT_CASES);
    const g = pickGoods(rng);
    const y = pickYear(rng);
    const when = c.after ? `on ${rng.int(5, 12)} April ${y + 1}, after the year end` : `on ${rng.int(20, 27)} March ${y + 1}, before the year end`;
    const between = c.after ? `Between ${yearEnd(y)} and the count` : `Between the count and ${yearEnd(y)}`;
    const opposite = c.correct === ADD_COST ? DEDUCT_COST : ADD_COST;
    const sp = c.correct === ADD_COST ? ADD_SP : DEDUCT_SP;
    return textMcq(rng, {
      prompt: rich(`${g.firm} counted its inventory ${when}. ${between}, ${c.text}. To find the inventory on ${yearEnd(y)} at cost, how is this item treated?`),
      conventions: ['Inventory is valued at cost.'],
      hints: ['Was the item in hand on the year-end date?', 'Is it included in the count?'],
      working: [{ title: 'In hand at the year end?', text: `${capitalFirst(c.correct)}: ${c.why}.` }],
      explanation: `${c.correct}, because ${c.why}. Adjustments are made at cost, since inventory is valued at cost.`,
      correct: c.correct,
      errors: [
        err(opposite, 'Adjusted in the wrong direction.', `The item should be ${c.correct === ADD_COST ? 'added' : 'deducted'}: ${c.why}.`, true),
        err(sp, 'Adjusted at selling price.', 'The count is valued at cost, so every adjustment must be at cost too.'),
        err(NONE, 'Made no adjustment.', 'The count and the year end are on different dates, so goods that moved in between must be adjusted.'),
      ],
    });
  }),
  verify(q) {
    const after = /after the year end/.test(q.prompt.text);
    const c = COUNT_CASES.find((x) => x.after === after && q.prompt.text.includes(`, ${x.text}.`));
    return c !== undefined && answerText(q) === c.correct;
  },
};

const capitalFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ================================================================ c7: long answer

export const longRollBackTemplate: Template<LongQuestion> = {
  ...meta('A08.long-roll-back', 'c7', 'long', 'complex', 5),
  generate: retrying((rng) => {
    const d = rollBackData(rng);
    if (d === null) return null;
    return {
      prompt: rich(
        rollBackPrompt(d, `Prepare a statement showing the value of the inventory on ${yearEnd(d.y)}, with a reason for each adjustment.`),
        [rollBackTable(d)],
      ),
      conventions: ROLL_CONVENTIONS,
      hints: ['Start from the count value.', 'Convert sales and sales returns to cost first.', 'For each item ask whether the goods were in hand on the year-end date.'],
      working: [
        { title: 'Cost of sales and of sales returns', text: `${rupees(d.sales)} → ${rupees(d.salesCost)}; ${rupees(d.salesReturns)} → ${rupees(d.srCost)}` },
        { title: 'Statement', text: `${rupees(d.counted)} + ${rupees(d.salesCost)} − ${rupees(d.bought)} − ${rupees(d.srCost)} + ${rupees(d.purchaseReturns)} = ${rupees(d.answer)}` },
      ],
      explanation: `The statement starts from the count and undoes every movement between ${yearEnd(d.y)} and ${d.date}, at cost. Inventory on ${yearEnd(d.y)}: ${rupees(d.answer)}.`,
      steps: [
        { text: `Cost of sales after the year end = ${rupees(d.salesCost)}, and cost of sales returns = ${rupees(d.srCost)} (${d.b.kind === 'margin' ? `selling price less ${d.b.pct}%` : `selling price × 100 / ${100 + d.b.pct}`})`, marks: 1 },
        { text: `Add the cost of sales, ${rupees(d.salesCost)}: the goods were in hand on ${yearEnd(d.y)} but left before the count`, marks: 1 },
        { text: `Deduct purchases received, ${rupees(d.bought)}: they arrived after the year end and are in the count`, marks: 1 },
        { text: `Deduct sales returns at cost, ${rupees(d.srCost)}, and add back purchase returns, ${rupees(d.purchaseReturns)}`, marks: 1 },
        { text: `Inventory on ${yearEnd(d.y)} = ${rupees(d.answer)}`, marks: 1 },
      ],
    };
  }),
  verify(q) {
    const last = q.steps.at(-1)?.text ?? '';
    return last.endsWith(rupees(rollBackFromPrompt(q))) && sumOf(q.steps.map((s) => s.marks)) === q.marks;
  },
};

// ================================================================ c8: scope of AS 2

interface ScopeItem {
  text: string;
  why: string;
}

const IN_SCOPE: ScopeItem[] = [
  { text: 'Raw materials held by a factory for use in production', why: 'Materials to be consumed in production are inventories under AS 2.' },
  { text: 'Finished goods held for sale by a manufacturer', why: 'Assets held for sale in the ordinary course of business are inventories.' },
  { text: 'Goods bought by a trader for resale', why: 'Goods held for sale in the ordinary course of business are inventories.' },
  { text: 'Partly finished garments in a garment factory', why: 'Work in progress of a manufacturer is an inventory under AS 2.' },
  { text: 'Packing materials used in the production process', why: 'Materials and supplies consumed in production are inventories.' },
];

const OUT_OF_SCOPE: ScopeItem[] = [
  { text: 'Work in progress under a construction contract', why: 'Construction contract work in progress is dealt with by the standard on construction contracts, not AS 2.' },
  { text: 'Shares held as stock-in-trade by a share broker', why: 'Shares, debentures and other financial instruments held as stock-in-trade are outside AS 2.' },
  { text: 'Work in progress of a service provider in the ordinary course of its business', why: 'AS 2 excludes the work in progress of service providers.' },
  { text: 'Livestock and crops held by a farmer and measured at net realisable value under well-established practice', why: 'Producers’ inventories of livestock and agricultural products measured at net realisable value under established practice are outside AS 2.' },
  { text: 'Standby equipment that meets the definition of property, plant and equipment', why: 'Spare parts, standby and servicing equipment that meet the definition of property, plant and equipment are accounted for under the standard on property, plant and equipment, not as inventory.' },
];

export const mcqScopeTemplate: Template<McqQuestion> = {
  ...meta('A08.mcq-scope', 'c8', 'mcq', 'easy', 1, 2),
  generate: retrying((rng) => {
    const askOut = rng.bool();
    const right = rng.pick(askOut ? OUT_OF_SCOPE : IN_SCOPE);
    const wrong = rng.shuffle(askOut ? IN_SCOPE : OUT_OF_SCOPE).slice(0, 4);
    return textMcq(rng, {
      prompt: rich(askOut ? 'Which of these is NOT dealt with by AS 2, Valuation of Inventories?' : 'Which of these is an inventory dealt with by AS 2, Valuation of Inventories?'),
      conventions: [],
      hints: ['AS 2 covers goods held for sale, work in progress for sale, and materials consumed in production.', 'Construction work in progress, financial instruments, service providers’ work in progress and some producers’ inventories are left out.'],
      working: [{ title: 'Check the scope', text: `${right.text}: ${right.why}` }],
      explanation: `${right.text}. ${right.why}`,
      correct: right.text,
      errors: wrong.map((w, i) =>
        err(w.text, askOut ? `Thought “${w.text.toLowerCase()}” was outside AS 2.` : `Thought “${w.text.toLowerCase()}” was covered by AS 2.`, w.why, i === 0 ? true : undefined),
      ),
    });
  }),
  verify(q) {
    const askOut = /NOT dealt with/.test(q.prompt.text);
    const pool = askOut ? OUT_OF_SCOPE : IN_SCOPE;
    const hits = q.options.filter((o) => pool.some((p) => p.text === o.text));
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

const tfScope = (statement: string, answer: boolean, reason: string, mistake: string, why: string) => (): TfItem => ({ statement, answer, reason, mistake, why, working: reason });

export const tfScopeTemplate = tfTemplate({
  id: 'A08.tf-scope',
  conceptId: 'c8',
  difficulty: 'medium',
  version: 2,
  items: [
    tfScope('Shares held by a share broker as stock-in-trade are valued under AS 2.', false, 'Shares, debentures and other financial instruments held as stock-in-trade are excluded from AS 2.', 'Thought everything held for sale falls under AS 2.', 'AS 2 expressly leaves out financial instruments held as stock-in-trade.'),
    tfScope('Materials and supplies to be consumed in the production process are inventories under AS 2.', true, 'AS 2 defines inventories to include materials or supplies to be consumed in the production process or in rendering services.', 'Thought only finished goods are inventories.', 'Raw materials and supplies for production are part of inventories.'),
    tfScope('Work in progress arising under construction contracts is valued under AS 2.', false, 'Work in progress under construction contracts is dealt with by the standard on construction contracts, so AS 2 does not apply to it.', 'Treated all work in progress alike.', 'AS 2 excludes construction contract work in progress.'),
    tfScope('Work in progress of a manufacturer is an inventory under AS 2.', true, 'Assets in the process of production for sale are inventories, so a manufacturer’s work in progress is covered.', 'Thought work in progress is never an inventory.', 'Only construction contract and service providers’ work in progress are excluded.'),
    tfScope('Spare parts that meet the definition of property, plant and equipment, because they are expected to be used during more than one period, are treated as inventory.', false, 'Spare parts, standby and servicing equipment that meet the definition of property, plant and equipment are accounted for under the standard on property, plant and equipment, not as inventory.', 'Treated every spare part as a store item.', 'Spares are inventory only when they do not meet the definition of property, plant and equipment.'),
    tfScope('Goods bought by a trader for resale in the ordinary course of business are inventories under AS 2.', true, 'Assets held for sale in the ordinary course of business are inventories under AS 2.', 'Thought AS 2 applies only to manufacturers.', 'Traders’ goods held for sale are inventories too.'),
  ],
  hints: ['Inventories: held for sale, in production for sale, or to be consumed in production.', 'Remember the exclusions: construction work in progress, financial instruments, service providers’ work in progress, some producers’ inventories.'],
  judge(t) {
    if (/share broker|construction contracts is valued|meet the definition of property/.test(t)) return false;
    if (/consumed in the production process are|Work in progress of a manufacturer|bought by a trader/.test(t)) return true;
    return undefined;
  },
});

export const recordTemplates: Template[] = [
  cogsPeriodicTemplate,
  shortagePerpetualTemplate,
  mcqRecordSystemsTemplate,
  tfRecordSystemsTemplate,
  rollBackTemplate,
  rollForwardTemplate,
  rollBackReturnsTemplate,
  mcqCountAdjustmentTemplate,
  longRollBackTemplate,
  mcqScopeTemplate,
  tfScopeTemplate,
] as Template[];
