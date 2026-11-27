/**
 * A08 templates on goods the count misses or wrongly includes (c9): goods with customers on approval
 * (sale or return), goods in transit, goods with an agent on consignment and a principal's goods
 * held on consignment. Stock is what the firm owns on the balance sheet date, at cost (net realisable
 * value being above cost), whoever holds the goods.
 */
import type { CommonError, McqQuestion, NumericQuestion, SetQuestion, Table } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { ADD_COST, ADD_SP, DEDUCT_COST, DEDUCT_SP, NONE, basisFrom, basisText, costOf, costOfSwapped, type Basis } from './A08.records';
import {
  FY_END,
  WHOLE_ANSWER,
  amountOf,
  answerText,
  capital,
  err,
  meta,
  near,
  numericBody,
  pickGoods,
  pickYear,
  retrying,
  rupees,
  sumOf,
  textMcq,
  tfTemplate,
  yearEnd,
  type Goods,
  type TfItem,
} from './A08.shared';

const rowsOf = (q: { prompt: { tables?: Table[] } }) => q.prompt.tables?.[0]?.rows ?? [];
const rowAmount = (q: { prompt: { tables?: Table[] } }, start: string) => amountOf(rowsOf(q).find((r) => (r[0] ?? '').startsWith(start))?.[1]);

const NRV_ABOVE = 'The net realisable value of every item is above its cost, so goods are adjusted at cost.';

/** A profit basis of 20% or 25%, on sales or on cost. */
const pickBasis = (rng: Rng): Basis => ({ kind: rng.bool() ? 'margin' : 'markup', pct: rng.pick([20, 25]) });
/** Selling price of goods costing `cost`; whole for a cost that is a multiple of 12,000. */
const priceOf = (cost: number, b: Basis) => (b.kind === 'margin' ? (cost * 100) / (100 - b.pct) : (cost * (100 + b.pct)) / 100);
/** A cost that is a multiple of 12,000, so the selling price and both readings of the basis are whole. */
const lot = (rng: Rng, lo: number, hi: number) => rng.step(lo, hi, 12000);
const basisWord = (b: Basis) => (b.kind === 'margin' ? `selling price less ${b.pct}%` : `selling price × 100 / ${100 + b.pct}`);
const swapMistake = (b: Basis) => (b.kind === 'margin' ? 'Read the gross profit on sales as a mark-up on cost.' : 'Read the mark-up on cost as a gross profit on sales.');
const swapWhy = 'The percentage must be applied to the base the question gives: sales for a gross profit on sales, cost for a mark-up on cost.';

// ================================================================ c9: value of stock to be shown

const L_COUNT = 'Goods in the firm’s godown on';
const L_APPROVAL = 'Goods sent to customers on approval in March, at selling price';
const L_APPROVED = 'Of these, approved by customers before the year end, at selling price';
const L_TRANSIT_IN = 'Goods bought, in transit to the firm on the year-end date, at cost';
const L_TRANSIT_OUT = 'Goods sold, in transit to customers on the year-end date, at selling price';
const L_SENT = 'Goods sent to an agent on consignment, at cost';
const L_UNSOLD = 'Of these, unsold with the agent on the year-end date, at cost';
const L_HELD = 'A principal’s goods held for sale on consignment, included in the count, at the principal’s cost';

interface Away {
  g: Goods;
  y: number;
  b: Basis;
  counted: number;
  approvalSp: number;
  approvedSp: number;
  unapprovedCost: number;
  transitIn: number;
  transitOutSp: number;
  sent: number;
  unsold: number;
  held: number;
  answer: number;
}

function awayData(rng: Rng): Away | null {
  const b = pickBasis(rng);
  const unapprovedCost = lot(rng, 24000, 216000);
  const approvedCost = lot(rng, 12000, 120000);
  const outCost = lot(rng, 12000, 120000);
  const counted = rng.step(240000, 960000, 1000);
  const transitIn = rng.step(15000, 180000, 1000);
  const sent = rng.step(60000, 300000, 1000);
  const unsold = rng.step(10000, sent - 10000, 1000);
  const held = rng.step(10000, 120000, 1000);
  if (held >= counted / 4) return null;
  const answer = counted + unapprovedCost + transitIn + unsold - held;
  return {
    g: pickGoods(rng),
    y: pickYear(rng),
    b,
    counted,
    approvalSp: priceOf(unapprovedCost + approvedCost, b),
    approvedSp: priceOf(approvedCost, b),
    unapprovedCost,
    transitIn,
    transitOutSp: priceOf(outCost, b),
    sent,
    unsold,
    held,
    answer,
  };
}

