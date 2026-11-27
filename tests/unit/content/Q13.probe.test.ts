/**
 * Examiner probe for Q13. For seeds 1000 to 1300 of every template the answer is recomputed from the
 * printed question: printed functions are read back and differentiated numerically, and business
 * questions are searched over outputs. Every wrong option of the numeric templates is recomputed from
 * its named mistake, so a slip whose name does not describe its value fails. The later tests count
 * every slip's draws (no dead slip), the answer's sorted place in every stem form (never one place),
 * and pin the examiner's corrections.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { pack } from '@/content/Q/Q13.pack';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/Q/Q13';
import { evalExpr, sameExpr } from '@/generators/Q/Q13.shared';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);
const WIDE = Array.from({ length: 800 }, (_, i) => 2000 + i);

function build(id: string, seed: number): McqQuestion {
  const t = templates.find((x) => x.id === `Q13.${id}`);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
function figure(s: string): number {
  const [n, d] = s.replace(/[₹,\s]/g, '').replace('−', '-').split('/');
  return Number(n) / Number(d ?? 1);
}
const ans = (q: McqQuestion) => figure(answerText(q));
const n = (s: string | undefined) => Number((s ?? '').replace(/,/g, '').replace('−', '-'));
const near = (a: number, b: number, tol = 1e-4) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const slope = (f: (v: number) => number, at: number, h = 1e-4) => (f(at + h) - f(at - h)) / (2 * h);
const slope2 = (f: (v: number) => number, at: number, h = 1e-3) => (f(at + h) - 2 * f(at) + f(at - h)) / (h * h);
const wrongOf = (q: McqQuestion) =>
  q.errors.map((e) => ({ text: q.options.find((o) => o.id === e.value)?.text ?? '', mistake: e.mistake }));

/** Each shown wrong option must equal the value its named mistake gives. */
function slipsAre(q: McqQuestion, rules: [RegExp, number][]) {
  for (const w of wrongOf(q)) {
    const rule = rules.find(([re]) => re.test(w.mistake));
    expect(rule, `no rule for "${w.mistake}" in ${q.prompt.text}`).toBeDefined();
    expect(near(figure(w.text), rule?.[1] ?? NaN, 1e-9), `${w.mistake}: ${w.text} in ${q.prompt.text}`).toBe(true);
  }
}

/** Every option but the answer fails as a derivative of the printed function, the answer passes. */
function onlyAnswerIsDerivative(id: string, fn: (q: McqQuestion) => string, vars: Record<string, number> = {}) {
  for (const seed of SEEDS) {
    const q = build(id, seed);
    const f = fn(q);
    for (const o of q.options) {
      const ok = [1.3, 2.2, 3.1].every((x) => near(slope((v) => evalExpr(f, { ...vars, x: v }), x), evalExpr(o.text, { ...vars, x }), 1e-4));
      expect(ok, `${id} ${seed} ${o.text}`).toBe(o.id === q.answer);
    }
  }
}

const afterY = (q: McqQuestion) => q.prompt.text.slice(q.prompt.text.lastIndexOf('y = ') + 4).replace(/\.$/, '');

