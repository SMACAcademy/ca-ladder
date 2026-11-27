/**
 * Q24 change of origin and scale (c4): r does not change when a constant is added or taken away or
 * when a series is multiplied or divided by a positive number; a negative factor on one series
 * reverses its sign. The covariance, unlike r, is divided by both scale factors. Every verify reads
 * the printed transformations back and finds the sign from their shape.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, figureMcq, roundSafe, withRetries, type McqBody } from '../shared/objective';
import {
  DP2,
  FIRMS,
  R2,
  TOWNS,
  after,
  column,
  fig,
  fixed,
  par,
  mcqMeta,
  pearsonFromSums,
  showsSigned,
  sumsOf,
  type Sums,
} from './Q24.shared';

/** A linear change of a series: its printed form and the factor it multiplies deviations by. */
interface Change {
  text: string;
  factor: number;
}

/** A change of origin and scale of `v` (x or y): divide forms only when `divideOnly`. */
function change(rng: Rng, v: 'x' | 'y', divideOnly = false, hs: readonly number[] = [2, 3, 4, 5, 10]): Change {
  const a = rng.int(5, 60);
  const h = rng.pick(hs);
  const forms: Change[] = [
    { text: `(${v} − ${a}) ÷ ${h}`, factor: 1 / h },
    { text: `(${a} − ${v}) ÷ ${h}`, factor: -1 / h },
  ];
  if (!divideOnly) {
    forms.push({ text: `${h}${v} − ${a}`, factor: h }, { text: `${a} − ${h}${v}`, factor: -h });
  }
  return rng.pick(forms);
}

/** The factor of a printed change such as '(x − 20) ÷ 5', '(20 − x) ÷ 5', '3x − 7' or '7 − 3x'. */
export function factorOf(text: string): number {
  const div = /^\((?:([xy]) − (\d+)|(\d+) − ([xy]))\) ÷ (\d+)$/.exec(text);
  if (div) return (div[1] ? 1 : -1) / Number(div[5]);
  const mul = /^(?:(\d+)([xy]) − (\d+)|(\d+) − (\d+)([xy]))$/.exec(text);
  if (mul) return mul[1] ? Number(mul[1]) : -Number(mul[5]);
  return NaN;
}

const signText = (v: number) => fixed(v, 2);

// ---------------------------------------------------------------- c4: sign after a change of origin and scale

const RS = [0.36, 0.42, 0.48, 0.54, 0.6, 0.64, 0.72, 0.75, 0.8, 0.84, 0.9];

export const originScaleSignTemplate: Template<McqQuestion> = {
  ...mcqMeta('origin-scale-sign', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.pick(RS) * (rng.bool() ? 1 : -1);
    const u = change(rng, 'x');
    const v = change(rng, 'y');
    if (Math.abs(Math.abs(u.factor) - Math.abs(v.factor)) < 1e-9) return null;
    const s = Math.sign(u.factor * v.factor);
    const answer = s * r;
    const same = s > 0;
    return figureMcq(rng, {
      prompt: rich(
        `The coefficient of correlation between the marks x and y of students of a college in ${rng.pick(TOWNS)} in two tests is r(x, y) = ${signText(r)}.\nNew variables are formed: u = ${u.text} and v = ${v.text}.\nFind r(u, v).`,
      ),
      conventions: [DP2],
      hints: ['Adding or taking away a constant does not change r.', 'Multiplying or dividing by a number changes only the sign of r, and only when the number is negative.'],
      working: [
        { title: 'u', text: `u = ${u.text}: deviations of x are multiplied by ${fig(u.factor, 4)}, which is ${u.factor > 0 ? 'positive' : 'negative'}.` },
        { title: 'v', text: `v = ${v.text}: deviations of y are multiplied by ${fig(v.factor, 4)}, which is ${v.factor > 0 ? 'positive' : 'negative'}.` },
        { title: 'Result', text: `The factors have ${same ? 'the same sign' : 'opposite signs'}, so r(u, v) = ${same ? '' : '−'}r(x, y) = ${signText(answer)}.` },
      ],
      explanation: `r is free of origin and scale except for sign: the sign changes only when the two scale factors have opposite signs. Here r(u, v) = ${signText(answer)}.`,
      answer,
      errors: [
        err(-answer, same ? 'Changed the sign although the two scale factors have the same sign.' : 'Kept the sign although one scale factor is negative.', 'The sign of r follows the sign of the product of the two scale factors.', true),
        err(answer * Math.abs(u.factor / v.factor), 'Multiplied r by the ratio of the two scale factors.', 'r has no unit: a change of scale does not change its size.'),
        err(answer * Math.abs(v.factor / u.factor), 'Multiplied r by the ratio of the two scale factors, the other way up.', 'r has no unit: a change of scale does not change its size.'),
        err(answer * Math.abs(u.factor * v.factor), 'Multiplied r by both scale factors, as for the covariance.', 'The covariance changes with scale; r does not.'),
      ],
      format: R2,
    });
  }),
  verify(q) {
    const r = after(q, 'r(x, y) = ');
    const u = /u = (.+?) and v = /.exec(q.prompt.text)?.[1] ?? '';
    const v = /and v = (.+?)\.\n/.exec(q.prompt.text)?.[1] ?? '';
    const s = Math.sign(factorOf(u) * factorOf(v));
    return Number.isFinite(s) && s !== 0 && showsSigned(q, s * r);
  },
};

