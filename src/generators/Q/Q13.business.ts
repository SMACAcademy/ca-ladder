/**
 * Q13 business templates: cost, revenue, profit, break-even, marginal rates and the propensities
 * (c8), and maxima and minima (c9). A slip is only offered at an exact value: `wholeOnly` drops one
 * that would need rounding. Each verify reads the printed figures and works the result a different
 * way, by numerical differentiation or a search over outputs.
 */
import type { McqQuestion } from '@/content/types';
import { formatRupees } from '@/engine/math/money';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  COUNT,
  EXACT,
  FIRMS,
  MARGINAL,
  RUPEES,
  RUPEES_ALL,
  answerFigure,
  answerText,
  between,
  count,
  err,
  evalExpr,
  mcqMeta,
  num,
  numIn,
  numericMcq,
  poly,
  slopeOf,
  textMcq,
  valueMcq,
  whole,
  wholeOnly,
  withRetries,
  type McqBody,
  type OptionFormat,
} from './Q13.shared';

const rule = (title: string, text: string) => ({ title, text });
const rs = formatRupees;
const close = (a: number, b: number, tol = 1e-3) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a));
/** Fixed cost printed with Indian grouping inside a cost function. */
const costFn = (F: number, a: number, b: number) => `${count(F)} + ${a}x + ${b === 1 ? '' : b}x²`;

const TWO_DP: OptionFormat = {
  dp: 2,
  text: (n) => n.toFixed(2),
  roundingNote: 'Figures in the options are rounded to two decimal places.',
};

/** The printed function after `mark`, with Indian grouping commas removed, as far as the next full stop. */
const printedFn = (text: string, mark: string) => between(text, mark, '.').replace(/,/g, '');

// ---------------------------------------------------------------- c8: cost, revenue and profit

export const marginalCostTemplate: Template<McqQuestion> = {
  ...mcqMeta('marginal-cost', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const x = rng.pick([20, 25, 40, 50, 60, 80, 100]);
    const F = x * rng.pick([120, 150, 180, 240, 300]);
    const a = rng.pick([15, 24, 35, 45, 60, 72]);
    const b = rng.int(1, 4);
    const C = F + a * x + b * x * x;
    const mc = a + 2 * b * x;
    const firm = rng.pick(FIRMS);
    return numericMcq(rng, {
      prompt: rich(`${firm} has the cost function C(x) = ${costFn(F, a, b)}. Find the marginal cost at x = ${x}.`),
      conventions: [RUPEES_ALL, MARGINAL],
      hints: ['Differentiate C(x), then put the output in.'],
      working: [rule('Differentiate', `dC/dx = ${a} + ${2 * b}x`), rule('Substitute', `${a} + ${2 * b} × ${x} = ${count(mc)}`)],
      explanation: 'The fixed cost does not change with output, so it has no part in marginal cost.',
      answer: mc,
      format: RUPEES,
      errors: [
        err(C / x, 'Gave the average cost.', 'Average cost is C(x) ÷ x. Marginal cost is the rate of change dC/dx.', true),
        err(a + b * x, `Differentiated ${b === 1 ? '' : b}x² as ${b === 1 ? '' : b}x.`, 'The index 2 comes down as a multiplier.'),
        err(2 * b * x, `Left out the ${a}.`, `The term ${a}x has derivative ${a}.`),
        err(F / x + mc, 'Added the fixed cost per unit.', 'The fixed cost has derivative 0.'),
      ],
    });
  }),
  verify(q) {
    const f = printedFn(q.prompt.text, 'C(x) = ');
    const x0 = numIn(q.prompt.text, /at x = (\d+)/);
    return close(slopeOf((v) => evalExpr(f, { x: v }), x0, 1e-2), answerFigure(q));
  },
};

