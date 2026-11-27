/**
 * E05 templates on figures for the supply side: market supply and the supply function (c2), a shift
 * read from a function (c3), elasticity by the percentage method (c4), the point and arc
 * methods and what the point formula shows on a straight line (c5), and elasticity along a curve with limited capacity (c6). Each verify works the answer
 * from the printed figures by a different route (shares instead of products, or the line's intercepts).
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import {
  ARC_METHOD,
  ELASTICITY,
  GOODS,
  LINEAR_MARKET,
  ORIGINAL_BASE,
  OTHERS_FIXED,
  PCT,
  PERCENT_METHOD,
  POINT_METHOD,
  PRODUCERS,
  RUPEES,
  TWO_DP,
  answerText,
  count,
  demandText,
  err,
  figureMcq,
  fixed2,
  isWhole,
  market,
  mcqMeta,
  pctText,
  producer,
  readDemand,
  readSigned,
  readSupply,
  roundSafe,
  rowOf,
  rupees,
  showsValue,
  supplyText,
  textMcq,
  unitsFormat,
  withRetries,
  type Good,
  type McqBody,
} from './E05.shared';

/** Before-and-after table of price and quantity supplied. */
function priceTable(good: Good, p1: number, q1: number, p2: number, q2: number) {
  return table(
    ['When', `Price (per ${good.unit})`, 'Quantity supplied'],
    [
      ['Before', rupees(p1), `${count(q1)} ${good.units}`],
      ['After', rupees(p2), `${count(q2)} ${good.units}`],
    ],
  );
}

function readPriceTable(q: McqQuestion): [number, number, number, number] | null {
  const [p1, q1] = rowOf(q, 0).slice(1);
  const [p2, q2] = rowOf(q, 1).slice(1);
  if ([p1, q1, p2, q2].some((x) => x === undefined || !Number.isFinite(x))) return null;
  return [p1, q1, p2, q2] as [number, number, number, number];
}

const ELASTICITIES = [0.4, 0.5, 0.6, 0.75, 0.8, 1.2, 1.25, 1.5, 1.6, 2, 2.5, 3, 4] as const;

/** A price change of a clean percentage and a quantity change that gives elasticity `e` exactly. */
function cleanChange(rng: Parameters<Template['generate']>[0], good: Good, e: number) {
  const p1 = rng.pick(good.prices);
  const dp = rng.pick([5, 10, 20, 25]);
  const rise = rng.bool();
  const p2 = p1 * (1 + ((rise ? 1 : -1) * dp) / 100);
  const q1 = rng.step(200, 6000, 20);
  const q2 = q1 * (1 + ((rise ? 1 : -1) * e * dp) / 100);
  if (!isWhole(p2) || !isWhole(q2) || q2 <= 0) return null;
  return { p1, p2: Math.round(p2), q1, q2: Math.round(q2), dp, rise };
}

// ---------------------------------------------------------------- c2: market supply