// ---------------------------------------------------------------- shared: coded sums

/** Coded data u, v: small whole numbers, not centred, tending to move together (or apart). */
function codedPairs(rng: Rng, n: number, sign: 1 | -1): { us: number[]; vs: number[] } | null {
  const us = rng.shuffle([-4, -3, -2, -1, 0, 1, 2, 3, 4, 5]).slice(0, n);
  const vs = us.map((u) => sign * u + rng.int(-2, 2) + rng.int(-1, 1));
  const s = sumsOf(us, vs);
  if (s.sx === 0 || s.sy === 0) return null;
  const r = pearsonFromSums(s);
  if (!Number.isFinite(r) || Math.abs(r) < 0.3 || Math.abs(r) > 0.99) return null;
  return { us, vs };
}

const codedText = (s: Sums) =>
  [`n = ${s.n}`, `Σu = ${fig(s.sx)}`, `Σv = ${fig(s.sy)}`, `Σu² = ${fig(s.sxx)}`, `Σv² = ${fig(s.syy)}`, `Σuv = ${fig(s.sxy)}`].join('\n');

const readCoded = (q: McqQuestion): Sums => ({
  n: after(q, 'n = '),
  sx: after(q, 'Σu = '),
  sy: after(q, 'Σv = '),
  sxx: after(q, 'Σu² = '),
  syy: after(q, 'Σv² = '),
  sxy: after(q, 'Σuv = '),
});

/** r by covariance and variances per pair, a route apart from the generators' bracket formula. */
function rByMoments(s: Sums): number {
  const n = s.n;
  const cov = s.sxy / n - (s.sx / n) * (s.sy / n);
  return cov / Math.sqrt((s.sxx / n - (s.sx / n) ** 2) * (s.syy / n - (s.sy / n) ** 2));
}

// ---------------------------------------------------------------- c4: r from coded sums

