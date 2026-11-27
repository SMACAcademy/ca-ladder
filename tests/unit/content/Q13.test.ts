import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q13';
import { coef, evalExpr, isDerivative, joinTerms, poly, sameExpr, xp } from '@/generators/Q/Q13.shared';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const PLAN: [string, Difficulty, string][] = [
  ['Q13.first-principle-quotient', 'easy', 'c1'],
  ['Q13.gradient-at-a-point', 'easy', 'c1'],
  ['Q13.power-rule', 'easy', 'c2'],
  ['Q13.e-to-the-ax', 'easy', 'c2'],
  ['Q13.a-to-the-x', 'easy', 'c2'],
  ['Q13.log-and-root', 'easy', 'c2'],
  ['Q13.product-rule', 'easy', 'c3'],
  ['Q13.chain-rule-power', 'easy', 'c4'],
  ['Q13.second-derivative-polynomial', 'easy', 'c7'],
  ['Q13.marginal-cost', 'easy', 'c8'],
  ['Q13.break-even-output', 'easy', 'c8'],
  ['Q13.profit-or-loss-at-an-output', 'easy', 'c8'],
  ['Q13.power-under-the-line', 'medium', 'c2'],
  ['Q13.quotient-rule', 'medium', 'c3'],
  ['Q13.product-of-three-functions', 'medium', 'c3'],
  ['Q13.chain-rule-exponential', 'medium', 'c4'],
  ['Q13.chain-rule-log-or-root', 'medium', 'c4'],
  ['Q13.implicit-at-a-point', 'medium', 'c5'],
  ['Q13.parametric-at-t', 'medium', 'c5'],
  ['Q13.variable-base-and-index', 'medium', 'c6'],
  ['Q13.second-derivative-at-zero', 'medium', 'c7'],
  ['Q13.second-derivative-as-a-multiple-of-y', 'medium', 'c7'],
  ['Q13.average-cost-measures', 'medium', 'c8'],
  ['Q13.linear-cost-from-two-outputs', 'medium', 'c8'],
  ['Q13.marginal-profit-from-demand', 'medium', 'c8'],
  ['Q13.propensities-from-a-consumption-function', 'medium', 'c8'],
  ['Q13.maximum-of-a-profit-function', 'medium', 'c9'],
  ['Q13.find-coefficient-from-gradient', 'complex', 'c1'],
  ['Q13.chain-rule-three-layers', 'complex', 'c4'],
  ['Q13.parametric-with-a-log', 'complex', 'c5'],
  ['Q13.logarithmic-quotient-at-a-point', 'complex', 'c6'],
  ['Q13.logarithms-on-an-implicit-relation', 'complex', 'c6'],
  ['Q13.second-derivative-of-a-product', 'complex', 'c7'],
  ['Q13.profit-from-demand-and-cost', 'complex', 'c9'],
  ['Q13.tax-per-unit-and-best-output', 'complex', 'c9'],
  ['Q13.minimum-average-cost', 'complex', 'c9'],
  ['Q13.least-marginal-and-average-cost', 'complex', 'c9'],
  ['Q13.local-maximum-of-a-cubic', 'complex', 'c9'],
];

