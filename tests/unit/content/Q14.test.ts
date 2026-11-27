import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q14';
import { isAntiderivative, readExpression, simpson } from '@/generators/Q/Q14.math';
import { F, sum, xf } from '@/generators/Q/Q14.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();

const PLAN: [string, Difficulty, string][] = [
  ['Q14.power-rule', 'easy', 'c1'],
  ['Q14.sum-with-reciprocal', 'easy', 'c1'],
  ['Q14.exponential-and-power-of-a-number', 'easy', 'c1'],
  ['Q14.linear-substitution', 'easy', 'c2'],
  ['Q14.log-by-parts', 'easy', 'c4'],
  ['Q14.definite-polynomial', 'easy', 'c6'],
  ['Q14.property-from-given-values', 'easy', 'c7'],
  ['Q14.total-cost-from-marginal', 'easy', 'c8'],
  ['Q14.total-revenue-from-marginal', 'easy', 'c9'],
  ['Q14.fractional-index', 'medium', 'c1'],
  ['Q14.simplify-before-integrating', 'medium', 'c1'],
  ['Q14.curve-from-its-slope', 'medium', 'c1'],
  ['Q14.root-on-the-bottom', 'medium', 'c3'],
  ['Q14.x-beside-a-function-of-x-squared', 'medium', 'c2'],
  ['Q14.numerator-is-the-derivative', 'medium', 'c3'],
  ['Q14.difference-of-squares', 'medium', 'c3'],
  ['Q14.e-to-x-with-a-function-and-its-derivative', 'medium', 'c3'],
  ['Q14.x-times-exponential-by-parts', 'medium', 'c4'],
  ['Q14.power-times-log-by-parts', 'medium', 'c4'],
  ['Q14.partial-fraction-constants', 'medium', 'c5'],
  ['Q14.partial-fractions-two-factors', 'medium', 'c5'],
  ['Q14.definite-log-or-exponential', 'medium', 'c6'],
  ['Q14.odd-and-even-parts', 'medium', 'c7'],
  ['Q14.cost-from-a-known-point', 'medium', 'c8'],
  ['Q14.demand-from-marginal-revenue', 'medium', 'c9'],
  ['Q14.divide-before-integrating', 'complex', 'c1'],
  ['Q14.x-beside-a-power-of-x-plus-a', 'complex', 'c2'],
  ['Q14.exponential-over-a-difference-of-squares', 'complex', 'c3'],
  ['Q14.root-of-a-sum-or-difference-of-squares', 'complex', 'c3'],
  ['Q14.by-parts-twice', 'complex', 'c4'],
  ['Q14.partial-fractions-repeated-factor', 'complex', 'c5'],
  ['Q14.partial-fractions-quadratic-factor', 'complex', 'c5'],
  ['Q14.definite-by-substitution', 'complex', 'c6'],
  ['Q14.reflection-a-minus-x', 'complex', 'c7'],
  ['Q14.split-at-the-corner', 'complex', 'c7'],
  ['Q14.marginal-cost-under-a-root', 'complex', 'c8'],
  ['Q14.average-cost-from-marginal', 'complex', 'c8'],
  ['Q14.demand-from-a-fractional-marginal-revenue', 'complex', 'c9'],
];

