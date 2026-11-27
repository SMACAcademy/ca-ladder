/**
 * Q14 commerce applications: total cost from marginal cost (c8) and total revenue and demand from
 * marginal revenue (c9). Each verify reads the marginal function from the prompt, differentiates the
 * printed answer (for average cost and price, x times the answer) and tests the starting value.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  FIXED_AT_ZERO,
  NIL_REVENUE,
  RUPEES,
  UNITS,
  answerText,
  count,
  err,
  isAntiderivative,
  mcqMeta,
  numericMcq,
  readExpression,
  rupeesIn,
  same,
  sum,
  textMcq,
  withRetries,
  type McqBody,
} from './Q14.shared';
import type { Rng } from '../rng';

const FIRMS = ['Sahyadri Foods', 'Kaveri Traders', 'Malabar Spices', 'Deccan Castings', 'Ganga Fabrics', 'Konark Packaging', 'Teesta Tea Company', 'Thar Solar'] as const;
const firm = (rng: Rng) => rng.pick(FIRMS);

const money = (n: number) => `₹ ${count(n)}`;

/** The marginal function printed after 'MC = ' or 'MR = ', up to ' rupees'. */
const marginalIn = (text: string, name: 'MC' | 'MR') => readExpression(new RegExp(`${name} = (.+?) rupees`).exec(text)?.[1] ?? '');

const wrong = (q: McqQuestion) => q.options.filter((o) => o.id !== q.answer).map((o) => o.text);

// ---------------------------------------------------------------- c8: cost

function costFunctionOk(q: McqQuestion, text: string): boolean {
  const C = readExpression(text);
  const mc = marginalIn(q.prompt.text, 'MC');
  const fixed = rupeesIn(q.prompt.text)[0] ?? NaN;
  return isAntiderivative(C, mc) && same(C(0), fixed);
}

export const costFromMarginalTemplate: Template<McqQuestion> = {
  ...mcqMeta('total-cost-from-marginal', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const u = 5 * rng.int(4, 12);
    const v = 2 * rng.int(1, 6) * rng.pick([1, -1]);
    const w = rng.int(1, 3);
    const fixed = 500 * rng.int(2, 20);
    if (v * v >= 12 * w * u) return null;
    const mc = sum([[u, ''], [v, 'x'], [3 * w, 'x²']]);
    const C = (terms: [number, string][]) => `C(x) = ${sum(terms)}`;
    const variable: [number, string][] = [[u, 'x'], [v / 2, 'x²'], [w, 'x³']];
    return textMcq(rng, {
      prompt: rich(`${firm(rng)} finds that the marginal cost of making x units is MC = ${mc} rupees per unit. The fixed cost is ${money(fixed)}. Find the total cost function.`),
      conventions: [UNITS, FIXED_AT_ZERO],
      hints: ['Total cost is the integral of marginal cost.', 'The constant of integration is the fixed cost.'],
      working: [
        { title: 'Integrate', text: `C(x) = ${sum(variable)} + k` },
        { title: 'Use the fixed cost', text: `C(0) = k, so k = ${count(fixed)}` },
        { title: 'Result', text: C([...variable, [fixed, '']]) },
      ],
      explanation: 'Integrating marginal cost gives the variable cost and a constant. At x = 0 only the constant is left, so the constant is the fixed cost.',
      correct: C([...variable, [fixed, '']]),
      errors: [
        err(C(variable), 'Left out the fixed cost.', 'That is the variable cost only. The constant of integration is the fixed cost.', true),
        err(C([[v, ''], [6 * w, 'x'], [fixed, '']]), 'Differentiated marginal cost.', 'Marginal cost comes from differentiating total cost, so total cost comes from integrating it.'),
        err(C([[u, 'x'], [v, 'x²'], [3 * w, 'x³'], [fixed, '']]), 'Raised the indices and did not divide.', 'Each term is divided by its new index.'),
        err(C([...variable, [-fixed, '']]), 'Took the fixed cost away.', 'Fixed cost is a cost, so it adds to the variable cost.'),
      ],
    });
  }),
  verify(q) {
    return costFunctionOk(q, answerText(q)) && wrong(q).every((t) => !costFunctionOk(q, t));
  },
};