function awayTable(d: Away): Table {
  return table(['Particulars', 'Amount'], [
    [`${L_COUNT} ${yearEnd(d.y)}, counted at cost`, rupees(d.counted)],
    [L_APPROVAL, rupees(d.approvalSp)],
    [L_APPROVED, rupees(d.approvedSp)],
    [L_TRANSIT_IN, rupees(d.transitIn)],
    [L_TRANSIT_OUT, rupees(d.transitOutSp)],
    [L_SENT, rupees(d.sent)],
    [L_UNSOLD, rupees(d.unsold)],
    [L_HELD, rupees(d.held)],
  ]);
}

const AWAY_CONVENTIONS = [
  'For the goods on approval not yet approved, the approval period runs past the year end and no sale has been recorded; the approved goods are recorded as sales.',
  'Title to goods in transit passed on dispatch, and the goods in transit are not in the count.',
  'Goods with the agent are not in the count.',
  NRV_ABOVE,
];

/** The stock to be shown, read from the printed table alone. */
function awayFromPrompt(q: { prompt: { text: string; tables?: Table[] } }): number {
  const b = basisFrom(q.prompt.text);
  if (b === null) return NaN;
  const atCost = (sp: number) => (b.kind === 'margin' ? sp - (sp * b.pct) / 100 : (sp * 100) / (100 + b.pct));
  const withCustomers = atCost(rowAmount(q, L_APPROVAL) - rowAmount(q, L_APPROVED));
  return rowAmount(q, L_COUNT) + withCustomers + rowAmount(q, L_TRANSIT_IN) + rowAmount(q, L_UNSOLD) - rowAmount(q, L_HELD);
}

export const stockToShowTemplate: Template<NumericQuestion> = {
  ...meta('A08.stock-to-show', 'c9', 'numeric', 'complex', 4),
  generate: retrying((rng) => {
    const d = awayData(rng);
    if (d === null) return null;
    const unapprovedSp = d.approvalSp - d.approvedSp;
    const rest = d.transitIn + d.unsold - d.held;
    const errors = [
      err(d.counted + unapprovedSp + rest, 'Added the goods on approval at selling price.', 'Goods on approval are still stock, and stock is valued at cost (net realisable value being higher), so the selling price is brought back to cost.', true),
      err(d.counted + costOfSwapped(unapprovedSp, d.b) + rest, swapMistake(d.b), swapWhy),
      err(d.counted + costOf(d.approvalSp, d.b) + rest, 'Added all the goods sent on approval, including those already approved.', 'Goods approved before the year end have been sold and recorded as sales, so they are no longer stock.'),
      err(d.answer - d.transitIn, 'Left out the goods in transit to the firm.', 'Title passed on dispatch, so the goods belong to the firm on the year-end date although they have not arrived.'),
      err(d.answer + costOf(d.transitOutSp, d.b), 'Added the goods in transit to customers.', 'Title passed to the customers on dispatch, and the sale is recorded, so these goods are no longer the firm’s stock.'),
      err(d.answer - d.unsold + d.sent, 'Added all the goods sent to the agent.', 'Goods the agent has sold are sold; only the unsold goods with the agent are stock.'),
      err(d.answer - d.unsold, 'Left out the goods with the agent.', 'Goods sent on consignment still belong to the firm until the agent sells them.'),
      err(d.answer + d.held, 'Kept the principal’s goods in the stock.', 'Goods held as an agent belong to the principal, so they are taken out of the count.'),
    ];
    // Every slip must lead to its own figure, so a typed slip gets one diagnosis.
    if (new Set(errors.map((e) => e.value)).size !== errors.length) return null;
    return numericBody({
      prompt: rich(
        `${d.g.firm} counted the goods in its own godown on ${yearEnd(d.y)} and valued them at cost. ${basisText(d.b)} Find the value of the stock to be shown in the balance sheet on ${yearEnd(d.y)}.`,
        [awayTable(d)],
      ),
      conventions: [...AWAY_CONVENTIONS, FY_END, WHOLE_ANSWER],
      hints: [
        'Ask of each item: does the firm own the goods on the year-end date, and are they already in the count?',
        'Goods with customers on approval and goods with an agent still belong to the firm; a principal’s goods in the godown do not.',
        'Bring goods on approval back to cost before adding them.',
      ],
      working: [
        { title: 'Goods still on approval', text: `${rupees(d.approvalSp)} − ${rupees(d.approvedSp)} = ${rupees(unapprovedSp)} at selling price → cost ${rupees(d.unapprovedCost)} (${basisWord(d.b)})` },
        {
          title: 'Stock to be shown',
          text: `${rupees(d.counted)} + ${rupees(d.unapprovedCost)} + ${rupees(d.transitIn)} + ${rupees(d.unsold)} − ${rupees(d.held)} = ${rupees(d.answer)}`,
        },
      ],
      explanation: `The count is corrected to what ${d.g.firm} owns: add the goods still on approval at cost, the goods in transit to it and the goods unsold with its agent; take out the principal’s goods. The approved goods and the goods in transit to customers have been sold, so they stay out. Stock on ${yearEnd(d.y)}: ${rupees(d.answer)}.`,
      answer: d.answer,
      errors,
    });
  }),
  verify(q) {
    return near(q.answer, awayFromPrompt(q));
  },
};

