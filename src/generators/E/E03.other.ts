/**
 * E03 income elasticity (c7), cross elasticity (c8) and advertisement elasticity (c9). Income and
 * cross elasticities keep their sign, so these options may be negative, and "dropped the sign" is a
 * named slip. Each verify recomputes from the printed table or sentence by a different route.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Rng } from '../rng';
import type { Template } from '../api';
import {
  ELASTICITY,
  ORIGINAL_BASE,
  OTHERS_FIXED,
  RUPEES,
  SIGNED_ELASTICITY,
  SIGNED_PCT,
  SIGN_KEPT,
  TWO_DP,
  answerText,
  count,
  err,
  figureMcq,
  mcqMeta,
  pctChange,
  pctText,
  person,
  readSigned,
  rowOf,
  rupees,
  seller,
  showsSigned,
  signed,
  textMcq,
  unitsFormat,
  withRetries,
  type McqBody,
} from './E03.shared';

const isWhole = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
const num = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));

// ---------------------------------------------------------------- goods by income class

type IncomeClass = 'inferior' | 'necessity' | 'luxury';

/** `countable`: counted in its own name ('180 restaurant meals', not '180 meals of restaurant meals'). */
const BY_CLASS: Record<IncomeClass, { name: string; units: string; e: readonly number[]; countable?: true }[]> = {
  inferior: [
    { name: 'coarse millet', units: 'kg', e: [-0.4, -0.5, -0.6, -0.8] },
    { name: 'unbranded loose tea', units: 'kg', e: [-0.4, -0.5, -0.6, -0.8] },
    { name: 'ordinary bus rides', units: 'rides', e: [-0.4, -0.5, -0.6, -0.8], countable: true },
    { name: 'broken rice', units: 'kg', e: [-0.4, -0.5, -0.6, -0.8] },
  ],
  necessity: [
    { name: 'milk', units: 'litres', e: [0.4, 0.5, 0.6, 0.75, 0.8] },
    { name: 'wheat flour', units: 'kg', e: [0.4, 0.5, 0.6, 0.75, 0.8] },
    { name: 'vegetables', units: 'kg', e: [0.4, 0.5, 0.6, 0.75, 0.8] },
    { name: 'bath soap', units: 'bars', e: [0.4, 0.5, 0.6, 0.75, 0.8] },
  ],
  luxury: [
    { name: 'restaurant meals', units: 'meals', e: [1.2, 1.25, 1.5, 2, 2.5], countable: true },
    { name: 'dry fruits', units: 'kg', e: [1.2, 1.25, 1.5, 2, 2.5] },
    { name: 'cinema tickets', units: 'tickets', e: [1.2, 1.25, 1.5, 2, 2.5], countable: true },
    { name: 'branded shirts', units: 'shirts', e: [1.2, 1.25, 1.5, 2, 2.5], countable: true },
  ],
};

const CLASS_TEXT: Record<IncomeClass, string> = {
  inferior: 'an inferior good',
  necessity: 'a normal good and a necessity',
  luxury: 'a normal good and a luxury',
};
/** First letter in capitals, for a sentence that opens with a good's name. */
const cap = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
const classOf = (e: number): IncomeClass => (e < 0 ? 'inferior' : e < 1 ? 'necessity' : 'luxury');

/** Household income before and after, with a quantity that gives income elasticity `e` exactly. */
function incomeData(rng: Rng) {
  const cls = rng.pick<IncomeClass>(['inferior', 'necessity', 'luxury']);
  const good = rng.pick(BY_CLASS[cls]);
  const e = rng.pick(good.e);
  const y1 = rng.step(20000, 90000, 5000);
  const dy = rng.pick([10, 20, 25, 40, 50]);
  const y2 = y1 * (1 + dy / 100);
  const q1 = rng.step(10, 200, 2);
  const q2 = q1 * (1 + (e * dy) / 100);
  if (!isWhole(y2) || !isWhole(q2) || q2 <= 0) return null;
  return { good, e, y1, y2: Math.round(y2), q1, q2: Math.round(q2), dy };
}

const incomeTable = (units: string, y1: number, q1: number, y2: number, q2: number) =>
  table(
    ['When', 'Monthly household income', 'Quantity bought a month'],
    [
      ['Before', rupees(y1), `${count(q1)} ${units}`],
      ['After', rupees(y2), `${count(q2)} ${units}`],
    ],
  );

function readTable(q: McqQuestion): [number, number, number, number] | null {
  const [x1, q1] = rowOf(q, 0).slice(1);
  const [x2, q2] = rowOf(q, 1).slice(1);
  if ([x1, q1, x2, q2].some((x) => x === undefined || !Number.isFinite(x))) return null;
  return [x1, q1, x2, q2] as [number, number, number, number];
}

