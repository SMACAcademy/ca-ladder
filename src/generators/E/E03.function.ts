/**
 * E03 templates built on a linear demand function: reading the function (c1), point and arc
 * elasticity from it (c5), and the prices at which elasticity takes a given value (c6). Each verify
 * reads the function back from the prompt and checks the shown answer by substituting it.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  ABSOLUTE,
  ARC_METHOD,
  ELASTICITY,
  GOODS,
  RUPEES,
  TWO_DP,
  answerText,
  count,
  err,
  figureMcq,
  mcqMeta,
  readSigned,
  roundSafe,
  rowOf,
  rupees,
  seller,
  showsSigned,
  signed,
  unitsFormat,
  withRetries,
  type McqBody,
} from './E03.shared';

const isWhole = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
const num = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));

/** 'Q = 1,200 − 8P' */
const linear = (a: number, b: number) => `Q = ${count(a)} − ${b}P`;
/** Reads a and b back from 'Q = 1,200 − 8P'. */
function readLinear(t: string): [number, number] {
  const m = /Q = ([\d,]+) − ([\d.]+)P/.exec(t);
  return [num(m?.[1]), num(m?.[2])];
}

/** A linear demand curve Q = a − bP with a believable intercept for the good's prices. */
function line(rng: Parameters<Template['generate']>[0], price: number) {
  const b = rng.int(2, 12);
  const q = rng.step(100, 3000, 20);
  return { a: b * price + q, b };
}

// ---------------------------------------------------------------- c1: reading the demand function

const fnText = (a: number, b: number, c: number) => `Qd = ${count(a)} − ${b}P + ${c}I`;
function readFn(t: string): [number, number, number] {
  const m = /Qd = ([\d,]+) − (\d+)P \+ (\d+)I/.exec(t);
  return [num(m?.[1]), num(m?.[2]), num(m?.[3])];
}
const fnWhere = (units: string) =>
  `where Qd is the weekly quantity demanded in ${units}, P is the price in rupees and I is the average monthly household income in ₹ thousand`;