export const marketSupplyTemplate: Template<McqQuestion> = {
  ...mcqMeta('market-supply-from-firms', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const firms = rng.shuffle([...PRODUCERS]).slice(0, 3);
    const p0 = rng.pick(good.prices);
    const step = rng.pick([5, 10, 20, 25]);
    const prices = [p0, p0 + step, p0 + 2 * step];
    const rows = firms.map((f) => {
      const start = rng.step(100, 600, 20);
      const up1 = rng.step(20, 120, 20);
      const up2 = rng.step(20, 120, 20);
      return { f, qty: [start, start + up1, start + up1 + up2] };
    });
    const k = rng.int(0, 2);
    const other = k === 0 ? 1 : k - 1;
    const sum = (i: number) => rows.reduce((s, r) => s + (r.qty[i] as number), 0);
    const first = rows[0] as (typeof rows)[number];
    const answer = sum(k);
    const text = `Three firms make up the market for ${good.name}. The table shows the quantity each offers a week at three prices. What is the market supply at ${rupees(prices[k] as number)} a ${good.unit}?`;
    return figureMcq(rng, {
      prompt: rich(text, [table(['Firm', ...prices.map(rupees)], rows.map((r) => [r.f, ...r.qty.map(count)]))]),
      conventions: [`Quantities are in ${good.units} a week. Market supply is the total offered by all sellers at a price.`],
      hints: ['Read down the column for the price asked.', 'Add what every firm offers at that one price.'],
      working: [
        { title: 'At that price', text: rows.map((r) => count(r.qty[k] as number)).join(' + ') },
        { title: 'Market supply', text: `${count(answer)} ${good.units}` },
      ],
      explanation: `Market supply adds the quantity each firm offers at the same price: ${count(answer)} ${good.units} at ${rupees(prices[k] as number)}.`,
      answer,
      errors: [
        err(answer / 3, 'Took the average of the firms.', 'Market supply is the sum over all sellers, not the average seller.', true),
        err(sum(other), 'Read the column of another price.', 'Each column belongs to one price; use the price asked.'),
        err(first.qty.reduce((s, x) => s + x, 0), 'Added across one firm’s row.', 'Market supply adds across firms at one price, not across prices for one firm.'),
        err(Math.max(...rows.map((r) => r.qty[k] as number)), 'Took the largest firm alone.', 'Every seller’s quantity counts towards the market.'),
      ],
      format: unitsFormat(good.units),
    });
  }),
  verify(q) {
    const p = Number(/supply at ₹ ([\d,]+) a/.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
    const head = q.prompt.tables?.[0]?.head ?? [];
    const col = head.findIndex((h, i) => i > 0 && readSigned(h) === p);
    if (col < 1) return false;
    let total = 0;
    for (let r = 0; r < 3; r++) total += rowOf(q, r)[col] as number;
    return showsValue(q, total);
  },
};

// ---------------------------------------------------------------- c2: reading the supply function