export const originScaleCodedTemplate: Template<McqQuestion> = {
  ...mcqMeta('origin-scale-coded-sums', 'c4', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(6, 9);
    const coded = codedPairs(rng, n, rng.bool() ? 1 : -1);
    if (coded === null) return null;
    const s = sumsOf(coded.us, coded.vs);
    const ruv = pearsonFromSums(s);
    const u = change(rng, 'x', true);
    const v = change(rng, 'y', true);
    if (Math.abs(Math.abs(u.factor) - Math.abs(v.factor)) < 1e-9) return null;
    const sign = Math.sign(u.factor * v.factor);
    const answer = roundSafe(sign * ruv, 2);
    if (answer === null) return null;
    const a = n * s.sxx - s.sx ** 2;
    const b = n * s.syy - s.sy ** 2;
    const top = n * s.sxy - s.sx * s.sy;
    const firm = rng.pick(FIRMS);
    return figureMcq(rng, {
      prompt: rich(
        `To study the link between the price x (₹) and the weekly sales y (units) of an item at ${firm}, an analyst coded the data as u = ${u.text} and v = ${v.text}, and found:\n${codedText(s)}\nFind the coefficient of correlation between x and y.`,
      ),
      conventions: ['Use r = (nΣuv − ΣuΣv) ÷ √((nΣu² − (Σu)²)(nΣv² − (Σv)²)) for the coded data.', DP2],
      hints: ['Find r(u, v) from the coded sums.', 'Then decide whether the coding changed the sign.'],
      working: [
        { title: 'Numerator', text: `${n} × ${par(s.sxy)} − ${par(s.sx)} × ${par(s.sy)} = ${fig(top)}` },
        { title: 'Brackets', text: `${n} × ${fig(s.sxx)} − ${par(s.sx)}² = ${fig(a)}; ${n} × ${fig(s.syy)} − ${par(s.sy)}² = ${fig(b)}` },
        { title: 'r(u, v)', text: `${fig(top)} ÷ √(${fig(a)} × ${fig(b)}) = ${fixed(ruv, 4)}` },
        { title: 'Sign', text: `The scale factors of u and v have ${sign > 0 ? 'the same sign' : 'opposite signs'}, so r(x, y) = ${sign > 0 ? '' : '−'}r(u, v) = ${signText(answer)}.` },
      ],
      explanation: `The coding changes origin and scale, which leave r unchanged except for sign: r(x, y) = ${signText(answer)}.`,
      answer,
      errors: [
        err(sign * (s.sxy / Math.sqrt(s.sxx * s.syy)), 'Used Σuv ÷ √(Σu² × Σv²), as if the coding centres were the actual means.', 'Σu and Σv are not 0, so the products and squares must be corrected: nΣuv − ΣuΣv, and likewise for the squares.', true),
        err(-answer, sign > 0 ? 'Changed the sign although both scale factors have the same sign.' : 'Kept the sign of r(u, v) although one scale factor is negative.', 'The sign of r follows the sign of the product of the two scale factors.'),
        err(sign * ruv * Math.abs(v.factor / u.factor), 'Rescaled r by the ratio of the two scale factors.', 'r has no unit: a change of scale does not change its size.'),
        err(ruv * ruv * sign, 'Squared the coefficient: that is r².', 'The question asks for r itself.'),
      ],
      format: R2,
    });
  }),
  verify(q) {
    const u = /u = (.+?) and v = /.exec(q.prompt.text)?.[1] ?? '';
    const v = /and v = (.+?), and found/.exec(q.prompt.text)?.[1] ?? '';
    const s = Math.sign(factorOf(u) * factorOf(v));
    return Number.isFinite(s) && s !== 0 && showsSigned(q, s * rByMoments(readCoded(q)));
  },
};

// ---------------------------------------------------------------- c4: assumed means and a common factor

/** Data with large values, where coding by an assumed mean and a common factor pays. */
interface LargeScene {
  intro(rng: Rng): string;
  x: string;
  y: string;
  xn: string;
  yn: string;
  sign: 1 | -1;
  A: number[];
  B: number[];
  h: number[];
  k: number[];
}