// ================================================================ c9: how is each item treated?

const AWAY_CASES = [
  {
    text: 'goods sent to a customer on approval in March are still with the customer, and the approval period runs past the year end',
    correct: ADD_COST,
    why: 'the firm still owns them until the customer approves them or keeps them past the approval period',
  },
  {
    text: 'goods sent to a customer on approval in March were approved by the customer on 28 March and recorded as a sale',
    correct: NONE,
    why: 'once approved they are sold, so they are neither in the count nor in the stock',
  },
  {
    text: 'goods bought from a supplier were dispatched on 29 March and arrive in April; title passed on dispatch',
    correct: ADD_COST,
    why: 'the firm owns them on the year-end date, though they are not in the count',
  },
  {
    text: 'goods sold to a customer were dispatched on 29 March and recorded as a sale; title passed on dispatch',
    correct: NONE,
    why: 'they belong to the customer, and they are not in the count',
  },
  {
    text: 'goods sent to an agent on consignment are unsold with the agent',
    correct: ADD_COST,
    why: 'the firm, as principal, owns them until the agent sells them, though they are not in the count',
  },
  {
    text: 'goods received from a principal for sale on consignment are unsold and were included in the count',
    correct: DEDUCT_COST,
    why: 'they belong to the principal, and the firm holds them only as an agent',
  },
] as const;

/** The three wrong options for each correct treatment; the first is the key slip. */
function awayErrors(c: (typeof AWAY_CASES)[number]): CommonError<string>[] {
  switch (c.correct) {
    case ADD_COST:
      return [
        err(NONE, 'Left the goods out because they are not in the godown.', `Stock is what the firm owns, not what it holds: ${c.why}.`, true),
        err(ADD_SP, 'Added the goods at selling price.', 'Stock is valued at cost when net realisable value is higher, so goods are added at cost.'),
        err(DEDUCT_COST, 'Deducted the goods from the count.', `Only goods wrongly in the count are taken out of it; ${c.why}, so they are added.`),
      ];
    case NONE:
      return [
        err(ADD_COST, 'Kept sold goods in the stock.', `No adjustment is needed: ${c.why}.`, true),
        err(ADD_SP, 'Added the goods at selling price.', `The goods are sold, and in any case stock is never added at selling price: ${c.why}.`),
        err(DEDUCT_COST, 'Deducted goods that are not in the count.', `Only goods included in the count can be taken out of it: ${c.why}.`),
      ];
    case DEDUCT_COST:
      return [
        err(NONE, 'Kept the principal’s goods in the stock.', `The goods must come out of the count: ${c.why}.`, true),
        err(ADD_COST, 'Added the goods again.', 'The goods are already in the count, and they are not the firm’s, so they are taken out.'),
        err(DEDUCT_SP, 'Deducted the goods at selling price.', 'The count is valued at cost, so the goods are taken out at the cost included in it.'),
      ];
  }
}