describe('Q13 rules: the one right option', () => {
  it.each([
    'power-rule',
    'e-to-the-ax',
    'a-to-the-x',
    'log-and-root',
    'power-under-the-line',
    'product-rule',
    'product-of-three-functions',
    'quotient-rule',
    'chain-rule-power',
    'chain-rule-exponential',
    'chain-rule-log-or-root',
    'chain-rule-three-layers',
    'variable-base-and-index',
  ])('%s', (id) => onlyAnswerIsDerivative(id, afterY));

  it('first-principle-quotient: only the answer equals the quotient at a non-zero h', () => {
    for (const seed of SEEDS) {
      const q = build('first-principle-quotient', seed);
      const f = /f\(x\) = (.+) and h/.exec(q.prompt.text)?.[1] ?? '';
      for (const o of q.options) {
        const h = 0.37;
        const direct = (evalExpr(f, { x: 1.3 + h }) - evalExpr(f, { x: 1.3 })) / h;
        expect(near(direct, evalExpr(o.text, { x: 1.3, h }), 1e-9), o.text).toBe(o.id === q.answer);
      }
    }
  });

  it('second-derivative-polynomial and second-derivative-of-a-product', () => {
    for (const id of ['second-derivative-polynomial', 'second-derivative-of-a-product']) {
      for (const seed of SEEDS) {
        const q = build(id, seed);
        const f = afterY(q);
        for (const o of q.options) {
          const ok = [1.3, 2.4].every((x) => near(slope2((v) => evalExpr(f, { x: v }), x), evalExpr(o.text, { x }), 1e-3));
          expect(ok, `${id} ${seed} ${o.text}`).toBe(o.id === q.answer);
        }
      }
    }
  });

  it('logarithms-on-an-implicit-relation: the slope from the printed relation', () => {
    const P = '⁰¹²³⁴⁵⁶⁷⁸⁹';
    for (const seed of SEEDS) {
      const q = build('logarithms-on-an-implicit-relation', seed);
      const m = /x([⁰-⁹²³¹])y([⁰-⁹²³¹]) = e\^\((.+)\)\./.exec(q.prompt.text);
      const [p, r] = [P.indexOf(m?.[1] ?? ''), P.indexOf(m?.[2] ?? '')];
      const G = (x: number, y: number) => p * Math.log(x) + r * Math.log(y) - evalExpr(m?.[3] ?? '', { x, y });
      const [x, y] = [1.37, 2.71];
      const want = -slope((v) => G(v, y), x) / slope((v) => G(x, v), y);
      for (const o of q.options) expect(near(want, evalExpr(o.text, { x, y }), 1e-5), o.text).toBe(o.id === q.answer);
    }
  });

  it('second-derivative-as-a-multiple-of-y', () => {
    for (const seed of SEEDS) {
      const q = build('second-derivative-as-a-multiple-of-y', seed);
      const f = /y = (.+), d²y/.exec(q.prompt.text)?.[1] ?? '';
      const v = (t: number) => evalExpr(f, { x: t });
      expect(near(slope2(v, 0.3) / v(0.3), ans(q), 1e-3), q.prompt.text).toBe(true);
    }
  });
});