export const demandFunctionTemplate: Template<McqQuestion> = {
  ...mcqMeta('demand-function-value', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const p = rng.pick(good.prices);
    const b = rng.int(2, 10);
    if (b * p > 3000) return null;
    const c = rng.int(2, 9);
    const inc = rng.step(20, 120, 5);
    const a = Math.ceil((b * p + 100) / 100) * 100 + rng.step(0, 1500, 100);
    const qd = a - b * p + c * inc;
    const text = `The demand function for ${good.name} in a town is ${fnText(a, b, c)}, ${fnWhere(good.units)}. How many ${good.units} are demanded a week when the price is ${rupees(p)} and income is ₹ ${inc} thousand?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: ['Substitute the price and income exactly as given; income is in ₹ thousand.'],
      hints: ['The minus sign before the price term is the law of demand: a higher price means less is demanded.', 'Put P and I into the function.'],
      working: [
        { title: 'Price term', text: `${b} × ${p} = ${count(b * p)}` },
        { title: 'Income term', text: `${c} × ${inc} = ${count(c * inc)}` },
        { title: 'Quantity demanded', text: `${count(a)} − ${count(b * p)} + ${count(c * inc)} = ${count(qd)}` },
      ],
      explanation: `${count(qd)} ${good.units} are demanded: the price term lowers demand and the income term raises it, as for a normal good.`,
      answer: qd,
      errors: [
        err(a + b * p + c * inc, 'Added the price term.', 'The price term carries a minus sign: demand falls as price rises.', true),
        err(a - b * p, 'Left out the income term.', 'Income is a determinant in this function, so its term must be included.'),
        err(a - b * p - c * inc, 'Subtracted the income term.', 'The income term has a plus sign: higher income raises demand for this good.'),
        err(a - b * inc + c * p, 'Swapped price and income.', 'P multiplies the price coefficient and I the income coefficient.'),
      ],
      format: unitsFormat(good.units),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [a, b, c] = readFn(t);
    const p = num(/price is ₹ ([\d,]+)/.exec(t)?.[1]);
    const inc = num(/income is ₹ (\d+) thousand/.exec(t)?.[1]);
    return showsSigned(q, a + c * inc - b * p);
  },
};

export const functionShiftTemplate: Template<McqQuestion> = {
  ...mcqMeta('demand-function-shift-or-movement', 'c1', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const p1 = rng.pick(good.prices);
    const raw = p1 * rng.pick([1.1, 1.2, 1.25, 1.5]);
    if (!isWhole(raw)) return null;
    const p2 = Math.round(raw);
    const b = rng.int(2, 10);
    const c = rng.int(2, 9);
    const i1 = rng.step(20, 80, 5);
    const i2 = i1 + rng.step(5, 40, 5);
    if (b * p2 > 3000) return null;
    const a = Math.ceil((b * p2 + 100) / 100) * 100 + rng.step(0, 1500, 100);
    const shift = c * (i2 - i1);
    const move = b * (p2 - p1);
    if (Math.abs(shift - move) < 0.1 * Math.max(shift, move)) return null;
    const askShift = rng.bool();
    const text = `The demand function for ${good.name} is ${fnText(a, b, c)}, ${fnWhere(good.units)}. The price rises from ${rupees(p1)} to ${rupees(p2)} and income rises from ₹ ${i1} thousand to ₹ ${i2} thousand. ${
      askShift
        ? 'By how many units a week does the rise in income shift the demand curve to the right at every price?'
        : 'By how many units a week does the price rise alone cut the quantity demanded (the movement along the curve)?'
    }`;
    const errors = askShift
      ? [
          err(shift - move, 'Took the net change in quantity.', 'The net change mixes the shift with the movement caused by the price rise.', true),
          err(move, 'Gave the movement caused by the price rise.', 'A change in price moves buyers along the curve; the shift comes from income.'),
          err(c * i2, 'Multiplied by the new income level.', 'The shift is the income coefficient × the change in income.'),
          err(c * i1, 'Multiplied by the old income level.', 'The shift is the income coefficient × the change in income.'),
        ]
      : [
          err(shift, 'Gave the shift caused by the rise in income.', 'The movement along the curve comes from the price change alone.', true),
          err(Math.abs(shift - move), 'Took the net change in quantity.', 'The net change mixes the movement with the shift caused by income.'),
          err(b * p2, 'Multiplied by the new price level.', 'The movement is the price coefficient × the change in price.'),
          err(b * p1, 'Multiplied by the old price level.', 'The movement is the price coefficient × the change in price.'),
        ];
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: ['A change in the good’s own price is a movement along the demand curve; a change in income shifts the curve.'],
      hints: ['Hold price fixed to find the shift: only the income term changes.', 'Hold income fixed to find the movement: only the price term changes.'],
      working: [
        { title: 'Shift from income', text: `${c} × (${i2} − ${i1}) = ${count(shift)} more at every price` },
        { title: 'Movement from price', text: `${b} × (${p2} − ${p1}) = ${count(move)} fewer` },
        { title: 'Asked for', text: askShift ? `The shift: ${count(shift)} ${good.units}` : `The movement: ${count(move)} ${good.units}` },
      ],
      explanation: askShift
        ? `Income changes the demand curve itself: at every price, ${count(shift)} more ${good.units} are demanded.`
        : `The price rise moves buyers up along the curve, cutting quantity by ${count(move)} ${good.units}, whatever happens to income.`,
      answer: askShift ? shift : move,
      errors,
      format: unitsFormat(good.units),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [, b, c] = readFn(t);
    const [p1, p2] = [...t.matchAll(/₹ ([\d,]+)(?![\d,]| thousand)/g)].map((m) => num(m[1]));
    const [i1, i2] = [...t.matchAll(/₹ (\d+) thousand/g)].map((m) => num(m[1]));
    if (p1 === undefined || p2 === undefined || i1 === undefined || i2 === undefined) return false;
    // Quantity at (p1, i2) less quantity at (p1, i1) is the shift; at (p1, i1) less (p2, i1) the movement.
    const at = (p: number, i: number) => -b * p + c * i;
    return showsSigned(q, /shift the demand curve/.test(t) ? at(p1, i2) - at(p1, i1) : at(p1, i1) - at(p2, i1));
  },
};

// ---------------------------------------------------------------- c5: point elasticity from the function

export const pointFromFunctionTemplate: Template<McqQuestion> = {
  ...mcqMeta('point-elasticity-from-function', 'c5', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const p = rng.pick(good.prices);
    const b = rng.int(2, 6);
    const e = rng.pick([0.5, 0.6, 0.75, 0.8, 1.2, 1.25, 1.5, 2, 2.5, 3, 4]);
    const qty = (b * p) / e;
    if (!isWhole(qty) || qty < 50) return null;
    const a = b * p + qty;
    const text = `The monthly demand for ${good.name} at ${seller(rng)} is ${linear(a, b)}, where Q is in ${good.units} and P is the price in rupees. What is the point elasticity of demand at a price of ${rupees(p)}?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: ['Elasticity is measured at a point: (ΔQ ÷ ΔP) × P ÷ Q.', ABSOLUTE, TWO_DP],
      hints: ['Point elasticity = (ΔQ ÷ ΔP) × P ÷ Q.', `ΔQ ÷ ΔP is the coefficient of P: ${b} ${good.units} for each rupee.`],
      working: [
        { title: 'Quantity at that price', text: `${count(a)} − ${b} × ${p} = ${count(qty)}` },
        { title: 'Elasticity', text: `${b} × ${p} ÷ ${count(qty)} = ${signed(e)}` },
      ],
      explanation: `Each rupee of price changes demand by ${b} ${good.units}; scaled by price ÷ quantity at ${rupees(p)}, the elasticity is ${signed(e)}.`,
      answer: e,
      errors: [
        err(b, 'Took the coefficient of P (ΔQ ÷ ΔP) alone as the elasticity.', 'ΔQ ÷ ΔP is not the elasticity until it is scaled by price ÷ quantity at that point.', true),
        err(p / qty / b, 'Used ΔP ÷ ΔQ, the slope of the curve as drawn.', 'Elasticity uses ΔQ ÷ ΔP, the coefficient of P, not its reciprocal.'),
        err((b * qty) / p, 'Multiplied by quantity ÷ price.', 'ΔQ ÷ ΔP is multiplied by price ÷ quantity.'),
        err(p / qty, 'Left out the coefficient of P.', 'Price ÷ quantity must be multiplied by ΔQ ÷ ΔP.'),
      ],
      format: ELASTICITY,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [a, b] = readLinear(t);
    const p = num(/price of ₹ ([\d,]+)/.exec(t)?.[1]);
    // Percentage change for a one-rupee rise, worked as a ratio of shares.
    const share = ((a - b * (p + 1)) / (a - b * p) - 1) / (1 / p);
    return showsSigned(q, Math.abs(share));
  },
};