const byId = (id: string): Template => {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
};
const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe('Q14 printing and reading', () => {
  it('prints terms with signs and reduced fractions', () => {
    expect(sum([[3, 'x²'], [-2, 'x'], [F(1, 2), '']])).toBe('3x² − 2x + 1/2');
    expect(sum([[F(3, 2), 'log (x − 1)'], [-1, 'log x']])).toBe('(3/2) log (x − 1) − log x');
    expect(sum([[F(-1, 4), 'x⁴']])).toBe('−x⁴/4');
    expect(sum([[0, 'x']])).toBe('0');
    expect(xf(F(3, 2))).toBe('x^(3/2)');
    expect(xf(F(1, 2))).toBe('√x');
  });

  it('reads printed expressions', () => {
    const at = (t: string, x: number) => readExpression(t)(x);
    expect(at('3x⁴/4', 2)).toBeCloseTo(12);
    expect(at('(1/10) log ((x − 5)/(x + 5)) + c', 15)).toBeCloseTo(Math.log(0.5) / 10);
    expect(at('e^(2x)/3', 1)).toBeCloseTo(Math.E ** 2 / 3);
    expect(at('eˣ(log x + 1/x)', 1)).toBeCloseTo(Math.E);
    expect(at('5√x', 4)).toBeCloseTo(10);
    expect(at('|x − 2|', 0)).toBeCloseTo(2);
    expect(at('C(x) = 4,000√(7x + 9) + 1,000', 0)).toBeCloseTo(13000);
    expect(at('2ˣ/log 2', 1)).toBeCloseTo(2 / Math.LN2);
    expect(at('e²ˣ', 1)).toBeCloseTo(Math.E ** 2);
    expect(at('−3/8', 0)).toBeCloseTo(-0.375);
    expect(() => readExpression('2 +')).toThrow();
  });

  it('tells an antiderivative from a near miss', () => {
    const f = readExpression('x e^(2x)');
    expect(isAntiderivative(readExpression('x e^(2x)/2 − e^(2x)/4'), f)).toBe(true);
    expect(isAntiderivative(readExpression('x e^(2x)/2 + e^(2x)/4'), f)).toBe(false);
    expect(simpson((x) => x * x, 0, 3)).toBeCloseTo(9);
  });
});