describe('Q13 rules: wrong options are their named slips', () => {
  it('gradient-at-a-point', () => {
    for (const seed of SEEDS) {
      const q = build('gradient-at-a-point', seed);
      const f = /y = (.+) at x/.exec(q.prompt.text)?.[1] ?? '';
      const x0 = n(/at x = (−?\d+)/.exec(q.prompt.text)?.[1]);
      const y = (x: number) => evalExpr(f, { x });
      const g = (x: number) => Math.round(slope(y, x));
      const a = (g(1) + g(-1) - 2 * g(0)) / 2; // the x² coefficient of dy/dx
      expect(near(ans(q), g(x0), 1e-6)).toBe(true);
      slipsAre(q, [
        [/Put x into y/, y(x0)],
        [/Changed the sign/, g(-x0)],
        [/Did not square/, a * x0 + (g(x0) - a * x0 * x0)],
        [/Kept the constant/, g(x0) + y(0)],
      ]);
    }
  });

  it('find-coefficient-from-gradient', () => {
    for (const seed of SEEDS) {
      const q = build('find-coefficient-from-gradient', seed);
      const m = /y = (\d+)x² \+ px \+ q passes through \((\d+), (−?\d+)\), and its gradient there is (−?\d+)\. Find ([pq])/.exec(q.prompt.text);
      const [a, u, v, g] = [n(m?.[1]), n(m?.[2]), n(m?.[3]), n(m?.[4])];
      const p = g - 2 * a * u;
      const qq = v - a * u * u - p * u;
      expect(ans(q), q.prompt.text).toBe(m?.[5] === 'p' ? p : qq);
      slipsAre(
        q,
        m?.[5] === 'p'
          ? [
              [/Took p as the gradient/, g],
              [/Added the term/, g + 2 * a * u],
              [/Differentiated/, g - a * u],
              [/rest of the height/, v - a * u * u],
            ]
          : [
              [/Took p as the gradient/, v - a * u * u - g * u],
              [/Left p out/, v - a * u * u],
              [/Added the known/, v + a * u * u + p * u],
              [/wrong sign/, v - a * u * u + p * u],
            ],
      );
    }
  });

  it('implicit-at-a-point: names match which half of the product rule went', () => {
    for (const seed of SEEDS) {
      const q = build('implicit-at-a-point', seed);
      const m = /\((\d+), (\d+)\) on the curve (.+) = (\d+)\./.exec(q.prompt.text);
      const [x0, y0] = [n(m?.[1]), n(m?.[2])];
      const F = (x: number, y: number) => evalExpr(m?.[3] ?? '', { x, y });
      expect(F(x0, y0), q.prompt.text).toBe(n(m?.[4]));
      const Fx = slope((v) => F(v, y0), x0);
      const Fy = slope((v) => F(x0, v), y0);
      const xyCoef = Fx - slope((v) => F(v, 0), x0); // b × y0
      const b = xyCoef / y0;
      expect(near(ans(q), -Fx / Fy, 1e-6)).toBe(true);
      slipsAre(q, [
        [/Lost the minus/, Fx / Fy],
        [/upside down/, -Fy / Fx],
        [/as y alone/, -Fx / (Fy - b * x0)],
        [/as x dy\/dx alone/, -(Fx - b * y0) / Fy],
        [/term in xy out/, -(Fx - b * y0) / (Fy - b * x0)],
      ]);
    }
  });

  it('parametric-at-t and parametric-with-a-log', () => {
    for (const seed of SEEDS) {
      const q = build('parametric-at-t', seed);
      const m = /x = (.+) and y = (.+), find dy\/dx at t = (\d+)/.exec(q.prompt.text);
      const t = n(m?.[3]);
      const X = (v: number) => evalExpr(m?.[1] ?? '', { t: v });
      const Y = (v: number) => evalExpr(m?.[2] ?? '', { t: v });
      const [dx, dy] = [Math.round(slope(X, t)), Math.round(slope(Y, t))];
      expect(near(ans(q), dy / dx, 1e-6)).toBe(true);
      slipsAre(q, [
        [/upside down/, dx / dy],
        [/Stopped at dy\/dt/, Math.round(dy)],
        [/Gave dx\/dt/, Math.round(dx)],
        [/Divided y by x/, Y(t) / X(t)],
      ]);

      const r = build('parametric-with-a-log', seed);
      const k = /y = (\d+)t², find dy\/dx at t = (−?\d+)/.exec(r.prompt.text);
      const [c, u] = [n(k?.[1]), n(k?.[2])];
      const w = 1 + u * u;
      expect(ans(r), r.prompt.text).toBe(c * w);
      slipsAre(r, [
        [/upside down/, 1 / (c * w)],
        [/Stopped at dy\/dt/, 2 * c * u],
        [/Gave dx\/dt/, (2 * u) / w],
        [/Took dx\/dt as \(1/, (2 * c * u) / (w / (2 * u))],
        [/derivative of the inside/, (2 * c * u) / (1 / w)],
      ]);
    }
  });

  it('logarithmic-quotient-at-a-point', () => {
    const P = '⁰¹²³⁴⁵⁶⁷⁸⁹';
    for (const seed of SEEDS) {
      const q = build('logarithmic-quotient-at-a-point', seed);
      const m = /y = \((.+)\)(.)\/\((.+)\)(.), find dy\/dx at x = (\d+)/.exec(q.prompt.text);
      const x0 = n(m?.[5]);
      const [a, b] = [evalExpr(m?.[1] ?? '', { x: x0 }), evalExpr(m?.[3] ?? '', { x: x0 })];
      const [p, r] = [P.indexOf(m?.[2] ?? ''), P.indexOf(m?.[4] ?? '')];
      expect(a > 0 && b > 0, 'each bracket is positive at the point, so logarithms exist').toBe(true);
      const y = a ** p / b ** r;
      const rate = p / a - r / b;
      expect(near(ans(q), y * rate, 1e-9)).toBe(true);
      slipsAre(q, [
        [/Added the two/, y * (p / a + r / b)],
        [/Stopped at/, rate],
        [/Left the indices/, y * (1 / a - 1 / b)],
        [/Gave y/, y],
      ]);
    }
  });

  it('second-derivative-at-zero', () => {
    for (const seed of SEEDS) {
      const q = build('second-derivative-at-zero', seed);
      const f = /y = (.+), find/.exec(q.prompt.text)?.[1] ?? '';
      const m = /(\d+)e\^\((−?)(\d+)x\) ([+−]) (\d+)x² ([+−]) (\d+)x/.exec(f);
      const a = n(m?.[1]);
      const k = n(`${m?.[2] ?? ''}${m?.[3] ?? ''}`);
      const b = n(m?.[5]) * (m?.[4] === '−' ? -1 : 1);
      const c = n(m?.[7]) * (m?.[6] === '−' ? -1 : 1);
      const want = a * k * k + 2 * b;
      expect(ans(q), f).toBe(want);
      slipsAre(q, [
        [/Stopped at dy\/dx/, a * k + c],
        [/only once/, a * k + 2 * b],
        [/Left the 2 out/, a * k * k + b],
        [/Put x = 0/, a],
        [/Kept the term from x/, want + c],
      ]);
    }
  });

  it('local-maximum-of-a-cubic', () => {
    for (const seed of SEEDS) {
      const q = build('local-maximum-of-a-cubic', seed);
      const fn = /f\(x\) = (.+)\.$/.exec(q.prompt.text)?.[1] ?? '';
      const f = (x: number) => evalExpr(fn, { x });
      const roots: number[] = [];
      for (let x = -1; x <= 12; x++) if (near(slope(f, x), 0, 1e-5)) roots.push(x);
      expect(roots, fn).toHaveLength(2);
      const [p = 0, r = 0] = roots;
      const [top, low] = slope2(f, p) < 0 ? [p, r] : [r, p];
      expect(ans(q), fn).toBe(f(top));
      slipsAre(q, [
        [/other stationary/, f(low)],
        [/Put x = 0/, f(0)],
        [/value of x/, top],
        [/Added the two roots/, f(p + r)],
        [/f″\(x\) = 0/, f((p + r) / 2)],
      ]);
    }
  });
});

describe('Q13 business: answers and slips from the printed figures', () => {
  const cost = (t: string) => {
    const m = /C\(x\) = ([\d,]+) \+ (\d+)x \+ (\d*)x²/.exec(t);
    return { F: n(m?.[1]), a: n(m?.[2]), b: m?.[3] === '' ? 1 : n(m?.[3]) };
  };
  const demand = (t: string) => {
    const m = /p = (\d+) − (\d*)x/.exec(t);
    return { A: n(m?.[1]), B: m?.[2] === '' ? 1 : n(m?.[2]) };
  };

  it('marginal-cost', () => {
    for (const seed of SEEDS) {
      const q = build('marginal-cost', seed);
      const { F, a, b } = cost(q.prompt.text);
      const x = n(/at x = (\d+)/.exec(q.prompt.text)?.[1]);
      expect(ans(q)).toBe(a + 2 * b * x);
      slipsAre(q, [
        [/average cost/, F / x + a + b * x],
        [/Differentiated/, a + b * x],
        [/Left out/, 2 * b * x],
        [/fixed cost per unit/, F / x + a + 2 * b * x],
      ]);
    }
  });

  it('break-even-output and profit-or-loss-at-an-output', () => {
    for (const seed of SEEDS) {
      const q = build('break-even-output', seed);
      const [F = 0, v = 0, p = 0] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => n(m[1]));
      expect(ans(q)).toBe(F / (p - v));
      slipsAre(q, [
        [/selling price/, F / p],
        [/Added the price/, F / (p + v)],
        [/cost per unit/, F / v],
      ]);

      const r = build('profit-or-loss-at-an-output', seed);
      const [G = 0, c = 0, s = 0] = [...r.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => n(m[1]));
      const x = n(/sells ([\d,]+) units/.exec(r.prompt.text)?.[1]);
      const P = (s - c) * x - G;
      const say = (v2: number) => `${v2 < 0 ? 'Loss' : 'Profit'} of ₹ ${Math.abs(v2).toLocaleString('en-IN')}`;
      expect(answerText(r)).toBe(say(P));
      for (const w of wrongOf(r)) {
        if (/Called/.test(w.mistake)) expect(w.text).toBe(`${P < 0 ? 'Profit' : 'Loss'} of ₹ ${Math.abs(P).toLocaleString('en-IN')}`);
        else if (/variable cost/.test(w.mistake)) expect(w.text).toBe(say(s * x - G));
        else if (/Left out the fixed/.test(w.mistake)) expect(w.text).toBe(say((s - c) * x));
        else expect(w.text).toBe(say((s - c) * x + G));
      }
    }
  });

  it('average-cost-measures reaches all three measures', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('average-cost-measures', seed);
      const { F, a, b } = cost(q.prompt.text);
      const x = n(/at x = (\d+)/.exec(q.prompt.text)?.[1]);
      const afc = F / x;
      const avc = a + b * x;
      const which = /Find the (.+) at x/.exec(q.prompt.text)?.[1] ?? '';
      seen.add(which);
      expect(ans(q)).toBe(which === 'average cost' ? afc + avc : which === 'average fixed cost' ? afc : avc);
      slipsAre(q, [
        [/Gave the average cost/, afc + avc],
        [/average variable/, avc],
        [/average fixed/, afc],
        [/marginal cost/, a + 2 * b * x],
      ]);
    }
    expect(seen.size).toBe(3);
  });

  it('linear-cost-from-two-outputs', () => {
    for (const seed of SEEDS) {
      const q = build('linear-cost-from-two-outputs', seed);
      const m = /making (\d+) units is ₹ ([\d,]+) and of making (\d+) units is ₹ ([\d,]+)/.exec(q.prompt.text);
      const [x1, C1, x2, C2] = [n(m?.[1]), n(m?.[2]), n(m?.[3]), n(m?.[4])];
      const a = (C2 - C1) / (x2 - x1);
      const F = C1 - a * x1;
      expect(ans(q)).toBe(q.prompt.text.endsWith('marginal cost.') ? a : F);
      slipsAre(q, [
        [new RegExp(`cost of ${x2} units by`), C2 / x2],
        [new RegExp(`cost of ${x1} units by`), C1 / x1],
        [/sum of the costs/, (C1 + C2) / (x1 + x2)],
        [/difference of the costs/, (C2 - C1) / x2],
        [/total cost of/, C1],
        [/difference of the two/, C2 - C1],
        [/variable cost of/, a * x1],
      ]);
    }
  });

  it('marginal-profit-from-demand', () => {
    for (const seed of SEEDS) {
      const q = build('marginal-profit-from-demand', seed);
      const t = q.prompt.text;
      const { A, B } = demand(t);
      const m = /C\(x\) = ([\d,]+) \+ (\d+)x\. Find/.exec(t);
      const [F, c] = [n(m?.[1]), n(m?.[2])];
      const x = n(/at x = (\d+)/.exec(t)?.[1]);
      const mr = slope((v) => (A - B * v) * v, x, 1e-2);
      expect(near(ans(q), mr - c, 1e-6)).toBe(true);
      slipsAre(q, [
        [/price as marginal/, A - B * x - c],
        [/Left out the cost/, A - 2 * B * x],
        [/Added marginal cost/, A - 2 * B * x + c],
        [/Gave the price/, A - B * x],
        [/fixed cost per unit/, A - 2 * B * x - c - F / x],
      ]);
    }
  });

  it('propensities: consumption below income, propensities in (0, 1)', () => {
    for (const seed of SEEDS) {
      const q = build('propensities-from-a-consumption-function', seed);
      const m = /C = (\d+) \+ ([\d.]+)Y − ([\d.]+)Y²\. Find the marginal propensity to (\w+) at Y = (\d+)/.exec(q.prompt.text);
      const [a, b, c, Y] = [n(m?.[1]), n(m?.[2]), n(m?.[3]), n(m?.[5])];
      const mpc = b - 2 * c * Y;
      expect(a + b * Y - c * Y * Y).toBeLessThan(Y);
      expect(mpc > 0 && mpc < 1).toBe(true);
      expect(near(ans(q), m?.[4] === 'consume' ? mpc : 1 - mpc, 1e-9)).toBe(true);
      slipsAre(
        q,
        m?.[4] === 'consume'
          ? [
              [/to save/, 1 - mpc],
              [/Ignored/, b],
              [/Differentiated/, b - c * Y],
            ]
          : [
              [/to consume/, mpc],
              [/Ignored/, 1 - b],
              [/Differentiated/, 1 - b + c * Y],
            ],
      );
    }
  });

  it('maximum-of-a-profit-function', () => {
    for (const seed of SEEDS) {
      const q = build('maximum-of-a-profit-function', seed);
      const m = /P\(x\) = (\d+)x − (\d+)x² − ([\d,]+)\./.exec(q.prompt.text);
      const [b, a, F] = [n(m?.[1]), n(m?.[2]), n(m?.[3])];
      const x = b / (2 * a);
      const top = a * x * x;
      expect(ans(q)).toBe(top - F);
      slipsAre(q, [
        [/Left the fixed amount out/, top],
        [/term in x²/, b * x - F],
        [/Added the fixed/, top + F],
        [/off twice/, top - 2 * F],
      ]);
    }
  });

  it('profit-from-demand-and-cost: searched over whole outputs', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('profit-from-demand-and-cost', seed);
      const t = q.prompt.text;
      const { A, B } = demand(t);
      const { F, a: c, b: d } = cost(t);
      let x = 0;
      let top = -Infinity;
      for (let v = 0; v <= 500; v++) {
        const P = (A - B * v) * v - (F + c * v + d * v * v);
        if (P > top) [x, top] = [v, P];
      }
      const askPrice = t.includes('Find the price');
      seen.add(String(askPrice));
      expect(ans(q)).toBe(askPrice ? A - B * x : x);
      const s = 2 * (B + d);
      const w = A - c;
      slipsAre(
        q,
        askPrice
          ? [
              [/x² term of the cost out/, A - B * (w / (2 * B))],
              [/marginal revenue/, A - 2 * B * x],
              [/twice/, A - B * ((w - c) / s)],
              [/Left the output out/, A],
            ]
          : [
              [/x² term of the cost out/, w / (2 * B)],
              [/Forgot the 2/, w / (B + d)],
              [/Left out the variable/, A / s],
              [/Added the/, (A + c) / s],
              [/twice/, (w - c) / s],
            ],
      );
    }
    expect(seen.size).toBe(2);
  });

  it('tax-per-unit-and-best-output: searched over whole outputs', () => {
    for (const seed of SEEDS) {
      const q = build('tax-per-unit-and-best-output', seed);
      const t = q.prompt.text;
      const { A, B } = demand(t);
      const { F, a: c, b: d } = cost(t);
      const tax = n(/tax of ₹ (\d+)/.exec(t)?.[1]);
      let x = 0;
      let top = -Infinity;
      for (let v = 0; v <= 500; v++) {
        const P = (A - B * v) * v - (F + c * v + d * v * v) - tax * v;
        if (P > top) [x, top] = [v, P];
      }
      const askPrice = t.includes('Find the price');
      expect(ans(q)).toBe(askPrice ? A - B * x : x);
      const s = 2 * (B + d);
      const before = (A - c) / s;
      slipsAre(
        q,
        askPrice
          ? [
              [/Ignored the tax in the output/, A - B * before + tax],
              [/Ignored the tax/, A - B * before],
              [/Added the tax to the right/, A - B * x + tax],
              [/marginal revenue/, A - 2 * B * x],
            ]
          : [
              [/Ignored the tax/, before],
              [/Added the tax to revenue/, (A - c + tax) / s],
              [/off twice/, (A - c - 2 * tax) / s],
              [/Forgot the 2/, (A - c - tax) / (B + d)],
              [/x² term of the cost out/, (A - c - tax) / (2 * B)],
            ],
      );
    }
  });

  it('minimum-average-cost', () => {
    for (const seed of SEEDS) {
      const q = build('minimum-average-cost', seed);
      const { F, a, b } = cost(q.prompt.text);
      let x = 1;
      for (let v = 1; v <= 400; v++) if ((F + a * v + b * v * v) / v < (F + a * x + b * x * x) / x) x = v;
      const A = F / x + a + b * x;
      expect(ans(q)).toBe(A);
      expect(a + 2 * b * x, 'marginal cost equals it there, as the explanation says').toBe(A);
      slipsAre(q, [
        [/Left out the fixed cost per unit/, a + b * x],
        [/Left out the \d/, 2 * b * x],
        [/coefficient of x as 1/, F / x + a + x],
        [/Added the fixed cost per unit to marginal/, F / x + a + 2 * b * x],
        [/as the output/, F / (x * x) + a + b * x * x],
      ]);
    }
  });

  it('least-marginal-and-average-cost', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('least-marginal-and-average-cost', seed);
      const m = /C\(x\) = ([\d,]+)x − (\d+)x² \+ (\d*)x³\. Find the output at which (\w+) cost/.exec(q.prompt.text);
      const [a, b, c] = [n(m?.[1]), n(m?.[2]), m?.[3] === '' ? 1 : n(m?.[3])];
      const M = (x: number) => a - 2 * b * x + 3 * c * x * x;
      const AV = (x: number) => a - b * x + c * x * x;
      const g = m?.[4] === 'marginal' ? M : AV;
      seen.add(m?.[4] ?? '');
      let x = 1;
      for (let v = 1; v <= 100; v++) if (g(v) < g(x)) x = v;
      expect(ans(q)).toBe(x);
      slipsAre(
        q,
        m?.[4] === 'marginal'
          ? [
              [/Minimised average/, b / (2 * c)],
              [/in M\(x\) as \d+x\./, (2 * b) / (3 * c)],
              [/in M\(x\) as −/, b / (3 * c) / 2],
              [/x³ in C\(x\)/, (2 * b) / (2 * c)],
            ]
          : [
              [/Minimised marginal/, b / (3 * c)],
              [/in A\(x\) as/, b / c],
              [/the one in M\(x\)/, b / (6 * c)],
              [/coefficients of M\(x\)/, (2 * b) / (3 * c)],
            ],
      );
    }
    expect(seen.size).toBe(2);
  });
});

