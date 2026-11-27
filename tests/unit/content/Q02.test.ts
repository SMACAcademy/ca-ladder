import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q02';
import { barForm, placed, readBar } from '@/generators/Q/Q02.tables';
import { logOf, logsIn, pow, readPow, readVal, sup, unsup, val } from '@/generators/Q/Q02.shared';
import { Fraction } from '@/engine/math/fraction';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q02.product-quotient-law', 'easy', 'c1'],
  ['Q02.zero-and-negative-index', 'easy', 'c1'],
  ['Q02.fractional-index-value', 'easy', 'c2'],
  ['Q02.like-surds', 'easy', 'c2'],
  ['Q02.equation-same-base', 'easy', 'c3'],
  ['Q02.value-of-a-logarithm', 'easy', 'c4'],
  ['Q02.index-and-log-forms', 'easy', 'c4'],
  ['Q02.combine-logs', 'easy', 'c5'],
  ['Q02.read-the-characteristic', 'easy', 'c7'],
  ['Q02.equation-with-multipliers', 'easy', 'c8'],
  ['Q02.powers-of-related-bases', 'medium', 'c1'],
  ['Q02.simplify-brackets', 'medium', 'c1'],
  ['Q02.negative-fractional-index', 'medium', 'c2'],
  ['Q02.rationalise-surd', 'medium', 'c2'],
  ['Q02.square-root-of-surd', 'medium', 'c2'],
  ['Q02.equation-related-bases', 'medium', 'c3'],
  ['Q02.find-base-or-number', 'medium', 'c4'],
  ['Q02.log-of-one-and-of-the-base', 'medium', 'c4'],
  ['Q02.log-from-given-values', 'medium', 'c5'],
  ['Q02.chain-of-logs', 'medium', 'c6'],
  ['Q02.base-and-number-powers', 'medium', 'c6'],
  ['Q02.same-digits-same-mantissa', 'medium', 'c7'],
  ['Q02.equation-with-two-logs', 'medium', 'c8'],
  ['Q02.log-of-a-log', 'medium', 'c8'],
  ['Q02.cyclic-indices', 'complex', 'c1'],
  ['Q02.surd-and-its-reciprocal', 'complex', 'c2'],
  ['Q02.equal-powers-relation', 'complex', 'c3'],
  ['Q02.simplify-log-expression', 'complex', 'c5'],
  ['Q02.change-base-with-given-logs', 'complex', 'c6'],
  ['Q02.sum-of-reciprocal-logs', 'complex', 'c6'],
  ['Q02.digits-from-the-characteristic', 'complex', 'c7'],
  ['Q02.antilogarithm', 'complex', 'c7'],
  ['Q02.equation-mixed-bases', 'complex', 'c8'],
  ['Q02.time-by-logarithms', 'complex', 'c8'],
  ['Q02.cube-of-index-sum', 'complex', 'c2'],
  ['Q02.index-chain-product', 'complex', 'c3'],
  ['Q02.logs-in-the-index', 'complex', 'c5'],
  ['Q02.log-relation-of-two-numbers', 'complex', 'c5'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

/** The value of an option that is a plain number or fraction, or null. */
const value = (s: string) => readVal(s)?.toNumber() ?? null;

describe('Q02 helpers', () => {
  it('writes and reads powers, logarithms and exact values', () => {
    expect(pow(2, 5)).toBe('2⁵');
    expect(pow('x', -3)).toBe('x⁻³');
    expect(pow('x', 1)).toBe('x');
    expect(pow(8, new Fraction(2, 3))).toBe('8^(2/3)');
    expect(readPow('x⁻¹²')?.index.toNumber()).toBe(-12);
    expect(readPow('8^(2/3)')?.base).toBe('8');
    expect(unsup(sup(-120))).toBe(-120);
    expect(logOf(2, 64)).toBe('log₂ 64');
    expect(logOf(10, 64)).toBe('log 64');
    expect(logsIn('log₂₅ (1/125) and log 0.01')).toEqual([{ base: 25, arg: 1 / 125 }, { base: 10, arg: 0.01 }]);
    expect(val(new Fraction(-3, 4))).toBe('−3/4');
    expect(readVal('−3/4')?.eq(new Fraction(-3, 4))).toBe(true);
  });

  it('places the decimal point and the bar', () => {
    expect(placed(2936, 2)).toBe('293.6');
    expect(placed(2936, 0)).toBe('2.936');
    expect(placed(2936, 3)).toBe('2936');
    expect(placed(2936, 5)).toBe('293600');
    expect(placed(2936, -1)).toBe('0.2936');
    expect(placed(2936, -3)).toBe('0.002936');
    expect(barForm(-2, '6250')).toBe('−2 + 0.6250');
    expect(readBar('−2 + 0.6250')).toBeCloseTo(-1.375, 10);
    expect(readBar('3.6250')).toBeCloseTo(3.625, 10);
  });
});

describe('Q02 templates', () => {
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

  it('every question marks its own answer right and every other option wrong', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 25; seed++) {
        const q = build(t.id, seed);
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, `${t.id} ${seed}`).toBe(true);
        for (const o of q.options) {
          if (o.id !== q.answer) expect(mark(q, { kind: 'mcq', option: o.id as OptionId }).correct, `${t.id} ${seed}`).toBe(false);
        }
      }
    }
  });

  it('every wrong option has its slip, and one is the key slip', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(t.id, seed);
        const wrong = q.options.filter((o) => o.id !== q.answer).map((o) => o.id);
        expect(q.errors.map((e) => e.value).sort(), `${t.id} ${seed}`).toEqual([...wrong].sort());
        expect(q.errors.filter((e) => e.key === true).length, `${t.id} ${seed}`).toBe(1);
      }
    }
  });

  it('every verify rejects a question whose answer has been moved to another option', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = build(t.id, seed);
        for (const o of q.options.filter((x) => x.id !== q.answer)) {
          expect(t.verify({ ...q, answer: o.id }), `${t.id} seed ${seed} moved to ${o.id}`).toBe(false);
        }
      }
    }
  });

  it('no two options are equal in value', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = build(t.id, seed);
        const vals = q.options.map((o) => value(o.text)).filter((v): v is number => v !== null);
        expect(new Set(vals).size, `${t.id} ${seed}`).toBe(vals.length);
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) seen.add(build(t.id, seed).prompt.text);
      expect(seen.size, t.id).toBeGreaterThanOrEqual(['Q02.cyclic-indices', 'Q02.equal-powers-relation', 'Q02.equation-mixed-bases'].includes(t.id) ? 6 : 8);
    }
  });

  it('logarithm questions state the base-10 rule whenever a bare log is printed', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = build(t.id, seed);
        if (/\blog \S/.test(q.prompt.text)) {
          expect(q.conventions.join(' '), `${t.id} ${seed}`).toMatch(/base 10/);
        }
      }
    }
  });

  // ------------------------------------------------------------ hand checks by closed formulas

  it('hand checks', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = build('Q02.equation-with-two-logs', seed);
      const k = Number(/\(x − (\d+)\)/.exec(s.prompt.text)?.[1]);
      const m = Number(/= (\d+)\.$/.exec(s.prompt.text)?.[1]);
      expect(value(answerText(s))).toBe((k + Math.sqrt(k * k + 4 * 10 ** m)) / 2);

      const d = build('Q02.digits-from-the-characteristic', seed);
      expect(value(answerText(d))).toBeGreaterThan(2);

      const c = build('Q02.read-the-characteristic', seed);
      const n = Number(/log ([\d.]+)\?/.exec(c.prompt.text)?.[1]);
      expect(value(answerText(c))).toBe(Math.floor(Math.log10(n)));

      const g = build('Q02.time-by-logarithms', seed);
      const [, lg, lm] = /Take log \S+ = (\S+) and log \d = (\S+)\./.exec(g.prompt.text) ?? [];
      expect(Number.parseFloat(answerText(g))).toBeCloseTo(Number(lm) / Number(lg), 1);
    }
  });

  it('worked cases come out by hand', () => {
    // 2⁶⁴ has 20 digits; 2⁻²⁰ is 0.00000095..., six zeros.
    expect(String(2n ** 64n).length).toBe(20);
    expect(Math.floor(20 * 0.301)).toBe(6);
    // √(11 + 2√30) = √6 + √5.
    expect((Math.sqrt(6) + Math.sqrt(5)) ** 2).toBeCloseTo(11 + 2 * Math.sqrt(30), 10);
  });
});