/** Elasticity from a before-and-after table, worked as a ratio of growth factors less one. */
function tableElasticity(q: McqQuestion): number {
  const t = readTable(q);
  if (t === null) return NaN;
  const [x1, q1, x2, q2] = t;
  return (q2 / q1 - 1) / (x2 / x1 - 1);
}

// ---------------------------------------------------------------- c7: income elasticity

export const incomeElasticityTemplate: Template<McqQuestion> = {
  ...mcqMeta('income-elasticity', 'c7', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const d = incomeData(rng);
    if (d === null) return null;
    const { good, e, y1, y2, q1, q2, dy } = d;
    const dq = pctChange(q1, q2);
    const text = rng.pick([
      `The average income of the households in ${person(rng)}’s housing society rises, and their monthly purchases of ${good.name} change as shown below. What is the income elasticity of demand for ${good.name}?`,
      `A survey of households in a town gives the average monthly income and purchases of ${good.name} shown below. Find the income elasticity of demand.`,
    ]);
    const sign = [
      err(-e, e < 0 ? 'Dropped the minus sign.' : 'Gave the answer a minus sign.', e < 0 ? 'Purchases fell as income rose, so income elasticity is negative.' : 'Purchases rose with income, so income elasticity is positive.', e < 0 ? true : undefined),
    ];
    return figureMcq(rng, {
      prompt: rich(text, [incomeTable(good.units, y1, q1, y2, q2)]),
      conventions: [ORIGINAL_BASE, SIGN_KEPT, TWO_DP, 'Prices stay unchanged.'],
      hints: ['Income elasticity = percentage change in quantity ÷ percentage change in income.', 'Keep the sign: it shows whether the good is normal or inferior.'],
      working: [
        { title: 'Change in quantity', text: `${signed(q2 - q1, 0)} ÷ ${count(q1)} = ${signed(dq)}%` },
        { title: 'Change in income', text: `${rupees(y2 - y1)} ÷ ${rupees(y1)} = ${pctText(dy)}` },
        { title: 'Income elasticity', text: `${signed(dq)}% ÷ ${pctText(dy)} = ${signed(e)}` },
      ],
      explanation: `The income elasticity is ${signed(e)}, which marks ${good.name} as ${CLASS_TEXT[classOf(e)]} for these buyers.`,
      answer: e,
      errors: [
        ...sign,
        err(((q2 - q1) / q2) / ((y2 - y1) / y2), 'Took the new income and quantity as the base.', 'Percentage changes are measured from the original values.', e > 0 ? true : undefined),
        err(1 / e, 'Divided the income change by the quantity change.', 'The change in quantity goes on top.'),
        err(((q2 - q1) / (q1 + q2)) / ((y2 - y1) / (y1 + y2)), 'Used the arc (mid-point) formula.', 'The question measures changes from the original values.'),
      ],
      format: SIGNED_ELASTICITY,
    });
  }),
  verify(q) {
    return showsSigned(q, tableElasticity(q));
  },
};