export const costAtOutputTemplate: Template<McqQuestion> = {
  ...mcqMeta('cost-from-a-known-point', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const x1 = 10 * rng.int(2, 6);
    const ratio = rng.int(2, 3);
    const x2 = ratio * x1;
    const name = firm(rng);
    if (rng.pick([true, false])) {
      const [u, v] = [10 * rng.int(2, 9), 2 * rng.int(1, 4)];
      const vc = (x: number) => u * x + (v / 2) * x * x;
      const k = 500 * rng.int(4, 30);
      const T = vc(x1) + k;
      return numericMcq(rng, {
        prompt: rich(`At ${name} the marginal cost is MC = ${sum([[u, ''], [v, 'x']])} rupees per unit when x units are made. Making ${x1} units costs ${money(T)} in total. Find the total cost of making ${x2} units.`),
        conventions: [UNITS],
        hints: ['Integrate, then use the known total cost to find the constant.'],
        working: [
          { title: 'Integrate', text: `C(x) = ${sum([[u, 'x'], [v / 2, 'x²']])} + k` },
          { title: 'Find k', text: `${count(T)} = ${count(vc(x1))} + k, so k = ${count(k)}` },
          { title: `Put x = ${x2}`, text: `${count(vc(x2))} + ${count(k)} = ${count(vc(x2) + k)}` },
        ],
        explanation: 'The known total fixes the constant of integration, and the constant then stays the same at every output.',
        answer: vc(x2) + k,
        errors: [
          err(vc(x2) + T, 'Used the known total as the constant.', `${money(T)} includes variable cost. The constant is only what is left after that is taken away.`, true),
          err(vc(x2), 'Left out the constant of integration.', 'The variable cost alone is not the total cost.'),
          err(T * ratio, 'Scaled the known total in proportion to output.', 'Marginal cost changes with x, and the constant does not scale at all.'),
        ],
        format: RUPEES,
      });
    }
    const m = 2 * rng.int(1, 5);
    const fixed = 500 * rng.int(4, 20);
    const T = fixed + (m / 2) * x1 * x1;
    const at = (kHalf: number) => kHalf * x2 * x2;
    return numericMcq(rng, {
      prompt: rich(`At ${name} each extra unit costs more than the last: MC = mx rupees per unit when x units are made, where m is a constant. The fixed cost is ${money(fixed)}, and making ${x1} units costs ${money(T)} in total. Find the total cost of making ${x2} units.`),
      conventions: [UNITS, FIXED_AT_ZERO],
      hints: ['Write MC = mx, so C(x) = mx²/2 + fixed cost.', 'Use the known total to find m.'],
      working: [
        { title: 'Integrate', text: `C(x) = mx²/2 + ${count(fixed)}` },
        { title: 'Find m', text: `${count(T)} = m × ${count(x1 * x1)}/2 + ${count(fixed)}, so m = ${m}` },
        { title: `Put x = ${x2}`, text: `${count(at(m / 2))} + ${count(fixed)} = ${count(at(m / 2) + fixed)}` },
      ],
      explanation: `Marginal cost mx integrates to mx²/2. So the variable cost grows with the square of output, while the fixed cost stays at ${money(fixed)}.`,
      answer: at(m / 2) + fixed,
      errors: [
        err(fixed + T * ratio * ratio, 'Ignored the fixed cost when finding m.', `The variable part of ${money(T)} is ${money(T - fixed)}.`, true),
        err(at(m / 2), 'Left out the fixed cost.', 'Total cost includes the fixed cost.'),
        err(T * ratio, 'Scaled the known total in proportion to output.', 'Variable cost grows with the square of output, and fixed cost does not grow.'),
        err(fixed + (T - fixed) * ratio, 'Scaled the variable cost in proportion to output.', 'With MC = mx, the variable cost is mx²/2, which grows with the square of output.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const nums = rupeesIn(q.prompt.text);
    const ans = rupeesIn(answerText(q))[0] ?? NaN;
    const out = [...q.prompt.text.matchAll(/making (\d+) units/gi)].map((m) => Number(m[1]));
    const [x1, x2] = [out[0] ?? NaN, out[1] ?? NaN];
    if (/MC = mx/.test(q.prompt.text)) {
      const [fixed, T] = [nums[0] ?? NaN, nums[1] ?? NaN];
      const m = (2 * (T - fixed)) / (x1 * x1);
      return same(ans, (m * x2 * x2) / 2 + fixed);
    }
    const T = nums[0] ?? NaN;
    const mc = marginalIn(q.prompt.text, 'MC');
    // Add the marginal cost from x1 to x2 onto the known total.
    let extra = 0;
    const strips = 1000;
    const h = (x2 - x1) / strips;
    for (let i = 0; i < strips; i++) extra += mc(x1 + (i + 0.5) * h) * h;
    return same(ans, T + extra);
  },
};

export const rootMarginalCostTemplate: Template<McqQuestion> = {
  ...mcqMeta('marginal-cost-under-a-root', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 6);
    const b = rng.int(2, 6);
    const m = a * 500 * rng.int(1, 6);
    const lead = (2 * m) / a;
    const fixed = lead * b + 1000 * rng.int(2, 12);
    const k = fixed - lead * b;
    const inner = `${a}x + ${b * b}`;
    const root = `√(${inner})`;
    const C = (u: number, c: number) => `C(x) = ${sum([[u, root], [c, '']])}`;
    return textMcq(rng, {
      prompt: rich(`The marginal cost of making x units at ${firm(rng)} is MC = ${count(m)}/${root} rupees per unit. The fixed cost is ${money(fixed)}. Find the total cost function.`),
      conventions: [UNITS, FIXED_AT_ZERO],
      hints: [`Put t = ${inner}, so dx = dt/${a}.`, `Fixed cost is C(0), and at x = 0 the root is ${b}, not 0.`],
      working: [
        { title: 'Integrate', text: `∫ ${count(m)} t^(−1/2) (dt/${a}) = ${count(lead)}√t` },
        { title: 'General form', text: `C(x) = ${count(lead)}${root} + k` },
        { title: 'Use x = 0', text: `${count(fixed)} = ${count(lead)} × ${b} + k, so k = ${count(k)}` },
      ],
      explanation: `Here the root term is not zero at x = 0, so the constant k is not the fixed cost. The fixed cost is the whole of C(0): ${count(lead * b)} + ${count(k)}.`,
      correct: C(lead, k),
      errors: [
        err(C(lead, fixed), 'Took the constant of integration as the fixed cost.', `Fixed cost is C(0), and the root term at x = 0 is ${count(lead * b)}, not 0.`, true),
        err(C(2 * m, fixed - 2 * m * b), `Forgot to divide by ${a}.`, `With t = ${inner}, dx is dt/${a}.`),
        err(C(m / a, fixed - (m / a) * b), 'Dropped the 2 from the integral of the root.', 't^(−1/2) integrates to 2t^(1/2).'),
        err(C(lead, fixed + lead * b), 'Added the root term at x = 0 instead of taking it away.', `k = fixed cost − ${count(lead * b)}.`),
      ],
    });
  }),
  verify(q) {
    return costFunctionOk(q, answerText(q)) && wrong(q).every((t) => !costFunctionOk(q, t));
  },
};

export const averageCostTemplate: Template<McqQuestion> = {
  ...mcqMeta('average-cost-from-marginal', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const u = 5 * rng.int(2, 10);
    const v = 2 * rng.int(1, 5);
    const w = rng.int(1, 3);
    const fixed = 500 * rng.int(2, 20);
    const mc = sum([[u, ''], [v, 'x'], [3 * w, 'x²']]);
    const tail = `${count(fixed)}/x`;
    const right = `AC = ${sum([[u, ''], [v / 2, 'x'], [w, 'x²']])} + ${tail}`;
    return textMcq(rng, {
      prompt: rich(`For ${firm(rng)}, MC = ${mc} rupees per unit when x units are made, and the fixed cost is ${money(fixed)}. Find the average cost function.`),
      conventions: [UNITS, FIXED_AT_ZERO, 'x is positive. Average cost is total cost divided by x.'],
      hints: ['Integrate to get total cost, with the fixed cost as the constant.', 'Then divide every term by x.'],
      working: [
        { title: 'Total cost', text: `C(x) = ${sum([[u, 'x'], [v / 2, 'x²'], [w, 'x³'], [fixed, '']])}` },
        { title: 'Divide by x', text: right },
      ],
      explanation: 'Average cost is total cost over x, so every term loses one x and the fixed cost becomes a fraction with x below it.',
      correct: right,
      errors: [
        err(`AC = ${sum([[u, ''], [v / 2, 'x'], [w, 'x²'], [fixed, '']])}`, 'Did not divide the fixed cost by x.', 'Every term of total cost is divided by x, the fixed cost as well.', true),
        err(`AC = ${sum([[u, ''], [v / 2, 'x'], [w, 'x²']])}`, 'Left out the fixed cost.', 'Fixed cost is spread over the x units, so it stays as a term over x.'),
        err(`AC = ${u}/x + ${v} + ${3 * w}x + ${tail}`, 'Divided marginal cost by x without integrating.', 'Average cost comes from total cost, so integrate first.'),
        err(`AC = ${sum([[u, 'x'], [v / 2, 'x²'], [w, 'x³'], [fixed, '']])}`, 'Stopped at total cost.', 'Total cost still has to be divided by x.'),
      ],
    });
  }),
  verify(q) {
    const mc = marginalIn(q.prompt.text, 'MC');
    const fixed = rupeesIn(q.prompt.text)[0] ?? NaN;
    const ok = (text: string) => {
      const ac = readExpression(text);
      const total = (x: number) => x * ac(x);
      return isAntiderivative(total, mc) && same(total(1e-9), fixed);
    };
    return ok(answerText(q)) && !wrong(q).some(ok);
  },
};

// ---------------------------------------------------------------- c9: revenue

export const revenueFromMarginalTemplate: Template<McqQuestion> = {
  ...mcqMeta('total-revenue-from-marginal', 'c9', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = 10 * rng.int(3, 12);
    const b = rng.int(1, 5);
    const d = rng.int(1, 3);
    const mr = sum([[a, ''], [-2 * b, 'x'], [-3 * d, 'x²']]);
    const R = (t: [number, string][]) => `R(x) = ${sum(t)}`;
    const right = R([[a, 'x'], [-b, 'x²'], [-d, 'x³']]);
    return textMcq(rng, {
      prompt: rich(`The marginal revenue of ${firm(rng)} is MR = ${mr} rupees per unit when x units are sold. Find the total revenue function.`),
      conventions: [UNITS, NIL_REVENUE],
      hints: ['Total revenue is the integral of marginal revenue.', 'Use R(0) = 0 to find the constant.'],
      working: [
        { title: 'Integrate', text: `R(x) = ${sum([[a, 'x'], [-b, 'x²'], [-d, 'x³']])} + k` },
        { title: 'Use R(0) = 0', text: 'k = 0' },
      ],
      explanation: 'Revenue is nil at zero sales, so here the constant of integration is 0.',
      correct: right,
      errors: [
        err(R([[a, 'x'], [-2 * b, 'x²'], [-3 * d, 'x³']]), 'Raised the indices and did not divide.', 'Each term is divided by its new index.', true),
        err(R([[-2 * b, ''], [-6 * d, 'x']]), 'Differentiated marginal revenue.', 'Marginal revenue comes from differentiating total revenue, so total revenue comes from integrating it.'),
        err(R([[a, ''], [-2 * b, 'x'], [-3 * d, 'x²']]), 'Took marginal revenue as total revenue.', 'It is the rate at which revenue changes, so it has to be integrated.'),
      ],
    });
  }),
  verify(q) {
    const mr = marginalIn(q.prompt.text, 'MR');
    const ok = (t: string) => {
      const R = readExpression(t);
      return isAntiderivative(R, mr) && same(R(0), 0);
    };
    return ok(answerText(q)) && !wrong(q).some(ok);
  },
};

