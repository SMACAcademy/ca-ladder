import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E17';
import { cambridgePrice, cashBalanceDemand, friedmanWealth, priceLevelExpanded, squareRootWithdrawal, transactionsVelocity } from '@/generators/E/E17.math';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['E17.money-function', 'easy', 'c1'],
  ['E17.money-quality', 'easy', 'c1'],
  ['E17.demand-factor', 'easy', 'c2'],
  ['E17.fisher-velocity', 'easy', 'c3'],
  ['E17.cambridge-demand', 'easy', 'c4'],
  ['E17.keynes-motive', 'easy', 'c5'],
  ['E17.demand-nature', 'medium', 'c2'],
  ['E17.fisher-expanded', 'medium', 'c3'],
  ['E17.cambridge-k', 'medium', 'c4'],
  ['E17.keynes-total', 'medium', 'c5'],
  ['E17.speculative-logic', 'medium', 'c6'],
  ['E17.square-root-rule', 'medium', 'c7'],
  ['E17.inventory-idea', 'medium', 'c7'],
  ['E17.friedman-determinants', 'medium', 'c8'],
  ['E17.tobin-portfolio', 'medium', 'c9'],
  ['E17.fisher-ideas', 'medium', 'c3'],
  ['E17.cambridge-ideas', 'medium', 'c4'],
  ['E17.fisher-new-price', 'complex', 'c3'],
  ['E17.cambridge-price', 'complex', 'c4'],
  ['E17.aggregate-speculative', 'complex', 'c6'],
  ['E17.liquidity-trap', 'complex', 'c6'],
  ['E17.square-root-scale', 'complex', 'c7'],
  ['E17.friedman-wealth', 'complex', 'c8'],
  ['E17.theory-compare', 'complex', 'c9'],
];

/** Templates whose options are figures; the rest offer words. */
const NUMERIC = new Set([
  'E17.fisher-velocity',
  'E17.cambridge-demand',
  'E17.fisher-expanded',
  'E17.cambridge-k',
  'E17.keynes-total',
  'E17.square-root-rule',
  'E17.fisher-new-price',
  'E17.cambridge-price',
  'E17.aggregate-speculative',
  'E17.square-root-scale',
  'E17.friedman-wealth',
]);

const byId = (id: string) => {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
};
const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
function each(fn: (t: Template, q: McqQuestion, seed: number) => void, seeds = 60) {
  for (const t of templates) for (let seed = 1; seed <= seeds; seed++) fn(t, build(t.id, seed), seed);
}
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
/** The value in the table row whose first cell starts with `label`. */
const cell = (q: McqQuestion, label: string) => num(q.prompt.tables?.flatMap((t) => t.rows).find((r) => r[0]?.startsWith(label))?.[1]);
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';