export const incomeClassifyTemplate: Template<McqQuestion> = {
  ...mcqMeta('income-elasticity-and-class', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const d = incomeData(rng);
    if (d === null) return null;
    const { good, e, y1, y2, q1, q2, dy } = d;
    const cls = classOf(e);
    const opt = (v: number) => `${signed(v)}: ${CLASS_TEXT[classOf(v)]}`;
    const as = (v: number, c: IncomeClass) => `${signed(v)}: ${CLASS_TEXT[c]}`;
    const newBase = ((q2 - q1) / q2) / ((y2 - y1) / y2);
    const errors =
      cls === 'inferior'
        ? [
            err(opt(-e), 'Dropped the minus sign.', 'Purchases fell as income rose, so the elasticity is negative and the good is inferior.', true),
            err(as(e, 'necessity'), 'Called a good with negative income elasticity a necessity.', 'A necessity has income elasticity between 0 and 1; a negative value marks an inferior good.'),
            err(opt(1 / e), 'Divided the income change by the quantity change.', 'The change in quantity goes on top.'),
            err(opt(newBase), 'Took the new values as the base.', 'Percentage changes are measured from the original values.'),
          ]
        : [
            err(opt(1 / e), 'Divided the income change by the quantity change.', 'The change in quantity goes on top, and that changes the class too.', true),
            err(as(e, cls === 'luxury' ? 'necessity' : 'luxury'), cls === 'luxury' ? 'Called an income elasticity above 1 a necessity.' : 'Called an income elasticity below 1 a luxury.', 'A luxury has income elasticity above 1; a necessity between 0 and 1.'),
            err(as(e, 'inferior'), 'Called a good inferior when its income elasticity is positive.', 'Only a negative income elasticity marks an inferior good.'),
            err(opt(newBase), 'Took the new values as the base.', 'Percentage changes are measured from the original values.'),
          ];
    return textMcq(rng, {
      prompt: rich(`The average monthly income of households in a colony and their purchases of ${good.name} are shown below. What is the income elasticity of demand, and how should ${good.name} be classed for these households?`, [
        incomeTable(good.units, y1, q1, y2, q2),
      ]),
      conventions: [ORIGINAL_BASE, SIGN_KEPT, TWO_DP, 'Prices stay unchanged.'],
      hints: ['Income elasticity = % change in quantity ÷ % change in income.', 'Negative: inferior. Between 0 and 1: necessity. Above 1: luxury.'],
      working: [
        { title: 'Income elasticity', text: `${signed(pctChange(q1, q2))}% ÷ ${pctText(dy)} = ${signed(e)}` },
        { title: 'Class', text: `${signed(e)} is ${cls === 'inferior' ? 'below 0' : cls === 'necessity' ? 'between 0 and 1' : 'above 1'}: ${CLASS_TEXT[cls]}` },
      ],
      explanation: `An income elasticity of ${signed(e)} makes ${good.name} ${CLASS_TEXT[cls]} for these households.`,
      correct: opt(e),
      errors,
    });
  }),
  verify(q) {
    const e = tableElasticity(q);
    const cls = e < 0 ? 'inferior good' : e < 1 ? 'necessity' : 'luxury';
    const text = answerText(q);
    return showsSigned(q, e) && text.endsWith(cls);
  },
};

// ---------------------------------------------------------------- c8: cross elasticity

interface Pair {
  x: string;
  xUnits: string;
  y: string;
  yUnit: string;
  y1: readonly number[];
  sub: boolean;
  /** Counted in its own name ('gel pens'). */
  xCountable?: true;
}

const amountX = (p: Pair, n: number) => (p.xCountable ? `${count(n)} ${p.x}` : `${count(n)} ${p.xUnits} of ${p.x}`);

const PAIRS: Pair[] = [
  { x: 'coffee powder', xUnits: 'packets', y: 'tea leaves', yUnit: 'packet', y1: [80, 100, 120, 160, 200], sub: true },
  { x: 'bus tickets', xUnits: 'tickets', y: 'auto-rickshaw rides', yUnit: 'ride', y1: [40, 50, 60, 80, 100], sub: true, xCountable: true },
  { x: 'gel pens', xUnits: 'pens', y: 'ball pens', yUnit: 'pen', y1: [10, 20, 25, 40, 50], sub: true, xCountable: true },
  { x: 'mustard oil', xUnits: 'litres', y: 'groundnut oil', yUnit: 'litre', y1: [120, 150, 160, 200, 240], sub: true },
  { x: 'ink cartridges', xUnits: 'cartridges', y: 'printers', yUnit: 'printer', y1: [5000, 6000, 8000, 10000, 12000], sub: false, xCountable: true },
  { x: 'cricket balls', xUnits: 'balls', y: 'cricket bats', yUnit: 'bat', y1: [800, 1000, 1200, 1500, 2000], sub: false, xCountable: true },
  { x: 'sugar', xUnits: 'kg', y: 'tea leaves', yUnit: 'packet', y1: [80, 100, 120, 160, 200], sub: false },
  { x: 'butter', xUnits: 'packs', y: 'bread', yUnit: 'loaf', y1: [30, 40, 50, 60, 80], sub: false },
];

function crossData(rng: Rng) {
  const pair = rng.pick(PAIRS);
  const e = pair.sub ? rng.pick([0.4, 0.5, 0.6, 0.8, 1.2, 1.5]) : rng.pick([-0.4, -0.5, -0.6, -0.8, -1.2, -1.5]);
  const p1 = rng.pick(pair.y1);
  const dp = (rng.bool() ? 1 : -1) * rng.pick([10, 20, 25, 40, 50]);
  const p2 = p1 * (1 + dp / 100);
  const q1 = rng.step(100, 3000, 20);
  const q2 = q1 * (1 + (e * dp) / 100);
  if (!isWhole(p2) || !isWhole(q2) || q2 <= 0) return null;
  return { pair, e, p1, p2: Math.round(p2), q1, q2: Math.round(q2), dp };
}