// ---------------------------------------------------------------- c5: arc elasticity from the function

export const arcFromFunctionTemplate: Template<McqQuestion> = {
  ...mcqMeta('arc-elasticity-from-function', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const [p1, p2] = rng.shuffle(good.prices).slice(0, 2);
    if (p1 === undefined || p2 === undefined) return null;
    const { a, b } = line(rng, Math.max(p1, p2));
    const q1 = a - b * p1;
    const q2 = a - b * p2;
    const arc = roundSafe((b * (p1 + p2)) / (q1 + q2), 2);
    if (arc === null || arc < 0.15 || arc > 6) return null;
    const text = `The weekly demand for ${good.name} is ${linear(a, b)}, where Q is in ${good.units} and P is the price in rupees. The price ${p2 > p1 ? 'rises' : 'falls'} from ${rupees(p1)} to ${rupees(p2)}. What is the arc elasticity of demand over this change?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [ARC_METHOD, ABSOLUTE, TWO_DP],
      hints: ['Find the quantity at each price first.', 'Arc elasticity = [ΔQ ÷ (Q1 + Q2)] ÷ [ΔP ÷ (P1 + P2)].'],
      working: [
        { title: 'Quantities', text: `At ${rupees(p1)}: ${count(q1)}; at ${rupees(p2)}: ${count(q2)}` },
        { title: 'Arc elasticity', text: `[${count(Math.abs(q2 - q1))} ÷ ${count(q1 + q2)}] ÷ [${count(Math.abs(p2 - p1))} ÷ ${count(p1 + p2)}] = ${signed(arc)}` },
      ],
      explanation: `Using the sums of the two prices and the two quantities, the elasticity over this stretch is ${signed(arc)}.`,
      answer: arc,
      errors: [
        err((b * p1) / q1, 'Gave the point elasticity at the starting price.', 'The question asks for arc elasticity, which uses the mid-points of the two prices and quantities.', true),
        err((b * p2) / q2, 'Gave the point elasticity at the new price.', 'Arc elasticity uses the mid-points of the two prices and quantities.'),
        err((q1 + q2) / (b * (p1 + p2)), 'Divided the price term by the quantity term.', 'The quantity term goes on top.'),
      ],
      format: ELASTICITY,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [a, b] = readLinear(t);
    const [p1, p2] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => num(m[1]));
    if (p1 === undefined || p2 === undefined) return false;
    const q1 = a - b * p1;
    const q2 = a - b * p2;
    return showsSigned(q, Math.abs(((q2 - q1) / ((q1 + q2) / 2)) / ((p2 - p1) / ((p1 + p2) / 2))));
  },
};

// ---------------------------------------------------------------- c5: point elasticity on a line through two observations

export const pointFromTwoObservationsTemplate: Template<McqQuestion> = {
  ...mcqMeta('point-elasticity-from-two-observations', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const [p1, p2, p3] = rng.shuffle(good.prices).slice(0, 3);
    if (p1 === undefined || p2 === undefined || p3 === undefined) return null;
    const { a, b } = line(rng, Math.max(p1, p2, p3));
    const [q1, q2, q3] = [p1, p2, p3].map((p) => a - b * p) as [number, number, number];
    const e = roundSafe((b * p3) / q3, 2);
    if (e === null || e < 0.15 || e > 6) return null;
    const text = `${seller(rng)} finds that the demand for its ${good.name} lies on a straight line. Two points on it are shown below. What is the point elasticity of demand at a price of ${rupees(p3)}?`;
    return figureMcq(rng, {
      prompt: rich(text, [
        table(
          [`Price (per ${good.unit})`, 'Quantity demanded a week'],
          [
            [rupees(p1), `${count(q1)} ${good.units}`],
            [rupees(p2), `${count(q2)} ${good.units}`],
          ],
        ),
      ]),
      conventions: ['The demand curve is a straight line through both points.', ABSOLUTE, TWO_DP],
      hints: [
        'The slope ΔQ ÷ ΔP is the same everywhere on a straight line.',
        `Find the quantity at ${rupees(p3)} from that slope, then use (ΔQ ÷ ΔP) × P ÷ Q.`,
      ],
      working: [
        { title: 'ΔQ ÷ ΔP', text: `${count(Math.abs(q2 - q1))} ÷ ${count(Math.abs(p2 - p1))} = ${b} ${good.units} for each rupee` },
        { title: `Quantity at ${rupees(p3)}`, text: `${count(q1)} ${p3 > p1 ? '−' : '+'} ${b} × ${Math.abs(p3 - p1)} = ${count(q3)}` },
        { title: 'Point elasticity', text: `${b} × ${p3} ÷ ${count(q3)} = ${signed(e)}` },
      ],
      explanation: `On the line, ${count(q3)} ${good.units} are demanded at ${rupees(p3)}, and the point elasticity there is ${signed(e)}.`,
      answer: e,
      errors: [
        err((b * (p1 + p2)) / (q1 + q2), 'Gave the arc elasticity between the two observed points.', `The question asks for the point elasticity at ${rupees(p3)}.`, true),
        err((b * p1) / q1, 'Gave the point elasticity at the first observed price.', `Elasticity changes along a straight line; it is wanted at ${rupees(p3)}.`),
        err(p3 / q3 / b, 'Used ΔP ÷ ΔQ instead of ΔQ ÷ ΔP.', 'Elasticity multiplies ΔQ ÷ ΔP by P ÷ Q.'),
        err((b * p2) / q2, 'Gave the point elasticity at the second observed price.', `Elasticity changes along a straight line; it is wanted at ${rupees(p3)}.`),
      ],
      format: ELASTICITY,
    });
  }),
  verify(q) {
    const [p1, q1] = rowOf(q, 0);
    const [p2, q2] = rowOf(q, 1);
    const p3 = num(/price of ₹ ([\d,]+)\?/.exec(q.prompt.text)?.[1]);
    if (p1 === undefined || q1 === undefined || p2 === undefined || q2 === undefined) return false;
    const slope = (q2 - q1) / (p2 - p1);
    const q3 = q1 + slope * (p3 - p1);
    return showsSigned(q, Math.abs((slope * p3) / q3));
  },
};

// ---------------------------------------------------------------- c6: where elasticity is one, or k

export const unitElasticPriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('unit-elastic-price', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const steep = rng.bool();
    const b = steep ? rng.int(2, 10) : rng.pick([0.25, 0.5]);
    const pStar = steep ? rng.step(10, 250, 5) : rng.step(40, 800, 20);
    const a = 2 * b * pStar;
    const text = `The daily demand for ${good.name} in a market is ${linear(a, b)}, where Q is in ${good.units} and P is the price in rupees. At what price is the price elasticity of demand exactly one?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [ABSOLUTE, 'Elasticity is measured at a point: (ΔQ ÷ ΔP) × P ÷ Q.'],
      hints: [`Set ${b}P ÷ (${count(a)} − ${b}P) = 1.`, 'On a straight-line demand curve, unit elasticity is at the mid-point of the line.'],
      working: [
        { title: 'Condition', text: `${b}P = ${count(a)} − ${b}P` },
        { title: 'Price', text: `P = ${count(a)} ÷ ${2 * b} = ${rupees(pStar)}` },
        { title: 'Check', text: `Q = ${count(a - b * pStar)}; ${b} × ${pStar} ÷ ${count(a - b * pStar)} = 1` },
      ],
      explanation: `${rupees(pStar)} is half the price at which demand falls to zero, the mid-point of the line, where lower and upper segments are equal and elasticity is one. Total outlay is greatest there.`,
      answer: pStar,
      errors: [
        err(a / b, 'Gave the price at which nothing is demanded.', 'Elasticity there is infinite; unit elasticity is at half that price.', true),
        err(a / (1 + b), 'Set price equal to quantity.', 'Unit elasticity means the percentage changes are equal, not that P equals Q.'),
        err((a * b) / (1 + b * b), 'Used ΔP ÷ ΔQ instead of ΔQ ÷ ΔP.', `The coefficient of P, ${b}, is ΔQ ÷ ΔP.`),
        err(a / 2, 'Took half the quantity intercept as the price.', 'Half of the quantity intercept is the quantity at the mid-point, not its price.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [a, b] = readLinear(q.prompt.text);
    const p = readSigned(answerText(q));
    return Math.abs((b * p) / (a - b * p) - 1) < 1e-9;
  },
};

/** 0.5 is left out: there the 'left out (1 + k)' slip and the unit-elastic price coincide, so every seed was rejected. */
const K_VALUES = [0.25, 0.75, 1.5, 2, 3, 4] as const;

export const priceForElasticityTemplate: Template<McqQuestion> = {
  ...mcqMeta('price-for-given-elasticity', 'c6', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const k = rng.pick(K_VALUES);
    const b = rng.int(2, 8);
    const pStar = rng.step(10, 200, 5);
    const a = (pStar * b * (1 + k)) / k;
    if (!isWhole(a)) return null;
    const qStar = a - b * pStar;
    const text = `The demand for ${good.name} is ${linear(a, b)}, where Q is in ${good.units} a week and P is the price in rupees. At what price is the price elasticity of demand equal to ${signed(k)}?`;
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [ABSOLUTE, 'Elasticity is measured at a point: (ΔQ ÷ ΔP) × P ÷ Q.'],
      hints: [`Set ${b}P ÷ (${count(a)} − ${b}P) = ${signed(k)} and solve for P.`, 'Higher on a straight-line demand curve, demand is more elastic.'],
      working: [
        { title: 'Condition', text: `${b}P = ${signed(k)} × (${count(a)} − ${b}P)` },
        { title: 'Price', text: `P = ${signed(k)} × ${count(a)} ÷ (${b} × ${signed(1 + k)}) = ${rupees(pStar)}` },
        { title: 'Check', text: `Q = ${count(qStar)}; ${b} × ${pStar} ÷ ${count(qStar)} = ${signed(k)}` },
      ],
      explanation: `At ${rupees(pStar)} the quantity is ${count(qStar)}, and (ΔQ ÷ ΔP) × P ÷ Q = ${signed(k)}.`,
      answer: pStar,
      errors: [
        err(a / (b * (1 + k)), `Found the price where elasticity is ${signed(1 / k)}.`, 'That divides the upper segment by the lower; elasticity is lower ÷ upper, so solve bP ÷ (a − bP) = k.', true),
        err((k * a) / b, 'Left out the (1 + k) when solving.', 'The P terms on both sides must be gathered: bP(1 + k) = ka.'),
        err(a / (2 * b), 'Gave the price of unit elasticity.', `The question asks for an elasticity of ${signed(k)}.`),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [a, b] = readLinear(t);
    const k = Number(/equal to (\d+\.\d+)\?/.exec(t)?.[1]);
    const p = readSigned(answerText(q));
    return Math.abs((b * p) / (a - b * p) - k) < 1e-9;
  },
};
