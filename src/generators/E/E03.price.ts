/**
 * E03 price elasticity from figures: the percentage method (c4), the arc method (c5), the
 * geometric method on a straight-line curve and the total outlay a price change leads to (c6).
 * Each verify works the elasticity from the printed table by a different route (shares instead of
 * products, or the line's own intercepts).
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import {
  ABSOLUTE,
  ARC_METHOD,
  ELASTICITY,
  GOODS,
  ORIGINAL_BASE,
  OTHERS_FIXED,
  PCT,
  PERCENT_METHOD,
  RUPEES,
  TWO_DP,
  count,
  err,
  figureMcq,
  mcqMeta,
  numbersIn,
  pctChange,
  pctText,
  person,
  readSigned,
  roundSafe,
  rowOf,
  rupees,
  seller,
  showsSigned,
  signed,
  amountOf,
  unitsFormat,
  withRetries,
  type Good,
  type McqBody,
} from './E03.shared';

const isWhole = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;

/** Before-and-after table of price and quantity demanded. */
function priceTable(good: Good, p1: number, q1: number, p2: number, q2: number) {
  return table(
    ['When', `Price (per ${good.unit})`, 'Quantity demanded'],
    [
      ['Before', rupees(p1), `${count(q1)} ${good.units}`],
      ['After', rupees(p2), `${count(q2)} ${good.units}`],
    ],
  );
}

/** Reads [p1, q1, p2, q2] back from a before-and-after table. */
function readPriceTable(q: McqQuestion): [number, number, number, number] | null {
  const [p1, q1] = rowOf(q, 0).slice(1);
  const [p2, q2] = rowOf(q, 1).slice(1);
  if ([p1, q1, p2, q2].some((x) => x === undefined || !Number.isFinite(x))) return null;
  return [p1, q1, p2, q2] as [number, number, number, number];
}

const ELASTICITIES = [0.4, 0.5, 0.6, 0.75, 0.8, 1.2, 1.25, 1.5, 1.6, 2, 2.5, 3] as const;

/** A price change of a clean percentage and a quantity change that gives elasticity `e` exactly. */
function cleanChange(rng: Parameters<Template['generate']>[0], good: Good, e: number) {
  const p1 = rng.pick(good.prices);
  const dp = rng.pick([5, 10, 20, 25]);
  const rise = rng.bool();
  const p2 = p1 * (1 + ((rise ? 1 : -1) * dp) / 100);
  const q1 = rng.step(200, 6000, 20);
  const q2 = q1 * (1 - ((rise ? 1 : -1) * e * dp) / 100);
  if (!isWhole(p2) || !isWhole(q2) || q2 <= 0) return null;
  return { p1, p2: Math.round(p2), q1, q2: Math.round(q2), dp, rise };
}

// ---------------------------------------------------------------- c4: the percentage method