export const supplyFunctionTemplate: Template<McqQuestion> = {
  ...mcqMeta('supply-function-value', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const p = rng.pick(good.prices);
    const d = rng.int(3, 15);
    const c = rng.step(100, 1000, 20);
    const q = d * p - c;
    if (q < 100 || c * 10 < q) return null;
    const text = `The weekly supply of ${good.name} in a town is given by ${supplyText(-c, d)}, where Qs is in ${good.units} and P is the price in rupees. How much is supplied when the price is ${rupees(p)}?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: ['Substitute the price exactly as given.'],
      hints: ['Put the price in place of P.', 'Mind the minus sign on the first number.'],
      working: [
        { title: 'Price term', text: `${d} × ${count(p)} = ${count(d * p)}` },
        { title: 'Quantity supplied', text: `${count(d * p)} − ${count(c)} = ${count(q)}` },
      ],
      explanation: `At ${rupees(p)}, sellers offer ${count(q)} ${good.units}. The plus sign on the price term is the law of supply: a higher price brings a larger quantity.`,
      answer: q,
      errors: [
        err(d * p + c, 'Dropped the minus sign on the first number.', 'The function starts from a minus figure, so it is subtracted.', true),
        err(d * p, 'Left out the first number.', 'Both terms of the function count.'),
        err(c, 'Gave the first number as the quantity.', 'That is only a part of the function.'),
        err(q / d, 'Divided the result by the coefficient of P.', 'The coefficient multiplies the price; the result needs no division.'),
      ],
      format: unitsFormat(good.units),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [i, d] = readSupply(t);
    const p = Number(/price is ₹ ([\d,]+)/.exec(t)?.[1]?.replace(/,/g, ''));
    return showsValue(q, i + d * p);
  },
};

// ---------------------------------------------------------------- c3: a shift read from a function

const fnText = (a: number, b: number, c: number) => `Qs = ${count(a)} + ${b}P − ${c}W`;
function readFn(t: string): [number, number, number] {
  const m = /Qs = ([\d,]+) \+ (\d+)P − (\d+)W/.exec(t);
  return [Number(m?.[1]?.replace(/,/g, '')), Number(m?.[2]), Number(m?.[3])];
}

export const functionShiftTemplate: Template<McqQuestion> = {
  ...mcqMeta('supply-function-shift-or-movement', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const p1 = rng.pick(good.prices);
    const raw = p1 * rng.pick([1.1, 1.2, 1.25, 1.5]);
    if (!isWhole(raw)) return null;
    const p2 = Math.round(raw);
    const b = rng.int(2, 10);
    const c = rng.int(2, 9);
    const w1 = rng.step(300, 800, 50);
    const w2 = w1 + rng.step(20, 100, 10);
    const a = rng.step(500, 3000, 100) + c * w2;
    if (b * p2 > 8000) return null;
    const shift = c * (w2 - w1);
    const move = b * (p2 - p1);
    if (Math.abs(shift - move) < 0.1 * Math.max(shift, move)) return null;
    const askShift = rng.bool();
    const text = `The weekly supply of ${good.name} is ${fnText(a, b, c)}, where P is the price in rupees and W is the daily wage in rupees. The price rises from ${rupees(p1)} to ${rupees(p2)} and the wage rises from ${rupees(w1)} to ${rupees(w2)}. ${
      askShift
        ? 'By how many units a week does the wage rise alone shift the supply curve to the left at every price?'
        : 'By how many units a week does the price rise alone raise the quantity supplied (the movement along the curve)?'
    }`;
    const errors = askShift
      ? [
          err(Math.abs(move - shift), 'Took the net change in quantity.', 'The net change mixes the shift with the movement caused by the price rise.', true),
          err(move, 'Gave the movement caused by the price rise.', 'A change in own price moves sellers along the curve; the shift comes from the wage.'),
          err(c * w2, 'Multiplied by the new wage level.', 'The shift is the wage coefficient × the change in the wage.'),
          err(c * w1, 'Multiplied by the old wage level.', 'The shift is the wage coefficient × the change in the wage.'),
        ]
      : [
          err(shift, 'Gave the shift caused by the wage rise.', 'The movement along the curve comes from the price change alone.', true),
          err(Math.abs(move - shift), 'Took the net change in quantity.', 'The net change mixes the movement with the shift caused by the wage.'),
          err(b * p2, 'Multiplied by the new price level.', 'The movement is the price coefficient × the change in price.'),
          err(b * p1, 'Multiplied by the old price level.', 'The movement is the price coefficient × the change in price.'),
        ];
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: ['A change in the good’s own price is a movement along the supply curve; a change in the wage shifts the curve.'],
      hints: ['Hold the price fixed to find the shift: only the wage term changes.', 'Hold the wage fixed to find the movement: only the price term changes.'],
      working: [
        { title: 'Shift from the wage', text: `${c} × (${count(w2)} − ${count(w1)}) = ${count(shift)} fewer at every price` },
        { title: 'Movement from the price', text: `${b} × (${count(p2)} − ${count(p1)}) = ${count(move)} more` },
        { title: 'Asked for', text: askShift ? `The shift: ${count(shift)} ${good.units}` : `The movement: ${count(move)} ${good.units}` },
      ],
      explanation: askShift
        ? `The wage changes the supply curve itself: at every price, ${count(shift)} fewer ${good.units} are offered.`
        : `The price rise moves sellers up along the curve, adding ${count(move)} ${good.units}, whatever happens to the wage.`,
      answer: askShift ? shift : move,
      errors,
      format: unitsFormat(good.units),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [, b, c] = readFn(t);
    const [p1, p2, w1, w2] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, ''))) as [number, number, number, number];
    return showsValue(q, /wage rise alone/.test(t) ? c * (w2 - w1) : b * (p2 - p1));
  },
};

// ---------------------------------------------------------------- c4: the percentage method

export const percentElasticityTemplate: Template<McqQuestion> = {
  ...mcqMeta('percent-method-supply-elasticity', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const e = rng.pick(ELASTICITIES);
    const c = cleanChange(rng, good, e);
    if (c === null) return null;
    const { p1, p2, q1, q2, dp } = c;
    const dq = Math.abs(((q2 - q1) / q1) * 100);
    const text = rng.pick([
      `${producer(rng)} changes the quantity of ${good.name} it offers after the market price moves, as shown below. What is the elasticity of supply?`,
      `The table gives the price of ${good.name} and the quantity supplied in a market before and after a price change. Find the elasticity of supply.`,
    ]);
    return figureMcq(rng, {
      prompt: rich(text, [priceTable(good, p1, q1, p2, q2)]),
      conventions: [PERCENT_METHOD, OTHERS_FIXED],
      hints: ['Es = percentage change in quantity supplied ÷ percentage change in price.', 'Measure both changes from the “Before” row.'],
      working: [
        { title: 'Change in quantity', text: `${count(Math.abs(q2 - q1))} ÷ ${count(q1)} = ${pctText(dq)}` },
        { title: 'Change in price', text: `${rupees(Math.abs(p2 - p1))} ÷ ${rupees(p1)} = ${pctText(dp)}` },
        { title: 'Elasticity', text: `${pctText(dq)} ÷ ${pctText(dp)} = ${fixed2(e)}` },
      ],
      explanation: `Quantity supplied changes by ${pctText(dq)} for a ${pctText(dp)} change in price, so Es = ${fixed2(e)}.`,
      answer: e,
      errors: [
        err((Math.abs(q2 - q1) / q2) / (Math.abs(p2 - p1) / p2), 'Took the new price and quantity as the base.', 'The percentage method measures each change from the original price and quantity.', true),
        err((Math.abs(q2 - q1) / (q1 + q2)) / (Math.abs(p2 - p1) / (p1 + p2)), 'Used the arc formula.', 'The question asks for the percentage method, which divides by the original values.'),
        err(dp / dq, 'Divided the price change by the quantity change.', 'Elasticity puts the change in quantity on top.'),
        err(Math.abs(q2 - q1) / Math.abs(p2 - p1), 'Divided the change in units by the change in rupees.', 'Elasticity compares percentage changes, not raw changes.'),
      ],
      format: ELASTICITY,
    });
  }),
  verify(q) {
    const t = readPriceTable(q);
    if (t === null) return false;
    const [p1, q1, p2, q2] = t;
    return showsValue(q, (q2 / q1 - 1) / (p2 / p1 - 1));
  },
};

export const quantityChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('quantity-change-from-supply-elasticity', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const e = rng.pick([0.4, 0.5, 0.6, 0.75, 0.8, 1.2, 1.25, 1.5, 2, 2.5]);
    const p1 = rng.pick(good.prices);
    const dp = rng.pick([4, 5, 8, 10, 12, 15, 20, 25]);
    const rise = rng.bool();
    const p2 = p1 * (1 + ((rise ? 1 : -1) * dp) / 100);
    if (!isWhole(p2)) return null;
    const answer = e * dp;
    if (answer >= 100) return null;
    const way = rise ? 'rise' : 'fall';
    const text = `The elasticity of supply of ${good.name} is ${fixed2(e)}. The market price ${rise ? 'rises' : 'falls'} from ${rupees(p1)} to ${rupees(Math.round(p2))} a ${good.unit}. By what percentage will the quantity supplied ${way}?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [ORIGINAL_BASE, OTHERS_FIXED, 'Percentages in the options are rounded to two decimal places.'],
      hints: ['First find the percentage change in price.', 'Percentage change in quantity supplied = Es × percentage change in price.'],
      working: [
        { title: 'Change in price', text: `${rupees(Math.abs(p2 - p1))} ÷ ${rupees(p1)} = ${pctText(dp)}` },
        { title: 'Change in quantity supplied', text: `${fixed2(e)} × ${pctText(dp)} = ${pctText(answer)}` },
      ],
      explanation: `An elasticity of ${fixed2(e)} means quantity supplied moves ${fixed2(e)} times as much as price in percentage terms, so it will ${way} by ${pctText(answer)}.`,
      answer,
      errors: [
        err(e * (Math.abs(p2 - p1) / p2) * 100, 'Measured the price change from the new price.', 'Percentage changes are measured from the original price.', true),
        err(dp / e, 'Divided the price change by the elasticity.', 'Es = % change in quantity ÷ % change in price, so the quantity change is Es × the price change.'),
        err(dp, 'Took quantity to change by the same percentage as price.', `That would be true only for an elasticity of 1; here it is ${fixed2(e)}.`),
        err(e * Math.abs(p2 - p1), 'Multiplied the elasticity by the change in rupees.', 'The elasticity multiplies the percentage change in price.'),
      ],
      format: PCT,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const e = Number(/ is (\d+\.\d+)\./.exec(t)?.[1]);
    const [p1, p2] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    if (p1 === undefined || p2 === undefined) return false;
    return showsValue(q, Math.abs((p2 / p1 - 1) * e * 100));
  },
};

