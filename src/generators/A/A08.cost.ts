/**
 * A08 templates on what goes into cost (c1), net realisable value (c2) and the lower of cost and
 * net realisable value item by item (c3).
 */
import type { CommonError, EntryLine, EntryQuestion, McqQuestion, NumericQuestion, SetQuestion, Table } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  AS2,
  FY_END,
  ITEM_BY_ITEM,
  RUPEES,
  WHOLE,
  WHOLE_ANSWER,
  amountOf,
  err,
  meta,
  near,
  numericBody,
  numericMcq,
  pickGoods,
  pickYear,
  qty,
  rupees,
  sumOf,
  textMcq,
  tfTemplate,
  retrying,
  withRetries,
  yearEnd,
  type Body,
  type Goods,
  type TfItem,
} from './A08.shared';

const rowsOf = (q: { prompt: { tables?: Table[] } }, t = 0) => q.prompt.tables?.[t]?.rows ?? [];
/** Amount in the row whose first cell starts with `start`. */
const rowAmount = (q: { prompt: { tables?: Table[] } }, start: string) =>
  amountOf(rowsOf(q).find((r) => (r[0] ?? '').startsWith(start))?.[1]);

// ================================================================ c1: cost of purchase

const SELLING_COSTS = [
  { label: 'Salary of the sales staff for the month', mistake: 'Added the sales staff salary to cost.', why: 'Selling costs do not bring the goods to their present location and condition, so AS 2 leaves them out of cost.' },
  { label: 'Advertisement for the new stock', mistake: 'Added the advertisement cost to cost.', why: 'Advertising is a selling cost; AS 2 excludes selling costs from the cost of inventories.' },
  { label: 'Rent of the retail showroom for the month', mistake: 'Added the showroom rent to cost.', why: 'Showroom rent is a selling and administrative cost, not a cost of bringing the goods to the warehouse.' },
] as const;

export const costOfPurchaseTemplate: Template<NumericQuestion> = {
  ...meta('A08.cost-of-purchase', 'c1', 'numeric', 'easy', 2),
  generate: withRetries((rng) => {
    const g = pickGoods(rng);
    const n = rng.step(100, 800, 100);
    const p = rng.step(Math.ceil(g.lo / 10) * 10, g.hi, 10);
    const d = rng.pick([5, 10]);
    const list = n * p;
    const discount = (list * d) / 100;
    const net = list - discount;
    const gst = (net * 18) / 100;
    const freight = rng.step(Math.max(1000, Math.round(net / 200 / 100) * 100), Math.max(2000, Math.round(net / 40 / 100) * 100), 100);
    const insurance = rng.step(500, Math.max(600, Math.round(net / 100 / 100) * 100), 100);
    const sell = rng.pick(SELLING_COSTS);
    const sellAmount = rng.step(5000, 30000, 500);
    const cost = net + freight + insurance;
    const y = pickYear(rng);
    const rows = rng.shuffle([
      [`List price of ${qty(n, g.unit)} at ${rupees(p)} per ${g.per}`, rupees(list)],
      [`Trade discount allowed by the supplier (${d}%)`, rupees(discount)],
      ['GST charged on the invoice at 18% (input tax credit is available)', rupees(gst)],
      ['Freight inward paid to the transporter', rupees(freight)],
      ['Insurance of the goods while in transit', rupees(insurance)],
      [sell.label, rupees(sellAmount)],
    ]);
    // The list price always comes first, so the story reads in order.
    rows.sort((a, b) => Number(!(a[0] ?? '').startsWith('List')) - Number(!(b[0] ?? '').startsWith('List')));
    return numericBody({
      prompt: rich(
        `${g.firm} bought ${qty(n, g.unit)} of ${g.item} in March ${y + 1}. The payments connected with the purchase and the month’s other expenses are listed below. Find the cost of the ${g.item} bought, for valuing inventory.`,
        [table(['Particulars', 'Amount'], rows)],
      ),
      conventions: [AS2, 'Cost is worked out as AS 2 requires; the input tax credit on GST will be claimed.', WHOLE_ANSWER],
      hints: ['Start from the list price and take off the trade discount.', 'Add only the costs of bringing the goods to the warehouse. Recoverable taxes and selling costs stay out.'],
      working: [
        { title: 'Purchase price', text: `${rupees(list)} − ${rupees(discount)} trade discount = ${rupees(net)}` },
        { title: 'Costs of bringing the goods in', text: `${rupees(net)} + ${rupees(freight)} freight + ${rupees(insurance)} transit insurance = ${rupees(cost)}` },
        { title: 'Left out', text: `GST of ${rupees(gst)} (recoverable) and ${sell.label.toLowerCase()} of ${rupees(sellAmount)} (a selling or administrative cost).` },
      ],
      explanation: `Cost of purchase is the price after trade discount plus freight and insurance to bring the goods in: ${rupees(cost)}. GST that will be recovered as input tax credit and selling costs are not part of cost.`,
      answer: cost,
      errors: [
        err(cost + gst, 'Added the GST on the invoice.', 'GST that the firm recovers as input tax credit is not a cost to it, so AS 2 leaves it out of the cost of purchase.', true),
        err(cost + discount, 'Did not take off the trade discount.', 'Trade discounts reduce the purchase price; cost is what the firm actually pays for the goods.'),
        err(cost + sellAmount, sell.mistake, sell.why),
        err(net, 'Left out freight and transit insurance.', 'Costs of bringing the goods to their present location, such as freight inward and transit insurance, are part of cost.'),
      ],
    });
  }),
  verify(q) {
    const all = sumOf(rowsOf(q).map((r) => amountOf(r[1])));
    const discount = rowAmount(q, 'Trade discount');
    const gst = rowAmount(q, 'GST');
    const sell = amountOf(rowsOf(q).find((r) => SELLING_COSTS.some((s) => s.label === r[0]))?.[1]);
    // Everything listed, less the discount twice (it was added in), less the two items outside cost.
    return near(q.answer, all - 2 * discount - gst - sell) && q.display === rupees(q.answer);
  },
};

// ================================================================ c1: cost of a manufactured unit

