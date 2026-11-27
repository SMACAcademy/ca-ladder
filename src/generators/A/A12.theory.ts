/**
 * A12 theory templates and entries: true/false with a reason, multiple choice, journal entries and long
 * answers on the purpose of the Manufacturing Account, direct costs and overheads, work-in-progress,
 * by-products and scrap, quantity columns, and transfer above cost. Each `verify` judges the question
 * from its printed text with a separate rule list.
 */
import type { EntryQuestion, McqQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  AT_COST,
  AT_MARKET,
  BY_PRODUCT_CREDIT,
  DIRECT_MEANS,
  ROYALTY_DIRECT,
  CARRIAGE_DIRECT,
  FY_END,
  LB,
  SCRAP_CREDIT,
  answerText,
  costTable,
  costsFromTable,
  count,
  creditConvention,
  entryBody,
  entryOk,
  err,
  line,
  longTemplate,
  mcqBody,
  meta,
  pickMaker,
  pickYear,
  rich,
  roundToUnit,
  rowsOf,
  rupees,
  rupeesIn,
  tfTemplate,
  units,
  yearEnd,
  type TfPair,
} from './A12.shared';

const amount = (rng: Rng, lo: number, hi: number, unit = 500) => rng.step(lo, hi, unit);
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

// ---------------------------------------------------------------- c1: purpose and place of the account

const purposePairs: (() => TfPair)[] = [
  () => ({
    yes: 'The main object of a Manufacturing Account is to find the cost of the finished goods produced.',
    no: 'The main object of a Manufacturing Account is to find the gross profit on the goods sold.',
    reason: 'A Manufacturing Account finds the cost of the finished goods made, to judge how cost-effective manufacture is; gross profit is found in the Trading Account.',
    doubt: 'Thought the account finds a profit.',
    accepted: 'Accepted gross profit as the result of the Manufacturing Account.',
    why: 'Gross profit is the balance of the Trading Account.',
    working: 'Manufacturing Account: cost of finished goods. Trading Account: gross profit.',
  }),
  () => ({
    yes: 'Where a manufacturer prepares a Manufacturing Account, it does so in addition to the Trading Account, the Profit and Loss Account and the Balance Sheet.',
    no: 'A business that only buys and resells goods must prepare a Manufacturing Account before its Trading Account.',
    reason: 'A Manufacturing Account belongs to an entity that makes goods; one that only buys and resells has no cost of manufacture to find.',
    doubt: 'Thought the Manufacturing Account replaces another statement.',
    accepted: 'Accepted that a business that makes nothing needs a Manufacturing Account.',
    why: 'The account exists to find a cost of making goods.',
    working: 'Only entities engaged in manufacture prepare it, in addition to the usual statements.',
  }),
  () => ({
    yes: 'Transferring output to the Trading Account at market price makes the Manufacturing Account show a profit or loss on manufacture.',
    no: 'Transferring output to the Trading Account at market price leaves the Manufacturing Account with no profit or loss on manufacture.',
    reason: 'At market price the output is credited above or below its cost, so the Manufacturing Account has a balance, the profit or loss on manufacture.',
    doubt: 'Thought every Manufacturing Account closes without a balance.',
    accepted: 'Accepted that the account balances exactly at any transfer value.',
    why: 'Only a transfer at cost leaves no profit or loss in the account.',
    working: 'Credit at market price less cost of production gives the profit or loss on manufacture.',
  }),
  () => ({
    yes: 'A Manufacturing Account helps to reconcile the financial books with the cost records.',
    no: 'A Manufacturing Account cannot be used to compare manufacturing operations of one period with another.',
    reason: 'By setting out the elements of factory cost, the account helps reconcile the financial books with the cost records and compare operations from period to period.',
    doubt: 'Thought the account has no use beyond finding one figure.',
    accepted: 'Accepted that the account cannot serve for comparison.',
    why: 'Its detail of factory cost is what makes reconciliation and comparison possible.',
    working: 'Detail of factory cost serves reconciliation and comparison between periods.',
  }),
  () => ({
    yes: 'In present practice the items of a Manufacturing Account are shown in the Trading Account of a non-corporate entity rather than in a separate account.',
    no: 'In present practice every manufacturing company publishes a separate Manufacturing Account in its final accounts.',
    reason: 'Entities now seldom publish a separate Manufacturing Account; its items appear in the Trading Account of a non-corporate entity or in the statement of profit and loss of a company.',
    doubt: 'Thought the separate account is always published.',
    accepted: 'Took a working account for a published statement.',
    why: 'The items are still there, but within the Trading Account or the statement of profit and loss.',
    working: 'Non-corporate entity: Trading Account. Company: statement of profit and loss.',
  }),
];