/** True when x times the price p(x) has slope MR and is 0 at x = 0. */
function priceOk(q: McqQuestion, text: string): boolean {
  const mr = marginalIn(q.prompt.text, 'MR');
  const p = readExpression(text);
  const R = (x: number) => x * p(x);
  return isAntiderivative(R, mr) && Math.abs(R(1e-9)) < 1e-6;
}

export const demandFromMarginalTemplate: Template<McqQuestion> = {
  ...mcqMeta('demand-from-marginal-revenue', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = 10 * rng.int(3, 15);
    const b = rng.int(1, 6);
    const d = rng.int(1, 3);
    const mr = sum([[a, ''], [-2 * b, 'x'], [-3 * d, 'x²']]);
    const p = (t: [number, string][]) => `p = ${sum(t)}`;
    return textMcq(rng, {
      prompt: rich(`A product of ${firm(rng)} has marginal revenue MR = ${mr} rupees per unit when x units are sold. Find the demand function, giving the price p per unit in terms of x.`),
      conventions: [UNITS, NIL_REVENUE, 'x is positive. All x units sell at the one price p, so R = px.'],
      hints: ['Integrate MR to get R.', 'Then p = R/x.'],
      working: [
        { title: 'Integrate', text: `R(x) = ${sum([[a, 'x'], [-b, 'x²'], [-d, 'x³']])}` },
        { title: 'Divide by x', text: p([[a, ''], [-b, 'x'], [-d, 'x²']]) },
      ],
      explanation: 'Revenue is price times quantity, so price is revenue divided by x. Price is not the same as marginal revenue unless the price stays constant.',
      correct: p([[a, ''], [-b, 'x'], [-d, 'x²']]),
      errors: [
        err(p([[a, ''], [-2 * b, 'x'], [-3 * d, 'x²']]), 'Took the price to be the marginal revenue.', 'Price is average revenue, R/x. It is different from MR when price falls as more is sold.', true),
        err(p([[a, 'x'], [-b, 'x²'], [-d, 'x³']]), 'Stopped at total revenue.', 'R is px, so it still has to be divided by x.'),
        err(`p = ${a}/x − ${2 * b} − ${3 * d}x`, 'Divided marginal revenue by x without integrating.', 'Integrate first: it is total revenue that is divided by x.'),
      ],
    });
  }),
  verify(q) {
    return priceOk(q, answerText(q)) && !wrong(q).some((t) => priceOk(q, t));
  },
};