export const costManufacturedUnitTemplate: Template<NumericQuestion> = {
  ...meta('A08.cost-manufactured-unit', 'c1', 'numeric', 'complex', 4),
  generate: retrying((rng) => {
    const g = rng.pick(FACTORIES);
    const capacity = rng.step(8000, 40000, 2000);
    const share = rng.pick([0.75, 0.8]);
    const made = capacity * share;
    const m = rng.int(g.m[0], g.m[1]);
    const part = (lo: number, hi: number) => rng.int(Math.max(1, Math.round(m * lo)), Math.max(2, Math.round(m * hi)));
    const l = part(0.2, 0.45);
    const vo = part(0.06, 0.15);
    const f = rng.step(12, Math.max(24, Math.floor((m * 0.3) / 12) * 12), 12);
    const a = part(0.03, 0.08);
    const w = part(0.01, 0.04);
    const st = part(0.01, 0.03);
    const s = part(0.04, 0.1);
    const fixed = f * capacity;
    const unitCost = m + l + vo + f;
    const fOnActual = fixed / made;
    const y = pickYear(rng);
    const rows = [
      ['Direct materials consumed (normal usage)', rupees(m * made)],
      ['Materials lost through abnormal wastage', rupees(w * made)],
      ['Direct labour', rupees(l * made)],
      ['Variable production overheads', rupees(vo * made)],
      ['Fixed production overheads', rupees(fixed)],
      ['Administrative overheads of the head office', rupees(a * made)],
      ['Storage of finished goods in the sales depot', rupees(st * made)],
      ['Selling and distribution costs', rupees(s * made)],
    ];
    return numericBody({
      prompt: rich(
        `${g.firm} makes ${g.item}. Its normal capacity is ${qty(capacity, 'units')} a year, but in the year ended ${yearEnd(y)} it made only ${qty(made, 'units')}. The costs of the year are below. Find the cost per unit at which the closing inventory of finished ${g.item} is valued.`,
        [table(['Cost', 'Amount for the year'], rows)],
      ),
      conventions: [AS2, 'Follow AS 2 for the costs to include and for absorbing fixed production overheads.', FY_END, WHOLE_ANSWER],
      hints: [
        'Keep only the costs of bringing the goods to their present location and condition.',
        'Fixed production overheads are shared over normal capacity when output is below normal.',
        'Abnormal wastage, head office administration, storage after production and selling costs stay out.',
      ],
      working: [
        { title: 'Variable costs per unit', text: `(${rupees(m * made)} + ${rupees(l * made)} + ${rupees(vo * made)}) / ${qty(made, 'units')} = ${rupees(m + l + vo)}` },
        { title: 'Fixed overheads per unit on normal capacity', text: `${rupees(fixed)} / ${qty(capacity, 'units')} = ${rupees(f)}` },
        { title: 'Cost per unit', text: `${rupees(m + l + vo)} + ${rupees(f)} = ${rupees(unitCost)}` },
      ],
      explanation: `Cost per unit is ${rupees(unitCost)}: materials, labour and variable overheads per unit made, plus fixed production overheads shared over the normal capacity of ${qty(capacity, 'units')}. The unabsorbed fixed overheads, the abnormal wastage, administrative overheads, storage of finished goods and selling costs are charged as expenses of the year.`,
      answer: unitCost,
      errors: [
        err(m + l + vo + fOnActual, 'Shared the fixed overheads over the units actually made.', 'When output is below normal capacity, AS 2 allocates fixed production overheads on normal capacity; the unabsorbed part is an expense of the year.', true),
        err(unitCost + w, 'Included the abnormal wastage.', 'Abnormal amounts of wasted materials are charged as an expense of the year, not carried in inventory.'),
        err(unitCost + a, 'Included head office administrative overheads.', 'Administrative overheads that do not help bring the goods to their present location and condition are excluded from cost.'),
        err(unitCost + st, 'Included storage of finished goods.', 'Storage is part of cost only when it is necessary in the production process before a further stage; storing finished goods for sale is not.'),
        err(m + l + vo, 'Left out the fixed production overheads.', 'A share of fixed production overheads, based on normal capacity, is part of the cost of conversion.'),
      ],
    });
  }),
  verify(q) {
    const cap = /normal capacity is ([\d,]+) units/.exec(q.prompt.text);
    const madeM = /made only ([\d,]+) units/.exec(q.prompt.text);
    if (!cap || !madeM) return false;
    const capacity = Number((cap[1] ?? '').replace(/,/g, ''));
    const made = Number((madeM[1] ?? '').replace(/,/g, ''));
    const variable = rowAmount(q, 'Direct materials') + rowAmount(q, 'Direct labour') + rowAmount(q, 'Variable production');
    // Total cost absorbed into the units made, divided by those units.
    const absorbed = variable + (rowAmount(q, 'Fixed production') * made) / capacity;
    return near(q.answer, absorbed / made);
  },
};

const FACTORIES = [
  { firm: 'Vindhya Ceramics', item: 'wash basins', one: 'wash basin', m: [180, 320] },
  { firm: 'Sahyadri Engineering Works', item: 'water pumps', one: 'water pump', m: [900, 1600] },
  { firm: 'Lotus Garments', item: 'denim jeans', one: 'pair of denim jeans', m: [220, 380] },
  { firm: 'Nilgiri Packaging', item: 'corrugated cartons', one: 'carton', m: [40, 90] },
  { firm: 'Konark Furniture Works', item: 'study tables', one: 'study table', m: [1100, 1900] },
  { firm: 'Patil Plastics', item: 'storage drums', one: 'storage drum', m: [260, 420] },
] as const;

// ================================================================ c1: normal and abnormal loss