const crossTable = (p: Pair, p1: number, q1: number, p2: number, q2: number) =>
  table(
    ['When', `Price of ${p.y} (per ${p.yUnit})`, `Quantity of ${p.x} demanded`],
    [
      ['Before', rupees(p1), `${count(q1)} ${p.xUnits}`],
      ['After', rupees(p2), `${count(q2)} ${p.xUnits}`],
    ],
  );

export const crossElasticityTemplate: Template<McqQuestion> = {
  ...mcqMeta('cross-elasticity', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const d = crossData(rng);
    if (d === null) return null;
    const { pair, e, p1, p2, q1, q2, dp } = d;
    const text = `In a market, the price of ${pair.y} changes while the price of ${pair.x} stays the same. The weekly quantity of ${pair.x} demanded changes as shown below. What is the cross elasticity of demand for ${pair.x} with respect to the price of ${pair.y}?`;
    return figureMcq(rng, {
      prompt: rich(text, [crossTable(pair, p1, q1, p2, q2)]),
      conventions: [ORIGINAL_BASE, SIGN_KEPT, TWO_DP, OTHERS_FIXED],
      hints: [`Cross elasticity = % change in quantity of ${pair.x} ÷ % change in price of ${pair.y}.`, 'Keep the sign: positive for substitutes, negative for complements.'],
      working: [
        { title: `Change in quantity of ${pair.x}`, text: `${signed(pctChange(q1, q2))}%` },
        { title: `Change in price of ${pair.y}`, text: `${signed(dp)}%` },
        { title: 'Cross elasticity', text: `${signed(pctChange(q1, q2))}% ÷ ${signed(dp)}% = ${signed(e)}` },
      ],
      explanation: `The cross elasticity is ${signed(e)}: ${e > 0 ? 'the goods are substitutes, so demand for one moves with the price of the other' : 'the goods are complements, so demand for one moves against the price of the other'}.`,
      answer: e,
      errors: [
        err(-e, e < 0 ? 'Dropped the minus sign.' : 'Gave the answer a minus sign.', e < 0 ? `Demand for ${pair.x} moved against the price of ${pair.y}, so the cross elasticity is negative.` : `Demand for ${pair.x} moved with the price of ${pair.y}, so the cross elasticity is positive.`, e < 0 ? true : undefined),
        err(((q2 - q1) / q2) / ((p2 - p1) / p2), 'Took the new price and quantity as the base.', 'Percentage changes are measured from the original values.', e > 0 ? true : undefined),
        err(1 / e, 'Divided the price change by the quantity change.', `The change in quantity of ${pair.x} goes on top.`),
        err(((q2 - q1) / (q1 + q2)) / ((p2 - p1) / (p1 + p2)), 'Used the arc (mid-point) formula.', 'The question measures changes from the original values.'),
      ],
      format: SIGNED_ELASTICITY,
    });
  }),
  verify(q) {
    return showsSigned(q, tableElasticity(q));
  },
};

export const crossClassifyTemplate: Template<McqQuestion> = {
  ...mcqMeta('cross-elasticity-and-relation', 'c8', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const d = crossData(rng);
    if (d === null) return null;
    const { pair, e, p1, p2, q1, q2, dp } = d;
    const rel = (v: number) => (v > 0 ? 'substitutes' : 'complements');
    const opt = (v: number) => `${signed(v)}: ${rel(v)}`;
    const newBase = ((q2 - q1) / q2) / ((p2 - p1) / p2);
    const errors = [
      err(opt(-e), e < 0 ? 'Dropped the minus sign.' : 'Gave the answer a minus sign.', 'The sign of cross elasticity decides the relation, so it must be kept.', e < 0 ? true : undefined),
      err(`${signed(e)}: ${rel(-e)}`, 'Read the sign the wrong way round.', 'A positive cross elasticity means substitutes; a negative one means complements.', e > 0 ? true : undefined),
      err(opt(1 / e), 'Divided the price change by the quantity change.', `The change in quantity of ${pair.x} goes on top.`),
      err(opt(newBase), 'Took the new values as the base.', 'Percentage changes are measured from the original values.'),
    ];
    return textMcq(rng, {
      prompt: rich(`The table shows what happened to the demand for ${pair.x} when the price of ${pair.y} changed. Find the cross elasticity of demand for ${pair.x} with respect to the price of ${pair.y}, and say how the two goods are related.`, [
        crossTable(pair, p1, q1, p2, q2),
      ]),
      conventions: [ORIGINAL_BASE, SIGN_KEPT, TWO_DP, OTHERS_FIXED],
      hints: ['Cross elasticity = % change in quantity of one good ÷ % change in price of the other.', 'Positive: substitutes. Negative: complements.'],
      working: [
        { title: 'Cross elasticity', text: `${signed(pctChange(q1, q2))}% ÷ ${signed(dp)}% = ${signed(e)}` },
        { title: 'Relation', text: `${signed(e)} is ${e > 0 ? 'positive: substitutes' : 'negative: complements'}` },
      ],
      explanation: `${cap(pair.x)} and ${pair.y} are ${rel(e)}: the cross elasticity is ${signed(e)}.`,
      correct: opt(e),
      errors,
    });
  }),
  verify(q) {
    const e = tableElasticity(q);
    return showsSigned(q, e) && answerText(q).endsWith(e > 0 ? 'substitutes' : 'complements');
  },
};