export const breakEvenTemplate: Template<McqQuestion> = {
  ...mcqMeta('break-even-output', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [v, p] = rng.pick([
      [20, 50],
      [40, 60],
      [35, 75],
      [60, 100],
      [30, 70],
      [36, 60],
      [15, 45],
      [50, 80],
    ] as const);
    const unit = rng.pick([1, 2, 3, 5]);
    const lcm = [p, v, p - v, p + v].reduce((l, n) => {
      const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
      return (l * n) / gcd(l, n);
    }, 1);
    const F = lcm * unit * rng.pick([10, 15, 20, 25]);
    if (F > 1_00_00_000 || F < 10_000) return null;
    const firm = rng.pick(FIRMS);
    const x = F / (p - v);
    return numericMcq(rng, {
      prompt: rich(`${firm} spends ${rs(F)} on setting up a line. Each unit then costs ${rs(v)} to make and sells at ${rs(p)}. How many units must it sell to break even?`),
      conventions: ['Break-even is the output at which revenue equals total cost, R(x) = C(x).'],
      hints: ['Write C(x) and R(x), then set them equal.'],
      working: [
        rule('Functions', `C(x) = ${count(F)} + ${v}x and R(x) = ${p}x`),
        rule('Equal', `${p}x = ${count(F)} + ${v}x, so ${p - v}x = ${count(F)}`),
        rule('Solve', `x = ${count(x)}`),
      ],
      explanation: `Each unit sold leaves ${rs(p - v)} after its own cost, and that has to cover the setting-up cost.`,
      answer: x,
      format: COUNT,
      errors: [
        err(F / p, 'Divided by the selling price.', 'Each unit also has its own cost, so only the excess of price over that cost pays off the setting-up cost.', true),
        err(F / v, 'Divided by the cost per unit.', 'What covers the fixed cost is the excess of price over cost per unit.'),
        err(F / (p + v), 'Added the price and the cost per unit.', 'R(x) = C(x) gives a difference, not a sum.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [F = NaN, v = NaN, p = NaN] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    return p * answerFigure(q) === F + v * answerFigure(q);
  },
};

export const profitOrLossTemplate: Template<McqQuestion> = {
  ...mcqMeta('profit-or-loss-at-an-output', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const v = rng.pick([40, 60, 90, 120, 150]);
    const margin = rng.pick([30, 45, 50, 80, 120]);
    const p = v + margin;
    const even = rng.pick([400, 600, 800, 1000, 1500]);
    const F = even * margin;
    const x = even + rng.pick([-300, -200, -100, 100, 200, 300]);
    const P = margin * x - F;
    const firm = rng.pick(FIRMS);
    const say = (n: number) => `${n < 0 ? 'Loss' : 'Profit'} of ${rs(Math.abs(n))}`;
    const flip = (n: number) => `${n < 0 ? 'Profit' : 'Loss'} of ${rs(Math.abs(n))}`;
    return textMcq(rng, {
      prompt: rich(`${firm} has a fixed cost of ${rs(F)}. Each unit costs ${rs(v)} to make and sells at ${rs(p)}. It makes and sells ${count(x)} units. What is the result?`),
      conventions: [RUPEES_ALL, 'Profit P(x) = R(x) − C(x), where C(x) is fixed cost plus variable cost. A negative P(x) is a loss.'],
      hints: ['Write C(x) and R(x), then find R(x) − C(x) at the output given.'],
      working: [
        rule('Functions', `C(x) = ${count(F)} + ${v}x and R(x) = ${p}x`),
        rule('Profit function', `P(x) = ${margin}x − ${count(F)}`),
        rule('At the output', `P(${count(x)}) = ${count(margin * x)} − ${count(F)} = ${P < 0 ? '−' : ''}${count(Math.abs(P))}`),
      ],
      explanation: `Each unit leaves ${rs(margin)} after its own cost, so ${count(x)} units leave ${rs(margin * x)} against the fixed cost of ${rs(F)}. Break-even is at ${count(even)} units.`,
      correct: say(P),
      errors: [
        err(flip(P), P < 0 ? 'Called the shortfall a profit.' : 'Called the surplus a loss.', P < 0 ? 'The fixed cost is more than the units leave, so this is a loss.' : 'The units leave more than the fixed cost, so this is a profit.', true),
        err(say(p * x - F), 'Left out the variable cost.', `Each unit also costs ${rs(v)} to make.`),
        err(say(margin * x), 'Left out the fixed cost.', `C(x) includes the fixed ${rs(F)}.`),
        err(say(margin * x + F), 'Added the fixed cost.', 'The fixed cost is part of cost, so it comes off.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [F = NaN, v = NaN, p = NaN] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const x = numIn(t, /sells ([\d,]+) units/);
    const P = (p - v) * x - F;
    const [word, amount] = answerText(q).split(' of ₹ ');
    return word === (P < 0 ? 'Loss' : 'Profit') && Number((amount ?? '').replace(/,/g, '')) === Math.abs(P);
  },
};

export const averageCostsTemplate: Template<McqQuestion> = {
  ...mcqMeta('average-cost-measures', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const x = rng.pick([25, 30, 40, 50, 60, 75, 80]);
    const F = x * rng.pick([90, 110, 130, 160, 210]);
    const a = rng.pick([18, 26, 34, 42, 55]);
    const b = rng.int(1, 3);
    const afc = F / x;
    const avc = a + b * x;
    const ac = afc + avc;
    const mc = a + 2 * b * x;
    const firm = rng.pick(FIRMS);
    const which = rng.pick(['average cost', 'average variable cost', 'average fixed cost'] as const);
    const names = { 'average cost': ac, 'average variable cost': avc, 'average fixed cost': afc };
    const slipAc = err(ac, 'Gave the average cost.', 'Average cost includes the fixed part as well as the variable part.');
    const slipAvc = err(avc, 'Gave the average variable cost.', 'That leaves the fixed cost out.');
    const slipAfc = err(afc, 'Gave the average fixed cost.', 'That leaves the variable cost out.');
    const slipMc = err(mc, 'Gave the marginal cost.', 'Marginal cost is dC/dx. An average is a total divided by x.');
    const errors = {
      'average cost': [{ ...slipAvc, key: true as const }, slipAfc, slipMc],
      'average variable cost': [{ ...slipAc, key: true as const }, slipAfc, slipMc],
      'average fixed cost': [{ ...slipAvc, key: true as const }, slipAc, slipMc],
    }[which];
    return numericMcq(rng, {
      prompt: rich(`${firm} has the cost function C(x) = ${costFn(F, a, b)}. Find the ${which} at x = ${x}.`),
      conventions: [RUPEES_ALL, `Here the fixed cost is ${rs(F)} and the variable cost is the rest of C(x).`],
      hints: ['Split C(x) into its fixed and variable parts, then divide the part you need by x.'],
      working: [
        rule('Fixed part', `F(x) = ${count(F)}, so AFC = ${count(F)} ÷ ${x} = ${count(afc)}`),
        rule('Variable part', `V(x) = ${a}x + ${b === 1 ? '' : b}x², so AVC = ${a} + ${b * x} = ${count(avc)}`),
        rule('Total', `AC = AFC + AVC = ${count(ac)}`),
      ],
      explanation: `Average cost is total cost ÷ output, and it equals average fixed cost plus average variable cost. So the ${which} here is ${rs(names[which])}.`,
      answer: names[which],
      format: RUPEES,
      errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const f = printedFn(t, 'C(x) = ');
    const x0 = numIn(t, /at x = (\d+)/);
    const fixed = evalExpr(f, { x: 0 });
    const total = evalExpr(f, { x: x0 });
    const want = t.includes('variable cost at') ? (total - fixed) / x0 : t.includes('fixed cost at') ? fixed / x0 : total / x0;
    return close(want, answerFigure(q), 1e-9);
  },
};

export const linearCostTemplate: Template<McqQuestion> = {
  ...mcqMeta('linear-cost-from-two-outputs', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const x1 = rng.pick([20, 30, 40, 50]);
    const x2 = x1 * rng.pick([2, 3]);
    const a = rng.pick([6, 9, 12, 15, 18, 22]);
    const F = x2 * rng.pick([4, 5, 7, 8, 11]);
    const C1 = F + a * x1;
    const C2 = F + a * x2;
    const stem = `The total cost of making ${x1} units is ${rs(C1)} and of making ${x2} units is ${rs(C2)}. The cost function is linear.`;
    const common = {
      conventions: ['A linear cost function is C(x) = ax + b, where a and b are constants.'],
      hints: ['Two outputs give two equations. Subtract them to find a.'],
      working: [
        rule('Subtract', `${x2 - x1}a = ${count(C2 - C1)}, so a = ${a}`),
        rule('Substitute', `b = ${count(C1)} − ${a} × ${x1} = ${count(F)}`),
        rule('Function', `C(x) = ${a}x + ${count(F)}, so dC/dx = ${a}`),
      ],
    };
    return rng.bool()
      ? numericMcq(rng, {
          ...common,
          prompt: rich(`${stem} Find the marginal cost.`),
          explanation: `For a straight line the marginal cost is the slope, the same at every output: ${rs(a)} per unit.`,
          answer: a,
          format: RUPEES,
          errors: [
            err(C2 / x2, `Divided the cost of ${x2} units by ${x2}.`, 'That is the average cost, which includes the fixed cost.', true),
            err(C1 / x1, `Divided the cost of ${x1} units by ${x1}.`, 'That is the average cost, which includes the fixed cost.'),
            err(wholeOnly((C1 + C2) / (x1 + x2)), 'Divided the sum of the costs by the sum of the outputs.', 'The slope uses differences.'),
            err(wholeOnly((C2 - C1) / x2), `Divided the difference of the costs by ${x2}.`, `The rise in cost is over ${x2 - x1} units, the difference of the outputs.`),
          ],
        })
      : numericMcq(rng, {
          ...common,
          prompt: rich(`${stem} Find the fixed cost.`),
          explanation: `The fixed cost is the constant b, the cost at nil output: ${rs(F)}.`,
          answer: F,
          format: RUPEES,
          errors: [
            err(C1, `Gave the total cost of ${x1} units.`, 'That includes the variable cost of those units.', true),
            err(C2 - C1, 'Gave the difference of the two costs.', `That is the variable cost of the extra ${x2 - x1} units.`),
            err(a * x1, `Gave the variable cost of ${x1} units.`, 'The fixed cost is what is left after taking it away.'),
          ],
        });
  }),
  verify(q) {
    const [C1 = NaN, C2 = NaN] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const x1 = numIn(q.prompt.text, /making (\d+) units is/);
    const x2 = numIn(q.prompt.text, /and of making (\d+)/);
    const slope = (C2 - C1) / (x2 - x1);
    const want = q.prompt.text.endsWith('marginal cost.') ? slope : C2 - slope * x2;
    return answerFigure(q) === want;
  },
};

export const marginalProfitTemplate: Template<McqQuestion> = {
  ...mcqMeta('marginal-profit-from-demand', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const A = rng.pick([240, 300, 360, 450, 520]);
    const B = rng.int(1, 4);
    const c = rng.pick([24, 30, 40, 55, 70]);
    const F = rng.pick([1500, 3000, 4500, 6000]);
    const x = rng.pick([10, 15, 20, 25, 30]);
    const mp = A - 2 * B * x - c;
    if (mp <= 0) return null;
    const firm = rng.pick(FIRMS);
    const price = A - B * x;
    return numericMcq(rng, {
      prompt: rich(`${firm} sells x units at a price of ₹ p each, where p = ${A} − ${B === 1 ? '' : B}x. Its cost function is C(x) = ${count(F)} + ${c}x. Find the marginal profit at x = ${x}.`),
      conventions: [RUPEES_ALL, 'Revenue R(x) = px and profit P(x) = R(x) − C(x).', MARGINAL],
      hints: ['Build R(x) from the price, then P(x), and differentiate P(x).'],
      working: [
        rule('Revenue', `R(x) = ${A}x − ${B === 1 ? '' : B}x²`),
        rule('Profit', `P(x) = ${A}x − ${B === 1 ? '' : B}x² − ${count(F)} − ${c}x`),
        rule('Marginal profit', `dP/dx = ${A} − ${2 * B}x − ${c} = ${count(mp)} at x = ${x}`),
      ],
      explanation: `Marginal profit is marginal revenue less marginal cost. Marginal revenue is ${rs(A - 2 * B * x)} here, below the price of ${rs(price)}, because more sales lower the price on every unit.`,
      answer: mp,
      format: RUPEES,
      errors: [
        err(price - c, 'Used the price as marginal revenue.', 'Revenue is px and the price falls with x, so dR/dx is not p.', true),
        err(A - 2 * B * x, 'Left out the cost.', `Marginal cost, ${rs(c)}, comes off marginal revenue.`),
        err(A - 2 * B * x + c, 'Added marginal cost.', 'Profit is revenue less cost.'),
        err(price, 'Gave the price.', 'The price is the revenue per unit, not the rate of change of profit.'),
        err(mp - F / x, 'Took off the fixed cost per unit as well.', 'The fixed cost has derivative 0, so it has no part in marginal profit.'),
      ],
    });
  }, 30),
  verify(q) {
    const t = q.prompt.text;
    const A = numIn(t, /p = (\d+) −/);
    const bm = /− (\d*)x\. Its/.exec(t);
    const B = bm?.[1] === '' ? 1 : Number(bm?.[1]);
    const c = numIn(t, /\+ (\d+)x\. Find/);
    const x0 = numIn(t, /at x = (\d+)/);
    return close(slopeOf((v) => (A - B * v) * v - c * v, x0, 1e-2), answerFigure(q));
  },
};

export const propensityTemplate: Template<McqQuestion> = {
  ...mcqMeta('propensities-from-a-consumption-function', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    // Worked in thousandths so every figure stays exact.
    const b = rng.pick([800, 850, 900, 950]);
    const c = rng.pick([1, 2, 3, 5]);
    const Y = rng.pick([30, 40, 50, 60, 70]);
    const a = rng.pick([2, 3, 4, 5]);
    const mpc = b - 2 * c * Y;
    const mps = 1000 - mpc;
    if (mpc <= 200 || mpc >= 900 || mpc === 500) return null;
    if (1000 * a + b * Y - c * Y * Y >= 1000 * Y) return null; // consumption stays below income
    const dec = (n: number) => n / 1000;
    const fn = `${a} + ${dec(b).toFixed(2)}Y − ${dec(c).toFixed(3)}Y²`;
    const askMpc = rng.bool();
    return numericMcq(rng, {
      prompt: rich(`A household’s consumption C and income Y, both in ₹ thousand, are linked by C = ${fn}. Find the marginal propensity to ${askMpc ? 'consume' : 'save'} at Y = ${Y}.`),
      conventions: ['Saving S = Y − C. The marginal propensities are dC/dY and dS/dY.'],
      hints: ['Differentiate C with respect to Y. Since S = Y − C, dS/dY = 1 − dC/dY.'],
      working: [
        rule('MPC', `dC/dY = ${dec(b).toFixed(2)} − ${dec(2 * c).toFixed(3)}Y = ${dec(mpc).toFixed(2)} at Y = ${Y}`),
        rule('MPS', `dS/dY = 1 − ${dec(mpc).toFixed(2)} = ${dec(mps).toFixed(2)}`),
      ],
      explanation: `Each extra rupee of income is either consumed or saved, so the two propensities add to 1. The propensity asked for is ${dec(askMpc ? mpc : mps).toFixed(2)}.`,
      answer: dec(askMpc ? mpc : mps),
      format: TWO_DP,
      errors: askMpc
        ? [
            err(dec(mps), 'Gave the marginal propensity to save.', 'The propensity to consume is dC/dY; the propensity to save is 1 minus that.', true),
            err(dec(b), 'Ignored the term in Y².', 'That term also changes with income.'),
            err(dec(b - c * Y), 'Differentiated Y² as Y.', 'The index 2 comes down as a multiplier.'),
          ]
        : [
            err(dec(mpc), 'Gave the marginal propensity to consume.', 'The propensity to save is 1 minus dC/dY.', true),
            err(dec(1000 - b), 'Ignored the term in Y².', 'That term also changes with income.'),
            err(dec(1000 - b + c * Y), 'Differentiated Y² as Y.', 'The index 2 comes down as a multiplier.'),
          ],
    });
  }, 30),
  verify(q) {
    const t = q.prompt.text;
    const f = between(t, 'C = ', '. Find').replaceAll('Y', 'x');
    const Y = numIn(t, /at Y = (\d+)/);
    const mpc = slopeOf((v) => evalExpr(f, { x: v }), Y, 1e-2);
    return close(t.includes('to consume') ? mpc : 1 - mpc, answerFigure(q));
  },
};

// ---------------------------------------------------------------- c9: maxima and minima

export const quadraticProfitTemplate: Template<McqQuestion> = {
  ...mcqMeta('maximum-of-a-profit-function', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 6);
    const n = rng.pick([15, 20, 25, 30, 35, 40]);
    const b = 2 * a * n;
    const F = rng.pick([500, 800, 1200, 1500, 1800]);
    const max = a * n * n - F;
    if (max <= 0) return null;
    const firm = rng.pick(FIRMS);
    return numericMcq(rng, {
      prompt: rich(`The profit of ${firm} on x units is P(x) = ${b}x − ${a}x² − ${count(F)}. Find the maximum profit.`),
      conventions: [RUPEES_ALL, 'A maximum needs dP/dx = 0 and d²P/dx² negative.'],
      hints: ['Set dP/dx = 0 to find the output. Then put that output into P(x), not into dP/dx.'],
      working: [
        rule('Stationary point', `${b} − ${2 * a}x = 0, so x = ${n}`),
        rule('Second derivative', `d²P/dx² = −${2 * a}, negative, so a maximum`),
        rule('Profit', `P(${n}) = ${count(b * n)} − ${count(a * n * n)} − ${count(F)} = ${count(max)}`),
      ],
      explanation: `dP/dx = 0 gives the best output, ${n} units. The profit there is found from P(x) itself.`,
      answer: max,
      format: RUPEES,
      errors: [
        err(a * n * n, 'Left the fixed amount out.', `P(x) still has the term −${count(F)}.`, true),
        err(b * n - F, `Left out the term in x² at x = ${n}.`, `The term −${a}x² takes off ${count(a * n * n)}.`),
        err(a * n * n + F, 'Added the fixed amount.', 'It is taken off in P(x).'),
        err(a * n * n - 2 * F, 'Took the fixed amount off twice.', `P(x) has the term −${count(F)} once.`),
      ],
    });
  }, 30),
  verify(q) {
    const f = printedFn(q.prompt.text, 'P(x) = ');
    let best = -Infinity;
    for (let x = 0; x <= 200; x += 1) best = Math.max(best, evalExpr(f, { x }));
    return best === answerFigure(q);
  },
};

export const demandProfitTemplate: Template<McqQuestion> = {
  ...mcqMeta('profit-from-demand-and-cost', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const B = rng.int(2, 6);
    const d = rng.int(1, 4);
    const m = rng.int(2, 6);
    const x = B * m;
    const w = 2 * (B + d) * x;
    const c = 2 * (B + d) * rng.int(1, 3);
    const A = w + c;
    const twice = x - c / (2 * (B + d));
    const F = rng.pick([900, 1500, 2400, 3000]);
    const firm = rng.pick(FIRMS);
    const stem = `${firm} sells x units at ₹ p each, where p = ${A} − ${B}x, and has the cost function C(x) = ${count(F)} + ${c}x + ${d === 1 ? '' : d}x².`;
    const common = {
      conventions: [RUPEES_ALL, 'Profit P(x) = px − C(x). A maximum needs dP/dx = 0 and d²P/dx² negative.'],
      hints: ['Write P(x) first and combine the two x² terms. Then set dP/dx = 0.'],
      working: [
        rule('Profit', `P(x) = ${w}x − ${B + d}x² − ${count(F)}`),
        rule('Stationary point', `${w} − ${2 * (B + d)}x = 0, so x = ${x}`),
        rule('Second derivative', `d²P/dx² = −${2 * (B + d)}, negative, so a maximum`),
        rule('Price', `p = ${A} − ${B} × ${x} = ${A - B * x}`),
      ],
    };
    const price = A - B * x;
    const noCurve = w / (2 * B);
    return rng.bool()
      ? numericMcq(rng, {
          ...common,
          prompt: rich(`${stem} Find the output that maximises profit.`),
          explanation: `Both the price and the cost add an x² term to P(x), so the two combine to ${B + d}x² before differentiating.`,
          answer: x,
          format: COUNT,
          errors: [
            err(noCurve, 'Left the x² term of the cost out.', 'Cost also rises with x², so it is part of P(x).', true),
            err(w / (B + d), 'Forgot the 2 from differentiating x².', 'The derivative of x² is 2x.'),
            err(A / (2 * (B + d)), `Left out the variable cost of ₹ ${c} a unit.`, `The term ${c}x comes off revenue in P(x).`),
            err((A + c) / (2 * (B + d)), `Added the ${c}.`, 'Cost is taken off revenue.'),
            err(twice, `Took off the ₹ ${c} a unit twice.`, `The term ${c}x comes off revenue once, in P(x).`),
          ],
        })
      : numericMcq(rng, {
          ...common,
          prompt: rich(`${stem} Find the price at the output that maximises profit.`),
          explanation: `Find the best output first, ${x} units, and only then put it into the price relation.`,
          answer: price,
          format: RUPEES,
          errors: [
            err(A - B * noCurve, 'Left the x² term of the cost out when finding the output.', 'Cost also rises with x², so it is part of P(x).', true),
            err(A - 2 * B * x, 'Gave the marginal revenue at the best output.', 'The price comes from p = A − Bx, without the 2.'),
            err(A - B * twice, `Took off the ₹ ${c} a unit twice when finding the output.`, `The term ${c}x comes off revenue once, in P(x).`),
            err(A, 'Left the output out of the price relation.', `₹ ${A} is the price at nil output, and the price here is at ${x} units.`),
          ],
        });
  }, 30),
  verify(q) {
    const t = q.prompt.text;
    const A = numIn(t, /p = (\d+) −/);
    const B = numIn(t, /− (\d+)x, and/);
    const F = numIn(t, /C\(x\) = ([\d,]+) \+/);
    const c = numIn(t, /\+ (\d+)x \+/);
    const dm = /\+ (\d*)x²/.exec(t);
    const d = dm?.[1] === '' ? 1 : Number(dm?.[1]);
    let best = 0;
    let bestP = -Infinity;
    for (let x = 0; x <= 400; x += 1) {
      const P = (A - B * x) * x - (F + c * x + d * x * x);
      if (P > bestP) [best, bestP] = [x, P];
    }
    return answerFigure(q) === (t.includes('Find the price') ? A - B * best : best);
  },
};

export const taxTemplate: Template<McqQuestion> = {
  ...mcqMeta('tax-per-unit-and-best-output', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const B = rng.int(2, 5);
    const d = rng.int(1, 3);
    const s = 2 * (B + d);
    const n = rng.pick([12, 16, 18, 24, 30, 36]);
    const t = s * rng.int(1, 3);
    const c = rng.pick([20, 30, 45, 60]);
    const A = s * n + t + c;
    const F = rng.pick([1000, 1600, 2500]);
    const before = n + t / s;
    const firm = rng.pick(FIRMS);
    const stem = `${firm} sells x units at ₹ p each, where p = ${A} − ${B}x, and has the cost function C(x) = ${count(F)} + ${c}x + ${d === 1 ? '' : d}x². A tax of ₹ ${t} on each unit sold now applies, and the firm counts it as a cost.`;
    const common = {
      conventions: [RUPEES_ALL, 'The tax is added to C(x) as tx. Profit P(x) = px − C(x) − tx.'],
      hints: ['The tax adds a term to cost, which lowers the coefficient of x in P(x). Then set dP/dx = 0.'],
      working: [
        rule('New cost', `C(x) + ${t}x = ${count(F)} + ${c + t}x + ${d === 1 ? '' : d}x²`),
        rule('Profit', `P(x) = ${A - c - t}x − ${B + d}x² − ${count(F)}`),
        rule('Stationary point', `${A - c - t} − ${s}x = 0, so x = ${n}, and d²P/dx² = −${s} is negative`),
        rule('Price', `p = ${A} − ${B} × ${n} = ${A - B * n}`),
      ],
    };
    const price = A - B * n;
    return rng.bool()
      ? numericMcq(rng, {
          ...common,
          prompt: rich(`${stem} Find the output that maximises profit after tax.`),
          explanation: `Each unit now costs ₹ ${t} more, so output falls from ${before} to ${n}.`,
          answer: n,
          format: COUNT,
          errors: [
            err(before, 'Ignored the tax.', 'The tax is a cost on every unit, so it is part of P(x).', true),
            err(before + t / s, 'Added the tax to revenue.', 'A tax lowers profit, so it comes off in P(x).'),
            err(n - t / s, 'Took the tax off twice.', `The term ${t}x comes off once, in P(x).`),
            err((A - c - t) / (B + d), 'Forgot the 2 from differentiating x².', 'The derivative of x² is 2x.'),
            err(wholeOnly((A - c - t) / (2 * B)), 'Left the x² term of the cost out.', 'Cost also rises with x², so it is part of P(x).'),
          ],
        })
      : numericMcq(rng, {
          ...common,
          prompt: rich(`${stem} Find the price at the output that maximises profit after tax.`),
          explanation: `The tax lowers the best output to ${n} units, and the price comes from the demand relation at that output.`,
          answer: price,
          format: RUPEES,
          errors: [
            err(A - B * before, 'Ignored the tax.', 'The tax is a cost on every unit, so it changes the best output.', true),
            err(price + t, 'Added the tax to the right price.', 'The price comes from the demand relation at the best output.'),
            err(A - 2 * B * n, 'Gave the marginal revenue at the best output.', 'The price comes from p = A − Bx, without the 2.'),
            err(A - B * before + t, 'Ignored the tax in the output, then added it to the price.', 'The tax changes the output, and the price comes from the demand relation.'),
          ],
        });
  }, 30),
  verify(q) {
    const t = q.prompt.text;
    const A = numIn(t, /p = (\d+) −/);
    const B = numIn(t, /− (\d+)x, and/);
    const F = numIn(t, /C\(x\) = ([\d,]+) \+/);
    const c = numIn(t, /\+ (\d+)x \+/);
    const dm = /\+ (\d*)x²/.exec(t);
    const d = dm?.[1] === '' ? 1 : Number(dm?.[1]);
    const tax = numIn(t, /tax of ₹ (\d+)/);
    let best = 0;
    let bestP = -Infinity;
    for (let x = 0; x <= 400; x += 1) {
      const P = (A - B * x) * x - (F + c * x + d * x * x) - tax * x;
      if (P > bestP) [best, bestP] = [x, P];
    }
    return answerFigure(q) === (t.includes('Find the price') ? A - B * best : best);
  },
};

export const minimumAcTemplate: Template<McqQuestion> = {
  ...mcqMeta('minimum-average-cost', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.int(2, 6);
    const n = rng.pick([10, 15, 20, 25, 30, 40, 50]);
    const F = b * n * n;
    const a = rng.pick([14, 22, 35, 48, 65]);
    const ac = a + 2 * b * n;
    const firm = rng.pick(FIRMS);
    return numericMcq(rng, {
      prompt: rich(`${firm} has the cost function C(x) = ${costFn(F, a, b)}. Find the minimum average cost.`),
      conventions: [RUPEES_ALL, 'Average cost A(x) = C(x)/x. A minimum needs dA/dx = 0 and d²A/dx² positive.'],
      hints: ['Divide C(x) by x first, then differentiate A(x) and set the result to 0. Put the output into A(x).'],
      working: [
        rule('Average cost', `A(x) = ${count(F)}/x + ${a} + ${b === 1 ? '' : b}x`),
        rule('Stationary point', `−${count(F)}/x² + ${b} = 0, so x² = ${count(n * n)} and x = ${n}`),
        rule('Second derivative', `d²A/dx² = ${count(2 * F)}/x³, positive, so a minimum`),
        rule('Minimum', `A(${n}) = ${count(F / n)} + ${a} + ${count(b * n)} = ${count(ac)}`),
      ],
      explanation: `The least average cost comes at x = ${n}, where the fixed cost per unit equals ${b === 1 ? '' : b}x. Marginal cost at that output is also ${rs(ac)}.`,
      answer: ac,
      format: RUPEES,
      errors: [
        err(a + b * n, 'Left out the fixed cost per unit.', `At x = ${n} the fixed cost per unit is ${rs(F / n)}, part of the average cost.`, true),
        err(2 * b * n, `Left out the ${a}.`, `A(x) has the constant term ${a}.`),
        err(a + (b + 1) * n, `Took the coefficient of x as 1 in place of ${b} in A(${n}).`, `The term is ${b === 1 ? '' : b}x, which is ${count(b * n)} at x = ${n}.`),
        err(a + b + b * n * n, `Used x² = ${count(n * n)} as the output.`, `The output is the square root, ${n}.`),
        err(a + 3 * b * n, 'Added the fixed cost per unit to marginal cost.', 'Average cost is fixed cost per unit plus variable cost per unit, not plus marginal cost.'),
      ],
    });
  }, 30),
  verify(q) {
    const f = printedFn(q.prompt.text, 'C(x) = ');
    let best = Infinity;
    for (let x = 1; x <= 300; x += 1) best = Math.min(best, evalExpr(f, { x }) / x);
    return best === answerFigure(q);
  },
};

export const mcVersusAcTemplate: Template<McqQuestion> = {
  ...mcqMeta('least-marginal-and-average-cost', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const c = rng.int(1, 3);
    const k = rng.pick([3, 5, 6, 7]);
    const b = 6 * c * k;
    const a = rng.pick([5, 8, 12]) * (b * b) / (6 * c) + rng.pick([40, 90]);
    const fn = `${count(a)}x − ${b}x² + ${c === 1 ? '' : c}x³`;
    const firm = rng.pick(FIRMS);
    const askMc = rng.bool();
    const answer = askMc ? 2 * k : 3 * k;
    return numericMcq(rng, {
      prompt: rich(`${firm} has the cost function C(x) = ${fn}. Find the output at which ${askMc ? 'marginal' : 'average'} cost is least.`),
      conventions: [RUPEES_ALL, 'Average cost is C(x)/x and marginal cost is dC/dx.'],
      hints: ['Write the cost measure asked for as a function of x. Then differentiate that function and set the result to 0.'],
      working: [
        rule('Marginal cost', `M(x) = ${count(a)} − ${2 * b}x + ${3 * c}x²; M′(x) = 0 gives x = ${2 * k}`),
        rule('Average cost', `A(x) = ${count(a)} − ${b}x + ${c === 1 ? '' : c}x²; A′(x) = 0 gives x = ${3 * k}`),
        rule('Second derivative', `Each is positive, ${6 * c} and ${2 * c}, so each is a minimum`),
      ],
      explanation: `Least marginal cost comes first, at ${2 * k} units, and least average cost later, at ${3 * k} units. The question is about the ${askMc ? 'first' : 'second'}.`,
      answer,
      format: COUNT,
      errors: [
        err(askMc ? 3 * k : 2 * k, askMc ? 'Minimised average cost.' : 'Minimised marginal cost.', askMc ? 'The function to differentiate is dC/dx.' : 'The function to differentiate is C(x)/x.', true),
        ...(askMc
          ? [
              err(4 * k, `Differentiated ${3 * c}x² in M(x) as ${3 * c}x.`, 'The index 2 comes down as a multiplier.'),
              err(k, `Differentiated −${2 * b}x in M(x) as −${b}.`, `The derivative of −${2 * b}x is −${2 * b}.`),
              err(6 * k, `Differentiated ${c === 1 ? '' : c}x³ in C(x) as ${c === 1 ? '' : c}x².`, `The index 3 comes down as a multiplier, giving ${3 * c}x².`),
            ]
          : [
              err(6 * k, `Differentiated ${c === 1 ? '' : c}x² in A(x) as ${c === 1 ? '' : c}x.`, 'The index 2 comes down as a multiplier.'),
              err(k, `Wrote the x² term of A(x) as ${3 * c}x², the one in M(x).`, `Dividing ${c === 1 ? '' : c}x³ by x gives ${c === 1 ? '' : c}x².`),
              err(4 * k, `Divided the coefficients of M(x), ${2 * b} by ${3 * c}.`, `A′(x) is −${b} + ${2 * c}x, so ${b} is divided by ${2 * c}.`),
            ]),
      ],
    });
  }, 30),
  verify(q) {
    const t = q.prompt.text;
    const f = printedFn(t, 'C(x) = ');
    const measure = t.includes('marginal')
      ? (x: number) => slopeOf((v) => evalExpr(f, { x: v }), x, 1e-2)
      : (x: number) => evalExpr(f, { x }) / x;
    let best = 0;
    let least = Infinity;
    for (let x = 1; x <= 100; x += 1) {
      const m = measure(x);
      if (m < least) [best, least] = [x, m];
    }
    return best === answerFigure(q);
  },
};

export const localMaxTemplate: Template<McqQuestion> = {
  ...mcqMeta('local-maximum-of-a-cubic', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(1, 4);
    const q = p + 2 * rng.int(1, 3);
    const s = rng.pick([1, -1]);
    const k = rng.pick([3, 5, 7, 8, 12, 20]);
    const sum = (3 * (p + q)) / 2;
    const prod = 3 * p * q;
    const f = (x: number) => s * (x ** 3 - sum * x * x + prod * x) + k;
    const at = s === 1 ? p : q;
    const other = s === 1 ? q : p;
    const fn = poly([[s, 3], [-s * sum, 2], [s * prod, 1], [k, 0]]);
    return valueMcq(rng, {
      prompt: rich(`Find the local maximum value of f(x) = ${fn}.`),
      conventions: [EXACT, 'A local maximum is where f′(x) = 0 and f″(x) is negative.'],
      hints: ['Solve f′(x) = 0 for the two stationary points. The sign of f″(x) tells which is the maximum.'],
      working: [
        rule('Stationary points', `f′(x) = ${poly([[3 * s, 2], [-2 * s * sum, 1], [s * prod, 0]])} = ${s === 1 ? '' : '−'}3(x − ${p})(x − ${q}), so x = ${p} or x = ${q}`),
        rule('Second derivative', `f″(x) = ${poly([[6 * s, 1], [-2 * s * sum, 0]])}: at x = ${at} it is ${num(6 * s * at - 2 * s * sum)}, negative`),
        rule('Value', `f(${at}) = ${num(f(at))}`),
      ],
      explanation: `f″ is negative at x = ${at} and positive at x = ${other}, so the maximum is at x = ${at}.`,
      answer: whole(f(at)),
      errors: [
        err(whole(f(other)), 'Took the other stationary point.', `f″ is positive at x = ${other}, so that one is a minimum.`, true),
        err(whole(k), 'Put x = 0 into f(x).', 'x = 0 is not a stationary point.'),
        err(whole(at), 'Gave the value of x.', `The question asks for f(${at}).`),
        err(whole(f(p + q)), 'Added the two roots.', 'Each root is a separate stationary point.'),
        err(whole(f((p + q) / 2)), 'Used the point where f″(x) = 0.', 'A stationary point has f′(x) = 0.'),
      ],
    });
  }, 30),
  verify(q) {
    const f = q.prompt.text.slice(q.prompt.text.indexOf('f(x) = ') + 7, -1);
    const v = (x: number) => evalExpr(f, { x });
    const seen: number[] = [];
    for (let x = -1; x <= 12; x += 0.5) {
      if (v(x) > v(x - 0.5) && v(x) > v(x + 0.5)) seen.push(v(x));
    }
    return seen.length === 1 && seen[0] === answerFigure(q);
  },
};