const LARGE_SCENES: LargeScene[] = [
  { intro: (rng) => `${rng.pick(FIRMS)} recorded the monthly income and the monthly savings of five employees.`, x: 'Income (₹ hundred)', y: 'Savings (₹ hundred)', xn: 'income', yn: 'savings', sign: 1, A: [150, 200, 250, 300], B: [30, 40, 50], h: [10, 20, 25], k: [2, 5] },
  { intro: (rng) => `A clinic in ${rng.pick(TOWNS)} recorded the height and the weight of five adults.`, x: 'Height (cm)', y: 'Weight (kg)', xn: 'height', yn: 'weight', sign: 1, A: [155, 160, 165, 170], B: [55, 60, 65], h: [4, 5], k: [2, 3] },
  { intro: (rng) => `A dealer in ${rng.pick(TOWNS)} recorded the price of five used scooters and the days each took to sell.`, x: 'Price (₹ thousand)', y: 'Days to sell', xn: 'price', yn: 'days to sell', sign: 1, A: [40, 50, 60], B: [25, 30, 40], h: [5, 10], k: [2, 3] },
  { intro: (rng) => `A cinema in ${rng.pick(TOWNS)} recorded the ticket price and the tickets sold on five days.`, x: 'Ticket price (₹)', y: 'Tickets sold', xn: 'ticket price', yn: 'tickets sold', sign: -1, A: [150, 200, 250], B: [300, 400, 500], h: [10, 25, 50], k: [10, 20, 25] },
];

export const assumedMeanTemplate: Template<McqQuestion> = {
  ...mcqMeta('pearson-assumed-mean', 'c4', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(LARGE_SCENES);
    const coded = codedPairs(rng, 5, scene.sign);
    if (coded === null) return null;
    const A = rng.pick(scene.A);
    const B = rng.pick(scene.B);
    const h = rng.pick(scene.h);
    const k = rng.pick(scene.k);
    const xs = coded.us.map((u) => A + h * u);
    const ys = coded.vs.map((v) => B + k * v);
    if (xs.some((x) => x <= 0) || ys.some((y) => y <= 0)) return null;
    const s = sumsOf(coded.us, coded.vs);
    const exact = pearsonFromSums(s);
    const r = roundSafe(exact, 2);
    if (r === null) return null;
    const a = 5 * s.sxx - s.sx ** 2;
    const b = 5 * s.syy - s.sy ** 2;
    const top = 5 * s.sxy - s.sx * s.sy;
    return figureMcq(rng, {
      prompt: rich(`${scene.intro(rng)} Find Karl Pearson’s coefficient of correlation, working with u = (x − ${A}) ÷ ${h} and v = (y − ${B}) ÷ ${k}, where x is the ${scene.xn} and y the ${scene.yn}.`, [
        table([scene.x, scene.y], xs.map((x, i) => [fig(x), fig(ys[i] as number)])),
      ]),
      conventions: ['A change of origin and scale leaves r unchanged when both scale factors are positive.', DP2],
      hints: [`u = (x − ${A}) ÷ ${h} and v = (y − ${B}) ÷ ${k} are small whole numbers.`, 'Find Σu, Σv, Σu², Σv² and Σuv, then r = (nΣuv − ΣuΣv) ÷ √((nΣu² − (Σu)²)(nΣv² − (Σv)²)).'],
      working: [
        { title: 'Coded values', text: `u: ${coded.us.map((x) => fig(x)).join(', ')}; v: ${coded.vs.map((x) => fig(x)).join(', ')}` },
        { title: 'Sums', text: `Σu = ${fig(s.sx)}; Σv = ${fig(s.sy)}; Σu² = ${fig(s.sxx)}; Σv² = ${fig(s.syy)}; Σuv = ${fig(s.sxy)}` },
        { title: 'Numerator', text: `5 × ${par(s.sxy)} − ${par(s.sx)} × ${par(s.sy)} = ${fig(top)}` },
        { title: 'Brackets', text: `5 × ${fig(s.sxx)} − ${par(s.sx)}² = ${fig(a)}; 5 × ${fig(s.syy)} − ${par(s.sy)}² = ${fig(b)}` },
        { title: 'Coefficient', text: `r = ${fig(top)} ÷ √(${fig(a)} × ${fig(b)}) = ${signText(r)}` },
      ],
      explanation: `Both scale factors are positive, so r(x, y) = r(u, v) = ${signText(r)}.`,
      answer: r,
      errors: [
        err(s.sxy / Math.sqrt(s.sxx * s.syy), `Used Σuv ÷ √(Σu² × Σv²), as if ${A} and ${B} were the actual means.`, 'Σu and Σv are not 0, so the sums must be corrected: nΣuv − ΣuΣv, and likewise for the squares.', true),
        err(exact * (h / k), `Multiplied r(u, v) by ${h} ÷ ${k} to undo the scale change.`, 'r has no unit: dividing the series by positive numbers does not change it.'),
        err(exact * exact, 'Squared the coefficient: that is r².', 'The question asks for r itself.'),
        err(top / a, 'Divided by the u bracket alone, nΣu² − (Σu)², without the v bracket and the square root.', 'The denominator is the square root of the product of both brackets.'),
      ],
      format: R2,
    });
  }),
  verify(q) {
    const xs = column(q, 0);
    const ys = column(q, 1);
    return showsSigned(q, rByMoments(sumsOf(xs, ys)));
  },
};