export const crossNewQuantityTemplate: Template<McqQuestion> = {
  ...mcqMeta('cross-elasticity-new-quantity', 'c8', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const d = crossData(rng);
    if (d === null) return null;
    const { pair, e, p1, p2, q1, q2, dp } = d;
    const text = `${seller(rng)} sells ${amountX(pair, q1)} a week. The cross elasticity of demand for ${pair.x} with respect to the price of ${pair.y} is ${signed(e)}. The price of ${pair.y} ${dp > 0 ? 'rises' : 'falls'} from ${rupees(p1)} to ${rupees(p2)} a ${pair.yUnit}. How many ${pair.xCountable ? pair.x : `${pair.xUnits} of ${pair.x}`} will be demanded a week?`;
    const back = (v: number) => q1 * (1 + (v * dp) / 100);
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [ORIGINAL_BASE, OTHERS_FIXED, 'The cross elasticity is given with its sign.'],
      hints: [`% change in quantity of ${pair.x} = cross elasticity × % change in price of ${pair.y}.`, 'The sign tells you which way the quantity moves.'],
      working: [
        { title: `Change in price of ${pair.y}`, text: `${signed(dp)}%` },
        { title: `Change in quantity of ${pair.x}`, text: `${signed(e)} × ${signed(dp)}% = ${signed(e * dp)}%` },
        { title: 'New quantity', text: `${count(q1)} × (1 ${e * dp > 0 ? '+' : '−'} ${pctText(Math.abs(e * dp))}) = ${count(q2)}` },
      ],
      explanation: `${cap(pair.x)} and ${pair.y} are ${e > 0 ? 'substitutes' : 'complements'}, so demand for ${pair.x} ${q2 > q1 ? 'rises' : 'falls'} to ${count(q2)} ${pair.xUnits}.`,
      answer: q2,
      errors: [
        err(back(-e), e < 0 ? 'Dropped the minus sign of the cross elasticity.' : `Moved ${pair.x} against the price of ${pair.y}.`, e < 0 ? 'A negative cross elasticity means the quantity moves against the other good’s price.' : 'A positive cross elasticity means the quantity moves with the other good’s price.', true),
        err(q1 * (1 + (e * (p2 - p1)) / p2), 'Measured the price change from the new price.', 'Percentage changes are measured from the original price.'),
        err(back(1 / e), 'Divided the price change by the elasticity.', 'The quantity change is cross elasticity × price change.'),
        err(Math.abs((q1 * e * dp) / 100), 'Gave the change in quantity, not the new quantity.', 'The question asks how many units will be demanded.'),
      ],
      format: unitsFormat(pair.xUnits),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const q1 = num(/sells ([\d,]+) /.exec(t)?.[1]);
    const e = readSigned(/price of .+? is ([−-]?\d+\.\d+)\./.exec(t)?.[1]);
    const [p1, p2] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => num(m[1]));
    if (p1 === undefined || p2 === undefined) return false;
    return showsSigned(q, q1 + q1 * e * ((p2 - p1) / p1));
  },
};

// ---------------------------------------------------------------- c7: new quantity after an income change