export const mcqGoodsAwayTemplate: Template<McqQuestion> = {
  ...meta('A08.mcq-goods-away', 'c9', 'mcq', 'medium', 1),
  generate: retrying((rng) => {
    const c = rng.pick(AWAY_CASES);
    const g = pickGoods(rng);
    const y = pickYear(rng);
    return textMcq(rng, {
      prompt: rich(
        `${g.firm} counted the goods in its own godown on ${yearEnd(y)} and valued them at cost. On that date, ${c.text}. In finding the stock to be shown in the balance sheet, how is this item treated?`,
      ),
      conventions: [NRV_ABOVE],
      hints: ['Who owns the goods on the year-end date?', 'Are the goods already in the count?'],
      working: [{ title: 'Owned, and counted?', text: `${c.correct}: ${c.why}.` }],
      explanation: `${c.correct}, because ${c.why}. Stock is the goods the firm owns on the balance sheet date, valued at cost here, wherever they are.`,
      correct: c.correct,
      errors: awayErrors(c),
    });
  }),
  verify(q) {
    const c = AWAY_CASES.find((x) => q.prompt.text.includes(`On that date, ${x.text}.`));
    return c !== undefined && answerText(q) === c.correct;
  },
};

// ================================================================ c9: true or false

const tfAway = (statement: string, answer: boolean, reason: string, mistake: string, why: string) => (g: Goods): TfItem => ({
  statement: capital(statement.replace('{firm}', g.firm).replace('{item}', g.item)),
  answer,
  reason,
  mistake,
  why,
  working: reason,
});

export const tfGoodsAwayTemplate = tfTemplate({
  id: 'A08.tf-goods-away',
  conceptId: 'c9',
  difficulty: 'easy',
  items: [
    tfAway(
      '{item} that {firm} has sent to a customer on sale or return, not yet approved and still within the approval period on the year-end date, are part of its closing stock.',
      true,
      'Until the customer approves the goods, or keeps them beyond the approval period, there is no sale; the goods still belong to the sender.',
      'Treated dispatch to the customer as a sale.',
      'On sale or return the customer may still send the goods back, so the sale happens only on approval.',
    ),
    tfAway(
      'Goods with customers on approval are added to the closing stock of {firm} at their selling price.',
      false,
      'They are added at cost, or at net realisable value if that is lower; the selling price includes a profit not yet earned.',
      'Added the goods at the price charged to the customer.',
      'Stock is never valued above cost, so the profit loading is taken out.',
    ),
    tfAway(
      '{item} that {firm} has sent to an agent on consignment, unsold on the year-end date, are left out of its closing stock because the agent holds them.',
      false,
      'The consignor keeps ownership until the agent sells the goods, so the unsold goods are part of the consignor’s stock.',
      'Judged ownership by who holds the goods.',
      'An agent on consignment never owns the goods; the principal does.',
    ),
    tfAway(
      '{item} that {firm} holds for sale as an agent on consignment form part of its own closing stock.',
      false,
      'They belong to the principal who sent them, so they are excluded from the agent’s stock even though they are in its godown.',
      'Counted everything in the godown as stock.',
      'Stock is what the firm owns; goods held for a principal are not.',
    ),
    tfAway(
      '{item} bought by {firm}, with title passing on dispatch and still in transit on the year-end date, are part of its closing stock.',
      true,
      'Title has passed, so the goods belong to the buyer on the year-end date even though they have not yet arrived.',
      'Counted only the goods that have arrived.',
      'Ownership, not arrival, decides whether goods are stock.',
    ),
    tfAway(
      '{item} sold by {firm}, with title passing on dispatch and still in transit to the customer on the year-end date, remain part of its closing stock.',
      false,
      'Title passed to the customer on dispatch and the sale is recorded, so the goods are no longer the seller’s stock.',
      'Kept goods in the seller’s stock until the customer receives them.',
      'Once title has passed the goods are the customer’s, wherever they are.',
    ),
    tfAway(
      'Goods that {firm} has sent on approval and that are still with customers on the year-end date are brought into its stock at cost, or at net realisable value if that is lower.',
      true,
      'They are still the firm’s stock, valued like the rest of it: the profit in the approval price is not yet earned, so the goods go in at cost or lower.',
      'Thought goods on approval are shown at the price charged to the customer.',
      'The profit on goods on approval is earned only when the customer approves them.',
    ),
    tfAway(
      'An agent holding {item} for a principal on consignment leaves them out of its own closing stock, even though they are in its godown.',
      true,
      'The principal owns consigned goods until they are sold, so the agent excludes them from its stock and the principal includes the unsold goods in its own.',
      'Counted everything in the godown as the agent’s stock.',
      'Holding goods for a principal gives the agent no ownership of them.',
    ),
  ],
  hints: ['Stock is what the firm owns on the year-end date, not what lies in its godown.', 'Value goods outside the godown at cost, as for the rest of the stock.'],
  judge(t) {
    if (/still within the approval period|title passing on dispatch and still in transit on the year-end date, are part|brought into its stock at cost, or at net realisable value|leaves them out of its own closing stock/.test(t)) return true;
    if (/at their selling price|because the agent holds them|holds for sale as an agent|in transit to the customer on the year-end date, remain/.test(t)) return false;
    return undefined;
  },
});