// ---------------------------------------------------------------- c5: the arc method

export const arcElasticityTemplate: Template<McqQuestion> = {
  ...mcqMeta('arc-supply-elasticity', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const p1 = rng.pick(good.prices);
    const rise = rng.bool();
    const p2 = p1 * (1 + ((rise ? 1 : -1) * rng.pick([10, 20, 25, 50])) / 100);
    const q1 = rng.step(200, 4000, 20);
    const q2 = q1 * (1 + ((rise ? 1 : -1) * rng.pick([5, 10, 15, 20, 25, 30, 40, 50, 60])) / 100);
    if (!isWhole(p2) || !isWhole(q2) || q2 <= 0) return null;
    const dq = Math.abs(q2 - q1);
    const dpr = Math.abs(p2 - p1);
    const arc = roundSafe((dq / (q1 + q2)) * ((p1 + p2) / dpr), 2);
    if (arc === null) return null;
    return figureMcq(rng, {
      prompt: rich(`The price of ${good.name} and the quantity supplied a week before and after a price change are shown below. Find the arc elasticity of supply between the two prices.`, [
        priceTable(good, p1, q1, Math.round(p2), Math.round(q2)),
      ]),
      conventions: [ARC_METHOD, TWO_DP, OTHERS_FIXED],
      hints: ['Es = [(Q2 − Q1) ÷ (Q2 + Q1)] × [(P2 + P1) ÷ (P2 − P1)].', 'The sums use both the old and the new values.'],
      working: [
        { title: 'Quantity term', text: `${count(dq)} ÷ (${count(q1)} + ${count(q2)}) = ${count(dq)} ÷ ${count(q1 + q2)}` },
        { title: 'Price term', text: `(${count(p1)} + ${count(p2)}) ÷ ${count(dpr)} = ${count(p1 + p2)} ÷ ${count(dpr)}` },
        { title: 'Arc elasticity', text: `${roundTo(dq / (q1 + q2), 4)} × ${roundTo((p1 + p2) / dpr, 4)} = ${fixed2(arc)}` },
      ],
      explanation: `Measured against both ends of the stretch, the elasticity of supply between the two prices is ${fixed2(arc)}.`,
      answer: arc,
      errors: [
        err((dq / q1) / (dpr / p1), 'Used the percentage method, dividing by the original values.', 'Arc elasticity divides by the sums of the old and new values, not by the original values alone.', true),
        err((dq / q2) / (dpr / p2), 'Took the new price and quantity as the base.', 'The arc method uses the sums of the old and new values.'),
        err((dpr / (p1 + p2)) / (dq / (q1 + q2)), 'Divided the price term by the quantity term.', 'The quantity term goes on top.'),
        err((dq / ((q1 + q2) / 2)) * ((p1 + p2) / dpr), 'Divided the quantity change by the average but used the sum for price.', 'Use sums for both terms, or averages for both; mixing them doubles the answer.'),
        err((dq / (q1 + q2)) * (((p1 + p2) / 2) / dpr), 'Divided the quantity change by the sum but used the average for price.', 'Use sums for both terms, or averages for both; mixing them halves the answer.'),
      ],
      format: ELASTICITY,
    });
  }),
  verify(q) {
    const t = readPriceTable(q);
    if (t === null) return false;
    const [p1, q1, p2, q2] = t;
    const midQ = (q1 + q2) / 2;
    const midP = (p1 + p2) / 2;
    return showsValue(q, ((q2 - q1) / midQ) / ((p2 - p1) / midP));
  },
};