export const rationalMarginalRevenueTemplate: Template<McqQuestion> = {
  ...mcqMeta('demand-from-a-fractional-marginal-revenue', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 6);
    const lead = 10 * rng.int(3, 15);
    const d = rng.int(1, 5);
    // The price must stay positive up to a believable output of 10 units.
    if (lead <= d * (10 + a)) return null;
    const k = lead * a;
    const den = `x + ${a}`;
    const dx = d === 1 ? 'x' : `${d}x`;
    const p = `p = ${count(lead)}/(${den}) − ${d}`;
    return textMcq(rng, {
      prompt: rich(`The marginal revenue of ${firm(rng)} is MR = ${count(k)}/(${den})² − ${d} rupees per unit when x units are sold. Find the demand function, giving the price p per unit in terms of x.`),
      conventions: [UNITS, NIL_REVENUE, 'x is positive. All x units sell at the one price p, so R = px.'],
      hints: [`Integrate: ∫ ${count(k)}/(${den})² dx = −${count(k)}/(${den}).`, `R(0) = 0 fixes the constant, which is not 0 here. Then p = R/x.`],
      working: [
        { title: 'Integrate', text: `R(x) = −${count(k)}/(${den}) − ${dx} + k` },
        { title: 'Use R(0) = 0', text: `0 = −${count(k)}/${a} + k, so k = ${count(lead)}` },
        { title: 'Combine', text: `${count(lead)} − ${count(k)}/(${den}) = ${count(lead)}x/(${den})` },
        { title: 'Divide by x', text: p },
      ],
      explanation: `The term in x + ${a} is not zero at x = 0, so a constant is needed to make revenue nil. Combining that constant with the fraction leaves an x on top, which then cancels with p = R/x.`,
      correct: p,
      errors: [
        err(`p = −${count(k)}/(x(${den})) − ${d}`, 'Took the constant of integration as 0.', `At x = 0, −${count(k)}/(${den}) is not 0, so R(0) = 0 needs a constant.`, true),
        err(`p = ${count(k)}/(x(${den})) − ${d}`, 'Took the constant as 0 and lost the minus sign.', `∫ (${den})⁻² dx carries a minus sign, and a constant is still needed.`),
        err(`p = ${count(k)}/(${den})² − ${d}`, 'Took the price to be the marginal revenue.', 'Price is R/x, which is different from MR when price falls as more is sold.'),
        err(`p = ${count(lead)}/(${den}) − ${dx}`, `Did not divide the term ${dx} by x.`, 'Every term of R is divided by x.'),
      ],
    });
  }),
  verify(q) {
    return priceOk(q, answerText(q)) && !wrong(q).some((t) => priceOk(q, t));
  },
};
