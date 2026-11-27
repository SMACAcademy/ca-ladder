/**
 * E13 product-side templates: the value-added method (c3), the expenditure method (c5) and what
 * enters national income at all (c6). Each verify reads the printed tables and rebuilds the figure
 * by another grouping (stage by stage, firm by firm, or item by item).
 */
import type { McqQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { gdpMpByExpenditure, gvaMp } from './E13.math';
import {
  CRORE,
  CRORE_YEAR,
  LAKH,
  LAKH_YEAR,
  L,
  NFIA_RULE,
  NIT_RULE,
  NI_IS_NNP_FC,
  aggregateMcq,
  amount,
  amt,
  correctText,
  count,
  crore,
  economy,
  err,
  itemsOf,
  lakh,
  mcqMeta,
  numericMcq,
  readNumber,
  share,
  shows,
  statementOf,
  sumLine,
  textMcq,
  tfTemplate,
  withRetries,
  type McqBody,
  type TfItem,
} from './E13.shared';

const FIRMS = [
  'Kaveri Textiles', 'Narmada Steel Rolling', 'Sahyadri Foods', 'Malabar Spices', 'Deccan Castings', 'Ganga Paper Mills',
  'Konark Packaging', 'Godavari Agro Mills', 'Thar Solar Panels', 'Vindhya Cement Works',
] as const;

const VALUE_ADDED_RULE = 'Gross value added at market prices = value of output − intermediate consumption, where value of output = sales + (closing stock − opening stock).';

// ---------------------------------------------------------------- c3: one firm's value added

export const valueAddedFirmTemplate: Template<McqQuestion> = {
  ...mcqMeta('value-added-firm', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const sales = amt(rng, 400, 6000, 5);
    const opening = share(sales, 5, 12, rng, 5);
    const closing = share(sales, 8, 18, rng, 5);
    if (closing <= opening) return null;
    const raw = share(sales, 30, 45, rng, 5);
    const power = share(sales, 4, 9, rng, 5);
    const wages = share(sales, 12, 20, rng, 5);
    const output = sales + closing - opening;
    const gva = gvaMp(sales, closing - opening, raw + power);
    return aggregateMcq(rng, {
      intro: `${firm} reports these figures for the year.`,
      rows: [['Sales', sales], ['Opening stock', opening], ['Closing stock', closing], ['Purchase of raw materials', raw], ['Power and fuel', power], ['Wages and salaries', wages]],
      ask: 'What is the gross value added at market prices by the firm?',
      conventions: [LAKH_YEAR, VALUE_ADDED_RULE, 'Raw materials and power were all bought from other firms and used up during the year.'],
      hints: ['Value of output = sales + change in stock.', 'Deduct only inputs bought from other producers; wages are paid out of value added.'],
      working: [
        { title: 'Value of output', text: sumLine([['+', sales], ['+', closing], ['−', opening]], output, lakh) },
        { title: 'Gross value added', text: sumLine([['+', output], ['−', raw], ['−', power]], gva, lakh) },
      ],
      explanation: `The firm adds ${lakh(gva)} to the value of the inputs it buys. Wages are a share of that value added, not an input.`,
      answer: gva,
      errors: [
        err(output, 'Took the value of output as value added.', 'Inputs bought from other firms were produced by them; counting them again is double counting.', true),
        err(gva - wages, 'Deducted wages as though they were an input.', 'Wages are the reward of a factor of production and are paid out of value added.'),
        err(sales - raw - power, 'Ignored the change in stock.', 'Goods produced but not yet sold are part of this year’s output.'),
        err(sales + closing - raw - power, 'Added the closing stock without taking off the opening stock.', 'Only the change in stock is this year’s output.'),
      ],
      format: LAKH,
      unit: '₹ lakh',
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const inputs = amount(m, 'Purchase of raw materials') + amount(m, 'Power and fuel');
    return shows(q, amount(m, 'Sales') - inputs + (amount(m, 'Closing stock') - amount(m, 'Opening stock')));
  },
};

// ---------------------------------------------------------------- c3: a chain of producers

interface Chain {
  first: string;
  inputs: string;
  stages: { who: string; sells: string }[];
}

const CHAINS: Chain[] = [
  {
    first: 'A cotton farmer',
    inputs: 'seeds and fertiliser',
    stages: [
      { who: 'the cotton farmer', sells: 'raw cotton to a spinning mill' },
      { who: 'the spinning mill', sells: 'yarn to a weaving unit' },
      { who: 'the weaving unit', sells: 'cloth to a garment maker' },
      { who: 'the garment maker', sells: 'shirts to households' },
    ],
  },
  {
    first: 'A wheat farmer',
    inputs: 'seeds and fertiliser',
    stages: [
      { who: 'the wheat farmer', sells: 'wheat to a flour mill' },
      { who: 'the flour mill', sells: 'flour to a bakery' },
      { who: 'the bakery', sells: 'bread to households' },
    ],
  },
  {
    first: 'A sugarcane grower',
    inputs: 'cane setts and manure',
    stages: [
      { who: 'the sugarcane grower', sells: 'cane to a sugar mill' },
      { who: 'the sugar mill', sells: 'sugar to a sweet maker' },
      { who: 'the sweet maker', sells: 'sweets to households' },
    ],
  },
  {
    first: 'A forest plantation',
    inputs: 'saplings and fertiliser',
    stages: [
      { who: 'the plantation', sells: 'timber to a saw mill' },
      { who: 'the saw mill', sells: 'planks to a furniture maker' },
      { who: 'the furniture maker', sells: 'furniture to households' },
    ],
  },
];

export const valueAddedChainTemplate: Template<McqQuestion> = {
  ...mcqMeta('value-added-chain', 'c3', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const chain = rng.pick(CHAINS);
    const seed = amt(rng, 5, 40, 1);
    const sales: number[] = [];
    let last = seed + amt(rng, 40, 120, 5);
    for (let i = 0; i < chain.stages.length; i++) {
      sales.push(last);
      last = last + Math.round((last * rng.int(30, 80)) / 100 / 5) * 5;
    }
    const final = sales[sales.length - 1] ?? 0;
    const total = sales.reduce((s, x) => s + x, 0);
    const added = final - seed;
    const rows = chain.stages.map((st, i) => [`${st.who.charAt(0).toUpperCase()}${st.who.slice(1)} sells ${st.sells}`, count(sales[i] ?? 0)]);
    const stageLines = chain.stages.map((st, i) => `${st.who}: ${lakh(sales[i] ?? 0)} − ${lakh(i === 0 ? seed : (sales[i - 1] ?? 0))} = ${lakh((sales[i] ?? 0) - (i === 0 ? seed : (sales[i - 1] ?? 0)))}`);
    return numericMcq(rng, {
      prompt: rich(
        `${chain.first} buys ${chain.inputs} worth ${lakh(seed)} from other producers in the year. The goods then pass along the chain below, and each buyer uses up everything it buys. By how much does the chain add to GDP?`,
        [table(['Sale', '₹ lakh'], rows)],
      ),
      conventions: [
        LAKH_YEAR,
        'All producers are in the same economy, and nothing is left in stock at the end of the year.',
        'Apart from the first producer’s purchase, each producer buys its inputs only from the stage before it.',
      ],
      hints: ['Value added at each stage = its sales − what it bought from the stage before.', 'The total value added equals the value of the final good less the inputs the first stage bought.'],
      working: [
        { title: 'Value added by stage', text: stageLines.join('; ') },
        { title: 'Total', text: `${lakh(final)} − ${lakh(seed)} = ${lakh(added)}` },
      ],
      explanation: `Adding the value added at each stage gives ${lakh(added)}: the final sale to households less the ${chain.inputs} bought at the start. Adding every sale counts each input again at each stage.`,
      answer: added,
      errors: [
        err(total, 'Added the sales of every stage.', 'Each sale includes the value of the goods bought from the stage before, so summing sales counts them again and again.', true),
        err(final, 'Took the final sale without deducting the first stage’s inputs.', `The ${chain.inputs} were produced by others; only the value the chain adds counts here.`),
        err(total - seed, 'Added every sale and took off only the first stage’s inputs.', 'Every stage’s purchases are intermediate consumption, not just the first stage’s.'),
        err(final - (sales[sales.length - 2] ?? 0), 'Counted only the value added by the last stage.', 'Every stage in the chain adds value.'),
      ],
      format: LAKH,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const sales = rows.map((r) => readNumber(r[1]));
    const seed = readNumber(/worth (₹ [\d,]+ lakh)/.exec(q.prompt.text)?.[1]);
    let added = 0;
    sales.forEach((s, i) => (added += s - (i === 0 ? seed : (sales[i - 1] ?? 0))));
    return shows(q, added);
  },
};

// ---------------------------------------------------------------- c3: an economy of three producers

export const valueAddedEconomyTemplate: Template<McqQuestion> = {
  ...mcqMeta('value-added-economy', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const names = ['Primary sector', 'Secondary sector', 'Tertiary sector'];
    const out = names.map(() => amt(rng, 8000, 120000, 100));
    const ic = out.map((o) => share(o, 25, 55, rng));
    const dep = out.map((o) => share(o, 4, 9, rng));
    const totalOut = out.reduce((s, x) => s + x, 0);
    const gva = out.reduce((s, o, i) => s + o - (ic[i] ?? 0), 0);
    const depTotal = dep.reduce((s, x) => s + x, 0);
    const it = share(gva, 9, 13, rng);
    const sub = share(gva, 1, 4, rng);
    const ndpFc = gva - depTotal - (it - sub);
    const rows = names.map((n, i) => [n, count(out[i] ?? 0), count(ic[i] ?? 0), count(dep[i] ?? 0)]);
    return numericMcq(rng, {
      prompt: rich(
        `${economy(rng)} Across the economy, indirect taxes are ${crore(it)} and subsidies are ${crore(sub)}. What is the net domestic product at factor cost?`,
        [table(['Sector', 'Value of output (₹ crore)', 'Intermediate consumption (₹ crore)', 'Depreciation (₹ crore)'], rows)],
      ),
      conventions: [CRORE_YEAR, 'Gross value added at market prices = value of output − intermediate consumption.', NIT_RULE],
      hints: ['Add the gross value added of the three sectors to get GDP at market prices.', 'Then subtract depreciation and net indirect taxes.'],
      working: [
        { title: 'GDP at market prices (sum of GVA)', text: names.map((n, i) => `${crore((out[i] ?? 0) - (ic[i] ?? 0))}`).join(' + ') + ` = ${crore(gva)}` },
        { title: 'NDP at factor cost', text: sumLine([['+', gva], ['−', depTotal], ['−', it], ['+', sub]], ndpFc) },
      ],
      explanation: `The sectors add ${crore(gva)} of value at market prices; taking out depreciation of ${crore(depTotal)} and net indirect taxes of ${crore(it - sub)} gives ${crore(ndpFc)}.`,
      answer: ndpFc,
      errors: [
        err(totalOut - depTotal - (it - sub), 'Added the value of output without deducting intermediate consumption.', 'Intermediate goods are already inside the value of the outputs that use them, so counting them is double counting.', true),
        err(gva - (it - sub), 'Left depreciation in.', 'That is GDP at factor cost; net product needs depreciation deducted.'),
        err(gva - depTotal + (it - sub), 'Added net indirect taxes instead of subtracting them.', 'Factor cost leaves out indirect taxes and adds back subsidies.'),
        err(gva - depTotal, 'Did not adjust for net indirect taxes.', 'Value added from the sector table is at market prices; factor cost needs net indirect taxes removed.'),
        err(ndpFc - sub, 'Subtracted the indirect taxes but ignored the subsidies.', 'Factor cost = market prices − indirect taxes + subsidies.'),
        err(ndpFc - 2 * sub, 'Subtracted the subsidies as well as the indirect taxes.', 'Subsidies are added back on the way from market prices to factor cost.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    let ndp = 0;
    for (const r of rows) ndp += readNumber(r[1]) - readNumber(r[2]) - readNumber(r[3]);
    const [it, sub] = [...q.prompt.text.matchAll(/₹ ([\d,]+) crore/g)].map((x) => Number((x[1] ?? '').replace(/,/g, '')));
    return shows(q, ndp - (it ?? NaN) + (sub ?? NaN));
  },
};

// ---------------------------------------------------------------- c5: expenditure method, GDP at market prices

interface Spending {
  pfce: number;
  gfce: number;
  gfcf: number;
  stockChange: number;
  exports: number;
  imports: number;
}

function spending(rng: Rng): Spending | null {
  const pfce = amt(rng, 20000, 300000, 100);
  const s = {
    pfce,
    gfce: share(pfce, 15, 25, rng),
    gfcf: share(pfce, 30, 45, rng),
    stockChange: share(pfce, 2, 6, rng),
    exports: share(pfce, 15, 30, rng),
    imports: share(pfce, 18, 35, rng),
  };
  return s.exports === s.imports ? null : s;
}

const spendingRows = (s: Spending): [string, number][] => [
  [L.pfce, s.pfce],
  [L.gfce, s.gfce],
  [L.gfcf, s.gfcf],
  [L.stock, s.stockChange],
  [L.exports, s.exports],
  [L.imports, s.imports],
];

const spendingLine = (s: Spending, gdp: number) =>
  sumLine([['+', s.pfce], ['+', s.gfce], ['+', s.gfcf], ['+', s.stockChange], ['+', s.exports], ['−', s.imports]], gdp);

const EXPENDITURE_RULE = 'GDP at market prices = private final consumption expenditure + government final consumption expenditure + gross domestic capital formation + net exports.';

/** GDP at market prices from a printed table: domestic absorption plus net exports. */
function gdpFromTable(m: Map<string, number>): number {
  const absorption = amount(m, L.pfce) + amount(m, L.gfce) + amount(m, L.gfcf) + amount(m, L.stock);
  return absorption + (amount(m, L.exports) - amount(m, L.imports));
}

export const expenditureGdpTemplate: Template<McqQuestion> = {
  ...mcqMeta('expenditure-gdp-mp', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const s = spending(rng);
    if (s === null) return null;
    const gdp = gdpMpByExpenditure(s);
    return aggregateMcq(rng, {
      intro: economy(rng),
      rows: spendingRows(s),
      ask: 'Using the expenditure method, what is the gross domestic product at market prices?',
      conventions: [CRORE_YEAR, 'Gross domestic capital formation = gross fixed capital formation + change in stocks.'],
      hints: ['Add the four kinds of final spending: households, government, capital formation and net exports.', 'Net exports = exports − imports.'],
      working: [{ title: 'GDP at market prices', text: spendingLine(s, gdp) }],
      explanation: `Final spending on domestic output adds up to ${crore(gdp)}. Imports are subtracted because that spending buys output produced abroad.`,
      answer: gdp,
      errors: [
        err(gdp + 2 * s.imports, 'Added imports instead of subtracting them.', 'Imports are produced abroad; spending on them is not spending on domestic output.', true),
        err(gdp - s.stockChange, 'Left out the change in stocks.', 'Goods produced and added to stock are part of capital formation.'),
        err(gdp + s.imports, 'Ignored the imports.', 'Consumption and investment include spending on imported goods, which must be taken out.'),
        err(gdp - s.exports, 'Left out exports.', 'Exports are domestic output bought by the rest of the world.'),
      ],
    });
  }),
  verify(q) {
    return shows(q, gdpFromTable(itemsOf(q)));
  },
};

// ---------------------------------------------------------------- c5: expenditure method to NDP at factor cost

export const expenditureNdpFcTemplate: Template<McqQuestion> = {
  ...mcqMeta('expenditure-ndp-fc', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const s = spending(rng);
    if (s === null) return null;
    const gdp = gdpMpByExpenditure(s);
    const dep = share(gdp, 7, 12, rng);
    const it = share(gdp, 9, 13, rng);
    const sub = share(gdp, 1, 4, rng);
    const ndp = gdp - dep - (it - sub);
    return aggregateMcq(rng, {
      intro: economy(rng),
      rows: [...spendingRows(s), [L.dep, dep], [L.it, it], [L.sub, sub]],
      ask: 'Using the expenditure method, what is the net domestic product at factor cost?',
      conventions: [CRORE_YEAR, EXPENDITURE_RULE, NIT_RULE],
      hints: ['First add up final spending to get GDP at market prices.', 'Then subtract depreciation and net indirect taxes.'],
      working: [
        { title: 'GDP at market prices', text: spendingLine(s, gdp) },
        { title: 'NDP at factor cost', text: sumLine([['+', gdp], ['−', dep], ['−', it], ['+', sub]], ndp) },
      ],
      explanation: `Final spending gives GDP at market prices of ${crore(gdp)}; without depreciation and net indirect taxes, NDP at factor cost is ${crore(ndp)}.`,
      answer: ndp,
      errors: [
        err(gdp - dep + (it - sub), 'Added net indirect taxes instead of subtracting them.', 'Spending is valued at market prices, which include indirect taxes less subsidies; factor cost removes them.', true),
        err(ndp + 2 * s.imports, 'Added imports instead of subtracting them.', 'Spending on imports buys foreign output, so it is subtracted.'),
        err(gdp - (it - sub), 'Left depreciation in.', 'That is GDP at factor cost; net product needs depreciation deducted.'),
        err(gdp - dep - it - sub, 'Subtracted the subsidies as well as the indirect taxes.', 'Subsidies are added back on the way to factor cost.'),
      ],
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    return shows(q, gdpFromTable(m) - amount(m, L.it) + amount(m, L.sub) - amount(m, L.dep));
  },
};

// ---------------------------------------------------------------- c5: expenditure method to national income

export const expenditureToNiTemplate: Template<McqQuestion> = {
  ...mcqMeta('expenditure-national-income', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const s = spending(rng);
    if (s === null) return null;
    const gdp = gdpMpByExpenditure(s);
    const dep = share(gdp, 7, 12, rng);
    const it = share(gdp, 9, 13, rng);
    const sub = share(gdp, 1, 4, rng);
    const fia = share(gdp, 1, 4, rng);
    const fpa = share(gdp, 1, 4, rng);
    const pensions = share(gdp, 2, 5, rng);
    if (Math.abs(fia - fpa) < gdp * 0.01) return null;
    const n = fia - fpa;
    const ni = gdp + n - dep - (it - sub);
    return aggregateMcq(rng, {
      intro: economy(rng),
      rows: rng.shuffle([...spendingRows(s), [L.pensions, pensions], [L.dep, dep], [L.it, it], [L.sub, sub], [L.fia, fia], [L.fpa, fpa]]),
      ask: 'Using the expenditure method, what is the national income?',
      conventions: [CRORE_YEAR, EXPENDITURE_RULE, NI_IS_NNP_FC, NIT_RULE, NFIA_RULE],
      hints: ['Only final spending on goods and services counts; a pension buys nothing.', 'From GDP at market prices: add NFIA, subtract depreciation and net indirect taxes.'],
      working: [
        { title: 'GDP at market prices', text: spendingLine(s, gdp) },
        { title: 'National income', text: sumLine([['+', gdp], [n < 0 ? '−' : '+', Math.abs(n)], ['−', dep], ['−', it], ['+', sub]], ni) },
      ],
      explanation: `Final spending gives GDP at market prices of ${crore(gdp)}; the pensions are transfers and stay out. Adjusting for factor income from abroad, depreciation and net indirect taxes gives ${crore(ni)}.`,
      answer: ni,
      errors: [
        err(ni + pensions, 'Counted the old-age pensions as government spending.', 'Pensions are transfer payments; government final consumption counts only spending on goods and services.', true),
        err(ni + 2 * s.imports, 'Added imports instead of subtracting them.', 'Imports are spending on foreign output.'),
        err(ni - 2 * n, 'Applied net factor income from abroad with the wrong sign.', 'Income received from abroad is added and income paid to abroad is subtracted.'),
        err(ni + 2 * (it - sub), 'Added net indirect taxes instead of subtracting them.', 'National income is at factor cost, so net indirect taxes are removed.'),
        err(ni + dep, 'Left depreciation in.', 'National income is a net figure.'),
        err(ni - 2 * sub, 'Subtracted the subsidies as well as the indirect taxes.', 'Subsidies are added back on the way from market prices to factor cost.'),
        err(ni - s.stockChange, 'Left out the change in stocks.', 'Goods added to stock are part of gross domestic capital formation.'),
      ],
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const ndpFc = gdpFromTable(m) - amount(m, L.dep) - (amount(m, L.it) - amount(m, L.sub));
    return shows(q, ndpFc + amount(m, L.fia) - amount(m, L.fpa));
  },
};

// ---------------------------------------------------------------- c6: what is counted

interface Transaction {
  text: string;
  included: boolean;
  reason: string;
  /** A wrong choice that learners make most often. */
  trap?: true;
}

export const TRANSACTIONS: Transaction[] = [
  { text: 'The rent that owner-occupiers would pay for the houses they live in', included: true, reason: 'Imputed rent of owner-occupied houses is counted as the value of the housing service they enjoy.', trap: true },
  { text: 'Wheat grown by a farmer and kept for the family’s own use', included: true, reason: 'Goods produced for own use are output and are counted at their imputed value.', trap: true },
  { text: 'Commission earned by a broker on the sale of a second-hand car', included: true, reason: 'The broker provides a service in the current year, so the commission is counted.' },
  { text: 'Free meals given by an employer to its employees', included: true, reason: 'Pay in kind is part of compensation of employees.' },
  { text: 'The salary of a teacher in a government school', included: true, reason: 'The teacher provides a service in return for the salary, so it is factor income.' },
  { text: 'A new house built during the year', included: true, reason: 'A new house is fresh production and part of gross fixed capital formation.' },
  { text: 'An old-age pension paid by the government', included: false, reason: 'A pension is a transfer payment: nothing is produced in return for it in the year.', trap: true },
  { text: 'The price paid for a second-hand car', included: false, reason: 'The car was counted in the year it was made; its resale is only a change of owner.', trap: true },
  { text: 'Money spent by a household on buying shares of a company', included: false, reason: 'Buying shares is a financial transaction; it transfers claims and produces nothing.' },
  { text: 'Cooking and cleaning done by a family member for the household', included: false, reason: 'Unpaid services within the household are left out because they are not marketed and are hard to value.' },
  { text: 'A scholarship given to a student by the government', included: false, reason: 'A scholarship is a transfer payment, not a payment for any productive service.' },
  { text: 'A capital gain on the sale of a plot of land', included: false, reason: 'A capital gain is a change in the price of an existing asset, not income from current production.' },
  { text: 'A lottery prize won by a shopkeeper', included: false, reason: 'A prize is a windfall, not income earned by producing goods or services.' },
];

const byText = (s: string) => TRANSACTIONS.find((t) => t.text === s);

export const includedOrNotTemplate: Template<McqQuestion> = {
  ...mcqMeta('counted-in-national-income', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const askIncluded = rng.bool();
    const right = rng.pick(TRANSACTIONS.filter((t) => t.included === askIncluded));
    const wrong = TRANSACTIONS.filter((t) => t.included !== askIncluded);
    const key = rng.pick(wrong.filter((t) => t.trap === true));
    const errors = rng.shuffle(wrong.filter((t) => t !== key)).slice(0, 4).map((t) => err(t.text, askIncluded ? `Thought this is counted: ${t.text.toLowerCase()}.` : `Thought this is left out: ${t.text.toLowerCase()}.`, t.reason));
    errors.unshift(err(key.text, askIncluded ? `Thought this is counted: ${key.text.toLowerCase()}.` : `Thought this is left out: ${key.text.toLowerCase()}.`, key.reason, true));
    return textMcq(rng, {
      prompt: rich(askIncluded ? 'Which of these is included in the national income of the year?' : 'Which of these is left out of the national income of the year?'),
      conventions: [],
      hints: ['Ask whether the item pays for goods or services produced in the current year.', 'Transfers, resales of old goods and purchases of financial assets produce nothing new.'],
      working: [{ title: 'Test', text: `${right.text}: ${right.reason}` }],
      explanation: `${right.text}: ${right.reason.charAt(0).toLowerCase()}${right.reason.slice(1)}`,
      correct: right.text,
      errors,
    });
  }),
  verify(q) {
    const askIncluded = /included in/.test(q.prompt.text);
    const answer = byText(correctText(q));
    const others = q.options.filter((o) => o.id !== q.answer).map((o) => byText(o.text));
    return answer?.included === askIncluded && others.every((t) => t !== undefined && t.included !== askIncluded);
  },
};

function transactionItem(t: Transaction, sayIncluded: boolean): TfItem {
  const truth = t.included === sayIncluded;
  const lower = `${t.text.charAt(0).toLowerCase()}${t.text.slice(1)}`;
  return {
    statement: sayIncluded ? `${t.text} is included in national income.` : `${t.text} is left out of national income.`,
    answer: truth,
    reason: t.reason,
    mistake: truth ? (sayIncluded ? `Thought ${lower} is left out.` : `Thought ${lower} is counted.`) : sayIncluded ? `Counted ${lower}.` : `Left out ${lower}.`,
    why: t.reason,
    working: `${t.included ? 'Included' : 'Left out'}: ${t.reason}`,
  };
}

export const tfIncludedTemplate: Template<TfQuestion> = tfTemplate({
  name: 'tf-counted',
  conceptId: 'c6',
  difficulty: 'easy',
  items: [(rng) => transactionItem(rng.pick(TRANSACTIONS), rng.bool())],
  hints: ['National income counts payments for goods and services produced in the year.', 'Transfers, second-hand sales and financial transactions produce nothing new.'],
  judge(q) {
    const s = statementOf(q);
    const m = /^(.*) is (included in|left out of) national income\.$/.exec(s);
    const t = m ? byText(m[1] ?? '') : undefined;
    if (!m || !t) return undefined;
    return t.included === (m[2] === 'included in');
  },
});

export const includedItemsSumTemplate: Template<McqQuestion> = {
  ...mcqMeta('gdp-from-mixed-items', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const s = spending(rng);
    if (s === null) return null;
    const gdp = gdpMpByExpenditure(s);
    const pensions = share(gdp, 2, 5, rng);
    const shares = share(gdp, 2, 6, rng);
    const secondHand = share(gdp, 1, 3, rng);
    if (new Set([pensions, shares, secondHand]).size < 3) return null;
    return aggregateMcq(rng, {
      intro: economy(rng),
      rows: rng.shuffle([...spendingRows(s), [L.pensions, pensions], [L.shares, shares], [L.secondHand, secondHand]]),
      ask: 'Using the expenditure method, what is the gross domestic product at market prices?',
      conventions: [CRORE_YEAR, EXPENDITURE_RULE, 'Private final consumption expenditure already includes all spending by households on new goods and services.'],
      hints: ['Count only final spending on goods and services produced in the year.', 'Transfers, purchases of financial assets and resales of old goods are left out.'],
      working: [
        { title: 'Left out', text: `${L.pensions} (transfer), ${L.shares.toLowerCase()} (financial), ${L.secondHand.toLowerCase()} (counted when first made)` },
        { title: 'GDP at market prices', text: spendingLine(s, gdp) },
      ],
      explanation: `Only final spending on this year’s output counts, giving ${crore(gdp)}. Pensions, shares and second-hand goods add nothing to production.`,
      answer: gdp,
      errors: [
        err(gdp + pensions, 'Counted the old-age pensions as government spending.', 'Pensions are transfer payments; nothing is bought with them by the government.', true),
        err(gdp + shares, 'Counted the purchase of shares and bonds.', 'Buying shares is a financial transaction; it is not spending on goods or services.'),
        err(gdp + secondHand, 'Counted the purchase of second-hand goods.', 'Second-hand goods were counted in the year they were produced.'),
        err(gdp + pensions + shares + secondHand, 'Added every item in the table.', 'Only final spending on this year’s goods and services counts.'),
        err(gdp - s.stockChange, 'Left out the change in stocks.', 'Goods produced and added to stock are part of gross domestic capital formation.'),
        err(gdp - s.exports, 'Left out exports.', 'Exports are domestic output bought by the rest of the world.'),
      ],
    });
  }),
  verify(q) {
    return shows(q, gdpFromTable(itemsOf(q)));
  },
};