export const normalAbnormalWastageTemplate: Template<NumericQuestion> = {
  ...meta('A08.normal-abnormal-wastage', 'c1', 'numeric', 'medium', 3),
  generate: retrying((rng) => {
    const g = rng.pick(LOSS_GOODS);
    const bought = rng.step(1000, 8000, 500);
    const normalPct = rng.pick([2, 4, 5]);
    const actualPct = normalPct + rng.pick([2, 3, 4, 5]);
    const p = rng.int(g.lo, g.hi);
    const normalGood = (bought * (100 - normalPct)) / 100;
    const abnormal = (bought * (actualPct - normalPct)) / 100;
    const good = (bought * (100 - actualPct)) / 100;
    if (![normalGood, abnormal, good].every(Number.isInteger)) return null;
    const r = Math.ceil((p * 100) / (100 - normalPct)) + rng.int(1, 4);
    const total = r * normalGood;
    const freight = total - bought * p;
    if (freight < 1000) return null;
    const askLoss = rng.bool();
    const y = pickYear(rng);
    const answer = askLoss ? r * abnormal : r * good;
    const ask = askLoss
      ? 'Find the amount of the abnormal loss to be written off to the Profit and Loss Account.'
      : `All the good ${g.unit} are still in hand on ${yearEnd(y)}, and they will sell for more than cost. Find the value of this closing inventory.`;
    return numericBody({
      prompt: rich(
        `In March ${y + 1}, ${g.firm} bought ${qty(bought, g.unit)} of ${g.item} at ${rupees(p)} per ${g.per} and paid ${rupees(freight)} as freight inward. A loss of ${normalPct}% of the quantity bought is normal for these goods (${g.why}). In fact ${actualPct}% was lost; the extra loss was caused by poor handling. ${ask}`,
      ),
      conventions: [AS2, 'The cost of the normal loss is absorbed by the good units; the abnormal loss is valued at the same cost per good unit.', WHOLE_ANSWER],
      hints: [
        'Total cost = price of the quantity bought + freight inward.',
        'Divide the total cost by the units expected to survive a normal loss.',
        'Abnormal loss units = actual loss − normal loss.',
      ],
      working: [
        { title: 'Total cost', text: `${qty(bought, g.unit)} × ${rupees(p)} + ${rupees(freight)} = ${rupees(total)}` },
        { title: 'Cost per good unit', text: `${rupees(total)} / ${qty(normalGood, g.unit)} (after the normal loss of ${normalPct}%) = ${rupees(r)}` },
        askLoss
          ? { title: 'Abnormal loss', text: `(${actualPct}% − ${normalPct}%) of ${qty(bought, g.unit)} = ${qty(abnormal, g.unit)}; ${qty(abnormal, g.unit)} × ${rupees(r)} = ${rupees(answer)}` }
          : { title: 'Closing inventory', text: `${qty(good, g.unit)} in hand × ${rupees(r)} = ${rupees(answer)}` },
      ],
      explanation: `The normal loss is part of the cost of the good units, so the cost per good unit is ${rupees(r)}. ${askLoss ? `The abnormal loss of ${qty(abnormal, g.unit)} is not part of inventory cost; it is written off at ${rupees(answer)}.` : `The closing inventory of ${qty(good, g.unit)} is valued at ${rupees(answer)}; the abnormal loss is written off separately and not loaded on these units.`}`,
      answer,
      errors: askLoss
        ? [
            err((total / bought) * abnormal, 'Valued the abnormal loss at the cost per unit bought.', 'The normal loss raises the cost of each good unit; the abnormal loss is valued at the cost per good unit after the normal loss.', true),
            err(r * (abnormal + (bought * normalPct) / 100), 'Wrote off the whole loss, normal part included.', 'The normal loss is part of the cost of the good units; only the abnormal part is written off.'),
            err(p * abnormal, 'Valued the abnormal loss at the purchase price alone.', 'Freight inward is part of cost, and the normal loss raises the cost per good unit.'),
          ]
        : [
            err(total, 'Loaded the whole cost, abnormal loss included, on the units in hand.', 'The abnormal loss is written off as an expense; it is not carried forward in inventory.', true),
            err((total / bought) * good, 'Valued the units in hand at the cost per unit bought.', 'The normal loss is absorbed by the good units, so each good unit costs more than the cost per unit bought.'),
            err(p * good, 'Valued the units in hand at the purchase price alone.', 'Freight inward is part of cost, and the normal loss is absorbed by the good units.'),
          ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const nums = (re: RegExp) => Number((re.exec(t)?.[1] ?? 'NaN').replace(/,/g, ''));
    const bought = nums(/bought ([\d,]+) /);
    const p = nums(/at ₹ ([\d,]+) per/);
    const freight = nums(/paid ₹ ([\d,]+) as freight/);
    const normal = nums(/A loss of (\d+)%/);
    const actual = nums(/In fact (\d+)%/);
    const total = bought * p + freight;
    // Share the total cost in proportion: abnormal units or good units against units surviving a normal loss.
    const part = /abnormal loss to be written off/.test(t) ? actual - normal : 100 - actual;
    return near(q.answer, (total * part) / (100 - normal));
  },
};

const LOSS_GOODS = [
  { firm: 'Narmada Oil Depot', item: 'groundnut oil', unit: 'litres', per: 'litre', lo: 120, hi: 180, why: 'leakage and evaporation in storage' },
  { firm: 'Malabar Spice House', item: 'dried chillies', unit: 'kg', per: 'kg', lo: 160, hi: 260, why: 'drying and handling' },
  { firm: 'Deccan Grain Traders', item: 'basmati rice', unit: 'kg', per: 'kg', lo: 70, hi: 120, why: 'spillage when bags are moved' },
  { firm: 'Thar Chemicals', item: 'industrial solvent', unit: 'litres', per: 'litre', lo: 90, hi: 150, why: 'evaporation' },
] as const;

// ================================================================ c1: which costs are included

interface CostItem {
  text: string;
  why: string;
}

const INCLUDED: CostItem[] = [
  { text: 'Freight inward paid to bring the goods to the warehouse', why: 'Freight inward is a cost of bringing the goods to their present location, so it is part of cost.' },
  { text: 'Import duty that cannot be recovered from the tax authorities', why: 'Duties and taxes that are not recoverable are part of the cost of purchase.' },
  { text: 'Wages of workers who turn raw materials into finished goods', why: 'Direct labour is a cost of conversion and is part of cost.' },
  { text: 'Fixed production overheads, allocated on normal capacity', why: 'A systematic share of fixed production overheads, based on normal capacity, is a cost of conversion.' },
  { text: 'Insurance of goods while they are being transported to the factory', why: 'Transit insurance is a cost of bringing the goods to their present location.' },
  { text: 'Storage of a product between two production stages, where the process needs it', why: 'Storage is part of cost when it is necessary in the production process before a further stage.' },
];

const EXCLUDED: CostItem[] = [
  { text: 'Abnormal wastage of materials in the factory', why: 'Abnormal amounts of wasted materials, labour or other costs are expensed in the year; AS 2 excludes them from cost.' },
  { text: 'Storage of finished goods awaiting sale', why: 'Storage is part of cost only when it is necessary in production before a further stage; storing finished goods is not.' },
  { text: 'Head office administrative overheads', why: 'Administrative overheads that do not help bring the goods to their present location and condition are excluded.' },
  { text: 'Salaries of the sales staff', why: 'Selling costs are excluded from the cost of inventories.' },
  { text: 'GST paid on purchases for which input tax credit is available', why: 'Taxes later recovered from the tax authorities are not a cost to the business.' },
  { text: 'Interest on a bank overdraft used for general business purposes', why: 'Interest on general borrowing does not bring the goods to their present location and condition, so it is not part of cost.' },
];

/** Classify a cost line from its words alone, for verify. */
function isIncluded(text: string): boolean | undefined {
  if (INCLUDED.some((i) => i.text === text)) return true;
  if (EXCLUDED.some((i) => i.text === text)) return false;
  return undefined;
}

export const mcqCostIncludedTemplate: Template<McqQuestion> = {
  ...meta('A08.mcq-cost-included', 'c1', 'mcq', 'easy', 1),
  generate: retrying((rng) => {
    const right = rng.pick(INCLUDED);
    const wrong = rng.shuffle(EXCLUDED).slice(0, 4);
    return textMcq(rng, {
      prompt: rich('Which of these is included in the cost of inventories under AS 2?'),
      conventions: [],
      hints: ['Cost covers bringing the goods to their present location and condition.', 'Costs after the goods are ready, and costs that are recovered later, stay out.'],
      working: [{ title: 'Test each item', text: `${right.text}: included. ${right.why}` }],
      explanation: `${right.text} is included. ${right.why}`,
      correct: right.text,
      errors: wrong.map((w, i) => err(w.text, `Treated “${w.text.toLowerCase()}” as part of cost.`, w.why, i === 0 ? true : undefined)),
    });
  }),
  verify(q) {
    const included = q.options.filter((o) => isIncluded(o.text) === true);
    const known = q.options.every((o) => isIncluded(o.text) !== undefined);
    return known && included.length === 1 && included[0]?.id === q.answer;
  },
};

export const mcqCostExcludedTemplate: Template<McqQuestion> = {
  ...meta('A08.mcq-cost-excluded', 'c1', 'mcq', 'medium', 1),
  generate: retrying((rng) => {
    const right = rng.pick(EXCLUDED);
    // The two tricky inclusions are always offered first, so the key mistake is a real trap.
    const tricky = INCLUDED.filter((i) => /normal capacity|between two production stages/.test(i.text));
    const plain = rng.shuffle(INCLUDED.filter((i) => !tricky.includes(i))).slice(0, 2);
    const wrong = [...rng.shuffle(tricky), ...plain];
    return textMcq(rng, {
      prompt: rich('Which of these is NOT included in the cost of inventories under AS 2?'),
      conventions: [],
      hints: ['Ask whether the cost helps bring the goods to their present location and condition.', 'Some storage and some overheads are included; read the condition attached to each.'],
      working: [{ title: 'Find the excluded cost', text: `${right.text}: excluded. ${right.why}` }],
      explanation: `${right.text} is not part of cost. ${right.why}`,
      correct: right.text,
      errors: wrong.map((w, i) => err(w.text, `Left “${w.text.toLowerCase()}” out of cost.`, w.why, i === 0 ? true : undefined)),
    });
  }),
  verify(q) {
    const excluded = q.options.filter((o) => isIncluded(o.text) === false);
    const known = q.options.every((o) => isIncluded(o.text) !== undefined);
    return known && excluded.length === 1 && excluded[0]?.id === q.answer;
  },
};

// ================================================================ c1: true/false on cost

const tfCost = (statement: string, answer: boolean, reason: string, mistake: string, why: string) => (g: Goods): TfItem => ({
  statement: statement.replace('{firm}', g.firm).replace('{item}', g.item),
  answer,
  reason,
  mistake,
  why,
  working: reason,
});

const TF_COST_ITEMS = [
  tfCost('{firm} may add the freight inward paid on its {item} to the cost of its inventory.', true, 'Freight inward is a cost of bringing the goods to their present location, so AS 2 includes it in cost.', 'Treated freight inward as a selling cost.', 'Freight inward brings goods in; freight outward takes them to customers and is a selling cost.'),
  tfCost('{firm} should include the salary of its sales staff in the cost of its closing inventory of {item}.', false, 'Selling costs do not bring goods to their present location and condition, so AS 2 excludes them from cost.', 'Treated every cost of the business as part of inventory cost.', 'Only costs of purchase, conversion and bringing the goods to their present location and condition are included.'),
  tfCost('Trade discounts received by {firm} on its purchases of {item} are deducted in finding the cost of purchase.', true, 'Cost of purchase is the purchase price less trade discounts, rebates and similar items.', 'Treated a trade discount as income.', 'A trade discount simply lowers the price paid, so it lowers cost.'),
  tfCost('GST paid by {firm} on {item}, for which input tax credit is available, is part of the cost of the inventory.', false, 'Taxes that are later recovered from the tax authorities are not a cost to the business, so they are excluded from cost.', 'Counted every amount on the supplier’s invoice as cost.', 'Recoverable taxes come back to the business as credit, so they are not a cost of the goods.'),
  tfCost('Abnormal wastage of materials in a factory is added to the cost of the finished goods in inventory.', false, 'Abnormal amounts of wasted materials, labour or other costs are expensed in the year in which they arise.', 'Treated every loss in production as part of the cost of good output.', 'Only normal losses are absorbed by good output; abnormal wastage is an expense.'),
  tfCost('A factory’s fixed production overheads are included in the cost of its inventory, on the basis of normal capacity.', true, 'Cost of conversion includes a systematic allocation of fixed production overheads based on the normal capacity of the facilities.', 'Thought only variable costs go into inventory.', 'AS 2 includes a share of fixed production overheads in the cost of conversion.'),
  tfCost('Administrative overheads of the head office are part of the cost of inventory of {item} held by {firm}.', false, 'Administrative overheads that do not contribute to bringing inventories to their present location and condition are excluded from cost.', 'Treated all overheads as production overheads.', 'Head office administration does not bring the goods to their present location and condition.'),
  tfCost('Storage needed between two stages of a production process may be included in the cost of inventory.', true, 'Storage costs are excluded unless they are necessary in the production process before a further production stage.', 'Thought all storage costs are excluded.', 'Storage that the process itself needs, before a further stage, is part of cost.'),
];

export const tfCostComponentsTemplate = tfTemplate({
  id: 'A08.tf-cost-components',
  conceptId: 'c1',
  difficulty: 'easy',
  items: TF_COST_ITEMS,
  hints: ['Cost covers purchase, conversion and bringing goods to their present location and condition.', 'Is the cost recovered later, abnormal, or incurred after the goods are ready?'],
  judge(prompt) {
    if (/freight inward/.test(prompt)) return true;
    if (/sales staff|input tax credit|Abnormal wastage|Administrative overheads/.test(prompt)) return false;
    if (/Trade discounts|fixed production overheads|Storage needed/.test(prompt)) return true;
    return undefined;
  },
});

// ================================================================ c1: abnormal loss entry

const INSURANCE = 'Insurance Claim A/c';
const LOSS_FIRE = 'Loss by Fire A/c';
const PURCHASES = 'Purchases A/c';
const line = (account: string, side: 'dr' | 'cr', amount: number): EntryLine => ({ account, side, amount });
const sameLines = (a: EntryLine[], b: EntryLine[]) => {
  const key = (l: EntryLine) => `${l.account}|${l.side}|${l.amount}`;
  return a.length === b.length && a.map(key).sort().join() === b.map(key).sort().join();
};

export const entryAbnormalLossTemplate: Template<EntryQuestion> = {
  ...meta('A08.entry-abnormal-loss', 'c1', 'entry', 'medium', 2),
  generate: retrying((rng) => {
    const g = pickGoods(rng);
    const margin = rng.pick([20, 25]);
    const cost = rng.step(36000, 396000, 12000);
    const sp = margin === 20 ? cost * 1.25 : (cost * 4) / 3;
    if (!Number.isInteger(sp)) return null;
    const claimPct = rng.pick([60, 70, 75, 80, 90]);
    const claim = (cost * claimPct) / 100;
    if (!Number.isInteger(claim)) return null;
    const y = pickYear(rng);
    const answer = [line(INSURANCE, 'dr', claim), line(LOSS_FIRE, 'dr', cost - claim), line(PURCHASES, 'cr', cost)];
    const accounts = rng.shuffle([INSURANCE, LOSS_FIRE, PURCHASES, 'Sales A/c', 'Profit and Loss A/c', 'Cash A/c']);
    return {
      prompt: rich(
        `On 10 February ${y + 1}, a fire in the godown of ${g.firm} destroyed ${g.item} with a selling price of ${rupees(sp)}. The firm sells at a gross profit of ${margin}% on sales. The insurance company admitted a claim for ${claimPct}% of the cost of the goods destroyed. Pass the journal entry for the loss.`,
      ),
      conventions: ['The cost of goods destroyed is credited to the Purchases Account.', 'The claim admitted is debited to an Insurance Claim Account; the rest of the loss is debited to a Loss by Fire Account.', WHOLE],
      hints: ['First turn the selling price into cost.', 'Split the cost between the claim admitted and the loss borne by the firm.'],
      working: [
        { title: 'Cost of goods destroyed', text: `${rupees(sp)} × (100 − ${margin})% = ${rupees(cost)}` },
        { title: 'Claim and loss', text: `Claim ${claimPct}% of ${rupees(cost)} = ${rupees(claim)}; loss borne ${rupees(cost)} − ${rupees(claim)} = ${rupees(cost - claim)}` },
      ],
      explanation: `An abnormal loss is taken out of the cost of goods available at cost, ${rupees(cost)}, by crediting Purchases. The amount the insurer will pay is an asset; the rest is a loss for the Profit and Loss Account.`,
      accounts,
      answer,
      narration: 'Being goods destroyed by fire, with the claim admitted by the insurance company',
      errors: [
        { value: [line(INSURANCE, 'dr', (sp * claimPct) / 100), line(LOSS_FIRE, 'dr', sp - (sp * claimPct) / 100), line(PURCHASES, 'cr', sp)], mistake: 'Recorded the goods at their selling price.', why: 'Goods destroyed are removed at cost; the profit on them was never earned.', key: true },
        { value: [line(LOSS_FIRE, 'dr', cost), line(PURCHASES, 'cr', cost)], mistake: 'Ignored the insurance claim.', why: 'The part the insurer has admitted is recoverable, so it is debited to the Insurance Claim Account, not written off.' },
        { value: [line(INSURANCE, 'cr', claim), line(LOSS_FIRE, 'cr', cost - claim), line(PURCHASES, 'dr', cost)], mistake: 'Reversed the debits and credits.', why: 'The claim receivable and the loss are debits; Purchases is credited because the goods leave the cost of goods available for sale.' },
      ].filter((e) => e.value.every((l) => Number.isInteger(l.amount) && l.amount > 0)) as CommonError<EntryLine[]>[],
    } satisfies Body<EntryQuestion>;
  }),
  verify(q) {
    const t = q.prompt.text;
    const sp = Number((/selling price of ₹ ([\d,]+)/.exec(t)?.[1] ?? 'NaN').replace(/,/g, ''));
    const margin = Number(/gross profit of (\d+)%/.exec(t)?.[1]);
    const claimPct = Number(/claim for (\d+)%/.exec(t)?.[1]);
    const cost = sp - (sp * margin) / 100;
    const claim = (cost * claimPct) / 100;
    const want = [line(INSURANCE, 'dr', claim), line(LOSS_FIRE, 'dr', cost - claim), line(PURCHASES, 'cr', cost)];
    return sameLines(q.answer, want) && q.errors.some((e) => e.key === true) && want.every((l) => q.accounts.includes(l.account));
  },
};

// ================================================================ c2: NRV of finished goods

export const nrvFinishedTemplate: Template<NumericQuestion> = {
  ...meta('A08.nrv-finished', 'c2', 'numeric', 'easy', 2),
  generate: retrying((rng) => {
    const g = pickGoods(rng);
    const n = rng.step(50, 600, 10);
    const sp = rng.step(Math.ceil((g.lo * 1.1) / 20) * 20, Math.ceil((g.hi * 1.3) / 20) * 20, 20);
    const c = rng.pick([5, 10]);
    const dc = rng.int(Math.max(2, Math.round(sp / 100)), Math.max(4, Math.round(sp / 25)));
    const per = sp - (sp * c) / 100 - dc;
    const nrv = n * per;
    const y = pickYear(rng);
    return numericBody({
      prompt: rich(
        `On ${yearEnd(y)}, ${g.firm} holds ${qty(n, g.unit)} of ${g.item}. Find the net realisable value of these goods from the estimates below.`,
        [table(['Estimated selling price', 'Sales commission', 'Delivery cost to the customer'], [[`${rupees(sp)} per ${g.per}`, `${c}% of the selling price`, `${rupees(dc)} per ${g.per}`]])],
      ),
      conventions: ['Net realisable value is the estimated selling price less the estimated costs necessary to make the sale.', WHOLE_ANSWER],
      hints: ['Work per unit first.', 'Take both the commission and the delivery cost off the selling price.'],
      working: [
        { title: 'Per unit', text: `${rupees(sp)} − ${rupees((sp * c) / 100)} commission − ${rupees(dc)} delivery = ${rupees(per)}` },
        { title: 'For the quantity held', text: `${qty(n, g.unit)} × ${rupees(per)} = ${rupees(nrv)}` },
      ],
      explanation: `Net realisable value is what the business expects to receive, net of the costs of making the sale: ${rupees(per)} per ${g.per}, ${rupees(nrv)} in all.`,
      answer: nrv,
      errors: [
        err(n * sp, 'Gave the selling price without deducting selling costs.', 'Net realisable value is the selling price less the costs necessary to make the sale.', true),
        err(n * (sp - dc), 'Left out the sales commission.', 'Commission is a cost necessary to make the sale, so it is deducted.'),
        err(n * (sp - (sp * c) / 100), 'Left out the delivery cost.', 'Delivery to the customer is a cost necessary to make the sale, so it is deducted.'),
        err(n * (sp - (sp * c) / 100 + dc), 'Added the delivery cost instead of deducting it.', 'Costs of making the sale reduce what the business will receive.'),
      ],
    });
  }),
  verify(q) {
    const n = Number((/holds ([\d,]+) /.exec(q.prompt.text)?.[1] ?? 'NaN').replace(/,/g, ''));
    const [spCell, cCell, dcCell] = rowsOf(q)[0] ?? [];
    const sp = amountOf(spCell);
    const c = amountOf(cCell);
    const dc = amountOf(dcCell);
    // Gross proceeds less the two selling costs, in total rather than per unit.
    return near(q.answer, n * sp - (n * sp * c) / 100 - n * dc);
  },
};

// ================================================================ c2: NRV of work in progress

export const nrvWipTemplate: Template<NumericQuestion> = {
  ...meta('A08.nrv-wip', 'c2', 'numeric', 'medium', 3),
  generate: retrying((rng) => {
    const f = rng.pick(FACTORIES);
    const n = rng.step(100, 2000, 50);
    const sp = rng.step(f.m[0] * 3, f.m[1] * 3, 10);
    const complete = rng.step(Math.round(sp / 10), Math.round(sp / 3), 5);
    const sell = rng.step(Math.max(5, Math.round(sp / 40)), Math.max(10, Math.round(sp / 12)), 5);
    const soFar = rng.step(Math.round(sp / 3), Math.round((sp * 2) / 3), 5);
    const per = sp - complete - sell;
    if (per <= 0) return null;
    const nrv = n * per;
    const y = pickYear(rng);
    return numericBody({
      prompt: rich(
        `On ${yearEnd(y)}, ${f.firm} has ${qty(n, 'units')} of half-finished ${f.item} in work in progress. Find the net realisable value of this work in progress.`,
        [
          table(['Per unit', 'Amount'], [
            ['Cost incurred so far', rupees(soFar)],
            ['Further cost to complete', rupees(complete)],
            ['Expected selling price when finished', rupees(sp)],
            ['Selling and delivery costs', rupees(sell)],
          ]),
        ],
      ),
      conventions: ['Net realisable value is the estimated selling price less the estimated costs of completion and the estimated costs necessary to make the sale.', WHOLE_ANSWER],
      hints: ['Start from the price of the finished unit.', 'Take off what is still to be spent: to complete it and to sell it.', 'The cost already incurred is what the net realisable value is later compared with; it is not deducted.'],
      working: [
        { title: 'Per unit', text: `${rupees(sp)} − ${rupees(complete)} to complete − ${rupees(sell)} to sell = ${rupees(per)}` },
        { title: 'For the work in progress', text: `${qty(n, 'units')} × ${rupees(per)} = ${rupees(nrv)}` },
      ],
      explanation: `Work in progress can only be sold after it is finished, so its net realisable value is the finished selling price less the costs still to come: ${rupees(per)} a unit, ${rupees(nrv)} in all.`,
      answer: nrv,
      errors: [
        err(n * (sp - sell), 'Did not deduct the cost to complete.', 'Half-finished goods must be completed before they can be sold, so the cost of completion is deducted.', true),
        err(n * (sp - complete), 'Did not deduct the selling costs.', 'Costs necessary to make the sale are deducted in finding net realisable value.'),
        err(n * soFar, 'Gave the cost incurred so far.', 'Cost is a separate figure; net realisable value looks forward to what the goods will fetch.'),
        err(n * (sp - complete - sell - soFar), 'Also deducted the cost already incurred.', 'Only future costs of completing and selling are deducted; the cost already spent is what net realisable value is compared with.'),
      ],
    });
  }),
  verify(q) {
    const n = Number((/has ([\d,]+) units/.exec(q.prompt.text)?.[1] ?? 'NaN').replace(/,/g, ''));
    const sp = rowAmount(q, 'Expected selling');
    const complete = rowAmount(q, 'Further cost');
    const sell = rowAmount(q, 'Selling and delivery');
    return near(q.answer / n + complete + sell, sp);
  },
};

// ================================================================ c2: true/false on NRV

const tfNrv = (statement: string, answer: boolean, reason: string, mistake: string, why: string) => (g: Goods): TfItem => ({
  statement: statement.replace('{firm}', g.firm).replace('{item}', g.item),
  answer,
  reason,
  mistake,
  why,
  working: reason,
});

const TF_NRV_ITEMS = [
  tfNrv('The net realisable value of the {item} held by {firm} is the price at which the firm could buy the same goods on the balance sheet date.', false, 'That is replacement cost. Net realisable value is the estimated selling price in the ordinary course of business less the estimated costs of completion and of making the sale.', 'Mixed up net realisable value with replacement cost.', 'Net realisable value looks at what the goods will fetch when sold, not what they would cost to buy again.'),
  tfNrv('In estimating the net realisable value of its {item}, {firm} deducts the costs necessary to make the sale from the expected selling price.', true, 'Net realisable value is the estimated selling price less the estimated costs of completion and the estimated costs necessary to make the sale.', 'Thought net realisable value is simply the selling price.', 'The business only keeps what is left after paying the costs of making the sale.'),
  tfNrv('Raw materials held for production are written down below cost when their price falls, even if the finished products will sell above cost.', false, 'Materials held for use in production are not written down below cost if the finished products in which they will be used are expected to be sold at or above cost.', 'Applied the lower of cost and net realisable value to materials on their own.', 'The test for materials looks at the finished product; if it still sells at a profit, the material’s cost will be recovered.'),
  tfNrv('A fall in the selling price of {item} after the year end, which confirms damage that existed on the balance sheet date, is taken into account in estimating net realisable value.', true, 'Estimates of net realisable value use the most reliable evidence available, including events after the year end that confirm conditions existing at the year end.', 'Thought nothing after the year end can be used.', 'Later events that confirm conditions existing at the year end are good evidence of the value on that date.'),
  tfNrv('{firm} holds {item} to fill a firm sales contract. The net realisable value of the quantity needed for the contract is based on the contract price.', true, 'The net realisable value of inventory held to satisfy firm sales contracts is based on the contract price; any quantity beyond the contract is based on general selling prices.', 'Used the general selling price for goods already committed under a contract.', 'Goods held for a firm contract will be sold at the contract price, so that is what they will realise.'),
  tfNrv('When half-finished goods are valued, the costs still needed to complete them are deducted in finding their net realisable value.', true, 'Net realisable value deducts the estimated costs of completion as well as the costs necessary to make the sale.', 'Deducted only selling costs.', 'Unfinished goods cannot be sold until completed, so the cost to complete reduces what they will realise.'),
];

export const tfNrvTemplate = tfTemplate({
  id: 'A08.tf-nrv',
  conceptId: 'c2',
  difficulty: 'medium',
  version: 2,
  items: TF_NRV_ITEMS,
  hints: ['Net realisable value = estimated selling price − costs to complete − costs to sell.', 'Ask what the business itself expects to receive for the goods, and what it must still spend on them.'],
  judge(prompt) {
    if (/could buy the same goods|even if the finished products/.test(prompt)) return false;
    if (/deducts the costs necessary|confirms damage|costs still needed to complete|based on the contract price/.test(prompt)) return true;
    return undefined;
  },
});

// ================================================================ c3: item-by-item data

interface Item {
  name: string;
  qty: number;
  cost: number;
  nrv: number;
}

const ITEM_SETS = [
  { firm: 'Konark Furniture Mart', names: ['Steel almirahs', 'Office chairs', 'Study tables', 'Bookshelves'], lo: 1500, hi: 9000 },
  { firm: 'Ganga Electricals', names: ['Ceiling fans', 'Table fans', 'Exhaust fans', 'Pedestal fans'], lo: 900, hi: 3000 },
  { firm: 'Lakshmi Silk Emporium', names: ['Cotton sarees', 'Silk sarees', 'Dress material sets', 'Bedsheets'], lo: 400, hi: 6000 },
  { firm: 'Sunita Kitchenware', names: ['Pressure cookers', 'Mixer grinders', 'Induction stoves', 'Electric kettles'], lo: 600, hi: 4000 },
  { firm: 'Priya Book and Bag House', names: ['School bags', 'Water bottles', 'Lunch boxes', 'Geometry boxes'], lo: 80, hi: 900 },
] as const;

/**
 * Three or four items with per-unit cost and net realisable value; at least one item each way, and
 * the totals on a whole-inventory comparison differ from the item-by-item answer.
 */
function items(rng: Rng, n: number): { firm: string; xs: Item[] } | null {
  const set = rng.pick(ITEM_SETS);
  const names = rng.shuffle(set.names).slice(0, n);
  const ways = rng.shuffle([true, false, ...names.slice(2).map(() => rng.bool())]);
  const out = names.map((name, k) => {
    const cost = rng.step(set.lo, set.hi, 10);
    const up = ways[k] === true;
    const nrv = up ? cost + rng.step(20, Math.round(cost * 0.4), 10) : cost - rng.step(10, Math.round(cost * 0.3), 10);
    return { name, qty: rng.step(20, 300, 10), cost, nrv };
  });
  if (!out.some((i) => i.nrv > i.cost) || !out.some((i) => i.nrv < i.cost)) return null;
  return { firm: set.firm, xs: out };
}

const lower = (xs: Item[]) => sumOf(xs.map((i) => i.qty * Math.min(i.cost, i.nrv)));
const totalCost = (xs: Item[]) => sumOf(xs.map((i) => i.qty * i.cost));
const totalNrv = (xs: Item[]) => sumOf(xs.map((i) => i.qty * i.nrv));

function itemTable(xs: Item[]): Table {
  return table(
    ['Item', 'Quantity (units)', 'Cost per unit', 'Net realisable value per unit'],
    xs.map((i) => [i.name, String(i.qty), rupees(i.cost), rupees(i.nrv)]),
  );
}

function readItems(q: { prompt: { tables?: Table[] } }): Item[] {
  return rowsOf(q).map((r) => ({ name: r[0] ?? '', qty: amountOf(r[1]), cost: amountOf(r[2]), nrv: amountOf(r[3]) }));
}

function itemWorking(xs: Item[]) {
  return xs.map((i) => ({
    title: i.name,
    text: `${i.qty} × lower of ${rupees(i.cost)} and ${rupees(i.nrv)} = ${i.qty} × ${rupees(Math.min(i.cost, i.nrv))} = ${rupees(i.qty * Math.min(i.cost, i.nrv))}`,
  }));
}

// ================================================================ c3: write-down amount

export const writedownAmountTemplate: Template<NumericQuestion> = {
  ...meta('A08.writedown-amount', 'c3', 'numeric', 'easy', 2),
  generate: retrying((rng) => {
    const picked = items(rng, 3);
    if (picked === null) return null;
    const { xs } = picked;
    const g = { firm: picked.firm };
    const down = sumOf(xs.map((i) => i.qty * Math.max(0, i.cost - i.nrv)));
    const up = sumOf(xs.map((i) => i.qty * Math.max(0, i.nrv - i.cost)));
    const y = pickYear(rng);
    return numericBody({
      prompt: rich(`${g.firm} values its inventory on ${yearEnd(y)} as AS 2 requires. By how much must the inventory be written down below cost?`, [itemTable(xs)]),
      conventions: [AS2, ITEM_BY_ITEM, WHOLE_ANSWER],
      hints: ['Only items whose net realisable value is below cost are written down.', 'Multiply each shortfall per unit by the quantity.'],
      working: xs.map((i) => ({
        title: i.name,
        text: i.nrv < i.cost ? `(${rupees(i.cost)} − ${rupees(i.nrv)}) × ${i.qty} = ${rupees((i.cost - i.nrv) * i.qty)}` : `Net realisable value is above cost: no write-down.`,
      })),
      explanation: `Comparing item by item, only the items whose net realisable value is below cost are written down, by ${rupees(down)} in all. A gain on one item is not set off against a loss on another.`,
      answer: down,
      errors: [
        err(down - up, 'Set off items above cost against items below cost.', 'AS 2 compares cost and net realisable value item by item, so an item worth more than cost cannot cover a loss on another.', true),
        err(down + up, 'Counted every difference as a write-down.', 'Items whose net realisable value is above cost stay at cost; there is nothing to write down on them.'),
        err(sumOf(xs.map((i) => Math.max(0, i.cost - i.nrv))), 'Forgot to multiply by the quantities.', 'The shortfall is per unit; multiply it by the units held.'),
      ],
    });
  }),
  verify(q) {
    const xs = readItems(q);
    // Total cost less the item-by-item value is the write-down.
    return xs.length === 3 && near(q.answer, totalCost(xs) - lower(xs));
  },
};

// ================================================================ c3: value item by item

export const lcnrvItemWiseTemplate: Template<NumericQuestion> = {
  ...meta('A08.lcnrv-item-wise', 'c3', 'numeric', 'medium', 3),
  generate: retrying((rng) => {
    const picked = items(rng, 4);
    if (picked === null) return null;
    const { xs } = picked;
    const g = { firm: picked.firm };
    const value = lower(xs);
    const y = pickYear(rng);
    return numericBody({
      prompt: rich(`Find the value of the closing inventory of ${g.firm} on ${yearEnd(y)} for its balance sheet.`, [itemTable(xs)]),
      conventions: [AS2, ITEM_BY_ITEM, WHOLE_ANSWER],
      hints: ['Take the lower figure for each item separately.', 'Then add the four values.'],
      working: [...itemWorking(xs), { title: 'Total', text: `${rupees(value)}` }],
      explanation: `Each item is shown at the lower of its cost and net realisable value, and the results are added: ${rupees(value)}.`,
      answer: value,
      errors: [
        err(Math.min(totalCost(xs), totalNrv(xs)), 'Compared total cost with total net realisable value.', 'AS 2 compares item by item; comparing totals lets a gain on one item hide a loss on another.', true),
        err(totalCost(xs), 'Valued every item at cost.', 'Items whose net realisable value is below cost must be written down to net realisable value.'),
        err(totalNrv(xs), 'Valued every item at net realisable value.', 'Items whose net realisable value is above cost stay at cost; unrealised profit is not recognised.'),
        err(sumOf(xs.map((i) => i.qty * Math.max(i.cost, i.nrv))), 'Took the higher figure for each item.', 'Inventory is valued at the lower of cost and net realisable value.'),
      ],
    });
  }),
  verify(q) {
    const xs = readItems(q);
    // Cost less every shortfall.
    const shortfall = sumOf(xs.map((i) => (i.cost > i.nrv ? (i.cost - i.nrv) * i.qty : 0)));
    return xs.length === 4 && near(q.answer, totalCost(xs) - shortfall);
  },
};

export const mcqLcnrvValueTemplate: Template<McqQuestion> = {
  ...meta('A08.mcq-lcnrv-value', 'c3', 'mcq', 'easy', 1, 2),
  generate: withRetries((rng) => {
    const picked = items(rng, 3);
    if (picked === null) return null;
    const { xs } = picked;
    const g = { firm: picked.firm };
    const value = lower(xs);
    const y = pickYear(rng);
    return numericMcq(rng, {
      prompt: rich(`At what amount should ${g.firm} show its closing inventory on ${yearEnd(y)}?`, [itemTable(xs)]),
      conventions: [AS2, ITEM_BY_ITEM],
      hints: ['Take the lower of cost and net realisable value for each item, then add.'],
      working: [...itemWorking(xs), { title: 'Total', text: rupees(value) }],
      explanation: `Item by item, the lower figures add up to ${rupees(value)}.`,
      answer: value,
      format: RUPEES,
      errors: [
        err(Math.min(totalCost(xs), totalNrv(xs)), 'Compared total cost with total net realisable value.', 'AS 2 compares item by item, so a gain on one item cannot cover a loss on another.', true),
        err(totalCost(xs), 'Valued every item at cost.', 'Items whose net realisable value is below cost are written down.'),
        err(totalNrv(xs), 'Valued every item at net realisable value.', 'Items above cost stay at cost; profit is not taken before the sale.'),
        err(sumOf(xs.map((i) => i.qty * Math.max(i.cost, i.nrv))), 'Took the higher figure for each item.', 'Inventory is valued at the lower of the two.'),
        err(value - sumOf(xs.map((i) => i.qty * Math.max(0, i.cost - i.nrv))), 'Took the items below cost at net realisable value and then deducted their write-down again.', 'Valuing those items at net realisable value already makes the write-down; deducting it again counts the loss twice.'),
      ],
    });
  }),
  verify(q) {
    const xs = readItems(q);
    const shown = q.options.find((o) => o.id === q.answer)?.text;
    return xs.length === 3 && shown === rupees(totalCost(xs) - sumOf(xs.map((i) => Math.max(0, i.cost - i.nrv) * i.qty)));
  },
};

// ================================================================ c3: materials held for production

export const materialsForProductionTemplate: Template<NumericQuestion> = {
  ...meta('A08.materials-held-for-production', 'c3', 'numeric', 'complex', 4, 2),
  generate: retrying((rng) => {
    const f = rng.pick(FACTORIES);
    const kg = rng.step(500, 6000, 100);
    const c = rng.int(60, 240);
    const rc = c - rng.int(5, Math.round(c * 0.25));
    const fc = rng.step(f.m[0] * 2, f.m[1] * 2, 10);
    const above = rng.bool();
    const fn = above ? fc + rng.step(10, Math.round(fc * 0.2), 10) : fc - rng.step(10, Math.round(fc * 0.15), 10);
    const perUnit = rng.pick([2, 4, 5]);
    const answer = above ? kg * c : kg * rc;
    const share = (kg * fn) / perUnit;
    const y = pickYear(rng);
    return numericBody({
      prompt: rich(
        `On ${yearEnd(y)}, ${f.firm} holds ${qty(kg, 'kg')} of a raw material used to make ${f.item}. Its price has fallen since it was bought. Find the value at which this raw material is shown in the balance sheet.`,
        [
          table(['Particulars', 'Amount'], [
            ['Cost of the raw material per kg', rupees(c)],
            ['Replacement cost of the raw material per kg on the balance sheet date', rupees(rc)],
            [`Cost of one finished ${f.one}`, rupees(fc)],
            [`Net realisable value of one finished ${f.one}`, rupees(fn)],
            ['Raw material used in one finished unit', qty(perUnit, 'kg')],
          ]),
        ],
      ),
      conventions: [AS2, 'Where the raw material has to be written down, its replacement cost is taken as its net realisable value.', WHOLE_ANSWER],
      hints: ['Look first at the finished product, not at the material.', 'Is the finished unit expected to sell at or above its cost?'],
      working: [
        { title: 'The finished product', text: above ? `Net realisable value ${rupees(fn)} is above cost ${rupees(fc)}: the material’s cost will be recovered.` : `Net realisable value ${rupees(fn)} is below cost ${rupees(fc)}: the material’s cost will not be fully recovered.` },
        { title: 'Value of the material', text: above ? `${qty(kg, 'kg')} × cost ${rupees(c)} = ${rupees(answer)}` : `${qty(kg, 'kg')} × replacement cost ${rupees(rc)} = ${rupees(answer)}` },
      ],
      explanation: above
        ? `Materials held for production are not written down below cost when the finished products will sell at or above cost. The finished unit sells above cost, so the material stays at cost: ${rupees(answer)}.`
        : `The finished unit will sell below its cost, so the material is written down. Its replacement cost is the measure of net realisable value: ${rupees(answer)}.`,
      answer,
      errors: above
        ? [
            err(kg * rc, 'Wrote the material down to replacement cost.', 'When the finished products will sell at or above cost, the material held for producing them is not written down below cost.', true),
            err(kg * (c - rc), 'Gave the fall in price instead of the value.', 'The question asks for the value of the material in the balance sheet.'),
            err(share, 'Valued the material at the net realisable value of the finished units it will make.', 'The finished product only decides whether the material is written down; the material itself is valued at its own cost.'),
          ]
        : [
            err(kg * c, 'Kept the material at cost.', 'The finished product will sell below cost, so the material must be written down; replacement cost is the measure of its net realisable value.', true),
            err(kg * (c - rc), 'Gave the write-down instead of the value.', 'The question asks for the value of the material in the balance sheet.'),
            err(share, 'Valued the material at the net realisable value of the finished units it will make.', 'The question takes the material’s replacement cost as the measure of its net realisable value.'),
          ],
    });
  }),
  verify(q) {
    const kg = Number((/holds ([\d,]+) kg/.exec(q.prompt.text)?.[1] ?? 'NaN').replace(/,/g, ''));
    const c = rowAmount(q, 'Cost of the raw');
    const rc = rowAmount(q, 'Replacement cost');
    const fc = rowAmount(q, 'Cost of one finished');
    const fn = rowAmount(q, 'Net realisable value of one');
    const perKg = fn < fc ? Math.min(c, rc) : c;
    return near(q.answer, kg * perKg);
  },
};

// ================================================================ c3: closing stock entry

const CLOSING = 'Closing Stock A/c';
const TRADING = 'Trading A/c';

export const entryClosingStockTemplate: Template<EntryQuestion> = {
  ...meta('A08.entry-closing-stock', 'c3', 'entry', 'easy', 2),
  generate: retrying((rng) => {
    const picked = items(rng, 3);
    if (picked === null) return null;
    const { xs } = picked;
    const g = { firm: picked.firm };
    const value = lower(xs);
    const y = pickYear(rng);
    const at = (v: number): EntryLine[] => [line(CLOSING, 'dr', v), line(TRADING, 'cr', v)];
    return {
      prompt: rich(`${g.firm} counted its inventory on ${yearEnd(y)} with the results below. Pass the journal entry to bring the closing inventory into the books.`, [itemTable(xs)]),
      conventions: [AS2, ITEM_BY_ITEM, 'Closing inventory is brought into the books by debiting Closing Stock Account and crediting Trading Account.', WHOLE],
      hints: ['Value each item at the lower of cost and net realisable value.', 'Closing stock is an asset, so it is debited.'],
      working: [...itemWorking(xs), { title: 'Entry', text: `Closing Stock A/c Dr ${rupees(value)}; To Trading A/c ${rupees(value)}` }],
      explanation: `The closing inventory is valued item by item at ${rupees(value)} and recorded by debiting Closing Stock Account and crediting Trading Account.`,
      accounts: rng.shuffle([CLOSING, TRADING, PURCHASES, 'Profit and Loss A/c', 'Sales A/c']),
      answer: at(value),
      narration: 'Being closing inventory valued at the lower of cost and net realisable value',
      errors: [
        { value: at(totalCost(xs)), mistake: 'Recorded the inventory at cost.', why: 'Items whose net realisable value is below cost must be written down first.', key: true as const },
        { value: [line(CLOSING, 'cr', value), line(TRADING, 'dr', value)], mistake: 'Reversed the debit and credit.', why: 'Closing stock is an asset, so its account is debited; the Trading Account is credited.' },
        { value: at(Math.min(totalCost(xs), totalNrv(xs))), mistake: 'Compared total cost with total net realisable value.', why: 'AS 2 compares item by item.' },
      ].filter((e, i, all) => i === 0 || !all.slice(0, i).some((x) => sameLines(x.value, e.value))),
    } satisfies Body<EntryQuestion>;
  }),
  verify(q) {
    const xs = readItems(q);
    const v = sumOf(xs.map((i) => i.qty * (i.nrv < i.cost ? i.nrv : i.cost)));
    return sameLines(q.answer, [line(CLOSING, 'dr', v), line(TRADING, 'cr', v)]) && q.errors.every((e) => !sameLines(e.value, q.answer));
  },
};

// ================================================================ c3: set, item by item from selling prices

export const setLcnrvTemplate: Template<SetQuestion> = {
  ...meta('A08.set-lcnrv', 'c3', 'set', 'medium', 4),
  generate: retrying((rng, ctx) => {
    const set = rng.pick(ITEM_SETS);
    const g = { firm: set.firm };
    const names = rng.shuffle(set.names).slice(0, 3);
    const c = rng.pick([5, 10]);
    const ways = rng.shuffle(['down', 'up', 'any'] as const);
    const xs = names.map((name, k) => {
      const cost = rng.step(Math.ceil(set.lo / 20) * 20, set.hi, 20);
      const way = ways[k];
      const lo = way === 'up' ? Math.ceil((cost * 1.2) / 20) * 20 : Math.round((cost * 0.8) / 20) * 20;
      const hi = way === 'down' ? Math.floor((cost - 1) / 20) * 20 : Math.round((cost * 1.4) / 20) * 20;
      const sp = rng.step(lo, hi, 20);
      return { name, qty: rng.step(20, 200, 10), cost, sp, nrv: sp - (sp * c) / 100 };
    });
    if (!xs.some((i) => i.nrv > i.cost) || !xs.some((i) => i.nrv < i.cost)) return null;
    if (xs.some((i) => i.nrv === i.cost)) return null;
    const values = xs.map((i) => i.qty * Math.min(i.cost, i.nrv));
    const down = sumOf(xs.map((i) => i.qty * Math.max(0, i.cost - i.nrv)));
    const y = pickYear(rng);
    const id = 'A08.set-lcnrv';
    const part = (n: number, text: string, answer: number, errors: CommonError<number>[]): NumericQuestion => ({
      id: `gen:${id}:1:${ctx.seed}#${n}`,
      templateId: id,
      topicId: 'A08',
      conceptId: 'c3',
      kind: 'numeric',
      difficulty: 'medium',
      marks: 1,
      prompt: rich(text),
      conventions: [WHOLE_ANSWER],
      hints: [],
      working: [],
      explanation: `The answer is ${rupees(answer)}.`,
      unit: 'rupees',
      answer,
      tolerance: 0,
      display: rupees(answer),
      errors: errors.filter((e) => e.value !== answer && e.value > 0),
    });
    const items = xs.map((i, k) =>
      part(k + 1, `Value of the ${i.name.toLowerCase()} in the closing inventory.`, values[k] ?? 0, [
        err(i.qty * Math.min(i.cost, i.sp), 'Compared cost with the selling price before commission.', 'Net realisable value deducts the commission.'),
      ]),
    );
    items.push(
      part(4, 'Total amount by which the inventory is written down below cost.', down, [
        err(totalCost(xs) - sumOf(xs.map((i) => i.qty * i.nrv)), 'Set off items above cost against items below cost.', 'The comparison is item by item.'),
      ]),
    );
    return {
      prompt: rich(
        `On ${yearEnd(y)}, ${g.firm} holds the items below. A sales commission of ${c}% of the selling price is payable on every sale. Answer each part.`,
        [table(['Item', 'Quantity (units)', 'Cost per unit', 'Expected selling price per unit'], xs.map((i) => [i.name, String(i.qty), rupees(i.cost), rupees(i.sp)]))],
      ),
      conventions: [AS2, ITEM_BY_ITEM, 'Net realisable value is the selling price less the commission.'],
      hints: ['Find the net realisable value per unit of each item first.', 'Value each item at the lower figure; write down only where net realisable value is below cost.'],
      working: xs.map((i, k) => ({
        title: i.name,
        text: `Net realisable value ${rupees(i.sp)} − ${c}% = ${rupees(i.nrv)}; the lower of ${rupees(i.cost)} and ${rupees(i.nrv)} is ${rupees(Math.min(i.cost, i.nrv))}; × ${i.qty} = ${rupees(values[k] ?? 0)}`,
      })),
      explanation: `Each item is valued at the lower of cost and its net realisable value after commission. The write-down is ${rupees(down)}, the shortfall on the items below cost only.`,
      items,
    };
  }),
  verify(q) {
    const c = Number(/commission of (\d+)%/.exec(q.prompt.text)?.[1]);
    const rows = rowsOf(q);
    if (rows.length !== 3 || q.items.length !== 4) return false;
    let down = 0;
    const ok = rows.every((r, k) => {
      const n = amountOf(r[1]);
      const cost = amountOf(r[2]);
      const nrv = amountOf(r[3]) * (1 - c / 100);
      down += n * Math.max(0, cost - nrv);
      const it = q.items[k];
      return it?.kind === 'numeric' && near(it.answer, n * Math.min(cost, nrv)) && Number.isInteger(it.answer);
    });
    const last = q.items[3];
    return ok && last?.kind === 'numeric' && near(last.answer, down) && sumOf(q.items.map((i) => i.marks)) === q.marks;
  },
};

export const costTemplates: Template[] = [
  costOfPurchaseTemplate,
  costManufacturedUnitTemplate,
  normalAbnormalWastageTemplate,
  mcqCostIncludedTemplate,
  mcqCostExcludedTemplate,
  tfCostComponentsTemplate,
  entryAbnormalLossTemplate,
  nrvFinishedTemplate,
  nrvWipTemplate,
  tfNrvTemplate,
  writedownAmountTemplate,
  lcnrvItemWiseTemplate,
  mcqLcnrvValueTemplate,
  materialsForProductionTemplate,
  entryClosingStockTemplate,
  setLcnrvTemplate,
] as Template[];