// ---------------------------------------------------------------- c5: the point method

/** Es at price p on Qs = i + dP, with the slips a point-method question offers. */
function pointSlips(p: number, q: number, d: number) {
  return [
    err(q / (d * p), 'Turned the formula upside down.', 'Es = (dQ ÷ dP) × (P ÷ Q), so the slope and the price are on top.', true),
    err((d * q) / p, 'Multiplied the slope by Q ÷ P.', 'The ratio in the formula is P ÷ Q.'),
    err(p / q, 'Left out the slope.', 'The ratio P ÷ Q must be multiplied by dQ ÷ dP.'),
    err(d, 'Stopped at the slope.', 'The slope alone is not an elasticity; it needs the ratio P ÷ Q.'),
  ];
}

export const pointElasticityTemplate: Template<McqQuestion> = {
  ...mcqMeta('point-supply-elasticity-from-function', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const p = rng.pick(good.prices);
    const d = rng.int(2, 15);
    const q = rng.step(100, 3000, 20);
    const i = q - d * p;
    if (i === 0) return null;
    const e = roundSafe((d * p) / q, 2);
    if (e === null) return null;
    const text = `The supply function of ${good.name} is ${supplyText(i, d)}, where Qs is the quantity in ${good.units} a week and P is the price in rupees. What is the elasticity of supply when the price is ${rupees(p)}?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [POINT_METHOD, TWO_DP],
      hints: ['First find the quantity supplied at that price.', 'Then use Es = (dQ ÷ dP) × (P ÷ Q).'],
      working: [
        { title: 'Quantity at that price', text: `${supplyText(i, d).slice(5)} at P = ${count(p)} gives ${count(q)}` },
        { title: 'Point elasticity', text: `${d} × ${count(p)} ÷ ${count(q)} = ${fixed2(e)}` },
      ],
      explanation: `At ${rupees(p)}, ${count(q)} ${good.units} are supplied, so Es = ${d} × ${count(p)} ÷ ${count(q)} = ${fixed2(e)}.`,
      answer: e,
      errors: pointSlips(p, q, d),
      format: ELASTICITY,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [i, d] = readSupply(t);
    const p = Number(/price is ₹ ([\d,]+)/.exec(t)?.[1]?.replace(/,/g, ''));
    // Es = 1 − i ÷ Q for a straight line Q = i + dP.
    return showsValue(q, 1 - i / (i + d * p));
  },
};

export const elasticityAtEquilibriumTemplate: Template<McqQuestion> = {
  ...mcqMeta('supply-elasticity-at-equilibrium', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const m = market(rng, good);
    if (m === null) return null;
    const { a, b, c, d, pe, qe } = m;
    const e = roundSafe((d * pe) / qe, 2);
    if (e === null) return null;
    const text = `In a competitive market for ${good.name}, ${demandText(a, b)} and ${supplyText(-c, d)}. What is the elasticity of supply at the equilibrium?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [LINEAR_MARKET, POINT_METHOD, TWO_DP],
      hints: ['Set Qd equal to Qs to find P, then find Q.', 'Use the slope of the supply function, not of the demand function.'],
      working: [
        { title: 'Equilibrium price', text: `${count(a)} − ${b}P = −${count(c)} + ${d}P, so P = ${count(a + c)} ÷ ${b + d} = ${count(pe)}` },
        { title: 'Equilibrium quantity', text: `${count(a)} − ${b} × ${count(pe)} = ${count(qe)}` },
        { title: 'Elasticity of supply', text: `${d} × ${count(pe)} ÷ ${count(qe)} = ${fixed2(e)}` },
      ],
      explanation: `The market clears at ${rupees(pe)} and ${count(qe)} units, where Es = ${fixed2(e)}.`,
      answer: e,
      errors: [
        err((b * pe) / qe, 'Used the slope of the demand function.', 'Elasticity of supply uses the slope of the supply function.', true),
        err(qe / (d * pe), 'Turned the formula upside down.', 'Es = (dQ ÷ dP) × (P ÷ Q).'),
        err((d * qe) / pe, 'Multiplied the slope by Q ÷ P.', 'The ratio in the formula is P ÷ Q.'),
        err(pe / qe, 'Left out the slope.', 'The ratio P ÷ Q must be multiplied by dQ ÷ dP.'),
      ],
      format: ELASTICITY,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [a, b] = readDemand(t);
    const [i, d] = readSupply(t);
    const p = (a - i) / (b + d);
    return showsValue(q, 1 - i / (a - b * p));
  },
};

