import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E14';
import { incomeByRounds, multiplier, multiplierByRounds, multiplierOf, spendingSlope } from '@/generators/E/E14.math';
import { readLinear } from '@/generators/E/E14.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['E14.circular-flow-real-or-money', 'easy', 'c1'],
  ['E14.leakage-or-injection', 'easy', 'c8'],
  ['E14.equilibrium-condition', 'easy', 'c8'],
  ['E14.term-definition', 'easy', 'c2'],
  ['E14.mpc-from-changes', 'easy', 'c2'],
  ['E14.apc-at-income', 'easy', 'c2'],
  ['E14.autonomous-or-induced', 'easy', 'c3'],
  ['E14.invest-mec-vs-interest', 'easy', 'c3'],
  ['E14.equilibrium-two-sector', 'easy', 'c4'],
  ['E14.multiplier-from-propensity', 'easy', 'c5'],
  ['E14.income-change-from-investment', 'easy', 'c5'],
  ['E14.circular-flow-sectors', 'medium', 'c1'],
  ['E14.saving-function-from-consumption', 'medium', 'c2'],
  ['E14.break-even-income', 'medium', 'c2'],
  ['E14.saving-at-income', 'medium', 'c2'],
  ['E14.aps-at-income', 'medium', 'c2'],
  ['E14.investment-from-mec-schedule', 'medium', 'c3'],
  ['E14.equilibrium-from-saving-function', 'medium', 'c4'],
  ['E14.consumption-at-equilibrium', 'medium', 'c4'],
  ['E14.investment-needed-for-rise', 'medium', 'c5'],
  ['E14.induced-consumption-in-rise', 'medium', 'c5'],
  ['E14.three-sector-equilibrium-lump-sum', 'medium', 'c6'],
  ['E14.multiplier-proportional-tax', 'medium', 'c6'],
  ['E14.open-economy-multiplier', 'medium', 'c7'],
  ['E14.three-sector-equilibrium-transfers', 'medium', 'c6'],
  ['E14.deflationary-or-inflationary-gap', 'medium', 'c4'],
  ['E14.spending-on-domestic-output', 'complex', 'c1'],
  ['E14.paradox-of-thrift', 'complex', 'c8'],
  ['E14.saving-from-leakages-injections', 'complex', 'c8'],
  ['E14.unplanned-stock-change', 'complex', 'c4'],
  ['E14.investment-to-reach-target', 'complex', 'c5'],
  ['E14.mpc-from-two-equilibria', 'complex', 'c5'],
  ['E14.three-sector-equilibrium-proportional', 'complex', 'c6'],
  ['E14.balanced-budget-change', 'complex', 'c6'],
  ['E14.lump-sum-tax-cut', 'complex', 'c6'],
  ['E14.four-sector-equilibrium', 'complex', 'c7'],
  ['E14.open-multiplier-proportional-tax', 'complex', 'c7'],
];

/** Templates whose options are words, expressions or verdicts rather than a single figure. */
const TEXT_OPTIONS = new Set([
  'E14.circular-flow-real-or-money',
  'E14.deflationary-or-inflationary-gap',
  'E14.leakage-or-injection',
  'E14.equilibrium-condition',
  'E14.term-definition',
  'E14.autonomous-or-induced',
  'E14.invest-mec-vs-interest',
  'E14.circular-flow-sectors',
  'E14.saving-function-from-consumption',
  'E14.paradox-of-thrift',
  'E14.unplanned-stock-change',
]);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const each = (fn: (t: Template, q: McqQuestion, seed: number) => void, seeds = 50) => {
  for (const t of templates) for (let seed = 1; seed <= seeds; seed++) fn(t, buildQuestion(t, seed).question as McqQuestion, seed);
};

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
/** First number in a string such as '₹ 1,200 crore' or '0.75'. */
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
/** Figures of the prompt's 'Item | Figure' table, by label. */
function figures(q: McqQuestion): Record<string, string> {
  return Object.fromEntries((q.prompt.tables?.[0]?.rows ?? []).map((r) => [r[0] ?? '', r[1] ?? '']));
}
const fig = (q: McqQuestion, label: string) => num(figures(q)[label]);
const fn = (q: McqQuestion, label: string) => {
  const f = readLinear(figures(q)[label] ?? '');
  if (!f) throw new Error(`no function ${label}`);
  return f;
};