describe('E17 demand for money generators', () => {
  it('E17 has 24 templates as planned, all one-mark MCQs', () => {
    expect(templates).toHaveLength(24);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E17');
      expect(t.marks, id).toBe(1);
    }
  });

  it('meets the Paper 4 minimums: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(templates.filter((t) => t.kind === 'mcq').length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E17 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 40_000);

  it('every option list has exactly 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(keys[0]?.value, where).not.toBe(q.answer);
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
      for (let seed = 1; seed <= 40; seed++) prompts.add(build(t.id, seed).prompt.text);
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('numeric options share one format, keep the minimum gap and stay within ten times the answer', () => {
    for (const t of templates.filter((x) => NUMERIC.has(x.id))) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = build(t.id, seed);
        const where = `${t.id} seed ${seed}`;
        expect([...new Set(q.options.map((o) => o.text.replace(/[\d,.]+/g, '#')))], where).toHaveLength(1);
        const answer = num(answerText(q));
        const values = q.options.map((o) => num(o.text));
        const dp = (/\d\.(\d+)/.exec(answerText(q))?.[1] ?? '').length;
        const gap = Math.max(2 * 10 ** -dp, 0.005 * answer);
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) expect(Math.abs((values[i] ?? 0) - (values[j] ?? 0)), where).toBeGreaterThanOrEqual(gap - 1e-9);
        for (const v of values) {
          expect(v, where).toBeLessThanOrEqual(10 * answer);
          expect(v, where).toBeGreaterThanOrEqual(answer / 10);
        }
      }
    }
  });

  it('the correct figure does not sit in one place among the sorted options', () => {
    for (const t of templates.filter((x) => NUMERIC.has(x.id))) {
      const seen = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        seen.add(q.options.map((o) => num(o.text)).sort((a, b) => a - b).indexOf(num(answerText(q))));
      }
      expect(seen.size, t.id).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('E17 calculations by hand', () => {
  it('the math helpers give the hand-worked results', () => {
    expect(transactionsVelocity(4000, 5, 4800)).toBe(6);
    expect(priceLevelExpanded(5000, 4, 3000, 2, 1300)).toBe(20);
    expect(cashBalanceDemand(0.2, 1.5, 40000)).toBeCloseTo(12000, 6);
    expect(cambridgePrice(12000, 0.2, 40000)).toBeCloseTo(1.5, 9);
    expect(squareRootWithdrawal(20, 250000, 0.1)).toBeCloseTo(10000, 6);
    expect(friedmanWealth(600000, [2, 7, 12, 8, 11])).toBeCloseTo(7500000, 6);
  });

  it('fisher-velocity: V = PT ÷ M, and the key slip is T ÷ M', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E17.fisher-velocity', seed);
      const [M, P, T] = [cell(q, 'Money in circulation'), cell(q, 'Average price level'), cell(q, 'Number of transactions')];
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo((P * T) / M, 9);
      expect(Math.abs(num(keyText(q)) - T / M), `seed ${seed}`).toBeLessThanOrEqual(0.0051);
    }
  });

  it('fisher-expanded: the key slip leaves credit money out', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E17.fisher-expanded', seed);
      const [M, V, Mc, Vc, T] = [cell(q, 'Money in circulation'), cell(q, 'Velocity of money'), cell(q, 'Credit money'), cell(q, 'Velocity of credit'), cell(q, 'Number of transactions')];
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo((M * V + Mc * Vc) / T, 9);
      expect(Math.abs(num(keyText(q)) - (M * V) / T), `seed ${seed}`).toBeLessThanOrEqual(0.0051);
    }
  });

  it('fisher-new-price: new P is old P scaled by the two rises', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E17.fisher-new-price', seed);
      const P0 = (cell(q, 'Money in circulation') * cell(q, 'Velocity of money')) / cell(q, 'Number of transactions');
      const up = 1 + cell(q, 'Rise in M') / 100;
      const upT = 1 + cell(q, 'Rise in T') / 100;
      expect(Math.abs(num(answerText(q)) - (P0 * up) / upT), `seed ${seed}`).toBeLessThanOrEqual(0.0051);
      expect(Math.abs(num(keyText(q)) - P0 * up), `seed ${seed}`).toBeLessThanOrEqual(0.0051);
    }
  });

  it('cambridge templates: Md = kPY; the key slips ignore P or use the old k', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E17.cambridge-demand', seed);
      const [k, P, Y] = [cell(q, 'Share of nominal income'), cell(q, 'Price level'), cell(q, 'Real national income')];
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(k * P * Y, 6);
      expect(num(keyText(q)), `seed ${seed}`).toBe(Math.round(k * Y));

      const q2 = build('E17.cambridge-k', seed);
      const k2 = cell(q2, 'Money balances demanded') / (cell(q2, 'Price level') * cell(q2, 'Real national income'));
      expect(num(answerText(q2)), `seed ${seed}`).toBeCloseTo(k2, 9);

      const q3 = build('E17.cambridge-price', seed);
      const [M, Y3, k0, k1] = [cell(q3, 'Money stock'), cell(q3, 'Real national income'), cell(q3, 'k before'), cell(q3, 'k after')];
      expect(Math.abs(num(answerText(q3)) - M / (k1 * Y3)), `seed ${seed}`).toBeLessThanOrEqual(0.0051);
      expect(Math.abs(num(keyText(q3)) - M / (k0 * Y3)), `seed ${seed}`).toBeLessThanOrEqual(0.0051);
    }
  });

  it('keynes-total: income shares plus the speculative balance on the row of the current rate', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E17.keynes-total', seed);
      const r = cell(q, 'Current rate');
      const row = q.prompt.tables?.[1]?.rows.find((x) => num(x[0]) === r);
      const fromIncome = ((cell(q, 'Share of income kept for transactions') + cell(q, 'Share of income kept for precautions')) * cell(q, 'National income')) / 100;
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(fromIncome + num(row?.[1]), 6);
      expect(num(keyText(q)), `seed ${seed}`).toBeCloseTo(fromIncome, 6);
    }
  });

  it('aggregate-speculative: no critical rate equals the current rate, and cash goes with critical above current', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E17.aggregate-speculative', seed);
      const current = Number(/is (\d+)%/.exec(q.prompt.text)?.[1]);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      for (const row of rows) expect(num(row[2]), `seed ${seed}`).not.toBe(current);
      const sum = (test: (c: number) => boolean) => rows.filter((row) => test(num(row[2]))).reduce((a, row) => a + num(row[1]), 0);
      expect(num(answerText(q)), `seed ${seed}`).toBe(sum((c) => c > current));
      expect(num(keyText(q)), `seed ${seed}`).toBe(sum((c) => c < current));
    }
  });

  it('square-root-rule: C × C × r = 2bY, and the key slip drops the 2', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E17.square-root-rule', seed);
      const [Y, b, r] = [cell(q, 'Income for the period'), cell(q, 'Broker’s fee'), cell(q, 'Interest rate') / 100];
      expect(num(answerText(q)), `seed ${seed}`).toBe(Math.round(Math.sqrt((2 * b * Y) / r)));
      expect(num(keyText(q)), `seed ${seed}`).toBe(Math.round(Math.sqrt((b * Y) / r)));
      expect(num(answerText(q)) % 1000, `seed ${seed}`).toBe(0);
    }
  });

  it('square-root-scale: the new C moves by the root of the change, and the key slip by the change itself', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E17.square-root-scale', seed);
      const inside = (cell(q, 'Income is multiplied by') * cell(q, 'Broker’s fee is multiplied by')) / cell(q, 'Interest rate is multiplied by');
      const C = cell(q, 'Cost-minimising withdrawal');
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(C * Math.sqrt(inside), 6);
      expect(num(keyText(q)), `seed ${seed}`).toBeCloseTo(C * inside, 6);
    }
  });

  it('friedman-wealth: permanent income over the average return, with current income as the key slip', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E17.friedman-wealth', seed);
      const avg = ['money', 'bonds', 'equity', 'physical capital', 'human capital'].reduce((a, n) => a + cell(q, `Return on ${n}`), 0) / 5;
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(cell(q, 'Permanent income') / (avg / 100), 6);
      expect(num(keyText(q)), `seed ${seed}`).toBe(Math.round(cell(q, 'Current income') / (avg / 100)));
    }
  });
});