export const incomeNewQuantityTemplate: Template<McqQuestion> = {
  ...mcqMeta('income-elasticity-new-quantity', 'c7', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const cls = rng.pick<IncomeClass>(['inferior', 'necessity', 'luxury']);
    const good = rng.pick(BY_CLASS[cls]);
    const e = rng.pick(good.e);
    const y1 = rng.step(20000, 90000, 5000);
    const dy = (rng.bool(0.7) ? 1 : -1) * rng.pick([10, 20, 25, 40]);
    const y2 = y1 * (1 + dy / 100);
    const q1 = rng.step(20, 400, 4);
    const q2 = q1 * (1 + (e * dy) / 100);
    if (!isWhole(y2) || !isWhole(q2) || q2 <= 0) return null;
    const who = person(rng);
    const amount = good.countable ? `${count(q1)} ${good.name}` : `${count(q1)} ${good.units} of ${good.name}`;
    const text = `The households in ${who}’s housing society buy ${amount} a month between them, on an average monthly income of ${rupees(y1)}. Their income elasticity of demand for ${good.name} is ${signed(e)}. If the average income ${dy > 0 ? 'rises' : 'falls'} to ${rupees(Math.round(y2))}, how much will they buy a month?`;
    const back = (v: number) => q1 * (1 + (v * dy) / 100);
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [ORIGINAL_BASE, 'Prices stay unchanged.', 'The income elasticity is given with its sign.'],
      hints: ['% change in quantity = income elasticity × % change in income.', 'A negative income elasticity moves quantity against income.'],
      working: [
        { title: 'Change in income', text: `${signed(dy)}%` },
        { title: 'Change in quantity', text: `${signed(e)} × ${signed(dy)}% = ${signed(e * dy)}%` },
        { title: 'New quantity', text: `${count(q1)} × (1 ${e * dy > 0 ? '+' : '−'} ${pctText(Math.abs(e * dy))}) = ${count(Math.round(q2))}` },
      ],
      explanation: `An income elasticity of ${signed(e)} marks ${good.name} as ${CLASS_TEXT[cls]} here, so purchases ${q2 > q1 ? 'rise' : 'fall'} to ${count(Math.round(q2))} ${good.units}.`,
      answer: q2,
      errors: [
        err(back(-e), e < 0 ? 'Dropped the minus sign of the income elasticity.' : 'Moved quantity against income.', e < 0 ? 'For an inferior good, quantity moves against income.' : 'A positive income elasticity moves quantity with income.', e < 0 ? true : undefined),
        err(q1 * (1 + (e * (y2 - y1)) / y2), 'Measured the income change from the new income.', 'Percentage changes are measured from the original income.', e > 0 ? true : undefined),
        err(back(1 / e), 'Divided the income change by the elasticity.', 'The quantity change is income elasticity × income change.'),
        err(Math.abs((q1 * e * dy) / 100), 'Gave the change in quantity, not the new quantity.', 'The question asks how much will be bought.'),
      ],
      format: unitsFormat(good.units),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const q1 = num(/buy ([\d,]+) /.exec(t)?.[1]);
    const e = readSigned(/ is ([−-]?\d+\.\d+)\./.exec(t)?.[1]);
    const [y1, y2] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => num(m[1]));
    if (y1 === undefined || y2 === undefined) return false;
    return showsSigned(q, q1 + q1 * e * ((y2 - y1) / y1));
  },
};

// ---------------------------------------------------------------- c7: price and income change together