export const tfPurposeTemplate = tfTemplate({
  id: 'A12.tf-manufacturing-account-purpose',
  conceptId: 'c1',
  difficulty: 'easy',
  pairs: purposePairs,
  hints: ['What is the account for, and which businesses have a use for it?'],
  judge: [
    [/object of a Manufacturing Account is to find the cost/, true],
    [/object of a Manufacturing Account is to find the gross profit/, false],
    [/in addition to the Trading Account/, true],
    [/only buys and resells goods must prepare/, false],
    [/makes the Manufacturing Account show a profit or loss/, true],
    [/leaves the Manufacturing Account with no profit or loss/, false],
    [/helps to reconcile/, true],
    [/cannot be used to compare/, false],
    [/shown in the Trading Account of a non-corporate/, true],
    [/every manufacturing company publishes/, false],
  ],
});

// ---------------------------------------------------------------- c4: direct or overhead

const overheadPairs: (() => TfPair)[] = [
  () => ({
    yes: 'Royalty payable on each unit produced is a direct manufacturing expense.',
    no: 'Royalty payable on each unit produced is a factory overhead.',
    reason: 'Royalty based on units produced varies directly with production and can be traced to the product, so it is a direct manufacturing expense.',
    doubt: 'Thought only materials and wages can be direct.',
    accepted: 'Treated a cost traced to each unit as an overhead.',
    why: 'A direct expense is a cost other than material or wages incurred for a specific product.',
    working: 'Based on units produced, so it is traced to the product: direct.',
  }),
  () => ({
    yes: 'Depreciation of the factory shed is an indirect manufacturing expense.',
    no: 'Depreciation of the factory shed is a direct manufacturing expense.',
    reason: 'Depreciation of the factory shed cannot be linked to the units produced, so it is an indirect expense, part of the factory overheads.',
    doubt: 'Thought every factory cost is direct.',
    accepted: 'Treated every factory cost as direct.',
    why: 'Direct means traced to the units made, not merely incurred in the factory.',
    working: 'It cannot be linked to units produced: indirect.',
  }),
  () => ({
    yes: 'Repair stores, maintenance wages and depreciation of plant are all part of the factory overheads.',
    no: 'Raw materials consumed and direct wages are part of the factory overheads.',
    reason: 'Overhead is the total of indirect material, indirect wages and indirect expenses; the direct items make up the prime cost.',
    doubt: 'Thought overheads cover expenses alone.',
    accepted: 'Mixed up overheads with prime cost.',
    why: 'The direct items add up to the prime cost.',
    working: 'Direct items: prime cost. Indirect items: overheads.',
  }),
  () => ({
    yes: 'Stores used for repairing machines are indirect material.',
    no: 'Stores used for repairing machines are direct material.',
    reason: 'Stores for repair and maintenance cannot be linked with the units produced, so they are indirect material and part of the overheads.',
    doubt: 'Thought all material is direct.',
    accepted: 'Treated every material as direct.',
    why: 'Material is direct only when it can be linked with the units produced.',
    working: 'Used on the machines, not in the product: indirect.',
  }),
];

export const tfOverheadTemplate = tfTemplate({
  id: 'A12.tf-direct-or-overhead',
  conceptId: 'c4',
  difficulty: 'easy',
  pairs: overheadPairs,
  hints: ['Can the cost be traced to the units produced?'],
  conventions: [DIRECT_MEANS],
  judge: [
    [/unit produced is a direct manufacturing expense/, true],
    [/unit produced is a factory overhead/, false],
    [/shed is an indirect manufacturing expense/, true],
    [/shed is a direct manufacturing expense/, false],
    [/all part of the factory overheads/, true],
    [/direct wages are part of the factory overheads/, false],
    [/machines are indirect material/, true],
    [/machines are direct material/, false],
  ],
});

// ---------------------------------------------------------------- c5: work-in-progress and stocks

const wipPairs: ((rng: Rng) => TfPair)[] = [
  () => ({
    yes: 'Opening work-in-progress is debited and closing work-in-progress credited in the Manufacturing Account.',
    no: 'Opening work-in-progress is credited and closing work-in-progress debited in the Manufacturing Account.',
    reason: 'Opening work-in-progress is a cost brought into the year, and closing work-in-progress is a cost carried out of it, so they go on the debit and credit sides.',
    doubt: 'Thought work-in-progress is shown only in the Balance Sheet.',
    accepted: 'Swapped the two sides.',
    why: 'Stocks at the start are costs of the year; stocks at the end are carried forward.',
    working: 'Same logic as opening and closing stock in a Trading Account.',
  }),
  () => ({
    yes: 'The closing stock of raw materials is dealt with in the Manufacturing Account and not in the Trading Account.',
    no: 'The closing stock of raw materials is credited to the Trading Account of a manufacturer.',
    reason: 'A manufacturer’s Trading Account deals only in finished goods; raw materials are adjusted in the Manufacturing Account.',
    doubt: 'Thought all closing stocks go to the Trading Account.',
    accepted: 'Took all closing stocks to the Trading Account.',
    why: 'Raw materials and work-in-progress belong to the Manufacturing Account.',
    working: 'Raw materials enter raw materials consumed.',
  }),
  (rng) => {
    const x = rupees(amount(rng, 5000, 40000));
    return {
      yes: `If closing work-in-progress is understated by ${x}, the net profit of the year is understated by ${x}.`,
      no: `If closing work-in-progress is understated by ${x}, the net profit of the year is overstated by ${x}.`,
      reason: 'A lower closing work-in-progress leaves more cost in the year’s cost of production, so the net profit falls by the same amount.',
      doubt: 'Thought work-in-progress does not touch profit.',
      accepted: 'Took the effect in the wrong direction.',
      why: 'Closing work-in-progress is a credit; a smaller credit means a higher cost.',
      working: 'Closing work-in-progress down, cost of production up, net profit down.',
    };
  },
];