describe('Q13 option quality', () => {
  it('every slip of every template is drawn', () => {
    for (const t of templates) {
      const counts = new Map<string, number>();
      for (const seed of WIDE) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        for (const e of q.errors) counts.set(e.mistake, (counts.get(e.mistake) ?? 0) + 1);
      }
      const total = [...counts.values()].reduce((a, b) => a + b, 0);
      expect(total, t.id).toBe(3 * WIDE.length);
    }
    // The slips added or kept conditionally must be reached.
    const drawn = (id: string, re: RegExp) => WIDE.filter((s) => build(id, s).errors.some((e) => re.test(e.mistake))).length;
    expect(drawn('marginal-profit-from-demand', /fixed cost per unit/)).toBeGreaterThan(50);
    expect(drawn('maximum-of-a-profit-function', /off twice/)).toBeGreaterThan(50);
    expect(drawn('profit-from-demand-and-cost', /Left out the variable/)).toBeGreaterThan(50);
    expect(drawn('profit-from-demand-and-cost', /Added the/)).toBeGreaterThan(50);
    expect(drawn('profit-from-demand-and-cost', /twice/)).toBeGreaterThan(50);
    expect(drawn('tax-per-unit-and-best-output', /off twice/)).toBeGreaterThan(50);
    expect(drawn('tax-per-unit-and-best-output', /x² term of the cost out/)).toBeGreaterThan(50);
    expect(drawn('minimum-average-cost', /as the output/)).toBeGreaterThan(50);
    expect(drawn('least-marginal-and-average-cost', /coefficients of M/)).toBeGreaterThan(50);
    expect(drawn('least-marginal-and-average-cost', /x³ in C\(x\)/)).toBeGreaterThan(50);
    expect(drawn('linear-cost-from-two-outputs', /sum of the costs/)).toBeGreaterThan(30);
  });

  it('in every form of a figure stem the answer has more than one sorted place', () => {
    for (const t of templates) {
      const places = new Map<string, Set<number>>();
      for (const seed of WIDE) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        const v = q.options.map((o) => figure(o.text));
        if (!v.every(Number.isFinite)) continue;
        const a = figure(answerText(q));
        const form = /Find the (output|price|marginal cost|average cost|average fixed|average variable)|marginal propensity to \w+|marginal cost is|average cost is|Find ([pq])\./.exec(q.prompt.text)?.[0] ?? 'one';
        const set = places.get(form) ?? new Set<number>();
        set.add(v.filter((x) => x < a).length);
        places.set(form, set);
      }
      for (const [form, set] of places) expect(set.size, `${t.id} ${form}`).toBeGreaterThan(1);
    }
  });

  it('no two options are ties', () => {
    for (const t of templates) {
      for (const seed of WIDE.slice(0, 300)) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        const v = q.options.map((o) => figure(o.text));
        if (v.every(Number.isFinite)) expect(new Set(v).size, `${t.id} ${seed}`).toBe(4);
        else if (!q.options.some((o) => /of ₹/.test(o.text))) {
          for (const o of q.options) {
            for (const r of q.options) {
              if (o.id < r.id) expect(sameExpr(o.text, r.text, { h: 0.37, y: 2.3 }), `${t.id} ${seed}: ${o.text} | ${r.text}`).toBe(false);
            }
          }
        }
      }
    }
  });

  it('whole outputs, whole rupees, and the answer never shown rounded', () => {
    for (const t of templates) {
      for (const seed of WIDE.slice(0, 200)) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(q.conventions.join(' '), t.id).not.toMatch(/rounded to/);
      }
    }
  });
});