export const priceForElasticityTemplate: Template<McqQuestion> = {
  ...mcqMeta('price-for-given-supply-elasticity', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const p = rng.pick(good.prices);
    const k = rng.pick([1.25, 1.5, 2, 2.5, 3, 4]);
    const d = rng.int(2, 15);
    const c = (d * p * (k - 1)) / k;
    if (!isWhole(c)) return null;
    const text = `The supply function of ${good.name} is ${supplyText(-c, d)}, where Qs is the quantity in ${good.units} a week and P is the price in rupees. At what price is the elasticity of supply equal to ${fixed2(k)}?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [POINT_METHOD],
      hints: [`Write Es as ${d}P ÷ (${d}P − ${count(c)}).`, `Set that equal to ${fixed2(k)} and solve for P.`],
      working: [
        { title: 'Set up', text: `${d}P ÷ (${d}P − ${count(c)}) = ${fixed2(k)}` },
        { title: 'Rearrange', text: `${d}P × (${fixed2(k)} − 1) = ${fixed2(k)} × ${count(c)}` },
        { title: 'Price', text: `P = ${rupees(p)}` },
      ],
      explanation: `At ${rupees(p)} the quantity supplied is ${count(d * p - c)} ${good.units}, and ${d} × ${count(p)} ÷ ${count(d * p - c)} = ${fixed2(k)}.`,
      answer: p,
      errors: [
        err((k * c) / d, 'Forgot the minus one when rearranging.', `The rearranged form has (${fixed2(k)} − 1) on the left.`, true),
        err(c / d, 'Found the price at which supply starts.', 'That price gives a quantity of zero, not the elasticity asked for.'),
        err(c / (d * (k - 1)), 'Forgot to multiply by the elasticity on the right.', `The right side is ${fixed2(k)} × ${count(c)}.`),
        err((d * c) / (d * d - k), 'Took the elasticity as slope × Q ÷ P.', 'The ratio in the formula is P ÷ Q.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [i, d] = readSupply(t);
    const k = Number(/equal to (\d+\.\d+)\?/.exec(t)?.[1]);
    const shown = readSigned(answerText(q));
    return Math.abs((d * shown) / (i + d * shown) - k) < 1e-9;
  },
};

// ---------------------------------------------------------------- c5: the point formula on a straight line

const ELASTIC = 'Elastic at every point: Es above 1';
const UNITARY = 'Unit elastic at every point: Es = 1';
const INELASTIC = 'Inelastic at every point: Es between 0 and 1';
const VARIES = 'Es is 1 at the mid-point of the line, above 1 on one side and below 1 on the other';

export const lineReadingTemplate: Template<McqQuestion> = {
  ...mcqMeta('straight-line-supply-reading', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const kind = rng.pick(['price', 'origin', 'quantity'] as const);
    const start = rng.pick(good.prices);
    const units = rng.step(200, 2000, 100);
    const text =
      kind === 'origin'
        ? `The supply curve of ${good.name} is a straight line which, extended downward, passes through the origin. How does the elasticity of supply behave along the line?`
        : kind === 'price'
          ? `The supply curve of ${good.name} is a straight line which, extended downward, meets the price axis at ${rupees(start)}. Sellers offer nothing at or below that price. How does the elasticity of supply behave along the line?`
          : `The supply curve of ${good.name} is a straight line which, extended downward, meets the quantity axis at ${count(units)} ${good.units}. How does the elasticity of supply behave along the line?`;
    const correct = kind === 'origin' ? UNITARY : kind === 'price' ? ELASTIC : INELASTIC;
    const reason =
      kind === 'origin'
        ? 'Quantity and price change in the same proportion, because the line is Q = dP.'
        : kind === 'price'
          ? 'The line is Q = −c + dP: the part dP is larger than Q, so dP ÷ Q is above 1.'
          : 'The line is Q = c + dP: the part dP is smaller than Q, so dP ÷ Q is below 1.';
    const pool = [ELASTIC, UNITARY, INELASTIC].filter((x) => x !== correct);
    const swap = kind === 'price' ? INELASTIC : kind === 'quantity' ? ELASTIC : (pool[0] as string);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: ['Only the part of the line at positive quantities and prices is read.', OTHERS_FIXED],
      hints: ['Write the line as Q = (a fixed number) + dP, and use Es = dP ÷ Q.', 'Compare dP with Q.'],
      working: [{ title: 'Es = dP ÷ Q', text: reason }],
      explanation: `${reason} So the supply is ${correct.split(':')[0]?.toLowerCase()}.`,
      correct,
      errors: [
        err(swap, kind === 'origin' ? 'Took a line from the origin for a line from the price axis.' : 'Swapped the two axis rules.', 'A line from the price axis is elastic; a line from the quantity axis is inelastic; a line from the origin is unit elastic.', true),
        err(VARIES, 'Carried over the rule for a straight-line demand curve.', 'That rule is for a falling line that meets both axes; a rising supply line does not behave that way.'),
        ...pool.filter((x) => x !== swap).map((x) => err(x, 'Picked the wrong axis rule.', 'A line from the price axis is elastic; a line from the quantity axis is inelastic; a line from the origin is unit elastic.')),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const a = answerText(q);
    if (/through the origin/.test(t)) return a === UNITARY;
    return a === (/meets the price axis/.test(t) ? ELASTIC : INELASTIC);
  },
};

// ---------------------------------------------------------------- c6: limited capacity

export const capacityTemplate: Template<McqQuestion> = {
  ...mcqMeta('limited-capacity-supply-schedule', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const p1 = rng.pick(good.prices);
    const x = rng.pick([5, 10, 20]);
    const y = rng.pick([10, 20, 25]);
    const e1 = rng.pick([2, 2.5, 3, 4]);
    const e2 = rng.pick([0.2, 0.25, 0.4, 0.5]);
    const p2 = p1 * (1 + x / 100);
    const p3 = p2 * (1 + y / 100);
    const q1 = rng.step(400, 4000, 100);
    const q2 = q1 * (1 + (e1 * x) / 100);
    const q3 = q2 * (1 + (e2 * y) / 100);
    if (![p2, p3, q2, q3].every(isWhole)) return null;
    const first = fixed2(e1);
    const second = fixed2(e2);
    const label = (a: string, b: string, end: string) => `Es = ${a} from the first to the second price and ${b} from the second to the third: ${end}`;
    const SPARE = 'spare capacity is being used up';
    const LOOSE = 'supply becomes easier to expand as output grows';
    const text = `An industry’s supply schedule for ${good.name} is below. Using the percentage method for each stretch, what are the two elasticities of supply, and what do they suggest?`;
    return textMcq(rng, {
      prompt: rich(text, [
        table(
          [`Price (per ${good.unit})`, 'Quantity supplied'],
          [
            [rupees(p1), `${count(q1)} ${good.units}`],
            [rupees(p2), `${count(q2)} ${good.units}`],
            [rupees(p3), `${count(q3)} ${good.units}`],
          ],
        ),
      ]),
      conventions: [PERCENT_METHOD, 'For each stretch, the original values are those at the lower price.', TWO_DP, OTHERS_FIXED],
      hints: ['Work out each stretch from its own lower price and quantity.', 'Falling elasticity means sellers find it harder to add output.'],
      working: [
        { title: 'First stretch', text: `${pctTextOf(q2, q1)} ÷ ${pctTextOf(p2, p1)} = ${first}` },
        { title: 'Second stretch', text: `${pctTextOf(q3, q2)} ÷ ${pctTextOf(p3, p2)} = ${second}` },
      ],
      explanation: 'At low output, firms have idle capacity and respond strongly to a price rise. Near full capacity, more output needs new plant, so the price must rise a lot for a small extra quantity.',
      correct: label(first, second, SPARE),
      errors: [
        err(label(first, second, LOOSE), 'Read the fall in elasticity the wrong way round.', 'A falling elasticity means supply is getting harder, not easier, to expand.', true),
        err(label(fixed2(1 / e1), fixed2(1 / e2), LOOSE), 'Divided the price change by the quantity change.', 'Elasticity puts the change in quantity on top.'),
        err(label(fixed2((q2 / q1 - 1) / (1 - p1 / p2)), fixed2((q3 / q2 - 1) / (1 - p2 / p3)), SPARE), 'Measured the price change from the higher price.', 'Each stretch is measured from its lower price and quantity.'),
      ],
    });
  }),
  verify(q) {
    const [p1, q1] = rowOf(q, 0) as [number, number];
    const [p2, q2] = rowOf(q, 1) as [number, number];
    const [p3, q3] = rowOf(q, 2) as [number, number];
    const a = answerText(q);
    const e1 = fixed2((q2 / q1 - 1) / (p2 / p1 - 1));
    const e2 = fixed2((q3 / q2 - 1) / (p3 / p2 - 1));
    return a.startsWith(`Es = ${e1} from`) && a.includes(` and ${e2} from`) && a.endsWith('spare capacity is being used up');
  },
};

const pctTextOf = (to: number, from: number) => pctText((to / from - 1) * 100);