export const tfWipTemplate = tfTemplate({
  id: 'A12.tf-work-in-progress',
  conceptId: 'c5',
  difficulty: 'medium',
  pairs: wipPairs.map((f) => (_m, rng) => f(rng)),
  hints: ['Is the item a cost coming into the year or going out of it?'],
  conventions: ['Other figures, including the stock of finished goods, are not affected.'],
  judge: [
    [/Opening work-in-progress is debited/, true],
    [/Opening work-in-progress is credited/, false],
    [/raw materials is dealt with in the Manufacturing Account/, true],
    [/raw materials is credited to the Trading Account/, false],
    [/net profit of the year is understated/, true],
    [/net profit of the year is overstated/, false],
  ],
});

// ---------------------------------------------------------------- c6: by-products

const byProductPairs: ((byProduct: string) => TfPair)[] = [
  (b) => ({
    yes: `A value can be placed on the by-product ${b} even though its cost cannot be separately identified.`,
    no: `Because its cost cannot be separately identified, the by-product ${b} is given no value in the accounts.`,
    reason: 'A by-product whose cost cannot be found is generally valued at net realisable value, which needs no cost figure.',
    doubt: 'Thought a value needs a known cost.',
    accepted: 'Thought a value needs a known cost.',
    why: 'Net realisable value comes from the selling price, not from the cost.',
    working: 'No separate cost, so net realisable value alone is used.',
  }),
  (b) => ({
    yes: `The value of the by-product ${b} is credited to the Manufacturing Account, reducing the cost of the main product.`,
    no: `The value of the by-product ${b} is debited to the Manufacturing Account, adding to the cost of the main product.`,
    reason: 'A by-product comes from the same materials and process, so its value is credited to the Manufacturing Account and reduces the cost of the main product.',
    doubt: 'Thought it must be shown elsewhere.',
    accepted: 'Took the value to the wrong side.',
    why: 'What the by-product brings in reduces the cost of the main product.',
    working: 'Credit side of the Manufacturing Account.',
  }),
  (b) => ({
    yes: `No additional expenses are incurred to obtain ${b}: it arises from the same process and the same raw materials as the main product.`,
    no: `A separate process with separate raw materials is set up to obtain the by-product ${b}.`,
    reason: 'A by-product comes from the raw materials and process of the main product, without any additional expenses being incurred.',
    doubt: 'Thought a saleable product must have its own process.',
    accepted: 'Treated the by-product as a second main product.',
    why: 'Its production is not consciously undertaken; it results from making the main product.',
    working: 'Same materials, same process, no added expense.',
  }),
];

const BY_PRODUCTS = ['rice bran', 'wheat bran', 'oil cake', 'sawdust', 'cotton seed', 'coir pith'];

export const tfByProductTemplate = tfTemplate({
  id: 'A12.tf-by-products',
  conceptId: 'c6',
  difficulty: 'medium',
  pairs: byProductPairs.map((f) => (_m, rng) => f(rng.pick(BY_PRODUCTS))),
  hints: ['Does the by-product have a cost of its own?', 'Is its value a cost or a recovery?'],
  conventions: [BY_PRODUCT_CREDIT],
  judge: [
    [/A value can be placed/, true],
    [/is given no value/, false],
    [/credited to the Manufacturing Account, reducing/, true],
    [/debited to the Manufacturing Account, adding/, false],
    [/No additional expenses are incurred/, true],
    [/separate process with separate raw materials/, false],
  ],
});

// ---------------------------------------------------------------- multiple choice

export const mcqRawTemplate: Template<McqQuestion> = {
  ...meta('A12.mcq-raw-materials-consumed', 'c2', 'mcq', 'medium', 1),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const b = rng.step(300000, 1500000, 10000);
    const pct = (lo: number, hi: number) => roundToUnit((b * rng.int(lo, hi)) / 100, 100);
    const os = pct(10, 20);
    const cs = pct(10, 20) + 700;
    const ret = pct(1, 3);
    const car = pct(1, 3) + 300;
    const fg = pct(8, 14) + 1100;
    const raw = os + b - ret - cs;
    return mcqBody(rng, {
      prompt: rich(`What are the raw materials consumed by ${m.firm} in the year ended ${yearEnd(y)}?`, [
        costTable([[LB.osRaw, os], [LB.purchases, b], [LB.returns, ret], [LB.csRaw, cs], [LB.carriage, car], ['Closing stock of finished goods', fg]]),
      ]),
      conventions: [FY_END, CARRIAGE_DIRECT],
      hints: ['Only raw materials figures come into this.', 'Carriage is a direct expense here.'],
      working: [{ title: 'Raw materials consumed', text: `${rupees(os)} + ${rupees(b)} - ${rupees(ret)} - ${rupees(cs)} = ${rupees(raw)}` }],
      explanation: `Opening stock plus net purchases less closing stock of raw materials: ${rupees(raw)}.`,
      correct: rupees(raw),
      errors: [
        err(rupees(raw + car), 'Included the carriage on purchases.', 'In this question carriage is shown as a direct expense.', true),
        err(rupees(raw + cs), 'Did not deduct the closing stock of raw materials.', 'Materials still in the store were not used.'),
        err(rupees(raw + ret), 'Did not deduct the returns.', 'Materials sent back never entered production.'),
        err(rupees(raw - fg), 'Deducted the closing stock of finished goods.', 'Finished goods are dealt with in the Trading Account.'),
      ],
    });
  },
  verify(q) {
    const want = rupees(costsFromTable(rowsOf(q).filter((r) => r[0] !== LB.carriage)).raw);
    return answerText(q) === want && q.errors.some((e) => e.key === true);
  },
};