/** Shape of an option's figures: rupee prefix, decimals of every number, and the words after the last number. */
function shape(text: string): string {
  const nums = [...text.matchAll(/\d[\d,]*(?:\.(\d+))?/g)];
  const last = nums.at(-1);
  const suffix = last === undefined ? text : text.slice((last.index ?? 0) + last[0].length);
  return `${text.startsWith('₹') ? '₹' : ''}|${nums.map((m) => (m[1] ?? '').length).join(',')}|${suffix}`;
}

describe('E14 Keynesian income generators', () => {
  it('E14 has 35 templates as planned, all one-mark MCQs', () => {
    expect(templates).toHaveLength(37);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E14');
      expect(t.marks, id).toBe(1);
    }
  });

  it('meets the Paper 4 minimums: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(templates.filter((t) => t.kind === 'mcq').length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E14 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every option list has exactly 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
    }, 100);
  });

  it('the correct option scores full marks and the key mistake gives its feedback', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(mark(q, { kind: 'mcq', option: q.answer }), where).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      const key = q.errors.find((e) => e.key === true);
      const r = mark(q, { kind: 'mcq', option: key?.value as OptionId });
      expect(r.correct, where).toBe(false);
      expect(r.feedback?.mistake, where).toBe(key?.mistake);
    });
  });

  it('every option list shows its figures in one format', () => {
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      const shapes = new Set(q.options.map((o) => shape(o.text)));
      expect([...shapes], `${t.id} seed ${seed}: ${q.options.map((o) => o.text).join(' | ')}`).toHaveLength(1);
    }, 100);
  });

  it('answer letters are spread across a to d', () => {
    for (const t of templates) {
      const tally: Record<OptionId, number> = { a: 0, b: 0, c: 0, d: 0 };
      for (let seed = 1; seed <= 300; seed++) tally[build(t.id, seed).answer] += 1;
      for (const [letter, n] of Object.entries(tally)) {
        expect(n / 300, `${t.id} letter ${letter}`).toBeGreaterThanOrEqual(0.15);
        expect(n / 300, `${t.id} letter ${letter}`).toBeLessThanOrEqual(0.35);
      }
    }
  });

  it('every verify rejects a question whose answer has been moved to another option', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = build(t.id, seed);
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        for (const o of q.options.filter((x) => x.id !== q.answer)) {
          expect(t.verify({ ...q, answer: o.id }), `${t.id} seed ${seed} moved to ${o.id}`).toBe(false);
        }
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(t.id, seed);
        prompts.add(q.prompt.text + JSON.stringify(q.prompt.tables ?? []));
      }
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('numeric questions state the units, and every rounded answer states its rounding', () => {
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      const where = `${t.id} seed ${seed}`;
      if (answerText(q).includes('crore')) {
        expect(q.conventions.join(' '), where).toMatch(/₹ crore/);
        expect(Number.isInteger(num(answerText(q))), where).toBe(true);
      } else {
        expect(q.conventions.join(' '), where).toMatch(/two decimal places/);
      }
    });
  });

  it('states the tax treatment whenever the government taxes', () => {
    each((t, q, seed) => {
      const said = [q.prompt.text, ...q.conventions].join(' ');
      if (/Yd|tax/i.test(said) && !/no taxes/.test(said) && !TEXT_OPTIONS.has(t.id)) expect(said, `${t.id} seed ${seed}`).toMatch(/lump sum|fixed share t of income/);
    });
  });

  // ------------------------------------------------------------ hand checks against the closed forms

  it('the round-by-round routes agree with the closed forms', () => {
    expect(multiplier(0.8)).toBeCloseTo(5, 9);
    expect(multiplierByRounds(0.8)).toBeCloseTo(5, 9);
    expect(multiplierByRounds(0.9)).toBeCloseTo(10, 9);
    expect(multiplierOf(spendingSlope(0.8, 0.25))).toBeCloseTo(2.5, 9);
    expect(multiplierOf(spendingSlope(0.8, 0, 0.1))).toBeCloseTo(1 / 0.3, 9);
    expect(multiplierOf(spendingSlope(0.8, 0.25, 0.1))).toBeCloseTo(2, 9);
    expect(incomeByRounds((y) => 100 + 0.8 * y + 300)).toBeCloseTo(2000, 6);
    expect(incomeByRounds((y) => 100 + 0.75 * (y - 200) + 300 + 250)).toBeCloseTo(2000, 6);
    expect(readLinear('S = −1,200 + 0.25Y')).toEqual({ a: -1200, b: 0.25 });
    expect(readLinear('C = 150 + 0.8Yd')).toEqual({ a: 150, b: 0.8 });
  });

  it('two-sector equilibrium answers equal (a + I) ÷ (1 − b), and the key slip is 1 ÷ MPC', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E14.equilibrium-two-sector', seed);
      const { a, b } = fn(q, 'Consumption function');
      const inv = fig(q, 'Investment');
      expect(num(answerText(q)), `seed ${seed}`).toBe(Math.round((a + inv) / (1 - b)));
      expect(q.errors.find((e) => e.key)?.mistake).toMatch(/1 ÷ MPC/);
    }
  });

  it('multiplier answers match 1 ÷ (1 − MPC) and its open and taxed forms', () => {
    for (let seed = 1; seed <= 60; seed++) {
      let q = build('E14.multiplier-from-propensity', seed);
      const mpc = /consume is (\d+(?:\.\d+)?)/.exec(q.prompt.text)?.[1];
      const mps = /save is (\d+(?:\.\d+)?)/.exec(q.prompt.text)?.[1];
      const k = mpc !== undefined ? 1 / (1 - Number(mpc)) : 1 / Number(mps);
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(k, 2);

      q = build('E14.multiplier-proportional-tax', seed);
      const b = Number(/income is ([\d.]+),/.exec(q.prompt.text)?.[1]);
      const t = Number(/takes ([\d.]+)%/.exec(q.prompt.text)?.[1]) / 100;
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(1 / (1 - b * (1 - t)), 2);
      expect(q.errors.find((e) => e.key)?.mistake).toMatch(/tax leakage/);

      q = build('E14.open-multiplier-proportional-tax', seed);
      const b2 = Number(/income is ([\d.]+),/.exec(q.prompt.text)?.[1]);
      const t2 = Number(/takes ([\d.]+)%/.exec(q.prompt.text)?.[1]) / 100;
      const m2 = Number(/import is ([\d.]+)\./.exec(q.prompt.text)?.[1]);
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(1 / (1 - b2 * (1 - t2) + m2), 2);
      expect(q.errors.find((e) => e.key)?.mistake).toMatch(/tax leakage/);
    }
  });

  it('three- and four-sector equilibria match the hand formulas', () => {
    for (let seed = 1; seed <= 60; seed++) {
      let q = build('E14.three-sector-equilibrium-lump-sum', seed);
      let c = fn(q, 'Consumption function');
      const auto = c.a - c.b * fig(q, 'Taxes (lump sum)') + fig(q, 'Investment') + fig(q, 'Government purchases');
      expect(num(answerText(q)), `seed ${seed}`).toBe(Math.round(auto / (1 - c.b)));

      q = build('E14.three-sector-equilibrium-proportional', seed);
      c = fn(q, 'Consumption function');
      const t = fig(q, 'Tax rate') / 100;
      expect(num(answerText(q)), `seed ${seed}`).toBe(Math.round((c.a + fig(q, 'Investment') + fig(q, 'Government purchases')) / (1 - c.b * (1 - t))));

      q = build('E14.four-sector-equilibrium', seed);
      c = fn(q, 'Consumption function');
      const imp = fn(q, 'Import function');
      const a4 = c.a - c.b * fig(q, 'Taxes (lump sum)') + fig(q, 'Investment') + fig(q, 'Government purchases') + fig(q, 'Exports') - imp.a;
      expect(num(answerText(q)), `seed ${seed}`).toBe(Math.round(a4 / (1 - c.b + imp.b)));
      expect(q.errors.find((e) => e.key)?.mistake).toMatch(/import leakage/);
    }
  });

  it('the balanced-budget change always equals the change in purchases', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E14.balanced-budget-change', seed);
      const d = Number((/purchases by ₹ ([\d,]+) crore/.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
      expect(num(answerText(q)), `seed ${seed}`).toBe(d);
    }
  });

  it('saving from the leakages condition closes S + T + M = I + G + X', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E14.saving-from-leakages-injections', seed);
      const s = num(answerText(q));
      expect(s + fig(q, 'Taxes') + fig(q, 'Imports'), `seed ${seed}`).toBe(fig(q, 'Investment') + fig(q, 'Government purchases') + fig(q, 'Exports'));
    }
  });

  it('the saving function offered as correct gives S = Y − C at every income', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E14.saving-function-from-consumption', seed);
      const c = readLinear(/(C = [\d,]+ \+ [\d.]+Y)/.exec(q.prompt.text)?.[1] ?? '');
      const s = readLinear(answerText(q));
      expect(c && s).toBeTruthy();
      if (!c || !s) continue;
      expect(s.a).toBe(-c.a);
      expect(s.b).toBeCloseTo(1 - c.b, 9);
    }
  });

  it('decision questions cover both directions', () => {
    const invest = new Set<string>();
    const stocks = new Set<string>();
    const thrift = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      invest.add(answerText(build('E14.invest-mec-vs-interest', seed)).split(',')[0] ?? '');
      stocks.add(/output will (rise|fall)/.exec(answerText(build('E14.unplanned-stock-change', seed)))?.[1] ?? '');
      thrift.add(answerText(build('E14.paradox-of-thrift', seed)).split(' ')[1] ?? '');
    }
    expect([...invest].sort()).toEqual(['Do not invest', 'Invest']);
    expect([...stocks].sort()).toEqual(['fall', 'rise']);
    expect([...thrift].sort()).toEqual(['falls,', 'rises,']);
  });

  // ------------------------------------------------------------ option spread over 300 seeds per template

  it('every wrong option keeps the minimum gap from the answer and stays within ten times it', () => {
    const numeric = templates.filter((t) => !TEXT_OPTIONS.has(t.id));
    for (const t of numeric) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = num(answerText(q));
        const dp = (/\d\.(\d+)/.exec(answerText(q))?.[1] ?? '').length;
        const gap = Math.max(2 * 10 ** -dp, 0.005 * answer);
        const values = q.options.map((o) => num(o.text));
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) {
            expect(Math.abs((values[i] as number) - (values[j] as number)), `${t.id} seed ${seed}: ${values.join(' | ')}`).toBeGreaterThanOrEqual(gap - 1e-9);
          }
        }
        for (const v of values) {
          if (v === 0) continue;
          expect(v, `${t.id} seed ${seed}`).toBeLessThanOrEqual(10 * answer);
          expect(v, `${t.id} seed ${seed}`).toBeGreaterThanOrEqual(answer / 10);
        }
      }
    }
  });

  /**
   * Templates whose named slips all fall on one side of the answer (for example every slip in a
   * saving question gives more saving), so the answer's place among the sorted options is fixed.
   * Inventing a slip only to move the answer would break the named-slip rule.
   */
  const ONE_SIDED = new Set([
    'E14.break-even-income',
    'E14.saving-at-income',
    'E14.aps-at-income',
    'E14.consumption-at-equilibrium',
    'E14.investment-needed-for-rise',
    'E14.induced-consumption-in-rise',
    'E14.investment-to-reach-target',
    'E14.lump-sum-tax-cut',
  ]);

  it('the correct option does not sit in one place among the sorted options', () => {
    const bunched: string[] = [];
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id) && !ONE_SIDED.has(x.id))) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const values = q.options.map((o) => num(o.text));
        const answer = num(answerText(q));
        tally[values.filter((v) => v < answer).length]! += 1;
      }
      if (Math.max(...tally) / 300 > 0.85 || (tally[0] ?? 0) + (tally[3] ?? 0) === 300) bunched.push(`${t.id} ${tally.join('/')}`);
    }
    expect(bunched).toEqual([]);
  });
});