export const percentElasticityTemplate: Template<McqQuestion> = {
  ...mcqMeta('percent-method-elasticity', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const e = rng.pick(ELASTICITIES);
    const c = cleanChange(rng, good, e);
    if (c === null) return null;
    const { p1, p2, q1, q2, dp } = c;
    const dq = Math.abs(pctChange(q1, q2));
    const text = rng.pick([
      `${seller(rng)} changes the price of its ${good.name} as shown below, and weekly sales change with it. What is the price elasticity of demand?`,
      `After a change in the price of ${good.name}, ${person(rng)} records the weekly quantity demanded in a market, shown below. What is the price elasticity of demand?`,
      `The table gives the price and the quantity demanded of ${good.name} in a town before and after a price change. Find the price elasticity of demand.`,
    ]);
    return figureMcq(rng, {
      prompt: rich(text, [priceTable(good, p1, q1, p2, q2)]),
      conventions: [PERCENT_METHOD, ABSOLUTE, OTHERS_FIXED],
      hints: ['Elasticity = percentage change in quantity ÷ percentage change in price.', 'Measure both changes from the “Before” row.'],
      working: [
        { title: 'Change in quantity', text: `${count(Math.abs(q2 - q1))} ÷ ${count(q1)} = ${pctText(dq)}` },
        { title: 'Change in price', text: `${rupees(Math.abs(p2 - p1))} ÷ ${rupees(p1)} = ${pctText(dp)}` },
        { title: 'Elasticity', text: `${pctText(dq)} ÷ ${pctText(dp)} = ${signed(e)}` },
      ],
      explanation: `Quantity changes by ${pctText(dq)} for a ${pctText(dp)} change in price, so the elasticity is ${signed(e)}.`,
      answer: e,
      errors: [
        err(
          (Math.abs(q2 - q1) / q2) / (Math.abs(p2 - p1) / p2),
          'Took the new price and quantity as the base.',
          'The percentage method measures each change from the original price and quantity.',
          true,
        ),
        err(
          (Math.abs(q2 - q1) / (q1 + q2)) / (Math.abs(p2 - p1) / (p1 + p2)),
          'Used the arc (mid-point) formula.',
          'The question asks for the percentage method, which divides by the original values, not by their average.',
        ),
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
    const shareQ = q2 / q1 - 1;
    const shareP = p2 / p1 - 1;
    return showsSigned(q, Math.abs(shareQ / shareP));
  },
};

// ---------------------------------------------------------------- c4: quantity change from the elasticity

export const quantityChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('quantity-change-from-elasticity', 'c4', 'easy'),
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
    const way = rise ? 'fall' : 'rise';
    const text = `The price elasticity of demand for ${good.name} is ${signed(e)}. ${seller(rng)} ${rise ? 'raises' : 'cuts'} the price from ${rupees(p1)} to ${rupees(Math.round(p2))} a ${good.unit}. By what percentage will the quantity demanded ${way}?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [ORIGINAL_BASE, OTHERS_FIXED, 'Percentages in the options are rounded to two decimal places.'],
      hints: ['First find the percentage change in price.', 'Percentage change in quantity = elasticity × percentage change in price.'],
      working: [
        { title: 'Change in price', text: `${rupees(Math.abs(p2 - p1))} ÷ ${rupees(p1)} = ${pctText(dp)}` },
        { title: 'Change in quantity', text: `${signed(e)} × ${pctText(dp)} = ${pctText(answer)}` },
      ],
      explanation: `An elasticity of ${signed(e)} means quantity moves ${signed(e)} times as much as price in percentage terms, so it will ${way} by ${pctText(answer)}.`,
      answer,
      errors: [
        err(e * (Math.abs(p2 - p1) / p2) * 100, 'Measured the price change from the new price.', 'Percentage changes are measured from the original price.', true),
        err(dp / e, 'Divided the price change by the elasticity.', 'Elasticity = % change in quantity ÷ % change in price, so the quantity change is elasticity × price change.'),
        err(dp, 'Took quantity to change by the same percentage as price.', `That would be true only for an elasticity of 1; here it is ${signed(e)}.`),
        err(e * Math.abs(p2 - p1), 'Multiplied the elasticity by the change in rupees.', 'The elasticity multiplies the percentage change in price.'),
      ],
      format: PCT,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const e = Number(/demand for .+? is (\d+\.\d+)\./.exec(t)?.[1]);
    const [p1, p2] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    if (p1 === undefined || p2 === undefined) return false;
    return showsSigned(q, Math.abs((p2 / p1 - 1) * e * 100));
  },
};

// ---------------------------------------------------------------- c4: price needed for a sales target

export const priceForTargetTemplate: Template<McqQuestion> = {
  ...mcqMeta('price-for-sales-target', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const e = rng.pick([1.25, 1.5, 2, 2.5, 0.5, 0.8]);
    const x = rng.pick([5, 10, 15, 20, 25, 30]);
    if (x * e >= 60) return null;
    const p = rng.pick(good.prices);
    const cut = x / e;
    if (cut > 50) return null;
    const newPrice = p * (1 - cut / 100);
    if (!isWhole(newPrice)) return null;
    const who = seller(rng);
    const text = `${who} sells ${good.name} at ${rupees(p)} a ${good.unit}. The price elasticity of demand is ${signed(e)}. To raise the quantity sold by ${x}%, what price should ${who} charge?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [ORIGINAL_BASE, OTHERS_FIXED],
      hints: ['Percentage change in price needed = percentage change in quantity wanted ÷ elasticity.', 'Then take that percentage off the present price.'],
      working: [
        { title: 'Price cut needed', text: `${x}% ÷ ${signed(e)} = ${pctText(cut)}` },
        { title: 'New price', text: `${rupees(p)} − ${pctText(cut)} of ${rupees(p)} = ${rupees(newPrice)}` },
      ],
      explanation: `With an elasticity of ${signed(e)}, a ${pctText(cut)} price cut raises the quantity by ${x}%, so the price should be ${rupees(newPrice)}.`,
      answer: newPrice,
      errors: [
        err(p * (1 - (x * e) / 100), 'Multiplied the target by the elasticity.', 'The price change needed is the quantity change ÷ elasticity.', true),
        err(p * (1 - x / 100), `Cut the price by ${x}%, the same as the sales target.`, `Equal percentages hold only when the elasticity is 1; here it is ${signed(e)}.`),
        err(p * (1 + cut / 100), 'Raised the price instead of cutting it.', 'Demand slopes downward, so selling more needs a lower price.'),
        err(p / (1 + cut / 100), 'Measured the cut from the new price.', 'Percentage changes are measured from the present price.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const p = Number(/at ₹ ([\d,]+) a/.exec(t)?.[1]?.replace(/,/g, ''));
    const e = Number(/demand is (\d+\.\d+)\./.exec(t)?.[1]);
    const x = Number(/by (\d+)%/.exec(t)?.[1]);
    // The new price, at that elasticity, must raise the quantity by exactly x%.
    const shown = readSigned(q.options.find((o) => o.id === q.answer)?.text);
    return Math.abs(e * (1 - shown / p) * 100 - x) < 0.01 && showsSigned(q, p - (p * x) / e / 100);
  },
};

// ---------------------------------------------------------------- c4: new quantity after a price change

export const newQuantityTemplate: Template<McqQuestion> = {
  ...mcqMeta('new-quantity-after-price-change', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const e = rng.pick(ELASTICITIES);
    const c = cleanChange(rng, good, e);
    if (c === null) return null;
    const { p1, p2, q1, q2, dp, rise } = c;
    const sign = rise ? -1 : 1;
    const text = `${seller(rng)} sells ${amountOf(good, q1)} a week at ${rupees(p1)} a ${good.unit}. The price elasticity of demand is ${signed(e)}. If the price ${rise ? 'rises' : 'falls'} to ${rupees(p2)}, how many ${good.units} a week will be demanded?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [ORIGINAL_BASE, OTHERS_FIXED],
      hints: ['Find the percentage change in price from the old price.', 'Quantity changes by elasticity × that percentage, in the opposite direction to price.'],
      working: [
        { title: 'Change in price', text: `${rupees(Math.abs(p2 - p1))} ÷ ${rupees(p1)} = ${pctText(dp)}` },
        { title: 'Change in quantity', text: `${signed(e)} × ${pctText(dp)} = ${pctText(e * dp)} ${rise ? 'fall' : 'rise'}` },
        { title: 'New quantity', text: `${count(q1)} ${rise ? '−' : '+'} ${pctText(e * dp)} of ${count(q1)} = ${count(q2)}` },
      ],
      explanation: `A ${pctText(dp)} price ${rise ? 'rise' : 'fall'} with elasticity ${signed(e)} ${rise ? 'cuts' : 'raises'} demand by ${pctText(e * dp)}, to ${count(q2)} ${good.units}.`,
      answer: q2,
      errors: [
        err(q1 * (1 + (sign * e * Math.abs(p2 - p1)) / p2), 'Measured the price change from the new price.', 'Percentage changes are measured from the original price.', true),
        err(q1 * (1 - (sign * e * dp) / 100), 'Moved quantity in the same direction as price.', 'Under the law of demand, quantity moves opposite to price.'),
        err(q1 * (1 + (sign * dp) / e / 100), 'Divided the price change by the elasticity.', 'The quantity change is elasticity × price change.'),
        err((q1 * e * dp) / 100, 'Gave the change in quantity, not the new quantity.', 'The question asks how many units will be demanded.'),
      ],
      format: unitsFormat(good.units),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const q1 = Number(/sells ([\d,]+) /.exec(t)?.[1]?.replace(/,/g, ''));
    const [p1, p2] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const e = Number(/demand is (\d+\.\d+)\./.exec(t)?.[1]);
    if (p1 === undefined || p2 === undefined) return false;
    // e = (Δq / q1) ÷ (Δp / p1), solved for the new quantity.
    return showsSigned(q, q1 - (e * q1 * (p2 - p1)) / p1);
  },
};

// ---------------------------------------------------------------- c5: the arc method

export const arcElasticityTemplate: Template<McqQuestion> = {
  ...mcqMeta('arc-elasticity', 'c5', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const p1 = rng.pick(good.prices);
    const rise = rng.bool();
    const p2 = p1 * (1 + ((rise ? 1 : -1) * rng.pick([10, 20, 25, 50])) / 100);
    const q1 = rng.step(200, 4000, 20);
    const q2 = q1 * (1 - ((rise ? 1 : -1) * rng.pick([5, 10, 15, 20, 25, 30, 40, 50, 60])) / 100);
    if (!isWhole(p2) || !isWhole(q2) || q2 <= 0) return null;
    const dq = Math.abs(q2 - q1);
    const dpr = Math.abs(p2 - p1);
    const arc = roundSafe((dq / (q1 + q2)) / (dpr / (p1 + p2)), 2);
    if (arc === null) return null;
    const text = rng.pick([
      `The price and weekly demand for ${good.name} at ${seller(rng)} before and after a price change are shown below. Find the arc elasticity of demand between the two prices.`,
      `${person(rng)} studies the market for ${good.name}. Find the price elasticity of demand over the stretch of the demand curve between the two prices below.`,
    ]);
    return figureMcq(rng, {
      prompt: rich(text, [priceTable(good, p1, q1, Math.round(p2), Math.round(q2))]),
      conventions: [ARC_METHOD, ABSOLUTE, TWO_DP, OTHERS_FIXED],
      hints: ['Arc elasticity = [ΔQ ÷ (Q1 + Q2)] ÷ [ΔP ÷ (P1 + P2)].', 'Using the sums of the old and new values gives the same answer whichever way the price moves.'],
      working: [
        { title: 'Quantity term', text: `${count(dq)} ÷ (${count(q1)} + ${count(q2)}) = ${count(dq)} ÷ ${count(q1 + q2)}` },
        { title: 'Price term', text: `${count(dpr)} ÷ (${count(p1)} + ${count(p2)}) = ${count(dpr)} ÷ ${count(p1 + p2)}` },
        { title: 'Arc elasticity', text: `${roundTo(dq / (q1 + q2), 4)} ÷ ${roundTo(dpr / (p1 + p2), 4)} = ${signed(arc)}` },
      ],
      explanation: `Measured against the mid-points of the two prices and the two quantities, the elasticity over this stretch is ${signed(arc)}.`,
      answer: arc,
      errors: [
        err((dq / q1) / (dpr / p1), 'Used the percentage method, dividing by the original values.', 'Arc elasticity divides by the sums (or averages) of the old and new values, not by the original values alone.', true),
        err((dq / q2) / (dpr / p2), 'Took the new price and quantity as the base.', 'The arc method uses the sums of the old and new values.'),
        err((dpr / (p1 + p2)) / (dq / (q1 + q2)), 'Divided the price term by the quantity term.', 'The quantity term goes on top.'),
        err((dq / ((q1 + q2) / 2)) / (dpr / (p1 + p2)), 'Divided the quantity change by the average but the price change by the sum.', 'Use sums for both terms, or averages for both; mixing them doubles the answer.'),
        err((dq / (q1 + q2)) / (dpr / ((p1 + p2) / 2)), 'Divided the quantity change by the sum but the price change by the average.', 'Use sums for both terms, or averages for both; mixing them halves the answer.'),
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
    return showsSigned(q, Math.abs(((q2 - q1) / midQ) / ((p2 - p1) / midP)));
  },
};

// ---------------------------------------------------------------- c6: geometric method on a straight line

export const geometricPointTemplate: Template<McqQuestion> = {
  ...mcqMeta('geometric-point-elasticity', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const top = rng.step(50, 600, 10);
    const share = rng.pick([0.2, 0.25, 0.3, 0.4, 0.6, 0.7, 0.75, 0.8]);
    const p = top * share;
    const base = rng.step(500, 8000, 100);
    const qty = base * (1 - share);
    if (!isWhole(p) || !isWhole(qty)) return null;
    const e = roundSafe(p / (top - p), 2);
    if (e === null) return null;
    const text = `The demand curve for ${good.name} in a market is a straight line. It meets the price axis at ${rupees(top)}, the price at which nothing is bought, and the quantity axis at ${count(base)} ${good.units}, the quantity demanded at a zero price. What is the price elasticity of demand at the point where the price is ${rupees(p)} and ${count(qty)} ${good.units} are demanded?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: ['Use the geometric method: elasticity at a point = lower segment ÷ upper segment of the demand line.', ABSOLUTE, TWO_DP],
      hints: [
        'The lower segment runs from the point down to the quantity axis; the upper segment runs from the point up to the price axis.',
        'Their ratio equals the price at the point ÷ (price where demand is zero − price at the point).',
      ],
      working: [
        { title: 'Lower segment ÷ upper segment', text: `${rupees(p)} ÷ (${rupees(top)} − ${rupees(p)}) = ${count(p)} ÷ ${count(top - p)}` },
        { title: 'Elasticity', text: signed(e) },
      ],
      explanation: `At that point the lower segment is ${signed(e)} times the upper segment, so the elasticity is ${signed(e)}; ${e > 1 ? 'demand is elastic above the mid-point of the line' : e < 1 ? 'demand is inelastic below the mid-point of the line' : 'the mid-point has unit elasticity'}.`,
      answer: e,
      errors: [
        err((top - p) / p, 'Divided the upper segment by the lower segment.', 'Point elasticity is the lower segment ÷ the upper segment.', true),
        err(p / top, 'Divided the lower segment by the whole line.', 'The lower segment is compared with the upper segment, not with the whole line.'),
        err((top - p) / top, 'Divided the upper segment by the whole line.', 'Elasticity is lower segment ÷ upper segment.'),
      ],
      format: ELASTICITY,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [top, base, p, qty] = numbersIn(t.replace(/elasticity/g, ''));
    if (top === undefined || base === undefined || p === undefined || qty === undefined) return false;
    // Along the quantity axis: lower segment ∝ base − qty, upper segment ∝ qty.
    return Math.abs(qty - base * (1 - p / top)) < 1e-6 && showsSigned(q, (base - qty) / qty);
  },
};

// ---------------------------------------------------------------- c6: total revenue after a price change

export const revenueAfterChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('revenue-after-price-change', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const e = rng.pick([0.4, 0.5, 0.6, 0.8, 1.2, 1.5, 2, 2.5]);
    const c = cleanChange(rng, good, e);
    if (c === null) return null;
    const { p1, p2, q1, q2, dp, rise } = c;
    const tr1 = p1 * q1;
    const tr2 = p2 * q2;
    const sign = rise ? -1 : 1;
    const text = `${seller(rng)} sells ${amountOf(good, q1)} a month at ${rupees(p1)} a ${good.unit}. The price elasticity of demand is ${signed(e)}. The price is ${rise ? 'raised' : 'cut'} by ${dp}%. What will the monthly total revenue (the buyers’ total outlay) be?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [ORIGINAL_BASE, OTHERS_FIXED],
      hints: ['Find the new price and, from the elasticity, the new quantity.', 'Total revenue = price × quantity.'],
      working: [
        { title: 'New price', text: `${rupees(p1)} ${rise ? '+' : '−'} ${dp}% = ${rupees(p2)}` },
        { title: 'New quantity', text: `${signed(e)} × ${dp}% = ${pctText(e * dp)} ${rise ? 'fewer' : 'more'}: ${count(q2)} ${good.units}` },
        { title: 'Total revenue', text: `${rupees(p2)} × ${count(q2)} = ${rupees(tr2)}, against ${rupees(tr1)} before` },
      ],
      explanation: `Demand is ${e > 1 ? 'elastic' : 'inelastic'}, so ${rise ? 'raising' : 'cutting'} the price ${tr2 > tr1 ? 'raises' : 'lowers'} the total outlay, to ${rupees(tr2)}.`,
      answer: tr2,
      errors: [
        err(p2 * q1, 'Left the quantity unchanged.', `With an elasticity of ${signed(e)}, quantity changes by ${pctText(e * dp)}.`, true),
        err(p2 * q1 * (1 - (sign * e * dp) / 100), 'Moved quantity in the same direction as price.', 'Under the law of demand, quantity moves opposite to price.'),
        err(p1 * q2, 'Used the old price with the new quantity.', 'Revenue after the change is the new price × the new quantity.'),
        err(tr1, 'Assumed the total outlay stays the same.', `Outlay stays the same only when elasticity is 1; here it is ${signed(e)}.`),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const q1 = Number(/sells ([\d,]+) /.exec(t)?.[1]?.replace(/,/g, ''));
    const p1 = Number(/at ₹ ([\d,]+) a /.exec(t)?.[1]?.replace(/,/g, ''));
    const e = Number(/demand is (\d+\.\d+)\./.exec(t)?.[1]);
    const dp = Number(/by (\d+)%/.exec(t)?.[1]) / 100;
    const s = /raised/.test(t) ? 1 : -1;
    // Revenue index: (1 ± dp)(1 ∓ e·dp) times the old revenue.
    return showsSigned(q, p1 * q1 * (1 + s * dp) * (1 - s * e * dp));
  },
};