export const priceAndIncomeTemplate: Template<McqQuestion> = {
  ...mcqMeta('price-and-income-together', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const cls = rng.pick<IncomeClass>(['inferior', 'necessity', 'luxury']);
    const good = rng.pick(BY_CLASS[cls]);
    const ey = rng.pick(good.e);
    const ep = rng.pick([0.4, 0.5, 0.6, 0.8, 1.2, 1.5, 2]);
    const p = (rng.bool() ? 1 : -1) * rng.pick([5, 8, 10, 12, 15, 20]);
    const y = (rng.bool(0.7) ? 1 : -1) * rng.pick([5, 10, 15, 20, 25]);
    const net = -ep * p + ey * y;
    if (Math.abs(net) < 0.5) return null;
    const text = `For ${good.name}, the price elasticity of demand is ${signed(ep)} and the income elasticity of demand is ${signed(ey)}. In the same year the price of ${good.name} ${p > 0 ? 'rises' : 'falls'} by ${Math.abs(p)}% and consumers’ incomes ${y > 0 ? 'rise' : 'fall'} by ${Math.abs(y)}%. By what percentage does the quantity demanded change?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [
        'The price elasticity is given as a positive number; quantity moves against price.',
        'The income elasticity is given with its sign.',
        'Work out each effect from the original values and add the two effects.',
        'A negative answer is a fall.',
      ],
      hints: ['Price effect = −(price elasticity) × % change in price.', 'Income effect = income elasticity × % change in income. Add the two.'],
      working: [
        { title: 'Price effect', text: `−${signed(ep)} × ${signed(p)}% = ${signed(-ep * p)}%` },
        { title: 'Income effect', text: `${signed(ey)} × ${signed(y)}% = ${signed(ey * y)}%` },
        { title: 'Net change', text: `${signed(-ep * p)}% + ${signed(ey * y)}% = ${signed(net)}%` },
      ],
      explanation: `The price change alone moves quantity by ${signed(-ep * p)}% and the income change by ${signed(ey * y)}%, so quantity demanded changes by ${signed(net)}%.`,
      answer: net,
      errors: [
        err(ep * p + ey * y, 'Let quantity move with price.', 'Under the law of demand, a price rise cuts quantity, so the price effect has the opposite sign to the price change.', true),
        err(-ep * p, 'Left out the income effect.', 'Income changed too, so its effect must be added.'),
        err(ey * y, 'Left out the price effect.', 'The price changed too, so its effect must be added.'),
        err(-ep * p - ey * y, 'Subtracted the income effect.', 'The income elasticity carries its own sign; its effect is added.'),
      ],
      format: SIGNED_PCT,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const ep = readSigned(/price elasticity of demand is ([−-]?\d+\.\d+)/.exec(t)?.[1]);
    const ey = readSigned(/income elasticity of demand is ([−-]?\d+\.\d+)/.exec(t)?.[1]);
    const p = Number(/(rises|falls) by (\d+)%/.exec(t)?.[2]) * (/price of .+? rises/.test(t) ? 1 : -1);
    const y = Number(/incomes (rise|fall) by (\d+)%/.exec(t)?.[2]) * (/incomes rise/.test(t) ? 1 : -1);
    // Quantity index after both changes, to first order: 1 − ep·p + ey·y.
    return showsSigned(q, (1 - (ep * p) / 100 + (ey * y) / 100 - 1) * 100);
  },
};

// ---------------------------------------------------------------- c9: advertisement elasticity

function adData(rng: Rng) {
  const e = rng.pick([0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1.2, 1.5]);
  const a1 = rng.step(200000, 3000000, 100000);
  const da = rng.pick([10, 20, 25, 40, 50]);
  const a2 = a1 * (1 + da / 100);
  const s1 = rng.step(1000, 30000, 100);
  const s2 = s1 * (1 + (e * da) / 100);
  if (!isWhole(a2) || !isWhole(s2)) return null;
  return { e, a1, a2: Math.round(a2), da, s1, s2: Math.round(s2) };
}

export const advertElasticityTemplate: Template<McqQuestion> = {
  ...mcqMeta('advertisement-elasticity', 'c9', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const d = adData(rng);
    if (d === null) return null;
    const { e, a1, a2, da, s1, s2 } = d;
    const who = seller(rng);
    const text = rng.pick([
      `${who} raises its monthly advertising budget, and its monthly sales change as shown below. What is the advertisement elasticity of demand?`,
      `The table shows ${who}’s advertising spending and sales in two months. Find the advertisement (promotional) elasticity of demand.`,
    ]);
    return figureMcq(rng, {
      prompt: rich(text, [
        table(
          ['When', 'Advertising spending', 'Units sold'],
          [
            ['Before', rupees(a1), count(s1)],
            ['After', rupees(a2), count(s2)],
          ],
        ),
      ]),
      conventions: [ORIGINAL_BASE, TWO_DP, 'The price and all other determinants stay unchanged.'],
      hints: ['Advertisement elasticity = % change in sales ÷ % change in advertising spending.'],
      working: [
        { title: 'Change in sales', text: `${count(s2 - s1)} ÷ ${count(s1)} = ${pctText(pctChange(s1, s2))}` },
        { title: 'Change in advertising', text: `${rupees(a2 - a1)} ÷ ${rupees(a1)} = ${pctText(da)}` },
        { title: 'Elasticity', text: `${pctText(pctChange(s1, s2))} ÷ ${pctText(da)} = ${signed(e)}` },
      ],
      explanation: `Sales rise ${signed(e)}% for each 1% more advertising: ${e < 1 ? 'less than in proportion' : 'more than in proportion'} to the extra spending.`,
      answer: e,
      errors: [
        err(((s2 - s1) / s2) / ((a2 - a1) / a2), 'Took the new spending and sales as the base.', 'Percentage changes are measured from the original values.', true),
        err(1 / e, 'Divided the change in advertising by the change in sales.', 'The change in sales goes on top.'),
        err(((s2 - s1) / (s1 + s2)) / ((a2 - a1) / (a1 + a2)), 'Used the arc (mid-point) formula.', 'The question measures changes from the original values.'),
        err(((s2 - s1) / s2) / ((a2 - a1) / a1), 'Measured the change in sales from the new sales.', 'Both changes are measured from the original values.'),
        err(((s2 - s1) / s1) / ((a2 - a1) / a2), 'Measured the change in advertising from the new budget.', 'Both changes are measured from the original values.'),
      ],
      format: ELASTICITY,
    });
  }),
  verify(q) {
    return showsSigned(q, tableElasticity(q));
  },
};

export const advertNewSalesTemplate: Template<McqQuestion> = {
  ...mcqMeta('advertisement-new-sales', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const d = adData(rng);
    if (d === null) return null;
    const { e, a1, a2, da, s1, s2 } = d;
    const text = `${seller(rng)} sells ${count(s1)} units a month with a monthly advertising budget of ${rupees(a1)}. Its advertisement elasticity of demand is ${signed(e)}. If the budget is raised to ${rupees(a2)}, how many units a month will it sell?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [ORIGINAL_BASE, 'The price and all other determinants stay unchanged.'],
      hints: ['% change in sales = advertisement elasticity × % change in advertising.', 'Measure the budget change from the old budget.'],
      working: [
        { title: 'Change in advertising', text: `${rupees(a2 - a1)} ÷ ${rupees(a1)} = ${pctText(da)}` },
        { title: 'Change in sales', text: `${signed(e)} × ${pctText(da)} = ${pctText(e * da)}` },
        { title: 'New sales', text: `${count(s1)} + ${pctText(e * da)} of ${count(s1)} = ${count(s2)}` },
      ],
      explanation: `A ${pctText(da)} rise in advertising with elasticity ${signed(e)} lifts sales by ${pctText(e * da)}, to ${count(s2)} units.`,
      answer: s2,
      errors: [
        err(s1 * (1 + (e * (a2 - a1)) / a2), 'Measured the budget change from the new budget.', 'Percentage changes are measured from the original budget.', true),
        err(s1 * (1 + da / e / 100), 'Divided the budget change by the elasticity.', 'The change in sales is elasticity × change in advertising.'),
        err(s1 * (1 + da / 100), 'Raised sales by the same percentage as the budget.', `That holds only for an elasticity of 1; here it is ${signed(e)}.`),
        err((s1 * e * da) / 100, 'Gave the rise in sales, not the new sales.', 'The question asks how many units will be sold.'),
      ],
      format: unitsFormat('units'),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const s1 = num(/sells ([\d,]+) units/.exec(t)?.[1]);
    const e = Number(/demand is (\d+\.\d+)\./.exec(t)?.[1]);
    const [a1, a2] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => num(m[1]));
    if (a1 === undefined || a2 === undefined) return false;
    return showsSigned(q, s1 * (1 + e * (a2 / a1 - 1)));
  },
};