const DIRECT_ITEMS = ['Royalty based on units produced', 'Hire of plant at a rate per unit produced'];
const OVERHEAD_ITEMS = ['Depreciation of factory shed', 'Insurance of plant and machinery', 'Wages of maintenance staff', 'Fuel and lubricating oil for machinery maintenance'];

export const mcqDirectOverheadTemplate: Template<McqQuestion> = {
  ...meta('A12.mcq-direct-or-overhead', 'c3', 'mcq', 'easy', 1),
  generate(rng) {
    const m = pickMaker(rng);
    const askDirect = rng.bool();
    const correct = rng.pick(askDirect ? DIRECT_ITEMS : OVERHEAD_ITEMS);
    const direct = 'A cost traced to the units made is a direct cost, not an overhead.';
    const overhead = 'A cost that cannot be linked to the units made is an overhead.';
    const errors = askDirect
      ? rng.shuffle(OVERHEAD_ITEMS).slice(0, 3).map((t, i) => err(t, `Took ${lowerFirst(t)} for a direct expense.`, overhead, i === 0 ? true : undefined))
      : [
          err(DIRECT_ITEMS[0] as string, 'Took a cost based on units for an overhead.', direct, true),
          err('Wages of workers shaping the product', 'Took direct wages for an overhead.', direct),
          err('Carriage outwards on goods sold', 'Took a selling expense for a factory cost.', 'Carriage outwards belongs to the Profit and Loss Account.'),
        ];
    return mcqBody(rng, {
      prompt: rich(`In the factory of ${m.firm}, which of these is ${askDirect ? 'a direct manufacturing expense' : 'a factory overhead'}?`),
      conventions: [askDirect ? DIRECT_MEANS : ROYALTY_DIRECT],
      hints: ['Can the cost be traced to each unit produced?'],
      working: [{ title: 'Classify', text: `${correct}: ${askDirect ? 'it varies directly with units produced.' : 'it cannot be linked with the units produced.'}` }],
      explanation: askDirect ? `${correct} varies directly with production, so it is a direct manufacturing expense.` : `${correct} cannot be linked with the units produced, so it is a factory overhead.`,
      correct,
      errors,
    });
  },
  verify(q) {
    const list = /direct manufacturing expense/.test(q.prompt.text) ? DIRECT_ITEMS : OVERHEAD_ITEMS;
    const others = q.options.filter((o) => o.id !== q.answer).map((o) => o.text);
    return list.includes(answerText(q)) && others.every((t) => !list.includes(t)) && q.errors.some((e) => e.key === true);
  },
};

const PLACES = {
  mfgDr: 'Debit side of the Manufacturing Account',
  mfgCr: 'Credit side of the Manufacturing Account',
  tradingCr: 'Credit side of the Trading Account',
  plDr: 'Debit side of the Profit and Loss Account',
};

const PLACE_ITEMS: [string, string][] = [
  ['Depreciation of plant and machinery', PLACES.mfgDr],
  ['Outstanding factory rent, added to factory rent', PLACES.mfgDr],
  ['Sale of scrap', PLACES.mfgCr],
  ['Closing work-in-progress', PLACES.mfgCr],
  ['Closing stock of finished goods', PLACES.tradingCr],
  ['Sales of finished goods', PLACES.tradingCr],
  ['Provision for doubtful debts', PLACES.plDr],
  ['Depreciation of office furniture', PLACES.plDr],
];

const PLACE_WHY: Record<string, string> = {
  [PLACES.mfgDr]: 'It is a cost of the factory, so it is debited to the Manufacturing Account.',
  [PLACES.mfgCr]: 'It reduces the cost of manufacture, so it is credited to the Manufacturing Account.',
  [PLACES.tradingCr]: 'The Trading Account deals in finished goods.',
  [PLACES.plDr]: 'It is an office or selling charge, not a cost of the factory.',
};