/** Templates whose stem has more than one form, with text every form must show across seeds. */
const BRANCHES: [string, string[]][] = [
  ['Q13.find-coefficient-from-gradient', ['Find p.', 'Find q.']],
  ['Q13.chain-rule-log-or-root', ['log (', '√(']],
  ['Q13.average-cost-measures', ['the average cost', 'average variable cost', 'average fixed cost']],
  ['Q13.linear-cost-from-two-outputs', ['marginal cost', 'fixed cost']],
  ['Q13.propensities-from-a-consumption-function', ['to consume', 'to save']],
  ['Q13.profit-from-demand-and-cost', ['Find the output', 'Find the price']],
  ['Q13.tax-per-unit-and-best-output', ['Find the output', 'Find the price']],
  ['Q13.least-marginal-and-average-cost', ['marginal cost is least', 'average cost is least']],
  ['Q13.local-maximum-of-a-cubic', ['= x³', '= −x³']],
  ['Q13.profit-or-loss-at-an-output', ['units. What']],
  ['Q13.variable-base-and-index', ['x)e', 'x).']],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

describe('Q13 helpers', () => {
  it('writes terms and polynomials', () => {
    expect(poly([[3, 2], [-5, 1], [4, 0]])).toBe('3x² − 5x + 4');
    expect(poly([[1, 3], [-1, 1]], 't')).toBe('t³ − t');
    expect(joinTerms(['−x', '0', '−2'])).toBe('−x − 2');
    expect(coef(-1, 'x²')).toBe('−x²');
    expect(coef(7, '')).toBe('7');
    expect(xp(1)).toBe('x');
  });

  it('reads printed expressions', () => {
    expect(evalExpr('3x² − 5x + 4', { x: 2 })).toBe(6);
    expect(evalExpr('−x³ + 2', { x: 2 })).toBe(-6);
    expect(evalExpr('12(2x + 1)²', { x: 1 })).toBe(108);
    expect(evalExpr('3ˣ', { x: 2 })).toBe(9);
    expect(evalExpr('e^(2x)', { x: 0 })).toBe(1);
    expect(evalExpr('6/√x', { x: 4 })).toBe(3);
    expect(evalExpr('[log (x)]²', { x: Math.E })).toBeCloseTo(1, 10);
    expect(evalExpr('x·2^(x − 1)', { x: 3 })).toBe(12);
    expect(evalExpr('2x log x + x', { x: 1 })).toBe(1);
    expect(evalExpr('x^(2x)e^(3x)(2 log x + 5)', { x: 1 })).toBeCloseTo(Math.exp(3) * 5, 8);
    expect(evalExpr('(x − 2)²/(x + 1)³', { x: 3 })).toBeCloseTo(1 / 64, 12);
    expect(sameExpr('2(x + 1)', '2x + 2')).toBe(true);
    expect(sameExpr('2x', 'x²')).toBe(false);
    expect(isDerivative('x³', '3x²')).toBe(true);
    expect(isDerivative('x³', '3x')).toBe(false);
  });
});

describe('Q13 templates', () => {
  it('match the plan: ids, difficulties and concepts', () => {
    expect(templates.map((t) => [t.id, t.difficulty, t.conceptId])).toEqual(PLAN);
    for (const t of templates) {
      expect(t.kind, t.id).toBe('mcq');
      expect(t.marks, t.id).toBe(1);
    }
  });

  it.each(templates.map((t) => [t.id, t] as const))('%s passes the 300-seed harness', (_id, t) => {
    const report = runHarness([t], { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(report.issues.slice(0, 5)).toEqual([]);
  });

  it('every wrong option is explained, one key is shown, and options are four and different', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 80; seed++) {
        const q = build(t.id, seed);
        expect(q.options, t.id).toHaveLength(4);
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        expect(q.errors.map((e) => e.value).sort(), t.id).toEqual(q.options.filter((o) => o.id !== q.answer).map((o) => o.id).sort());
        expect(q.errors.filter((e) => e.key === true), `${t.id} ${seed}`).toHaveLength(1);
      }
    }
  });

  it('no wrong option is the answer in another form', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 80; seed++) {
        const q = build(t.id, seed);
        const a = answerText(q);
        if (!/x/.test(a) || /₹/.test(a)) continue;
        for (const o of q.options) {
          if (o.id !== q.answer) expect(sameExpr(o.text, a, { h: 0.37, y: 2.3 }), `${t.id} ${seed} ${o.text}`).toBe(false);
        }
      }
    }
  });

  it('no two figure options are equal in value', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 80; seed++) {
        const q = build(t.id, seed);
        if (q.options.some((o) => /[a-z]/.test(o.text))) continue;
        const v = q.options.map((o) => {
          const [n, d] = o.text.replace(/[₹,\s]/g, '').replace('−', '-').split('/');
          return Number(n) / Number(d ?? 1);
        });
        expect(new Set(v).size, `${t.id} ${seed}`).toBe(4);
      }
    }
  });

  it('every form of a stem is reached, so no branch is dead', () => {
    for (const [id, marks] of BRANCHES) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 300; seed++) {
        const text = build(id, seed).prompt.text;
        for (const m of marks) if (text.includes(m)) seen.add(m);
      }
      expect([...seen].sort(), id).toEqual([...marks].sort());
    }
  });

  it('a logarithm always has its convention, and only the − sign is used', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(t.id, seed);
        const all = [q.prompt.text, ...q.options.map((o) => o.text)].join(' ');
        const taught = [all, ...q.hints, ...q.working.map((w) => w.text), q.explanation].join(' ');
        if (/\blog\b/.test(taught)) expect(q.conventions, t.id).toContain('In calculus, log means the natural logarithm, to base e.');
        expect(all, t.id).not.toMatch(/\d - \d|\+ -|[\u0300-\u036f]/);
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) seen.add(build(t.id, seed).prompt.text);
      expect(seen.size, t.id).toBeGreaterThanOrEqual(8);
    }
  });

  it('hand checks', () => {
    // y = x^(2x): (1/y) dy/dx = 2 log x + 2.
    expect(isDerivative('x^(2x)', 'x^(2x)(2 log x + 2)')).toBe(true);
    // C = 1,800 + 40x + 2x²: least average cost at x = 30, which is 60 + 40 + 60.
    expect((1800 + 40 * 30 + 2 * 900) / 30).toBe(160);
    // C = 54x − 18x² + x³: least marginal cost at 6, least average cost at 9.
    expect(-36 + 6 * 6).toBe(0);
    expect(-18 + 2 * 9).toBe(0);
    // x² + 3xy + y² at (1, 2): −(2 + 6)/(3 + 4).
    const F = (x: number, y: number) => x * x + 3 * x * y + y * y;
    const h = 1e-5;
    expect(-(F(1 + h, 2) - F(1 - h, 2)) / (F(1, 2 + h) - F(1, 2 - h))).toBeCloseTo(-8 / 7, 6);
  });
});