export const advertBudgetTemplate: Template<McqQuestion> = {
  ...mcqMeta('advertisement-budget-needed', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const e = rng.pick([0.25, 0.4, 0.5, 0.8, 1.25, 1.5, 2]);
    const x = rng.pick([4, 5, 6, 8, 10, 12, 15]);
    const a1 = rng.step(200000, 2500000, 50000);
    const rise = x / e;
    if (rise > 60) return null;
    const a2 = a1 * (1 + rise / 100);
    if (!isWhole(a2)) return null;
    const who = seller(rng);
    const text = `${who} spends ${rupees(a1)} a month on advertising. Its advertisement elasticity of demand is ${signed(e)}. To raise sales by ${x}%, what monthly advertising budget does ${who} need?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [ORIGINAL_BASE, 'The price and all other determinants stay unchanged.'],
      hints: ['% change in advertising needed = % change in sales wanted ÷ advertisement elasticity.', 'Add that percentage to the present budget.'],
      working: [
        { title: 'Rise in advertising', text: `${x}% ÷ ${signed(e)} = ${pctText(rise)}` },
        { title: 'New budget', text: `${rupees(a1)} + ${pctText(rise)} of ${rupees(a1)} = ${rupees(a2)}` },
      ],
      explanation: `With an elasticity of ${signed(e)}, a ${x}% rise in sales needs ${pctText(rise)} more advertising, a budget of ${rupees(a2)}.`,
      answer: a2,
      errors: [
        err(a1 * (1 + (x * e) / 100), 'Multiplied the sales target by the elasticity.', 'The change in advertising needed is the sales change ÷ elasticity.', true),
        err(a1 * (1 + x / 100), `Raised the budget by ${x}%, the same as the sales target.`, `That holds only for an elasticity of 1; here it is ${signed(e)}.`),
        err(a1 / (1 - rise / 100), 'Measured the rise from the new budget.', 'Percentage changes are measured from the present budget.'),
        err((a1 * rise) / 100, 'Gave the extra spending, not the new budget.', 'The question asks for the whole monthly budget.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const a1 = num(/spends ₹ ([\d,]+)/.exec(t)?.[1]);
    const e = Number(/demand is (\d+\.\d+)\./.exec(t)?.[1]);
    const x = Number(/by (\d+)%/.exec(t)?.[1]);
    const a2 = readSigned(answerText(q));
    // The shown budget, at that elasticity, must lift sales by exactly x%.
    return Math.abs(e * (a2 / a1 - 1) * 100 - x) < 1e-6;
  },
};