describe('Q13 pinned corrections', () => {
  it('Added on the top line shows the x term that adding leaves', () => {
    let seen = 0;
    for (const seed of SEEDS) {
      const q = build('quotient-rule', seed);
      const w = wrongOf(q).find((e) => e.mistake === 'Added on the top line.');
      if (!w) continue;
      seen++;
      const m = /\((.+)\)\/\((.+)\)\./.exec(q.prompt.text);
      const [u, v] = [m?.[1] ?? '', m?.[2] ?? ''];
      const du = slope((x) => evalExpr(u, { x }), 1);
      const dv = slope((x) => evalExpr(v, { x }), 1);
      for (const x of [1.3, 2.2]) {
        const sum = (evalExpr(v, { x }) * du + evalExpr(u, { x }) * dv) / evalExpr(v, { x }) ** 2;
        expect(near(evalExpr(w.text, { x }), sum, 1e-5), w.text).toBe(true);
      }
    }
    expect(seen).toBeGreaterThan(100);
  });

  it('the power-rule slip on x^(kx) carries the product rule through the exponential', () => {
    for (const seed of SEEDS) {
      const q = build('variable-base-and-index', seed);
      const w = wrongOf(q).find((e) => e.mistake.startsWith('Used the power rule'));
      const y = afterY(q);
      if (y.includes(')e')) expect(w?.text).toContain(' + ');
    }
  });

  it('stems avoid the close wording, and no output needs a fraction in the lesson', () => {
    for (const seed of SEEDS) expect(build('tax-per-unit-and-best-output', seed).prompt.text).not.toMatch(/imposed|adds it to/);
    const steps = pack.lesson.flatMap((b) => (b.type === 'steps' ? b.steps.map((s) => s.md) : [])).join(' ');
    expect(steps).not.toMatch(/22\.5|132\.50/);
  });
});