export const mcqWhereTemplate: Template<McqQuestion> = {
  ...meta('A12.mcq-where-it-goes', 'c4', 'mcq', 'easy', 1),
  generate(rng) {
    const m = pickMaker(rng);
    const [item, place] = rng.pick(PLACE_ITEMS);
    const near = place === PLACES.mfgDr ? PLACES.plDr : place === PLACES.plDr ? PLACES.mfgDr : place === PLACES.mfgCr ? PLACES.tradingCr : PLACES.mfgCr;
    return mcqBody(rng, {
      prompt: rich(`Where does this item appear in the final accounts of ${m.firm}, which transfers its output at cost?\n\n${item}`),
      conventions: [creditConvention({ ...m, scrap: true })],
      hints: ['Is it a cost of the factory, a finished goods item, or an office or selling item?'],
      working: [{ title: 'Place the item', text: `${item}: ${lowerFirst(place)}.` }],
      explanation: `${item} goes on the ${lowerFirst(place)}. ${PLACE_WHY[place] ?? ''}`,
      correct: place,
      errors: Object.values(PLACES)
        .filter((p) => p !== place)
        .map((p) => err(p, `Placed it on the ${lowerFirst(p)}.`, PLACE_WHY[place] ?? '', p === near ? true : undefined)),
    });
  },
  verify(q) {
    const hit = PLACE_ITEMS.find(([item]) => q.prompt.text.endsWith(item));
    return hit !== undefined && answerText(q) === hit[1] && q.errors.some((e) => e.key === true);
  },
};

export const mcqByProductTemplate: Template<McqQuestion> = {
  ...meta('A12.mcq-by-product-value', 'c6', 'mcq', 'medium', 1),
  generate(rng) {
    let m = pickMaker(rng);
    while (m.scrap) m = pickMaker(rng);
    const y = pickYear(rng);
    const before = rng.step(800000, 3000000, 10000);
    const sale = rng.step(30000, 90000, 1000);
    const selling = rng.step(2000, 9000, 500);
    const nrv = sale - selling;
    const ans = before - nrv;
    return mcqBody(rng, {
      prompt: rich(`The Manufacturing Account of ${m.firm} for the year ended ${yearEnd(y)} shows costs of ${rupees(before)} before any credit for ${m.byProduct}, after adjusting work-in-progress. The ${m.byProduct} of the year can be sold for ${rupees(sale)}, and selling it costs ${rupees(selling)}. What is the cost of production of the ${m.goods}?`),
      conventions: [FY_END, BY_PRODUCT_CREDIT, 'Net realisable value = selling price - cost of selling.'],
      hints: ['Find the net realisable value first.', 'It is taken off the cost.'],
      working: [
        { title: 'Net realisable value', text: `${rupees(sale)} - ${rupees(selling)} = ${rupees(nrv)}` },
        { title: 'Cost of production', text: `${rupees(before)} - ${rupees(nrv)} = ${rupees(ans)}` },
      ],
      explanation: `The ${m.byProduct} is credited at ${rupees(nrv)}, so the cost of production is ${rupees(ans)}.`,
      correct: rupees(ans),
      errors: [
        err(rupees(before), `Gave no credit for the ${m.byProduct}.`, 'Here its value is credited to the Manufacturing Account.', true),
        err(rupees(before - sale), 'Credited the selling price.', 'The credit is net realisable value, after the cost of selling.'),
        err(rupees(before + nrv), `Added the ${m.byProduct} to the cost.`, 'Its value reduces the cost of the main product.'),
      ],
    });
  },
  verify(q) {
    const [before, sale, selling] = rupeesIn(q.prompt.text) as [number, number, number];
    return answerText(q) === rupees(before - sale + selling) && q.errors.some((e) => e.key === true);
  },
};

type Dir = 'understated' | 'overstated';
const opposite = (d: Dir): Dir => (d === 'understated' ? 'overstated' : 'understated');

export const mcqWipEffectTemplate: Template<McqQuestion> = {
  ...meta('A12.mcq-work-in-progress-error', 'c5', 'mcq', 'medium', 1),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const x = rupees(amount(rng, 5000, 60000));
    const wip = rng.pick(['closing', 'opening'] as const);
    const err0: Dir = rng.pick(['understated', 'overstated'] as const);
    // Closing work-in-progress moves the cost the other way; opening moves it the same way.
    const cost: Dir = wip === 'closing' ? opposite(err0) : err0;
    const profit = opposite(cost);
    const say = (c: Dir, p: Dir) => `Cost of production ${c} by ${x}; net profit ${p} by ${x}`;
    return mcqBody(rng, {
      prompt: rich(`While preparing the accounts of ${m.firm} for the year ended ${yearEnd(y)}, ${wip} work-in-progress was ${err0} by ${x}. What is the effect on the accounts of that year?`),
      conventions: [FY_END, AT_COST, 'The stocks of finished goods are correct, and no other figure is affected.'],
      hints: [`Which side of the Manufacturing Account is ${wip} work-in-progress on?`, 'Cost and profit always move in opposite directions.'],
      working: [{ title: 'Trace it', text: `${wip === 'closing' ? 'Closing work-in-progress is a credit' : 'Opening work-in-progress is a debit'}, so the cost of production is ${cost}, and the net profit is ${profit}.` }],
      explanation: `Cost of production ${cost} by ${x}, and so net profit ${profit} by ${x}.`,
      correct: say(cost, profit),
      errors: [
        err(say(profit, cost), 'Took the effect in the wrong direction.', `${wip === 'closing' ? 'Closing work-in-progress is credited' : 'Opening work-in-progress is debited'}, which fixes the direction.`, true),
        err(`Cost of production unchanged; net profit ${profit} by ${x}`, 'Thought the cost of production is not touched.', 'Work-in-progress is part of the Manufacturing Account.'),
        err(`Cost of production ${cost} by ${x}; net profit unchanged`, 'Thought the net profit is not touched.', 'A change in the cost of production carries through to the profit.'),
      ],
    });
  },
  verify(q) {
    const hit = /(closing|opening) work-in-progress was (understated|overstated) by/.exec(q.prompt.text);
    if (hit === null) return false;
    const up = (hit[1] === 'closing') === (hit[2] === 'understated');
    const want = up ? /^Cost of production overstated .* net profit understated/ : /^Cost of production understated .* net profit overstated/;
    return want.test(answerText(q)) && q.errors.some((e) => e.key === true);
  },
};