// ================================================================ c9: set, a later count with goods on approval and on consignment

const S_COUNT = 'Goods in the godown on the count date, at cost';
const S_SALES = 'Sales from 1 April to the count date';
const S_BOUGHT = 'Purchases received from 1 April to the count date';
const S_APPROVAL = 'Goods sent on approval in March, at selling price';
const S_RETURNED = 'Of these, returned by customers before the count, at selling price';
const S_HELD = 'A principal’s goods held for sale on consignment, unsold and included in the count, at the principal’s cost';

const SET_ID = 'A08.set-goods-away';

export const setGoodsAwayTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c9', 'set', 'complex', 5),
  generate: retrying((rng, ctx) => {
    const g = pickGoods(rng);
    const y = pickYear(rng);
    const b = pickBasis(rng);
    const salesCost = lot(rng, 24000, 240000);
    const keptCost = lot(rng, 12000, 120000);
    const returnedCost = lot(rng, 12000, 96000);
    const counted = rng.step(240000, 960000, 1000);
    const bought = rng.step(15000, 180000, 1000);
    const held = rng.step(10000, 120000, 1000);
    if (held >= counted / 4) return null;
    const sales = priceOf(salesCost, b);
    const approvalSp = priceOf(keptCost + returnedCost, b);
    const returnedSp = priceOf(returnedCost, b);
    const keptSp = approvalSp - returnedSp;
    const answer = counted + salesCost - bought + keptCost - held;
    const date = `${rng.int(6, 12)} April ${y + 1}`;

    const part = (n: number, marks: number, text: string, value: number, slips: CommonError<number>[]): NumericQuestion | null => {
      const errors = slips.filter((e) => e.value > 0 && !near(e.value, value));
      if (new Set(errors.map((e) => e.value)).size !== errors.length || errors.length !== slips.length) return null;
      return {
        id: `gen:${SET_ID}:1:${ctx.seed}#${n}`,
        templateId: SET_ID,
        topicId: 'A08',
        conceptId: 'c9',
        kind: 'numeric',
        difficulty: 'complex',
        marks,
        prompt: rich(text),
        conventions: [WHOLE_ANSWER],
        hints: [],
        working: [],
        explanation: `The answer is ${rupees(value)}.`,
        unit: 'rupees',
        answer: value,
        tolerance: 0,
        display: rupees(value),
        errors: slips,
      };
    };
    const items = [
      part(1, 1, 'Cost of the goods sold between the year end and the count.', salesCost, [
        err(sales, 'Gave the sales at selling price.', 'The count is at cost, so goods sold are added back at cost.', true),
        err(costOfSwapped(sales, b), swapMistake(b), swapWhy),
      ]),
      part(2, 2, `Amount added for the goods still with customers on approval on the count date.`, keptCost, [
        err(costOf(approvalSp, b), 'Added all the goods sent on approval, including those returned before the count.', 'The returned goods are back in the godown and already in the count; only the goods still with customers are added.', true),
        err(keptSp, 'Added the goods at selling price.', 'Goods on approval are stock, valued at cost here, so the selling price is brought back to cost.'),
        err(costOfSwapped(keptSp, b), swapMistake(b), swapWhy),
      ]),
      part(3, 2, `Value of the stock on ${yearEnd(y)}.`, answer, [
        err(answer + held, 'Kept the principal’s goods in the stock.', 'Goods held as an agent belong to the principal, so they are taken out of the count.', true),
        err(answer + returnedCost, 'Added all the goods sent on approval, including those returned before the count.', 'The returned goods are already in the count.'),
        err(answer - salesCost + sales, 'Added the sales at selling price.', 'The count is at cost, so goods sold are added back at cost.'),
        err(answer - keptCost, 'Left out the goods still with customers on approval.', 'They were the firm’s stock on the year-end date: the approval period ran past it and they had not come back by the count.'),
      ]),
    ];
    if (items.some((i) => i === null)) return null;
    return {
      prompt: rich(
        `${g.firm} could count its goods only on ${date}, and valued them at cost. ${basisText(b)} No sale has been recorded for goods sent on approval: on ${yearEnd(y)} none had been approved, and the approval period ran past the count date. The sales below leave out both the goods on approval and the principal’s goods. Answer each part.`,
        [
          table(['Particulars', 'Amount'], [
            [S_COUNT, rupees(counted)],
            [S_SALES, rupees(sales)],
            [S_BOUGHT, rupees(bought)],
            [S_APPROVAL, rupees(approvalSp)],
            [S_RETURNED, rupees(returnedSp)],
            [S_HELD, rupees(held)],
          ]),
        ],
      ),
      conventions: [NRV_ABOVE, 'Purchases received after the year end were bought after it.', FY_END],
      hints: [
        'Work back from the count to the year end, at cost.',
        'Goods returned from approval before the count are already in it; only the goods still with customers are added.',
        'The principal’s goods are not the firm’s stock at either date.',
      ],
      working: [
        { title: 'Part 1', text: `${rupees(sales)} → cost ${rupees(salesCost)} (${basisWord(b)})` },
        { title: 'Part 2', text: `${rupees(approvalSp)} − ${rupees(returnedSp)} = ${rupees(keptSp)} at selling price → cost ${rupees(keptCost)}` },
        { title: 'Part 3', text: `${rupees(counted)} + ${rupees(salesCost)} − ${rupees(bought)} + ${rupees(keptCost)} − ${rupees(held)} = ${rupees(answer)}` },
      ],
      explanation: `Goods sold after the year end were in hand on ${yearEnd(y)}, and goods bought after it were not. All the goods on approval were the firm’s on ${yearEnd(y)}; the ones returned are already in the count, so only those still with customers are added. The principal’s goods are taken out. Stock on ${yearEnd(y)}: ${rupees(answer)}.`,
      items: items as NumericQuestion[],
    };
  }),
  verify(q) {
    const b = basisFrom(q.prompt.text);
    if (b === null || q.items.length !== 3) return false;
    const atCost = (sp: number) => (b.kind === 'margin' ? sp - (sp * b.pct) / 100 : (sp * 100) / (100 + b.pct));
    const sold = atCost(rowAmount(q, S_SALES));
    const kept = atCost(rowAmount(q, S_APPROVAL) - rowAmount(q, S_RETURNED));
    const stock = rowAmount(q, S_COUNT) + sold - rowAmount(q, S_BOUGHT) + kept - rowAmount(q, S_HELD);
    const want = [sold, kept, stock];
    return q.items.every((it, i) => it.kind === 'numeric' && near(it.answer, want[i] ?? NaN)) && sumOf(q.items.map((i) => i.marks)) === q.marks;
  },
};

export const ownershipTemplates: Template[] = [stockToShowTemplate, mcqGoodsAwayTemplate, tfGoodsAwayTemplate, setGoodsAwayTemplate] as Template[];