describe('Q14 templates', () => {
  it('matches the plan', () => {
    expect(templates.map((t) => t.id).sort()).toEqual(PLAN.map(([id]) => id).sort());
    for (const [id, difficulty, conceptId] of PLAN) expect(byId(id), id).toMatchObject({ difficulty, conceptId, kind: 'mcq', marks: 1 });
  });

  for (const t of templates) {
    it(`passes the harness: ${t.id}`, () => {
      const report = runHarness([t], { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
      expect(report.issues.slice(0, 5)).toEqual([]);
    }, 120_000);
  }

  it('every indefinite option carries + c, and no option elsewhere does', () => {
    for (const t of templates) {
      for (const seed of seeds(40)) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        const flags = q.options.map((o) => o.text.endsWith(' + c'));
        expect(new Set(flags).size, `${t.id} ${seed}`).toBe(1);
        expect(flags[0], `${t.id} ${seed}`).toBe(/^Find ∫/.test(q.prompt.text));
      }
    }
  });

  it('every wrong option has a mistake and a why, and the key slip is shown', () => {
    for (const t of templates) {
      for (const seed of seeds(40)) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(q.errors.length, t.id).toBe(3);
        expect(q.errors.filter((e) => e.key === true).length, t.id).toBe(1);
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, t.id).toBe(true);
      }
    }
  });

  it('prints no combining marks and no ASCII minus before a number', () => {
    for (const t of templates) {
      for (const seed of seeds(40)) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        const all = [q.prompt.text, ...q.options.map((o) => o.text), ...q.conventions, ...q.hints, ...q.working.map((w) => w.text), ...q.errors.flatMap((e) => [e.mistake, e.why]), q.explanation].join(' ');
        expect(all, t.id).not.toMatch(/[̀-ͯ]/);
        expect(all, t.id).not.toMatch(/(^|[\s(=])-\d/);
      }
    }
  });

  it('reaches every branch', () => {
    const texts = (id: string) => seeds(120).map((s) => build(id, s).prompt.text);
    const has = (id: string, re: RegExp) => expect(texts(id).some((t) => re.test(t)), `${id} ${re}`).toBe(true);
    has('Q14.exponential-and-power-of-a-number', /e\^/);
    has('Q14.exponential-and-power-of-a-number', /∫ \d+ˣ/);
    has('Q14.x-beside-a-function-of-x-squared', /e\^\(x²\)/);
    has('Q14.x-beside-a-function-of-x-squared', /\(x² \+ \d\)/);
    has('Q14.numerator-is-the-derivative', /x³ \+/);
    has('Q14.numerator-is-the-derivative', /\/\(x² \+/);
    has('Q14.difference-of-squares', /1\/\(x²/);
    has('Q14.difference-of-squares', /1\/\(\d+ − x²/);
    has('Q14.root-of-a-sum-or-difference-of-squares', /√\(x² \+/);
    has('Q14.root-of-a-sum-or-difference-of-squares', /√\(x² −/);
    has('Q14.e-to-x-with-a-function-and-its-derivative', /log x \+ 1\/x/);
    has('Q14.e-to-x-with-a-function-and-its-derivative', /1\/\(x \+ 2\) − 1\/\(x \+ 2\)²/);
    has('Q14.e-to-x-with-a-function-and-its-derivative', /x[²⁴⁵⁶] \+/);
    has('Q14.definite-log-or-exponential', /\/x dx/);
    has('Q14.definite-log-or-exponential', /log x dx/);
    has('Q14.simplify-before-integrating', /\)\(/);
    has('Q14.simplify-before-integrating', /\)\/x dx/);
    has('Q14.root-on-the-bottom', /√\(x² \+/);
    has('Q14.root-on-the-bottom', /√\(x² −/);
    has('Q14.definite-log-or-exponential', /e\^/);
    has('Q14.property-from-given-values', /f\(t\)/);
    has('Q14.property-from-given-values', /^Given .* and /);
    has('Q14.property-from-given-values', /f\(x \+ /);
    has('Q14.odd-and-even-parts', /x² /);
    has('Q14.odd-and-even-parts', /^Evaluate ∫ \(\d+x³ \+ \d+x\)/);
    has('Q14.cost-from-a-known-point', /MC = mx/);
    has('Q14.cost-from-a-known-point', /MC = /);
  });

  it('never prints a stem from the excluded list', () => {
    const banned = [/∫ 5x² dx/, /∫ \(2x \+ 3\)⁷/, /∫ \(4x \+ 5\)⁶/, /∫ x\(x² \+ 4\)⁵/, /\(3x \+ 2\)\/\(\(x − 2\)\(x − 3\)\)/, /∫ eˣ\(x³ \+ 3x²/, /∫ x²e\^\(3x\)/, /∫ xeˣ/, /∫ log x/, /∫ x³ log x/, /eˣ\(1\/x − 1\/x²\)/];
    for (const t of templates) {
      for (const seed of seeds(200)) {
        const text = (buildQuestion(t, seed).question as McqQuestion).prompt.text;
        for (const re of banned) expect(text, t.id).not.toMatch(re);
      }
    }
  });
});

describe('Q14 worked by hand', () => {
  it('the slips land on their stated values', () => {
    // ∫ 2x⁵ dx = x⁶/3 + c.
    expect(sum([[F(2, 6), 'x⁶']])).toBe('x⁶/3');
    // ∫ x²/(x + 3) dx: x²/2 − 3x + 9 log (x + 3).
    const F1 = readExpression('x²/2 − 3x + 9 log (x + 3)');
    expect(isAntiderivative(F1, readExpression('x²/(x + 3)'))).toBe(true);
    // (3x − 9)/((x − 1)(x − 4)) has A = 2 and B = 1.
    const lhs = readExpression('(3x − 9)/((x − 1)(x − 4))');
    const rhs = readExpression('2/(x − 1) + 1/(x − 4)');
    expect(lhs(10)).toBeCloseTo(rhs(10));
    // ∫ √(x² + 9): (x/2)√(x² + 9) + (9/2) log (x + √(x² + 9)).
    expect(isAntiderivative(readExpression('(x/2)√(x² + 9) + (9/2) log (x + √(x² + 9))'), readExpression('√(x² + 9)'))).toBe(true);
    // |x − 1| from −1 to 4 is 2 + 9/2.
    expect(simpson(readExpression('|x − 1|'), -1, 4)).toBeCloseTo(6.5, 3);
    // √x/(√x + √(5 − x)) from 0 to 5 is 5/2.
    expect(simpson(readExpression('√x/(√x + √(5 − x))'), 0, 5, 200000)).toBeCloseTo(2.5, 3);
  });
});