const QUANTITY_ITEMS: [string, string][] = [
  ['the quantity of raw materials in stock at the start and the end of the year', 'Manufacturing Account'],
  ['the quantity of raw materials purchased', 'Manufacturing Account'],
  ['the quantity of finished goods sold', 'Trading Account'],
  ['the opening and closing quantities of finished goods', 'Trading Account'],
];

export const mcqQuantityTemplate: Template<McqQuestion> = {
  ...meta('A12.mcq-quantity-columns', 'c7', 'mcq', 'medium', 1),
  generate(rng) {
    const m = pickMaker(rng);
    if (rng.bool()) {
      const [item, place] = rng.pick(QUANTITY_ITEMS);
      const other = place === 'Trading Account' ? 'Manufacturing Account' : 'Trading Account';
      return mcqBody(rng, {
        prompt: rich(`${m.firm} keeps quantity columns in its accounts. Which account shows ${item}?`),
        conventions: [],
        hints: ['Raw materials stay on the factory side; finished goods sold and in stock are for the Trading Account.'],
        working: [{ title: 'Place it', text: `${place}.` }],
        explanation: `The ${place} shows ${item}. The Trading Account shows no quantity of raw materials or work-in-progress.`,
        correct: place,
        errors: [
          err(other, 'Took it to the other account.', 'The Manufacturing Account holds raw materials; the Trading Account holds finished goods sold and in stock.', true),
          err('Profit and Loss Account', 'Took it below the gross profit.', 'The Profit and Loss Account has no quantity columns.'),
          err('Balance Sheet', 'Treated it as a closing position.', 'Quantities are kept beside the Manufacturing and Trading Accounts.'),
        ],
      });
    }
    const open = rng.step(500, 3000, 100);
    const made = rng.step(8000, 40000, 500);
    const close = rng.step(600, 3100, 100);
    const sold = open + made - close;
    return mcqBody(rng, {
      prompt: rich(`${m.firm} had ${units(open, m.unit)} of finished goods on 1 April, produced ${units(made, m.unit)} in the year and held ${units(close, m.unit)} on 31 March. How many units were sold?`),
      conventions: [],
      hints: ['Opening units + units produced - closing units.'],
      working: [{ title: 'Units sold', text: `${count(open)} + ${count(made)} - ${count(close)} = ${count(sold)}` }],
      explanation: `The quantity columns of the Trading Account balance: ${count(sold)} units were sold.`,
      correct: units(sold, m.unit),
      errors: [
        err(units(made, m.unit), 'Took units produced as units sold.', 'Stocks at the start and the end change the units sold.', true),
        err(units(open + made, m.unit), 'Did not deduct the closing units.', 'Units still in hand were not sold.'),
        err(units(made - close, m.unit), 'Left out the opening units.', 'Opening stock was available for sale.'),
      ],
    });
  },
  verify(q) {
    const nums = /had ([\d,]+) .* produced ([\d,]+) .* held ([\d,]+) /.exec(q.prompt.text);
    if (nums !== null) {
      const [o, p, c] = [nums[1], nums[2], nums[3]].map((x) => Number((x ?? '').replace(/,/g, ''))) as [number, number, number];
      return answerText(q).startsWith(`${count(o + p - c)} `) && q.errors.some((e) => e.key === true);
    }
    const hit = QUANTITY_ITEMS.find(([item]) => q.prompt.text.includes(item));
    return hit !== undefined && answerText(q) === hit[1] && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- entries

export const entryScrapTemplate: Template<EntryQuestion> = {
  ...meta('A12.entry-close-sale-of-scrap', 'c6', 'entry', 'easy', 2),
  generate(rng) {
    let m = pickMaker(rng);
    while (!m.scrap) m = pickMaker(rng);
    const y = pickYear(rng);
    const x = amount(rng, 8000, 90000);
    const SCRAP = 'Sale of Scrap A/c';
    const MFG = 'Manufacturing A/c';
    const PL = 'Profit and Loss A/c';
    const TR = 'Trading A/c';
    return entryBody(rng, {
      prompt: rich(`${m.firm} sold ${m.byProduct} for ${rupees(x)} during the year ended ${yearEnd(y)}, and the amount stands in the Sale of Scrap Account. Pass the closing entry.`),
      conventions: [FY_END, SCRAP_CREDIT],
      hints: ['The account being closed has a credit balance.', 'Which account does the scrap reduce?'],
      working: [{ title: 'Entry', text: `${SCRAP} Dr ${rupees(x)}; ${MFG} Cr ${rupees(x)}` }],
      explanation: `The credit balance of Sale of Scrap is transferred to the Manufacturing Account, which reduces the cost of production by ${rupees(x)}.`,
      answer: [line(SCRAP, 'dr', x), line(MFG, 'cr', x)],
      narration: 'Being sale of scrap transferred to the Manufacturing Account.',
      distractors: [PL, TR],
      errors: [
        err([line(SCRAP, 'dr', x), line(PL, 'cr', x)], 'Credited the Profit and Loss Account.', 'Here sale of scrap reduces the cost of manufacture.', true),
        err([line(MFG, 'dr', x), line(SCRAP, 'cr', x)], 'Reversed the entry.', 'The account being closed is debited with its credit balance.'),
        err([line(SCRAP, 'dr', x), line(TR, 'cr', x)], 'Credited the Trading Account.', 'The Trading Account deals in finished goods.'),
      ],
    });
  },
  verify(q) {
    const x = rupeesIn(q.prompt.text)[0] ?? NaN;
    return entryOk(q, [line('Sale of Scrap A/c', 'dr', x), line('Manufacturing A/c', 'cr', x)]);
  },
};

export const entryTransferTemplate: Template<EntryQuestion> = {
  ...meta('A12.entry-transfer-of-output', 'c8', 'entry', 'medium', 2),
  generate(rng) {
    const m = pickMaker(rng);
    const y = pickYear(rng);
    const cop = rng.step(800000, 3000000, 10000);
    const mv = cop + rng.step(60000, 300000, 5000);
    const MFG = 'Manufacturing A/c';
    const TR = 'Trading A/c';
    const PL = 'Profit and Loss A/c';
    const FIG = `Cost of production ${rupees(cop)}; market price of the output ${rupees(mv)}.`;
    const which = rng.int(0, 2);
    const close = 'The account is closed by this entry.';
    if (which === 2) {
      const p = mv - cop;
      return entryBody(rng, {
        prompt: rich(`${m.firm} has credited the Manufacturing Account with its output at market price and debited the Trading Account for the year ended ${yearEnd(y)}. ${FIG} Pass the entry that closes the Manufacturing Account.`),
        conventions: [FY_END, AT_MARKET, close],
        hints: ['Find the profit on manufacture.', 'A profit is carried to the Profit and Loss Account.'],
        working: [{ title: 'Profit on manufacture', text: `${rupees(mv)} - ${rupees(cop)} = ${rupees(p)}` }],
        explanation: `The Manufacturing Account has a credit balance of ${rupees(p)}, the profit on manufacture, carried to the Profit and Loss Account.`,
        answer: [line(MFG, 'dr', p), line(PL, 'cr', p)],
        narration: 'Being profit on manufacture transferred.',
        distractors: [TR],
        errors: [
          err([line(MFG, 'dr', p), line(TR, 'cr', p)], 'Credited the Trading Account.', 'The profit on manufacture goes to the Profit and Loss Account, not the Trading Account.', true),
          err([line(PL, 'dr', p), line(MFG, 'cr', p)], 'Reversed the entry.', 'A credit balance is closed by a debit.'),
          err([line(MFG, 'dr', mv), line(PL, 'cr', mv)], 'Carried the whole market value.', 'Only the excess over cost is a profit.'),
        ],
      });
    }
    const atMarket = which === 1;
    const x = atMarket ? mv : cop;
    const y2 = atMarket ? cop : mv;
    return entryBody(rng, {
      prompt: rich(`${FIG} Pass the entry of ${m.firm} transferring the output of the year ended ${yearEnd(y)} from the Manufacturing Account to the Trading Account.`),
      conventions: [FY_END, atMarket ? AT_MARKET : AT_COST],
      hints: ['The Trading Account receives the goods.', 'Which value does the question fix?'],
      working: [{ title: 'Entry', text: `${TR} Dr ${rupees(x)}; ${MFG} Cr ${rupees(x)}` }],
      explanation: `The Trading Account is debited and the Manufacturing Account credited with ${rupees(x)}.`,
      answer: [line(TR, 'dr', x), line(MFG, 'cr', x)],
      narration: 'Being output transferred to the Trading Account.',
      distractors: [PL],
      errors: [
        err([line(TR, 'dr', y2), line(MFG, 'cr', y2)], 'Used the other value.', `The question fixes the transfer at ${atMarket ? 'market price' : 'cost of production'}.`, true),
        err([line(MFG, 'dr', x), line(TR, 'cr', x)], 'Reversed the entry.', 'The Trading Account receives the goods, so it is debited.'),
        err([line(PL, 'dr', x), line(MFG, 'cr', x)], 'Debited the Profit and Loss Account.', 'Finished goods pass through the Trading Account.'),
      ],
    });
  },
  verify(q) {
    const [cop, mv] = rupeesIn(q.prompt.text) as [number, number];
    if (/closes the Manufacturing Account/.test(q.prompt.text)) return entryOk(q, [line('Manufacturing A/c', 'dr', mv - cop), line('Profit and Loss A/c', 'cr', mv - cop)]);
    const x = q.conventions.includes(AT_MARKET) ? mv : cop;
    return entryOk(q, [line('Trading A/c', 'dr', x), line('Manufacturing A/c', 'cr', x)]);
  },
};

// ---------------------------------------------------------------- long answers

export const longPurposeTemplate = longTemplate({
  id: 'A12.long-purpose-of-manufacturing-account',
  conceptId: 'c1',
  difficulty: 'easy',
  prompts: [
    (m) => `${m.owner} of ${m.firm} asks why a Manufacturing Account is drawn up at all. Give four uses of the account.`,
    (m) => `State four purposes served by the Manufacturing Account of ${m.firm}.`,
  ],
  steps: [
    'It shows the total cost of the finished goods made and sets out each element of that cost.',
    'It gives the detail of factory cost, which helps reconcile the financial books with the cost records.',
    'It is a basis for comparing manufacturing operations from period to period.',
    'If output is transferred at market price it shows the profit or loss on manufacture, and it can also help to fix a production-linked bonus.',
  ],
  checks: [/total cost/, /reconcile/, /comparing/, /market price/],
  hints: ['Think of cost, of records, of other periods, and of the transfer value.'],
  working: 'Four uses, one line each: cost, reconciliation, comparison, profit on manufacture or bonus.',
  explanation: 'The account shows what the goods cost to make, ties the books to the cost records, allows comparison, and at market price shows what the factory earns.',
});

export const longDirectIndirectTemplate = longTemplate({
  id: 'A12.long-direct-vs-indirect-expenses',
  conceptId: 'c4',
  difficulty: 'medium',
  prompts: [
    (m) => `The accountant of ${m.firm} has one list holding royalty on each unit produced, plant hire at a rate per unit produced, repair stores, maintenance wages and depreciation of the factory shed. State the test for dividing the list, divide it, and say which cost figure each group joins.`,
    (m) => `${m.owner} has been told that a factory’s expenses fall into two groups. Using royalty on each unit produced, plant hire at a rate per unit produced, repair stores, maintenance wages and depreciation of the factory shed, explain the test, place each item and say which cost figure each group joins.`,
  ],
  steps: [
    'The test: a direct expense is a cost, other than material or wages, incurred for a specific product; a cost that cannot be linked directly with the units produced is indirect.',
    'Royalty and plant hire are direct, because they are based on units produced and vary directly with production.',
    'Repair stores are indirect material, maintenance wages are indirect wages and depreciation of the shed is an indirect expense; together these are overheads.',
    'Direct expenses join prime cost; overheads are added to prime cost to reach factory cost.',
  ],
  checks: [/specific product/, /Royalty/, /indirect material/, /factory cost/],
  hints: ['Can the cost be traced to the units made?', 'Place each item, then name the total it joins.'],
  working: 'The test, the direct items, the indirect items, then the cost figure for each group.',
  explanation: 'A direct expense is traced to the product and adds to prime cost; an overhead cannot be and adds to factory cost.',
});

export const longByProductsTemplate = longTemplate({
  id: 'A12.long-by-products',
  conceptId: 'c6',
  difficulty: 'medium',
  prompts: [
    (m) => `The accountant of ${m.firm} shows the value of ${m.byProduct} as miscellaneous income. Advise ${m.owner}: what kind of output is it, how is it valued, and where should the credit go?`,
    (m) => `${m.owner} asks why ${m.byProduct}, obtained while making ${m.goods}, should not be shown as miscellaneous income. Reply, covering what such an output is, its value, and where the credit should go.`,
  ],
  steps: [
    'A by-product is a secondary product from the same raw materials and the same process as the main product, without additional expense.',
    'Its value is usually small compared with the main product, and its cost usually cannot be found separately.',
    'It is generally valued at net realisable value when its cost cannot be separately identified.',
    'Its value is credited to the Manufacturing Account, reducing the cost of the main product, rather than treated as miscellaneous income.',
  ],
  checks: [/same raw materials/, /small/, /net realisable value/, /credited to the Manufacturing Account/],
  hints: ['What is it, what is it worth, and where does the value go?'],
  working: 'What it is, its size, its valuation, where the credit goes.',
  explanation: 'The value recovered from a by-product reduces the cost of the main product.',
});

export const theoryTemplates: Template[] = [
  tfPurposeTemplate,
  tfOverheadTemplate,
  tfWipTemplate,
  tfByProductTemplate,
  mcqRawTemplate,
  mcqDirectOverheadTemplate,
  mcqWhereTemplate,
  mcqByProductTemplate,
  mcqWipEffectTemplate,
  mcqQuantityTemplate,
  entryScrapTemplate,
  entryTransferTemplate,
  longPurposeTemplate,
  longDirectIndirectTemplate,
  longByProductsTemplate,
];