// ---------------------------------------------------------------- c4: covariance after a change of origin and scale

export const covarianceAfterScaleTemplate: Template<McqQuestion> = {
  ...mcqMeta('covariance-after-scale', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const u = change(rng, 'x', true, [2, 3, 4, 5]);
    const v = change(rng, 'y', true, [2, 3, 4, 5]);
    const hu = Math.round(1 / Math.abs(u.factor));
    const hv = Math.round(1 / Math.abs(v.factor));
    if (hu === hv || hu * hv > 10) return null;
    const sign = Math.sign(u.factor * v.factor);
    const answer = (rng.int(3, 60) / 4) * (rng.bool() ? 1 : -1);
    const cov = answer * hu * hv * sign;
    if (Math.abs(cov - Math.round(cov * 100) / 100) > 1e-9) return null;
    const firm = rng.pick(FIRMS);
    return figureMcq(rng, {
      prompt: rich(
        `For the daily output x (units) and the daily overtime y (minutes) of the workers at ${firm}, Cov(x, y) = ${fig(cov)}. New variables are formed: u = ${u.text} and v = ${v.text}. Find Cov(u, v).`,
      ),
      conventions: [DP2],
      hints: ['A change of origin does not affect the covariance.', 'A change of scale divides it by both scale factors, sign included.'],
      working: [
        { title: 'Rule', text: 'If u = (x − a) ÷ h and v = (y − b) ÷ k, then Cov(u, v) = Cov(x, y) ÷ (h × k); writing (a − x) makes the factor negative.' },
        { title: 'Factors', text: `u multiplies deviations of x by ${fig(u.factor, 4)}; v multiplies deviations of y by ${fig(v.factor, 4)}.` },
        { title: 'Covariance', text: `${par(cov)} × ${par(u.factor, 4)} × ${par(v.factor, 4)} = ${signText(answer)}` },
      ],
      explanation: `The origins drop out, and the covariance is multiplied by both factors: Cov(u, v) = ${signText(answer)}.`,
      answer,
      errors: [
        err(cov, 'Left the covariance unchanged, as if it behaved like r.', 'r is free of scale; the covariance is not. It is divided by both scale factors.', true),
        err(-answer, 'Took the wrong sign for the change of scale.', 'Writing (a − x) or (b − y) multiplies the deviations by a negative number, and the sign of the covariance follows the product of the two factors.'),
        err(cov * u.factor, `Divided by the scale factor of x only.`, 'Both u and v are rescaled, so divide by both factors.'),
        err(cov * hu * hv * sign, 'Multiplied by the scale factors instead of dividing.', `u = (x − a) ÷ h makes each deviation of x 1/h of its size.`),
      ],
      format: R2,
    });
  }),
  verify(q) {
    const cov = after(q, 'Cov(x, y) = ');
    const u = /u = (.+?) and v = /.exec(q.prompt.text)?.[1] ?? '';
    const v = /and v = (.+?)\. Find/.exec(q.prompt.text)?.[1] ?? '';
    return showsSigned(q, cov * factorOf(u) * factorOf(v));
  },
};
